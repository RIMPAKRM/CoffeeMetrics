# Модель данных: Список задач

## Таблица `tasks` (SQLite, drizzle)

| Поле | Тип | Ограничения |
|------|-----|-------------|
| `id` | integer | PK, autoincrement |
| `text` | text | NOT NULL, 1–200 символов (после trim) |
| `completed` | integer/boolean | NOT NULL, default `false` |
| `created_at` | integer/timestamp_ms | NOT NULL, default `now` |

Индексы не нужны — объём «короткий список»; порядок `ORDER BY id ASC`.

## Схемы Zod (`@app/shared`)

```ts
taskFilterSchema   = z.enum(["all", "active", "completed"])
createTaskSchema   = z.object({ text: z.string().trim().min(1).max(200) })
toggleTaskSchema   = z.object({ completed: z.boolean() })
type Task          = { id: number; text: string; completed: boolean; createdAt: number }
type TaskListResponse = { tasks: Task[]; activeCount: number }
```

## Переходы состояний

`active → completed` и обратно через `PATCH /api/tasks/:id { completed }`. Фильтры — производная проекция `completed`, в БД не хранятся.
