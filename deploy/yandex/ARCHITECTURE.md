<!-- Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE. -->
# Море занятий на одной ВМ

Маршруты /editor, /admin, /profile и /support ведут на index.html через Caddy. Путь /sea-media/day.js обслуживает Spring. Новые внешние подключения сервера — HTTPS к геокодеру и SMTP с TLS к почтовому серверу. Ключи и пароли задаются в окружении backend.

Схемы показывают конфигурацию [скриптов развёртывания](README.md) в режиме публичного IP. Фактическое состояние кластера проверяет команда `deploy-kind.ps1 -Action status`.

## Путь запроса

```mermaid
flowchart TB
  browser["Браузер · React"] <-->|"Подложка карты"| maps["Яндекс Карты"]
  browser -->|"HTTPS · 443"| t
  ca["Let's Encrypt"] <-->|"ACME · проверка HTTP-01 на 80"| t
  subgraph vm["Яндекс Облако · ВМ 153.51.168.78"]
    subgraph k["Docker · одноузловой Kubernetes через kind"]
      rules["Ingress · правила путей"] -.->|конфигурация| t["Traefik · TLS и маршрутизация"]
      t -->|"/ и /editor"| web["frontend · Caddy · 80"]
      t -->|"/api, /spb/zanyatiya, /sea-media, /sitemap.xml"| api["app · Spring Boot · 8080"]
      api -->|JDBC| pg[("db · PostgreSQL 16 · 5432")]
    end
    pg --> db[("Данные PostgreSQL")]
    api --> photos[("Фотографии")]
    t --> keys[("Ключи ACME")]
  end
```

Traefik получает трафик через порты ВМ 80 и 443 и порты узла 30080 и 30443. TLS завершается в Traefik. Запросы к внутренним HTTP-сервисам остаются в кластере. Правила описаны в [ingress.yaml](kind/ingress.yaml).

При открытии карты браузер получает интерфейс от Caddy, карту от Яндекса, а список занятий по пути `/api/v1/map` от Spring Boot. Подложка и данные о занятиях приходят из разных источников.

## Путь обновления

```mermaid
flowchart TB
  pc["PowerShell · рабочая папка"] --> build["Тесты и сборка · Gradle и npm"]
  git["GitHub Actions · master при включённом автодеплое"] --> build
  build --> bundle["Архив · JAR, dist, манифесты и скрипты"]
  bundle -->|SSH| run["ВМ · run.sh"]
  run --> cluster["kind · кластер и namespace"]
  cluster --> db["Secret и постоянный том · PostgreSQL"]
  db --> images["Docker · сборка образа API и загрузка в kind"]
  images --> backend["Spring Boot · Liquibase и проверка готовности"]
  backend --> frontend["Docker · сборка и запуск React с Caddy в kind"]
  frontend --> ingress["Traefik · Ingress и сертификат"]
  ingress --> checks["Проверка TLS, перенаправления, сайта и API"]
```

Полная установка проходит последовательно. Для обновления одного компонента предусмотрены отдельные режимы. Кластер, база и файлы зависят от одной ВМ. Постоянные каталоги переживают замену подов, но при потере диска для восстановления потребуются внешние резервные копии. При обновлении единственной реплики возможен перерыв в работе.
