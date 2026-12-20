# Zanatiymore — развёртывание

Переменные SMTP, PUBLIC_SITE_URL и YANDEX_GEOCODER_KEY передаются серверу обоими файлами Compose. Перед запуском сверьте [настройки](../RUN.md). Миграция 013 добавляет организации, адреса, права, комментарии и статистику.

Папка `deploy/` содержит всё для сборки и запуска приложения:

- `Dockerfile` — многоэтапная сборка Spring Boot-образа (build → runtime JRE).
- `docker-compose.yml` — локальный запуск Spring Boot и PostgreSQL. Задача `media-init` готовит том фотографий из образа PostgreSQL. Конфигурация `docker-compose.minio.yml` подключает MinIO по выбору. [Настройки хранилища](../docs/MEDIA.md).
- `docker-compose.remote.yml` — запуск на ВМ из готового образа (без `build`).
- [Яндекс Облако](yandex/README.md) — доставка React и Spring Boot на ВМ через GitHub Actions с HTTPS.
- `k8s/` — манифесты Kubernetes (namespace, configmap, secret, postgres, app, kind-config).
- `scripts/` — вспомогательные скрипты (bash для Linux/macOS, PowerShell для Windows, remote для деплоя на ВМ).

---

## 0. Что нужно установить

| Инструмент | Для чего | Проверка |
|---|---|---|
| Docker (с Compose v2) | локальный запуск и сборка образа | `docker --version`, `docker compose version` |
| kubectl | работа с k8s | `kubectl version --client` |
| kind | локальный k8s-кластер | `kind version` |
| ssh/scp (для ВМ) | деплой на удалённую машину | `ssh -V` |

Скрипты есть в двух вариантах:
- **bash** (`deploy/scripts/*.sh`) — Linux/macOS;
- **PowerShell** (`deploy/scripts/windows/*.ps1`) — Windows (PowerShell 5.1+).

---

## 1. Локальный запуск через Docker Compose

Собирает образ и поднимает `app` + `db`.

**Windows (PowerShell):**

```powershell
.\deploy\scripts\windows\compose-up.ps1
```

**Linux/macOS (bash):**

```bash
bash deploy/scripts/compose-up.sh
```

**Вручную:**

```bash
# из корня проекта
docker compose -f deploy/docker-compose.yml up -d --build
```

Что происходит:
1. Собирается образ приложения из `deploy/Dockerfile`.
2. Поднимается PostgreSQL (том `pgdata` для данных).
3. Подготавливается каталог `/app/media/photos` в постоянном томе `media-files`. Для существующих установок MinIO запускайте скрипт из корня проекта, чтобы автоматически подключился прежний том.
4. Приложение ждёт готовности БД и инициализации хранилища, затем Liquibase создаёт схему и наполняет справочники.

Проверка:

```bash
curl http://localhost:8080/actuator/health
# {"status":"UP"}

curl http://localhost:8080/api/v1/categories
```

Адреса:
- API: `http://localhost:8080/api/v1`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Health: `http://localhost:8080/actuator/health`

Логи:

```bash
docker compose -f deploy/docker-compose.yml logs -f app
```

Остановка:

**Windows:**
```powershell
.\deploy\scripts\windows\compose-down.ps1              # данные БД сохраняются
.\deploy\scripts\windows\compose-down.ps1 -ResetVolume # полный сброс (удалит и данные БД)
```

**Linux/macOS:**
```bash
docker compose -f deploy/docker-compose.yml down          # данные БД сохраняются
docker compose -f deploy/docker-compose.yml down -v       # удалит БД и файлы из тома media-files
```

---

## 2. Локальный запуск в k8s (kind)

<details>
<summary>Доступно и на Windows — команды ниже.</summary>

**Windows (PowerShell):**
```powershell
.\deploy\scripts\windows\kind-up.ps1
.\deploy\scripts\windows\kind-down.ps1
```

**Linux/macOS (bash):**
```bash
bash deploy/scripts/kind-up.sh
bash deploy/scripts/kind-down.sh
```

</details>

---

## 3. Деплой на удалённую ВМ (SSH + Docker Compose)

Для продакшена/ВМ проще всего развернуть через Docker Compose на самой машине. Скрипт делает всё сам: собирает образ → передаёт его на ВМ → генерирует секреты → запускает контейнеры.

**Требования на ВМ:** Docker + Docker Compose v2, доступ по SSH (ключ).

**Windows (PowerShell):**
```powershell
.\deploy\scripts\remote\deploy-remote.ps1 -VmHost "deployer@203.0.113.10" -SshKey "$env:USERPROFILE\.ssh\id_rsa"
```

**Linux/macOS (bash):**
```bash
VM_HOST="deployer@203.0.113.10" SSH_KEY="$HOME/.ssh/id_rsa" bash deploy/scripts/remote/deploy-remote.sh
```

Параметры:
- `VmHost` / `VM_HOST` — `user@ip` (обязательный);
- `SshKey` / `SSH_KEY` — путь к SSH-ключу (пусто = ключ по умолчанию);
- `RemoteDir` / `REMOTE_DIR` — папка на ВМ (по умолчанию `zanatiymore`);
- `Image` / `IMAGE` — имя/тег образа;
- `AppPort` / `APP_PORT` — порт на ВМ (по умолчанию `8080`);
- `SkipBuild` / `SKIP_BUILD=1` — не пересобирать образ;
- `RecreateEnv` / `RECREATE_ENV=1` — пересоздать `.env` (сбросит пароль БД/JWT).

Скрипт сам генерирует `.env` (пароль БД + JWT-секрет) и кладёт его в `$RemoteDir/.env` на ВМ. При повторном запуске `.env` сохраняется (чтобы не сломать доступ к существующей БД).

После деплоя:
- API: `http://<ip>:8080/api/v1`
- Swagger: `http://<ip>:8080/swagger-ui.html`

> Не забудьте открыть порт `8080` в фаерволе ВМ (`ufw allow 8080/tcp`) или в Security Group облака.

---

## 4. Развёртывание на ВМ через k8s (kind)

Подходит как для локальной машины, так и для ВМ: kind поднимает одноузловой k8s-кластер, а NodePort-сервис пробрасывает приложение на хост.

### 2.1. Создать кластер, собрать образ и применить манифесты

```bash
bash deploy/scripts/kind-up.sh
```

Скрипт делает:
1. Создаёт кластер `zanatiymore` (конфиг `deploy/k8s/kind-config.yaml`, NodePort `30080→8080`, `30432→5432`).
2. Собирает Docker-образ `zanatiymore:1.0-SNAPSHOT`.
3. Загружает образ внутрь kind (`kind load docker-image`).
4. Применяет манифесты из `deploy/k8s/`.
5. Ждёт `rollout status`.

### 2.2. Тот же процесс вручную (по шагам)

```bash
# 1) кластер
kind create cluster --name zanatiymore --config deploy/k8s/kind-config.yaml

# 2) образ
docker build -t zanatiymore:1.0-SNAPSHOT -f deploy/Dockerfile .

# 3) загрузить образ в kind
kind load docker-image zanatiymore:1.0-SNAPSHOT --name zanatiymore

# 4) манифесты
kubectl apply -f deploy/k8s/namespace.yaml
kubectl apply -f deploy/k8s/configmap.yaml
kubectl apply -f deploy/k8s/secret.yaml
kubectl apply -f deploy/k8s/postgres.yaml
kubectl apply -f deploy/k8s/app.yaml

# 5) дождаться готовности
kubectl -n zanatiymore rollout status deployment/zanatiymore-app --timeout=240s
```

Проверка и адреса:

```bash
kubectl -n zanatiymore get pods
kubectl -n zanatiymore logs -f deployment/zanatiymore-app
curl http://localhost:8080/actuator/health
```

- API: `http://localhost:8080/api/v1`
- Swagger UI: `http://localhost:8080/swagger-ui.html`

> На удалённой ВМ, если `8080` закрыт фаерволом, откройте его (`ufw allow 8080/tcp` или соответствующий Security Group). Приложение слушает NodePort `30080`, который kind пробрасывает на хост-порт `8080`.

### 2.3. Удалить кластер

```bash
bash deploy/scripts/kind-down.sh
# или
kind delete cluster --name zanatiymore
```

---

## 3. Конфигурация (переменные окружения)

Приложение читает переменные окружения (см. `src/main/resources/application.yml`):

| Переменная | Назначение | Значение по умолчанию |
|---|---|---|
| `DB_URL` | JDBC-адрес PostgreSQL | `jdbc:postgresql://localhost:5432/zanatiymore` |
| `DB_USER` | Пользователь БД | `zanatiymore` |
| `DB_PASSWORD` | Пароль БД | `zanatiymore` |
| `JWT_SECRET` | Ключ подписи JWT (>= 32 байт) | dev-значение |
| `CORS_ORIGINS` | Разрешённые origin через запятую | `http://localhost:5173` |
| `PORT` | Порт приложения | `8080` |

Для **production** обязательно замените:
- `DB_PASSWORD` и `JWT_SECRET` в `deploy/k8s/secret.yaml` (или в env при compose);
- `JWT_SECRET` должен быть случайным и длинным (минимум 32 байта для HS256).

---

## 4. Схема деплоя (компоненты)

### Docker Compose

```
┌───────────────┐   depends_on(healthy)   ┌──────────────┐
│  app :8080     │ ──────────────────────▶ │ db :5432      │
│  (Spring Boot) │  jdbc:postgresql://db   │ (PostgreSQL) │
└───────┬───────┘                          └──────┬───────┘
        │ host:8080                              │ host:5432
        ▼                                        ▼
     volumes: pgdata
```

### Kubernetes (kind)

```
Namespace: zanatiymore
┌──────────────────────────────────────────────────────────────┐
│ Deployment zanatiymore-app ──▶ Service zanatiymore (NodePort) │
│                                   nodePort 30080 → host 8080  │
│ StatefulSet postgres ──▶ Service db (headless, :5432)         │
│                                   PVC pgdata (1Gi)            │
│ ConfigMap zanatiymore-config / Secret zanatiymore-secret      │
└──────────────────────────────────────────────────────────────┘
```

---

## 7. Быстрый старт после запуска (проверка API)

```bash
# 1) Список категорий (публичный)
curl http://localhost:8080/api/v1/categories

# 2) Регистрация организатора
curl -X POST http://localhost:8080/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"owner@example.ru","password":"secret123","role":"ORGANIZER","firstName":"Анна"}'

# 3) Вход → получаем accessToken
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"owner@example.ru","password":"secret123"}'
```

Swagger UI доступен по адресу `http://localhost:8080/swagger-ui.html` — там же можно посмотреть все эндпоинты и выполнить запросы с `Authorization: Bearer <token>`.
