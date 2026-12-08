# Запуск Zanatiymore (локально, по очереди)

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
