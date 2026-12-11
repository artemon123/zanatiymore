# Запуск я Zanatiymore (локально, по очереди)

Скрипты лежат в корне проекта. Они запускают бэкенд и фронтенд в Docker
по отдельности (по очереди). Бэкенд = PostgreSQL + Spring Boot, фронтенд = nginx.

## Требования

- Docker + Docker Compose v2 (`docker --version`, `docker compose version`)

## Быстрый старт

Windows (PowerShell):

```powershell
.\run-all.ps1
```

Linux/macOS/WSL/Git Bash:

```bash
bash run-all.sh
```

`run-all.ps1` / `run-all.sh` сам делает:
1. Поднимает бэкенд (БД + приложение) и ждёт, пока он станет healthy.
2. Поднимает фронтенд (nginx).

## Демо-данные

При первом старте бэкенда Liquibase сам наполняет БД демо-данными
(чанджлоги в `src/main/resources/db/changelog/`, см. `db.changelog-master.yaml`):

| Файл | Содержимое |
|---|---|
| `001-schema.sql` | Схема БД |
| `002-seed-taxonomies.sql` | Категории (6 верхнего уровня + подкатегории) и теги |
| `003-seed-demo-data.sql` | Демо: пользователи, организации и занятия (Москва) |
| `004-seed-spb-demo-data.sql` | Демо-занятия Санкт-Петербурга |
| `005-city-and-primorsky.sql` | Колонка `city`, организации и занятия Приморского района СПб |
| `006-seed-spb-300.sql` | ~300 сгенерированных занятий по СПб |
| `007-seed-komendantsky.sql` | Занятия рядом с м. Комендантский проспект |
| `008-seed-consecutive-schedules.sql` | Занятие «Лепка и роспись» с расписанием «одно за другим» (8 слотов подряд) для наглядного таймлайна |
| `009-seed-full-day-schedules.sql` | Расписания «на весь день» (почасовые слоты подряд, утро → вечер) для 4 занятий |

Итого: 2 пользователя, несколько организаций и сотни занятий в городах
**Москва** и **Санкт-Петербург**, с расписаниями, категориями и тегами.

Демо-аккаунты (пароль у обоих — `demo123`):

| Email | Роль | Что заведено |
|---|---|---|
| `demo@zanatiymore.ru` | ORGANIZER | организации и занятия (Москва и СПб) |
| `user@zanatiymore.ru` | USER | обычный пользователь |

Пример входа:

```powershell
curl -X POST http://localhost:8080/api/v1/auth/login `
  -H 'Content-Type: application/json' `
  -d '{"email":"demo@zanatiymore.ru","password":"demo123"}'
```

Чтобы сбросить данные и заново накатить демо, удалите volume БД:

```powershell
docker compose -f deploy/docker-compose.yml down -v
docker compose -f deploy/docker-compose.yml up -d --build
```

## Карта и поиск рядом

На главной странице есть переключатель «Карта», кнопка «Рядом со мной» и слайдер
радиуса. Занятия отображаются метками на карте, при выборе геолокации вокруг вас
рисуется круг выбранного радиуса, а список сортируется по расстоянию.

Карта строится на **Яндекс.Картах** (JavaScript API 2.1), поэтому нужен API-ключ:

1. Получите бесплатный ключ на https://developer.tech.yandex.ru (JavaScript API 2.1).
2. Задайте переменную перед сборкой фронтенда (ключ запекается в бандл на этапе сборки):

```powershell
$env:VITE_YANDEX_MAPS_API_KEY = "ваш-ключ"
.\run-frontend.ps1
```

Для локальной разработки без Docker (`npm run dev`) создайте файл `frontend/.env`:

```
VITE_YANDEX_MAPS_API_KEY=ваш-ключ
```

Если ключ не задан, карта покажет сообщение об ошибке, а список занятий продолжит
работать как обычно. Точки организаций — собственные данные (координаты хранятся в БД),
а кнопки «Открыть в Яндекс.Картах» и «Маршрут в Навигаторе» генерируются на лету из этих
координат.

Поиск по радиусу на бэкенде: `GET /api/v1/activities` принимает `lat`, `lng`,
`radiusKm` и возвращает `distanceKm` (сортировка `sort=distance`). В ответе списка
теперь также отдаются `lat`/`lng` каждого занятия — для меток на карте.

## Запуск по отдельности

### 1. Бэкенд

Windows:

```powershell
.\run-backend.ps1
```

Linux/macOS:

```bash
bash run-backend.sh
```

Адреса после запуска:
- API: `http://localhost:8080/api/v1`
- Swagger: `http://localhost:8080/swagger-ui.html`
- Health: `http://localhost:8080/actuator/health`

### 2. Фронтенд

Windows:

```powershell
.\run-frontend.ps1
```

Linux/macOS:

```bash
bash run-frontend.sh
```

Адрес: `http://localhost:8081` (nginx проксирует `/api` на бэкенд).

## Переменные окружения (необязательно)

| Переменная | Назначение | По умолчанию |
|---|---|---|
| `APP_PORT` | порт бэкенда на хосте | `8080` |
| `FRONTEND_PORT` | порт фронтенда на хосте | `8081` |
| `BACKEND_URL` | куда nginx проксирует `/api` | `http://host.docker.internal:8080` |

Пример с нестандартным портом бэкенда (PowerShell):

```powershell
$env:APP_PORT = "9090"
$env:BACKEND_URL = "http://host.docker.internal:9090"
.\run-all.ps1
```

```bash
# bash
APP_PORT=9090 BACKEND_URL=http://host.docker.internal:9090 bash run-all.sh
```

## Остановка

```powershell
docker compose -f deploy/docker-compose.yml down
docker compose -f frontend/docker-compose.yml down
```

Полный сброс (включая данные БД):

```powershell
docker compose -f deploy/docker-compose.yml down -v
docker compose -f frontend/docker-compose.yml down
```

## Логи

```powershell
docker compose -f deploy/docker-compose.yml logs -f app
docker compose -f frontend/docker-compose.yml logs -f frontend
```

## Быстрая проверка API

```powershell
curl http://localhost:8080/api/v1/categories
```

```powershell
curl -X POST http://localhost:8080/api/v1/auth/register `
  -H 'Content-Type: application/json' `
  -d '{"email":"owner@example.ru","password":"secret123","role":"ORGANIZER","firstName":"Anna"}'
```
