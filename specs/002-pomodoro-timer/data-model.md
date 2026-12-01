# Модель данных: Таймер помодоро

Хранилище — `localStorage`, ключ `pomodoro:v1`. БД и API не используются (спека, Допущения).

## Сущности

### Settings (настройки)

| Поле | Тип | Диапазон | Дефолт |
|------|-----|----------|--------|
| workMin | number (int) | 1–120 | 25 |
| shortBreakMin | number (int) | 1–60 | 5 |
| longBreakMin | number (int) | 1–120 | 15 |
| cyclesBeforeLong | number (int) | 1–8 | 4 |

Валидация — `pomodoroSettingsSchema` (Zod) в `packages/shared`; невалидный ввод формы отклоняется, сохраняются прежние значения (спека, Edge Cases).

### TimerState (снапшот фазы)

| Поле | Тип | Семантика |
|------|-----|-----------|
| phase | `"work" \| "short" \| "long"` | текущая фаза |
| status | `"idle" \| "running" \| "paused" \| "done"` | состояние отсчёта |
| endsAt | number (ms epoch) \| null | момент завершения при `running`; `remaining = endsAt − now` |
| pausedRemainingMs | number \| null | остаток при `paused`; при «Продолжить» → `endsAt = now + pausedRemainingMs` |

При `status: "done"` снапшот не сохраняется — после перезагрузки фаза показывается как завершённая ожидающая подтверждения.

### Progress (цикл и статистика)

| Поле | Тип | Семантика |
|------|-----|-----------|
| cycleIndex | int, 0..cyclesBeforeLong−1 | сколько рабочих сессий до длинного перерыва прошло |
| stats.date | string `YYYY-MM-DD` | локальная дата владельца счётчика |
| stats.completedWork | int ≥ 0 | завершённые рабочие сессии за `date`; при смене даты сбрасывается |

## Переходы состояний

```
idle ──start──▶ running ──tick/endsAt reached──▶ done ──confirm──▶ idle(next phase)
                  │  ▲                              ▲
               pause  resume                       │
                  ▼  │                              │
                paused ─────────────────────────────┘ (endsAt reached в фоне → done)

running|paused ──reset──▶ idle(та же фаза)
running|paused ──skip───▶ idle(следующая фаза)
```

**Следующая фаза**: после `work` — `short`, если `cycleIndex + 1 < cyclesBeforeLong`, иначе `long` и `cycleIndex` обнуляется; после `short|long` — `work`.

**Дневная статистика**: `completedWork++` при естественном завершении `work` (не при `skip`/`reset`); присваивается `date` дня завершения.

## Схема ключа

```ts
type PomodoroStorage = {
  v: 1;
  settings: Settings;
  timer: TimerState;
  progress: Progress;
};
```

При `v !== 1` или `safeParse` неудаче — сброс к дефолтам (не падаем на повреждённых данных).
