# Вступительное задание ШРИ 2026

## О продукте

Заказчик, владелец продукта, хочет понимать, как пользователи ведут себя на сайте: какие элементы нажимают, куда фокусируются, по каким сценариям идут и где отваливаются. Без таких метрик сложно улучшать воронку и интерфейс.

Команда разработала **логвьюер пользовательских событий** — внутренний сервис, в котором можно запрашивать события с сайта через простой язык запросов и просматривать их в виде списка. Идея: один интерфейс для аналитиков и разработчиков: ввёл условие (тип события, имя компонента, цепочка родителей) — получил поток событий, можно искать аномалии, отлаживать сценарии, проверять покрытие метриками.

В первую очередь метриками на стороне сайта покрыли главный сценарий — оплатный: открытие модалки из сайдбара, выбор типа подписки (BASE / PRO / LEGEND), ввод произвольной суммы, клик по кнопке оплаты. События с бэкенда описывают именно этот путь (и могут обрываться на любом шаге), чтобы по логам было видно и полные прохождения, и «заходы без действия».

---

## Структура проекта

Монорепозиторий (npm workspaces):

| Пакет             | Назначение                                                                                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **common**        | Общие типы (API, события, обработчики), заготовки языка запросов (`filterQuery`), генерация событий (`generateEvents`), утилиты (например, `fetchJSON`). Используется frontend и backend.        |
| **backend**       | HTTP API + WebSocket на Node.js. Ручки: `GET /ping`, `GET /events`, `POST /hello`. WebSocket отдаёт поток событий (фильтрация по `filter` дорабатывается). Генерация событий оплатного сценария. |
| **frontend**      | SPA на React + TypeScript + Webpack. Поле ввода запроса, кнопки управления подключением, список событий (без виртуализации и без «показать больше» в базовом виде).                              |
| **eslint-plugin** | Кастомные правила ESLint: экспорт типов с `ApiConstructor`, типизация Express-обработчиков, запрет прямого `fetch` (только `fetchJSON`/`fetchResponse` из common).                               |

### Основные директории

```
├── common/src/           # Типы, filterQuery, generateEvents, utils
├── backend/src/          # index.js, wsServer, routes, filterQuery, clients (generateEvents)
├── frontend/src/         # App, shared/ui, shared/hooks, app/lib
├── eslint-plugin/        # rules (require-exported-api-constructor, require-typed-express-handlers, no-direct-fetch)
├── babel-plugins/        # Плагины для Babel
```

---

## Локальный запуск

### Зависимости

Из корня репозитория:

```bash
npm ci
```

Установит зависимости для всех workspaces (`common`, `backend`, `frontend`).

### Запуск backend и frontend

**Вариант 1 — из корня (оба процесса):**

```bash
npm run start
```

**Вариант 2 — по отдельности в двух терминалах:**

```bash
# Терминал 1 — backend (порт 3001)
npm run start:backend
# или: cd backend && npm run dev

# Терминал 2 — frontend (порт 3000)
npm run start:frontend
# или: cd frontend && npm run start
```

Откройте в браузере `http://localhost:3000`. Нажмите «Выполнить запрос» — установится WebSocket, начнут приходить события. В базовом варианте запрашиваются все события без фильтрации; доработка языка запросов и фильтрации входит в задачи.

---

## Команды

### Из корня репозитория

| Команда                  | Описание                                             |
| ------------------------ | ---------------------------------------------------- |
| `npm run start`          | Запуск backend и frontend одновременно               |
| `npm run start:backend`  | Только backend (dev с watch)                         |
| `npm run start:frontend` | Только frontend (webpack serve)                      |
| `npm run build`          | Сборка всех workspaces                               |
| `npm run test`           | Тесты во всех workspaces (common, backend, frontend) |
| `npm run test:ci`        | Тесты в CI-режиме по workspaces                      |
| `npm run typecheck`      | Проверка типов по workspaces                         |
| `npm run lint`           | Линтинг по workspaces                                |
| `npm run lint:fix`       | Автоисправление линта                                |
| `npm run format`         | Prettier — форматирование всего проекта              |
| `npm run format:check`   | Prettier — проверка без изменений                    |

### Пакеты

- **common**: `npm run lint`, `npm run test`, `npm run typecheck` (сборка не требуется — подключается как исходники).
- **backend**: `npm run dev`, `npm run start`, `npm run test`, `npm run lint`, `npm run lint:fix`.
- **frontend**: `npm run start`, `npm run build`, `npm run test`, `npm run typecheck`, `npm run lint`, `npm run lint:fix`.

---

## Качество кода

- **ESLint + Prettier** — линтинг и форматирование; кастомные правила в `eslint-plugin` (см. [`eslint-plugin/README.md`](eslint-plugin/README.md)).
- **Husky + lint-staged** — перед коммитом: форматирование и линтинг изменённых файлов.
- **Commitlint** — формат коммитов по [Conventional Commits](https://www.conventionalcommits.org/) (в т.ч. русский текст). Подробнее: [COMMIT_CONVENTION.md](COMMIT_CONVENTION.md).

Примеры коммитов:

```bash
feat(frontend): добавить компонент UserCard
fix(backend): исправить обработку ошибок
docs: обновить README
```

---

## Дополнительно

- **API и события** — структура событий и контракты API описаны в `common` (типы, `filterQuery`). Пример события: `id`, `timestamp`, `nodeName`, `event.type` / `event.additionalInfo`, цепочка `parent` от ближайшего родителя к корню.
- **Кастомные правила ESLint** — полное описание и примеры в [eslint-plugin/README.md](eslint-plugin/README.md).
