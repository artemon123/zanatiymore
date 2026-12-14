# Локальный запуск Zanatiymore

## Проверка «Моря занятий»

После обычного запуска откройте `/` и `/editor`. Для интерактивной карты нужен публичный ключ Яндекс Карт. Без него работает условная схема. Шесть демонстрационных карточек можно отключить настройкой сервера `APP_CARDS_DEMO=false`.

Для точного повтора [QA](more-zanyatiy-start-kit/QA.md) при работающем локальном PostgreSQL запустите из корня отдельный сервер с тестовой базой и без иных опубликованных карточек

```powershell
java -jar build/libs/zanatiymore-1.0-SNAPSHOT.jar --server.port=18139 --app.cards.fixtures=more-zanyatiy-start-kit/fixtures.json
```

В другом окне PowerShell запустите клиент

```powershell
$env:BACKEND_URL='http://127.0.0.1:18139'
.\run-frontend.ps1
```

При загрузке файла время поиска и HTML-страниц фиксируется на 15 декабря 2026 года, 18:30 МСК. Точка «Центр Петербурга» воспроизводит исходные расстояния. Для S01 выберите волейбол, мастер-классы, ближайший час и 2 км. Ожидаются C01 и V01. Координаты синтетические. Для обычной работы запускайте сервер без параметра fixtures. Режим не меняет часы системы и не удаляет пользовательские записи.

## Windows

Нужны запущенный Docker Desktop с Compose v2, Node.js и npm. В PowerShell из корня проекта выполните

```powershell
.\run-all.ps1
```

1. При наличии локального образа приложения и Java скрипт выполняет `.\gradlew.bat --offline localBootJar`. Compose подключает полученный `build/local/app.jar` к контейнеру только для чтения через [дополнительную конфигурацию](deploy/docker-compose.local-jar.yml). Образ в этом режиме содержит прежнюю версию приложения, поэтому для запуска актуального кода используйте PowerShell-скрипты. Для обновления самого образа выполните `docker compose -f deploy/docker-compose.yml build app`.
2. При отсутствии образа, Java или успешной локальной сборки скрипт запускает полную сборку Docker. При ошибке сборки работающие контейнеры сохраняются.
3. Удаляет запущенные и остановленные контейнеры сервисов `app` и `db` из [Compose](deploy/docker-compose.yml). Именованный том `pgdata` остаётся. Во время перезапуска API временно недоступен.
4. Запускает PostgreSQL и Spring Boot и ждёт успешного ответа `/actuator/health`.
5. Собирает React и запускает Vite Preview на http://127.0.0.1:8081 в текущем окне. Перед повторным запуском остановите предыдущий Vite через Ctrl+C. Сам Vite работает вне Docker.

Команда `.\run-backend.ps1` без параметров оставляет Compose стандартное поведение обновления контейнеров. Для принудительной замены используйте `.\run-backend.ps1 -ReplaceContainers`.

Скрипт `run-frontend.sh` ссылается на отсутствующий `frontend/docker-compose.yml`. До исправления для Linux/macOS используйте `bash run-backend.sh` и запускайте `npm ci`, затем `npm run dev` в `frontend/activity-finder-react`. Этот вариант не проверялся.

## Если Docker не может скачать Gradle

Для локального запуска без загрузки Gradle внутри Docker нужны JDK 17, уже загруженный Gradle Wrapper 8.14.3 с зависимостями, локальные образы приложения и PostgreSQL. Первый запуск на чистой машине может потребовать сети. Если кэш Gradle пуст, при доступной сети выполните `.\gradlew.bat localBootJar`. Флаг `--offline` при следующих запусках относится к разрешению зависимостей Gradle. Сам Wrapper при отсутствии дистрибутива может обратиться в сеть.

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

Укажите ключ JavaScript API Яндекс Карт в том же окне PowerShell, из которого запускаете приложение.

```powershell
$env:VITE_YANDEX_MAPS_API_KEY = "ваш-ключ-Яндекс-Карт"
.\run-all.ps1
```

Если сервер уже запущен, достаточно остановить предыдущий Vite через Ctrl+C и выполнить `.\run-frontend.ps1`. Значение читается при запуске. Строка `Yandex Maps: key loaded from process environment.` подтверждает передачу в сборку. Проверка ключа Яндексом происходит при загрузке карты. Предупреждение об отсутствующем или отклонённом значении остаётся в консоли запуска. Интерфейс показывает ошибку при сбое загрузки или инициализации карты, включая ожидание дольше 20 секунд. Успешная инициализация сама по себе не подтверждает действительность ключа.

Приоритет источников — параметр `-YandexMapsApiKey`, затем переменная PowerShell, затем `frontend/activity-finder-react/.env.local`. Скрипты восстанавливают окружение при завершении. Токены GitHub отбрасываются перед сборкой. Ключ карты виден в браузере, используйте только публичный ключ JavaScript API.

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
cd frontend/activity-finder-react
npm ci
npm run dev
```

В Windows Vite Preview доступен на `http://127.0.0.1:8081` и проксирует `/api` на сервер.

## Переменные окружения (необязательно)

| Переменная | Назначение | По умолчанию |
|---|---|---|
| `APP_PORT` | порт бэкенда на хосте | `8080` |
| `FRONTEND_PORT` | порт фронтенда на хосте | `8081` |
| `BACKEND_URL` | куда Vite проксирует `/api` в Windows | `http://127.0.0.1:$APP_PORT` |

Пример с нестандартным портом бэкенда (PowerShell):

```powershell
$env:APP_PORT = "9090"

.\run-all.ps1
```

```bash
# bash
APP_PORT=9090 bash run-backend.sh
cd frontend/activity-finder-react
VITE_API_PROXY_TARGET=http://localhost:9090 npm run dev
```

## Остановка

```powershell
docker compose -f deploy/docker-compose.yml down
# В Windows остановите Vite сочетанием Ctrl+C
```

Полный сброс (включая данные БД):

```powershell
docker compose -f deploy/docker-compose.yml down -v
# В Windows остановите Vite сочетанием Ctrl+C
```

## Логи

```powershell
docker compose -f deploy/docker-compose.yml logs -f app
# В Windows сообщения фронтенда выводятся в окне Vite
```

## Быстрая проверка API

```powershell
Invoke-RestMethod http://127.0.0.1:8080/actuator/health
Invoke-RestMethod http://127.0.0.1:8080/api/v1/categories
(Invoke-RestMethod 'http://127.0.0.1:8081/api/v1/activities?size=1').total
```

Последняя команда проверяет прокси при работающем Vite Preview.
