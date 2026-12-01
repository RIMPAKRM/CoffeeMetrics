# Контракт: UI и хранилище таймера помодоро

Фича без внешнего API — контракт описывает интерфейс страницы, контракт хука и схему `localStorage`. Типы и Zod-схемы — см. [data-model.md](../data-model.md), источник истины `packages/shared`.

## Страница `/pomodoro`

### Отображаемые состояния

| status | Экран |
|--------|-------|
| `idle` | mm:ss = полная длительность фазы, кнопка «Старт», кольцо 0% |
| `running` | живой отсчёт, кольцо растёт, «Пауза» / «Сброс» / «Пропустить» |
| `paused` | замороженный остаток, «Продолжить» / «Сброс» / «Пропустить» |
| `done` | «00:00», баннер «Фаза завершена», кнопка «Начать {след. фаза}» |

Всегда видны: бейдж текущей фазы (Работа / Перерыв / Длинный перерыв), `mm:ss`, счётчик «N помодоро сегодня», цикл `i/4`.

### Действия пользователя → reducer actions

| UI | Action | Эффект |
|----|--------|--------|
| «Старт» | `start` | status=running, endsAt=now+duration; AudioContext.resume() |
| «Пауза» | `pause` | status=paused, pausedRemainingMs=endsAt−now |
| «Продолжить» | `resume` | status=running, endsAt=now+pausedRemainingMs |
| «Сброс» | `reset` | status=idle, endsAt=null |
| «Пропустить» | `skip` | idle следующей фазы (completedWork не меняется) |
| «Начать {фаза}» (после done) | `confirm` | idle следующей фазы |
| Сохранить настройки | `setSettings` | валидация zod → persist; ошибка → sonner-тост |

### Контракт хука

```ts
usePomodoro(): {
  phase; status; remainingMs; progressPct;   // отображение
  cycleIndex; cyclesBeforeLong; todayDone;   // прогресс/статистика
  nextPhase;                                 // для кнопки после done
  dispatch(a: Action); settings; setSettings();
}
```

## localStorage: `pomodoro:v1`

```json
{
  "v": 1,
  "settings": { "workMin": 25, "shortBreakMin": 5, "longBreakMin": 15, "cyclesBeforeLong": 4 },
  "timer": { "phase": "work", "status": "running", "endsAt": 1760960000000, "pausedRemainingMs": null },
  "progress": { "cycleIndex": 2, "stats": { "date": "2026-10-20", "completedWork": 3 } }
}
```

- Запись: debounce-снапшот на каждое изменение state.
- Чтение: на mount; `status=running` восстанавливается с пересчётом `remaining` от `endsAt`; просроченный `endsAt` → сразу `done` (закрывает edge case «фон/закрытая вкладка»).
- Повреждённый JSON или `v≠1` → дефолты без падения.
