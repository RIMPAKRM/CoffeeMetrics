# План: Список задач с фильтрами

**Ветка**: `001-task-list-filters` | **Спека**: [spec.md](spec.md) | **Дата**: 2026-10-20

## Технический контекст

- **Стек**: Next.js 16 + React 19 + TS strict + Tailwind v4 + shadcn/radix (`apps/web`); Hono 4 + `@hono/zod-validator` + Drizzle ORM + better-sqlite3 (`apps/api`); Zod-контракты (`packages/shared`); pnpm workspaces, Biome
- **Где живёт фича**: новая страница `apps/web/src/app/tasks` + новый роут `apps/api/src/routes/tasks.ts` + таблица `tasks` в `apps/api/src/db/schema.ts` + схемы в `packages/shared`
- **Существующие паттерны (переиспользуем)**: typed client `hc<AppType>` через `/api/*` rewrite (`lib/api.ts`, `unwrap`), конверт `{ data }/{ error }`, TanStack Query в `lib/hooks.ts`, навигация в `app-sidebar.tsx` + `mobile-nav.tsx`
- **NEEDS CLARIFICATION**: нет — все решения вынесены в «Решения» и подтверждены кодовой базой

## Проверка constitution

| Статья | Статус | Комментарий |
|--------|--------|-------------|
| I. TypeScript everywhere | ✅ | Схемы в `@app/shared`, strict во всех пакетах |
| II. Разделённые фронт/бэк | ✅ | Отдельный роут `tasks.ts` в Hono, конверт `{data}`/`{error}`, Zod-валидация |
| III. Tailwind + shadcn/ui | ✅ | `checkbox`, `toggle-group`, `input` из ui-компонентов |
| IV. Production quality bar | ⚠️ отклонение | Обоснованное отклонение: пагинация списков пропускается — «короткий список» зафиксирован в допущениях спеки; лимит 200 симв. и малый объём делают её избыточной. Остальное соблюдено: NOT NULL/default, ошибки через конверт, rate limiting на write-эндпоинтах (см. R8) |
| V. UX/mobile-first | ✅ | loading/error/empty, ошибки мутаций — через sonner-тосты (см. R9), фильтры доступны на мобильных, тач-таргеты ≥40px |
| VI. Verify before done | ✅ | typecheck/lint/build + smoke по quickstart.md + browser preview |
| VII. Simplicity | ✅ | Нет новых зависимостей и инфраструктуры; единственная таблица + 3 эндпоинта |

Нарушений нет; одно обоснованное отклонение (пагинация, статья IV) зафиксировано выше.

## Решения

| # | Решение | Альтернативы | Почему выбрано |
|---|---------|--------------|----------------|
| R1 | Таблица `tasks` в существующем SQLite | Postgres, localStorage | В проекте уже better-sqlite3 + drizzle + миграции; персистентность между сессиями (FR-006) требует серверное хранилище |
| R2 | Фильтрация на сервере: `GET /api/tasks?filter=all\|active\|completed` + `activeCount` в ответе | Клиентская фильтрация | Консистентно с `orders` роутом; список короткий, но API остаётся честным контрактом; счётчик всегда точен |
| R3 | Активный фильтр в URL (`?filter=active`) | Локальный state | Шарибельная ссылка, back-кнопка работает, стандарт для вкладок |
| R4 | Toggle — оптимистичное обновление TanStack Query (onMutate + rollback) | `invalidate` после ответа | SC-002 «мгновенно»; паттерн уже есть в `hooks.ts` |
| R5 | Без user_id: задачи общие для всего workspace | Добавлять auth ради фичи | В проекте нет auth (см. Риски); спека допускает персональный список — здесь один пользователь/одна точка |
| R6 | Порядок `ORDER BY id ASC` (новые в конец) | DESC | Прямо из спеки: «появляется в конце списка» |
| R7 | shadcn `checkbox`/`toggle-group` для UI | Самопис | Конвенция проекта — только готовые ui-компоненты; компонентов в `components/ui` ещё нет — добавляются через `pnpm dlx shadcn add checkbox toggle-group` |
| R8 | Rate limiting на `POST`/`PATCH` — простой in-memory middleware в `routes/tasks.ts` (~30 req/мин на IP, sliding window) | Пакет `hono-rate-limiter`; без лимита | Требование constitution IV для write-эндпоинтов; ~20 строк своего middleware дешевле новой зависимости (VII) |
| R9 | Ошибки мутаций — sonner-тост + rollback оптимистичного кэша | Молчаливый rollback | Constitution IV: «тосты на фронте»; toaster уже подключён в `providers.tsx` |

## Модель данных

**Задача (task)**

| Поле | Тип | Ограничения |
|------|-----|-------------|
| id | integer | PK autoincrement |
| text | text | 1–200 симв. после trim (FR-001) |
| completed | boolean | default false |
| created_at | timestamp_ms | default now |

**Состояния**: `active` → `completed` ↔ `active` (двусторонний toggle, FR-003). Фильтры — производное от `completed`, в БД не хранятся.

**Zod-контракты** (`@app/shared`): `taskFilterSchema = z.enum(["all","active","completed"])`; `createTaskSchema = z.object({ text: z.string().trim().min(1).max(200) })`; `toggleTaskSchema = z.object({ completed: z.boolean() })`; `type Task`.

## Структура файлов

```
packages/shared/src/index.ts          += task-схемы и тип Task
apps/api/src/db/schema.ts             += таблица tasks
apps/api/src/db/seed.ts               += демо-задачи (опц.)
apps/api/src/routes/tasks.ts          новый: GET/POST /tasks, PATCH /tasks/:id
apps/api/src/app.ts                   += mount tasksRoutes
apps/api/drizzle/                     += миграция (drizzle-kit generate)
apps/web/src/app/tasks/page.tsx       новый: страница (фильтр из searchParams)
apps/web/src/app/tasks/loading.tsx    новый: skeleton
apps/web/src/components/tasks/        новый: task-input, task-item, task-filters, task-list
apps/web/src/lib/hooks.ts             += useTasks, useCreateTask, useToggleTask
apps/web/src/components/app-sidebar.tsx / mobile-nav.tsx += «Задачи»
```

## Соответствие требований и частей кода

| Требование | Реализация | Проверка |
|------------|-----------|----------|
| FR-001 (добавление, 1–200 симв.) | `createTaskSchema` + `POST /api/tasks` + `task-input` | zod-валидация; добавление через UI |
| FR-002 (текст + статус) | `task-item`, `GET /api/tasks` | рендер чекбокса и текста |
| FR-003 (toggle обе стороны) | `PATCH /api/tasks/:id` + `useToggleTask` | клик → completed↔active, счётчик меняется |
| FR-004 (фильтры + видимый активный) | `task-filters` (URL param) + `filter` в API | срезы соответствуют статусу |
| FR-005 (счётчик) | `activeCount` из API | «N осталось» в футере списка |
| FR-006 (персистентность) | таблица `tasks` в SQLite | рестарт → данные на месте |
| FR-007 (пустые состояния) | `task-list` empty-ветки | пустой список и пустой фильтр |

## Риски и открытые вопросы

- **Нет auth**: спека допускала «за аккаунтом» — в проекте авторизации нет, задачи будут общими для всех открывших приложение (одна точка продаж). Если позже добавится auth — миграцией добавить `user_id`.
- **Одновременные правки** нескольких клиентов: last-write-wins, приемлемо для v1 (спека — «короткий список»).
- `PATCH` вместо `POST .../toggle`: явный `completed` идемпотентен — безопаснее при ретраях.
