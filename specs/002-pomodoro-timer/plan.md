# План: Таймер помодоро

**Ветка**: `002-pomodoro-timer` | **Спека**: [spec.md](spec.md) | **Дата**: 2026-10-20

## Технический контекст

- **Стек**: Next.js 16 + React 19 + TS strict + Tailwind v4 + shadcn/ui (`apps/web`); Zod-схемы настроек в `packages/shared` (переиспользуются при будущей валидации); TanStack Query не нужен — серверного состояния нет
- **Где живёт фича**: новая страница `apps/web/src/app/pomodoro` + хук `usePomodoro` + компоненты `components/pomodoro/*`; **API и БД не трогаем** — состояние на устройстве (спека, Допущения)
- **Существующие паттерны (переиспользуем)**: `sonner` для подтверждений настроек, навигация `app-sidebar.tsx` + `mobile-nav.tsx`, `card`/`input`/`button` из `components/ui`
- **NEEDS CLARIFICATION**: нет — все решения вынесены в «Решения» и `research.md`

## Проверка constitution

| Статья | Статус | Комментарий |
|--------|--------|-------------|
| I. TypeScript everywhere | ✅ | Весь код в `apps/web` на TS strict; схемы настроек (Zod) — в `@app/shared`, без дублирования |
| II. Разделённые фронт/бэк | ✅ | Фича чисто фронтовая по допущению спеки; API-контрактов не добавляем, конверт/валидация не применимы |
| III. Tailwind + shadcn/ui | ✅ | Только утилиты Tailwind и ui-компоненты; прогресс-кольцо — SVG-атрибуты, без inline `style` и `.css` |
| IV. Production quality bar | ✅ | Записей в БД и эндпоинтов нет → rate limiting/транзакции неприменимы; ошибки UI — через sonner-тосты; env не меняется |
| V. UX/mobile-first | ✅ | Состояния всех фаз + «не запущен»/«пауза»; тач-таргеты ≥40px; крупный отсчёт читается от ~360px |
| VI. Verify before done | ✅ | typecheck/lint/build + smoke по quickstart.md + browser preview |
| VII. Simplicity | ✅ | Ноль новых зависимостей и ноль бэкенд-изменений; вся фича — одна страница и один хук |

Нарушений нет.

## Решения

| # | Решение | Альтернативы | Почему выбрано |
|---|---------|--------------|----------------|
| R1 | Wall-clock таймер: `endsAt` timestamp, пересчёт на тике 250мс + `visibilitychange` | Счёт тиков `setInterval` | FR-011/SC-002: фоновая вкладка троттлит интервалы; wall-clock точен < 1с |
| R2 | Persistence в `localStorage` (`pomodoro:v1`: настройки, снапшот фазы, цикл, дневная статистика) | Таблица в SQLite | Спека: «на устройстве», синхронизация вне скоупа; VII — не плодить эндпоинты |
| R3 | Звук через Web Audio API (oscillator beep), `AudioContext` резюмится в жесте «Старт» | mp3-файл; Notification API | Обходит autoplay policy без permission-prompt; нет ассетов (SC-004) |
| R4 | `usePomodoro()` — `useReducer` + `useEffect` (тик + persistence) | Zustand; TanStack Query | Состояние локально одной странице; Zustand «при необходимости» — необходимости нет |
| R5 | Настройки — inline Card на странице (4 числовых поля) | `shadcn add dialog` + модалка | Меньше кода, mobile-friendly; модалка для 4 полей — YAGNI |
| R6 | SVG-кольцо прогресса через `stroke-dasharray`/`-offset` атрибуты | shadcn `progress`; canvas | Атрибуты SVG — не inline-стили (статья III); кольцо — каноничный вид таймера |
| R7 | Переход фаз — по кнопке подтверждения, не автоматически | Автостарт следующей фазы | Прямо из допущения спеки; пользователь контролирует перерыв |
| R8 | Статистика «сегодня» — по дате завершения сессии | По дате старта | Сессия, перешагнувшая полночь, засчитывается в день завершения — зафиксировано в research.md |

## Модель данных

Всё в `localStorage`, ключ `pomodoro:v1` (см. [data-model.md](data-model.md)):

- **Settings**: `workMin` (1–120, деф. 25), `shortBreakMin` (1–60, деф. 5), `longBreakMin` (1–120, деф. 15), `cyclesBeforeLong` (1–8, деф. 4)
- **TimerState**: `phase` (`work|short|long`), `status` (`idle|running|paused|done`), `endsAt` (timestamp, при running), `pausedRemainingMs` (при paused)
- **Progress**: `cycleIndex` (0..cyclesBeforeLong-1), `stats: { date: "YYYY-MM-DD", completedWork: number }`

**Состояния**: `idle` → `running` ↔ `paused` → `done` → (подтверждение) `idle` следующей фазы. `skip` — переход к следующей фазе из `running|paused`.

**Zod** (`@app/shared`): `pomodoroSettingsSchema` с min/max и дефолтами — источник истины для формы настроек и гидрации storage.

## Структура файлов

```
apps/web/src/app/pomodoro/page.tsx              новый: страница (client component)
apps/web/src/app/pomodoro/loading.tsx           новый: skeleton
apps/web/src/components/pomodoro/timer-display.tsx   новый: mm:ss + SVG-кольцо + бейдж фазы
apps/web/src/components/pomodoro/timer-controls.tsx  новый: старт/пауза/продолжить/сброс/пропустить
apps/web/src/components/pomodoro/settings-card.tsx   новый: форма длительностей (zod + input)
apps/web/src/components/pomodoro/stats-line.tsx      новый: «N помодоро сегодня», цикл i/4
apps/web/src/lib/pomodoro.ts                   новый: usePomodoro reducer + localStorage io + beep()
apps/web/src/components/app-sidebar.tsx / mobile-nav.tsx += «Помодоро»
packages/shared/src/index.ts                    += pomodoroSettingsSchema, типы Phase/Settings
```

## Соответствие требований и частей кода

| Требование | Реализация | Проверка |
|------------|-----------|----------|
| FR-001–003 (старт/пауза/сброс) | `timer-controls` + reducer actions | клики меняют status и remaining |
| FR-004 (сигнал) | `beep()` Web Audio + визуал `done` в `timer-display` | довести до 0 → звук + баннер |
| FR-005–006, R7 (циклы) | reducer transition + `cycleIndex` | 4-я рабочая → длинный перерыв |
| FR-007 (фаза/время/счёт) | `timer-display`, `stats-line` | видны всегда, без скролла на моб. |
| FR-008 (пропустить) | action `skip` | досрочный переход к след. фазе |
| FR-009 (настройки) | `settings-card` + `pomodoroSettingsSchema` | валидация 1–120 мин, персист |
| FR-010 (перезагрузка) | снапшот `endsAt` в localStorage | F5 mid-run → тот же отсчёт |
| FR-011 (фон-вкладка) | wall-clock `endsAt` (R1) | свернуть на 2 мин → точный остаток |

## Риски и открытые вопросы

- **Autoplay**: звук до первого жеста заблокирован — `AudioContext` резюмится в «Старт»; edge case спеки закрыт.
- **Полночь**: сессия засчитывается в день завершения (R8).
- **Нет синхронизации** между вкладками: два открытых таба таймера рассинхронятся — принимаем для v1 (можно добавить `storage`-event позже).
