# Задачи: Таймер помодоро

**Входные документы**: `specs/002-pomodoro-timer/` (plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md)

**Тесты**: не требуются — спека тестов не запрашивала; проверка по quickstart.md.

**Организация**: задачи сгруппированы по пользовательским историям для независимой реализации и проверки.

## Формат: `[ID] [P?] [Story] Описание с путём`

---

## Phase 1: Setup

- [ ] T001 Создать структуру каталогов `apps/web/src/app/pomodoro/` и `apps/web/src/components/pomodoro/`
- [ ] T002 Создать заглушку страницы `apps/web/src/app/pomodoro/page.tsx` (client component, рендерит заголовок «Помодоро»)
- [ ] T003 [P] Создать `apps/web/src/app/pomodoro/loading.tsx` со skeleton-заглушкой (паттерн как в существующих страницах)

---

## Phase 2: Foundational (блокирует все истории)

- [ ] T004 Добавить в `packages/shared/src/index.ts` `pomodoroSettingsSchema` (Zod: `workMin` int 1–120 деф. 25, `shortBreakMin` int 1–60 деф. 5, `longBreakMin` int 1–120 деф. 15, `cyclesBeforeLong` int 1–8 деф. 4) и типы `PomodoroPhase` (`"work"|"short"|"long"`), `PomodoroStatus` (`"idle"|"running"|"paused"|"done"`), `PomodoroSettings`, `PomodoroTimerState`, `PomodoroProgress`, `PomodoroStorage` (`{ v:1, settings, timer, progress }`) — по data-model.md
- [ ] T005 Реализовать в `apps/web/src/lib/pomodoro.ts` слой persistence: `loadPomodoro()` (читает ключ `pomodoro:v1`, `safeParse`, при `v!==1` или повреждённых данных → дефолты без падения) и `savePomodoro(state)` (запись снапшота); обернуть localStorage в try/catch для приватного режима
- [ ] T006 [P] Реализовать в `apps/web/src/lib/pomodoro.ts` хелпер `beep()` через Web Audio API (двух-тональный oscillator ~0.6с) и `formatMs(ms)` → `mm:ss`; `AudioContext` создаётся лениво
- [ ] T007 Реализовать в `apps/web/src/lib/pomodoro.ts` reducer `pomodoroReducer` с actions `start|pause|resume|reset|tick|confirm|skip|setSettings` и чистую функцию `nextPhase(phase, cycleIndex, settings)` по диаграмме переходов data-model.md; хук `usePomodoro()` — `useReducer` + `useEffect`-тик 250мс, пересчёт `remaining = endsAt - Date.now()`, слушатель `visibilitychange`, persist-снапшот на каждое изменение — контракт по contracts/pomodoro-ui.md

**Checkpoint**: хук и storage работают; дальше истории можно делать параллельно по файлам, но UI-вертикаль цепочна (P1 → P2 → P3 рекомендуется последовательно).

---

## Phase 3: User Story 1 — Запуск и контроль таймера (P1) 🎯 MVP

**Цель**: запуск/пауза/продолжение/сброс отсчёта со звуковым и визуальным сигналом завершения.

**Независимый тест**: сценарии 1–2 quickstart.md — старт → отсчёт → пауза/продолжить → сброс; завершение → звук + баннер.

- [ ] T008 [P] [US1] Создать `apps/web/src/components/pomodoro/timer-display.tsx`: `mm:ss` крупно, SVG-кольцо прогресса через `stroke-dasharray`/`stroke-dashoffset` атрибуты (без inline `style`), бейдж фазы; состояния `idle/running/paused/done` по контракту
- [ ] T009 [P] [US1] Создать `apps/web/src/components/pomodoro/timer-controls.tsx`: кнопки «Старт»/«Пауза»/«Продолжить»/«Сброс» по `status`, тач-таргеты ≥40px
- [ ] T010 [US1] В `apps/web/src/lib/pomodoro.ts` реализовать логику actions `start` (status=running, `endsAt=now+duration`, вызов `AudioContext.resume()` в обработчике), `pause`, `resume`, `reset`, `tick` (при `remaining<=0` → `done` + `beep()`)
- [ ] T011 [US1] Подключить `usePomodoro` + `timer-display` + `timer-controls` в `apps/web/src/app/pomodoro/page.tsx`; состояние `done` — баннер «Фаза завершена» и кнопка подтверждения
- [ ] T012 [US1] Реализовать восстановление после перезагрузки в `usePomodoro`: на mount `loadPomodoro()` → `running` пересчитывается от `endsAt`, просроченный `endsAt` → сразу `done` (FR-010, edge case фоновой вкладки)

**Checkpoint**: US1 полностью работает — MVP готов к демо.

---

## Phase 4: User Story 2 — Циклы работы и отдыха (P2)

**Цель**: чередование работа/перерыв, длинный перерыв каждый 4-й, счётчик помодоро за день, пропуск фазы.

**Независимый тест**: сценарии 3 quickstart.md — 4 цикла через подстановку `endsAt` → длинный перерыв; счётчик и цикл видны всегда.

- [ ] T013 [US2] Реализовать в `apps/web/src/lib/pomodoro.ts` actions `confirm` (idle → следующая фаза) и `skip` (running|paused → следующая фаза без засчитывания) + `nextPhase()`: после `work` — `short` если `cycleIndex+1 < cyclesBeforeLong`, иначе `long` и `cycleIndex=0`; после перерывов — `work`
- [ ] T014 [US2] Реализовать дневную статистику в `apps/web/src/lib/pomodoro.ts`: `completedWork++` только при естественном завершении `work` (не skip/reset), `stats.date` = день завершения, сброс при смене даты
- [ ] T015 [P] [US2] Создать `apps/web/src/components/pomodoro/stats-line.tsx`: «N помодоро сегодня» + индикатор цикла `i/cyclesBeforeLong`
- [ ] T016 [US2] Обновить `timer-controls.tsx`: кнопка «Пропустить» при `running|paused`, кнопка «Начать {следующая фаза}» при `done` с человеческим именем фазы
- [ ] T017 [US2] Обновить `timer-display.tsx`: различимые бейджи «Работа»/«Перерыв»/«Длинный перерыв» (цвет/вариант badge), заголовок вкладки `document.title` с остатком при running

**Checkpoint**: US1 + US2 работают независимо-проверяемо.

---

## Phase 5: User Story 3 — Настройка длительностей (P3)

**Цель**: пользовательские длительности фаз и число циклов до длинного перерыва, персистентные между сессиями.

**Независимый тест**: сценарий 6 quickstart.md — work=50 → новая фаза 50:00; F5 → настройки на месте; `0` отклоняется.

- [ ] T018 [US3] Создать `apps/web/src/components/pomodoro/settings-card.tsx`: Card + 4 числовых Input (`workMin`, `shortBreakMin`, `longBreakMin`, `cyclesBeforeLong`), submit → `pomodoroSettingsSchema.safeParse`, ошибка → sonner-тост и сохранение прежних значений
- [ ] T019 [US3] Реализовать action `setSettings` в `apps/web/src/lib/pomodoro.ts`: новые длительности применяются со следующей фазы; при `status=idle` обновляется отображаемая длительность текущей фазы, идущая фаза не трогается (спека US3-3)
- [ ] T020 [US3] Подключить `settings-card` на `apps/web/src/app/pomodoro/page.tsx` под таймером

**Checkpoint**: все три истории работают независимо.

---

## Phase 6: Polish & Cross-Cutting

- [ ] T021 [P] Добавить пункт «Помодоро» с lucide-иконкой в `apps/web/src/components/app-sidebar.tsx`
- [ ] T022 [P] Добавить пункт «Помодоро» в `apps/web/src/components/mobile-nav.tsx` (тач-таргет ≥40px)
- [ ] T023 Пройти все 7 сценариев `quickstart.md`, включая мобильную ширину ~375px
- [ ] T024 Гейты VI: `pnpm -r typecheck`, `pnpm -r lint`, `pnpm -r build` — чисто; демо через browser preview `http://localhost:3000/pomodoro`

---

## Зависимости и порядок выполнения

### Фазы

- **Setup (T001–T003)**: без зависимостей
- **Foundational (T004–T007)**: после Setup; **блокирует все истории** — T007 зависит от T004–T006
- **US1 (T008–T012)**: после Foundational; T008/T009 параллельны, T010–T012 последовательно
- **US2 (T013–T017)**: после Foundational; логически развивает US1 (te же файлы `pomodoro.ts`, controls, display) — рекомендуется после US1, файлы-конфликты делают фактический параллелизм низким
- **US3 (T018–T020)**: после Foundational; T018 параллелен T019, T020 последним
- **Polish (T021–T024)**: после всех целевых историй; T021/T022 параллельны

### Параллельные возможности

- T003 ∥ T001–T002; T006 ∥ T005; T008 ∥ T009; T015 ∥ T013–T014 (разные файлы); T018 ∥ T019; T021 ∥ T022
- Истории имеют общие файлы (`pomodoro.ts`, `timer-controls.tsx`, `timer-display.tsx`) → полноценный параллелизм историй небезопасен; дёшевле последовательно P1 → P2 → P3

### Стратегия

- **MVP**: Phase 1 + Phase 2 + US1 (T001–T012) → рабочий таймер → демо
- **Инкрементально**: +US2 → демо циклов; +US3 → демо настроек; Polish → прод-готовность
