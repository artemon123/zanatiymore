# Zanatiymore — фронтенд

React 18 + TypeScript + Vite + React Router, подключён к REST API бэкенда (`/api/v1`).

Отдельный модуль: лежит рядом с бэкендом в папке `frontend/`, имеет собственные скрипты сборки и деплоя.

---

## Стек

- React 18 + TypeScript 5 + Vite 6
- React Router 6
- Собственный `fetch`-клиент с JWT (access + refresh, автообновление по refresh) и обработкой ошибок
- **Яндекс.Карты** (JavaScript API 2.1) — карта занятий; балун пина содержит название организации (ссылка на карточку занятия) и вертикальный таймлайн расписания с полоской текущего времени; ключ `VITE_YANDEX_MAPS_API_KEY`
- `lucide-react` (иконки)
- nginx для раздачи статики и проксирования `/api`

---

## 1. Локальная разработка

Требования: Node.js 18+ и npm.

**Windows (PowerShell):**

```powershell
cd frontend
.\scripts\dev.ps1
```

**Linux/macOS (bash):**

```bash
cd frontend
bash scripts/dev.sh
```

Откроется `http://localhost:5173`. Vite проксирует `/api/*` на `http://localhost:8080` (переменная `VITE_DEV_PROXY_TARGET`, см. `vite.config.ts`).

Для карты задайте ключ Яндекс.Карт (JavaScript API 2.1) в `frontend/.env`:

```
VITE_YANDEX_MAPS_API_KEY=ваш-ключ
```

Без ключа карта покажет сообщение об ошибке, каталог продолжит работать.

> Бэкенд должен быть поднят отдельно: `docker compose -f deploy/docker-compose.yml up -d --build`.

---

## 2. Продакшен-сборка (статику)

**Windows:**

```powershell
cd frontend
.\scripts\build.ps1
```

**Linux/macOS:**

```bash
cd frontend
bash scripts/build.sh
```

Результат — `frontend/dist/`. Т.к. приложение — SPA, статику нужно раздавать с fallback на `index.html` (см. nginx ниже).

---

## 3. Docker-образ (nginx)

Собирает статику и кладёт её в nginx, который:
- раздаёт SPA (с fallback на `/index.html`);
- проксирует `/api/*` на бэкенд (адрес задаётся `BACKEND_URL`).

**Сборка образа:**

**Windows:** `.\scripts\build-image.ps1`
**Linux/macOS:** `bash scripts/build-image.sh`

---

## 4. Локальный запуск через Docker Compose

Фронтенд запускается отдельным контейнером; бэкенд поднимается своим compose (`deploy/docker-compose.yml`).

```bash
cd frontend

# Windows
.\scripts\compose-up.ps1

# Linux/macOS
bash scripts/compose-up.sh
```

Переменные (можно задать в `.env` рядом, см. `.env.example`):

| Переменная | Назначение | По умолчанию |
|---|---|---|
| `BACKEND_URL` | куда nginx проксирует `/api` | `http://host.docker.internal:8080` |
| `FRONTEND_PORT` | порт фронтенда на хосте | `8081` |

После запуска фронтенд доступен на `http://localhost:8081`.

Остановка:

```bash
# Windows
.\scripts\compose-down.ps1

# Linux/macOS
bash scripts/compose-down.sh
```

---

## 5. Деплой на удалённую ВМ

Собирает образ → передаёт на ВМ по SSH → запускает контейнер nginx.

**Windows:**

```powershell
cd frontend
.\scripts\deploy-remote.ps1 -VmHost "deployer@203.0.113.10" -SshKey "$env:USERPROFILE\.ssh\id_rsa" -BackendUrl "http://127.0.0.1:8080"
```

**Linux/macOS:**

```bash
cd frontend
VM_HOST="deployer@203.0.113.10" SSH_KEY="$HOME/.ssh/id_rsa" BACKEND_URL="http://127.0.0.1:8080" bash scripts/deploy-remote.sh
```

Параметры:
- `VmHost` / `VM_HOST` — `user@ip` (обязательный);
- `SshKey` / `SSH_KEY` — путь к SSH-ключу (пусто = ключ по умолчанию);
- `Image` / `IMAGE` — имя/тег образа;
- `FrontendPort` / `FRONTEND_PORT` — порт на ВМ (по умолчанию `8081`);
- `BackendUrl` / `BACKEND_URL` — адрес бэкенда, на который проксируется `/api` (например `http://127.0.0.1:8080`, если бэкенд на той же ВМ);
- `SkipBuild` / `SKIP_BUILD=1` — не пересобирать образ.

> Если бэкенд развёрнут на той же ВМ, укажите `BackendUrl=http://127.0.0.1:8080`. Если бэкенд на другом хосте — укажите его адрес.

---

## Структура

```
frontend/
├── Dockerfile               # сборка Vite -> nginx
├── nginx.conf.template      # SPA fallback + прокси /api (BACKEND_URL)
├── entrypoint.sh            # envsubst для BACKEND_URL
├── docker-compose.yml       # локальный запуск фронта
├── scripts/                 # build/dev/build-image/compose/deploy (bash + PowerShell)
└── src/
    ├── api/                 # client.ts (fetch + JWT), endpoints.ts, types.ts
    ├── auth/                # AuthContext (состояние аутентификации)
    ├── components/          # Layout, ActivityCard, ActivityMap, ScheduleClock, State
    ├── pages/               # Home, Activity, Organization, Login, Register, Profile, Favorites, Organizer
    ├── lib/                 # ymaps.ts (ленивая загрузка API Яндекс.Карт)
    ├── types/               # ymaps.d.ts (типы Яндекс.Карт)
    ├── utils/               # format, schedule, mapLinks (генерация ссылок на карты)
    ├── App.tsx              # роутер
    └── styles.css           # стили
```

## Страницы

- `/` — каталог: поиск, дерево категорий/подкатегорий, возраст, цена, день, диапазон времени, «пробное занятие»/«свободные места», сортировка; переключатель «Карта/Список», выбор города (Санкт-Петербург / Москва), геолокация «рядом со мной» с радиусом.
- `/activities/:id` — карточка занятия: в шапке организация/владелец, ниже раздел «Адреса и график» (адреса занятия и организации + вертикальный таймлайн расписания с полоской текущего времени), запись, избранное.
- `/organizations/:slug` — публичная страница организации.
- `/login`, `/register` — вход/регистрация.
- `/profile` — мои записи и избранное.
- `/favorites` — избранное.
- `/organizer` — кабинет организатора (организации, занятия, заявки).
