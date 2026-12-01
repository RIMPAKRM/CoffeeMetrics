# Контракт: Tasks API

Базовый префикс `/api`. Конверт ответов: `{ data: ... }` / `{ error: { message, code } }`.

## GET /api/tasks?filter=all|active|completed

Список задач по фильтру (default `all`) + счётчик активных.

**200** → `{ "data": { "tasks": Task[], "activeCount": number } }`

## POST /api/tasks

Тело: `{ "text": "Купить молоко" }` (1–200 симв. после trim).

**201** → `{ "data": Task }`
**400** → `{ "error": { "code": "VALIDATION" } }` — пустой/длинный текст

## PATCH /api/tasks/:id

Тело: `{ "completed": boolean }` — идемпотентная установка статуса.

**200** → `{ "data": Task }`
**404** → `{ "error": { "code": "NOT_FOUND" } }`
**400** → `{ "error": { "code": "VALIDATION" } }`

Типы `Task`, `TaskListResponse`, схемы — см. [data-model.md](../data-model.md).
