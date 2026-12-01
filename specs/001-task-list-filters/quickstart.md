# Quickstart: Список задач с фильтрами

## Подготовка

```bash
pnpm install
pnpm db:generate   # создать миграцию для tasks
pnpm db:migrate
pnpm dev           # web :3000, api :3001
```

## Проверка end-to-end

1. Открыть `http://localhost:3000/tasks` → пустое состояние с подсказкой.
2. Ввести «Купить молоко» → добавить → задача в списке, счётчик «1 осталось» (SC-001: ≤5 сек).
3. Добавить ещё 2 задачи → появляются в конце списка.
4. Отправить пробелы → задача не создаётся (FR-001).
5. Кликнуть чекбокс у первой → зачёркнута мгновенно, счётчик «2 осталось» (SC-002).
6. Фильтр «Активные» → видны 2 задачи; «Выполненные» → видна 1; «Все» → все 3 (FR-004).
7. Перезагрузить страницу → состояние на месте (FR-006).
8. Пустой фильтр («Выполненные» без выполненных) → пустое состояние (FR-007).

## Проверки кода

```bash
pnpm typecheck && pnpm lint && pnpm build
```

## Smoke API

```bash
curl "http://localhost:3001/api/tasks?filter=active"
curl -X POST http://localhost:3001/api/tasks -H "Content-Type: application/json" -d '{"text":"Тест"}'
curl -X PATCH http://localhost:3001/api/tasks/1 -H "Content-Type: application/json" -d '{"completed":true}'
```
