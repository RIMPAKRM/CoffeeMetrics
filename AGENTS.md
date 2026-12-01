# AGENTS.md

Инструкция для агентов, работающих в этом репозитории.

## Что это

CoffeeMetrics — дашборд аналитики сети кофеен (выручка, заказы, меню, точки, теплокарта загрузки) + развиваемые фичи через spec-kit. pnpm-монорепо, всё на TypeScript strict.

## Структура

```
apps/web        Next.js 16 (App Router) + React 19 + Tailwind v4 + shadcn/radix + TanStack Query + Recharts
apps/api        Hono 4 + @hono/zod-validator + Drizzle ORM + better-sqlite3 + pino (tsx)
packages/shared @app/shared — Zod-схемы, типы, константы (единый источник контрактов)
specs/          спеки/планы/таски фич (spec-kit)
.specify/       инфраструктура spec-kit: templates, scripts, memory/constitution.md
.devin/skills/  навыки speckit-* (генерируемые, не редактировать)
```

## Команды

```bash
pnpm dev            # web :3000 + api :3001 параллельно
pnpm typecheck      # tsc --noEmit по всем пакетам
pnpm lint           # biome check .
pnpm format         # biome format --write .
pnpm build          # сборка всех пакетов
pnpm db:generate    # drizzle-kit generate (миграция по schema.ts)
pnpm db:migrate     # применить миграции
pnpm db:seed        # сид демо-данных кофейни
```

## Среда и конфиги

- `apps/api/.env`: `API_PORT` (НЕ `PORT` — на Render зарезервирован), `WEB_ORIGIN`, `DATABASE_PATH` — читается самописным парсером в `src/env.ts`, валидируется Zod
- `apps/web/.env.local`: `NEXT_PUBLIC_API_URL`; в браузере запросы идут через rewrite `/api/*` → API (см. `next.config.ts`), поэтому CORS в dev не нужен
- Порты: web 3000, api 3001. Node ≥20 (Render — 22), pnpm 10.18.3
- Windows: шелл — git bash; файл `nul` в корне — результат `> nul`, удалять смело

## Архитектурные конвенции

**API**
- Роуты в `apps/api/src/routes/*.ts`, монтируются в `app.ts` под `/api`
- Конверт ответов: `{ data: ... }` / `{ error: { message, code } }` — клиент разворачивает через `unwrap` (`apps/web/src/lib/api.ts`)
- Валидация входа — `@hono/zod-validator` со схемами из `@app/shared`
- `secureHeaders`, CORS только на `WEB_ORIGIN` (+localhost в dev), pino-лог каждого запроса, `onError`/`notFound` уже настроены
- `/api/health` — healthcheck

**БД**
- Схема — `apps/api/src/db/schema.ts` (SQLite: `integer/text`, boolean как `integer mode:"boolean"`, timestamp как `integer mode:"timestamp_ms"`)
- Индексы и `uniqueIndex` обязательны там, где они нужны (см. `orders` как образец)
- Изменение схемы → `pnpm db:generate` → `pnpm db:migrate`

**Web**
- Типизированный клиент: `hc<AppType>` из `api/app` — тип API импортируется из workspace-пакета, `transpilePackages` уже настроен
- Данные — через TanStack Query, хуки в `lib/hooks.ts`; оптимистичные апдейты для мутаций
- UI — только shadcn/ui (`components/ui`), графики — Recharts через `chart`-компоненты, иконки — lucide-react
- Страницы: `app/<route>/page.tsx` + `loading.tsx`/`error.tsx`; у каждой async-view — состояния loading/error/empty
- `next.config.ts`: `cacheComponents`, `partialPrefetching`, `allowedDevOrigins: ["127.0.0.1"]` (туннель превью)

## Правила (краткая выжимка конституции)

1. TypeScript strict везде, `any` — только с комментарием-обоснованием
2. Контракты — в `packages/shared`, дублирование запрещено
3. Стили — только Tailwind + shadcn; нет самописным `.css` и inline `style={{}}`
4. Mobile-first: проверка от ~360px, сайдбар → drawer, тач-таргеты ≥40px
5. Никаких мёртвых кнопок, TODO, lorem ipsum, `console.log`
6. Полная версия правил — `.specify/memory/constitution.md` (обязательна к прочтению перед `/speckit-plan`)

## Spec-kit workflow

Фичи ведутся по спекам: `/speckit-constitution` → `/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement` → `/speckit-converge`. Текущая фича указана в `.specify/feature.json`. Спеки и планы — на русском, коротко; артефакты — в `specs/NNN-name/`.

## Gate перед «готово»

`pnpm typecheck` + `pnpm lint` + `pnpm build` чисты → оба сервера подняты → сквозной smoke UI → API → БД → показать превью пользователю.

## Деплой

`render.yaml` — Render Blueprint: web+api одним бесплатным web-сервисом (`pnpm start` параллельно). Здоровье — `healthCheckPath: /`.
