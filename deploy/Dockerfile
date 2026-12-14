# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
# ============================================================
# Zanatiymore — многоэтапная сборка Docker-образа
# Контекст сборки: корень проекта (там лежат src/, gradle/, build.gradle)
# ============================================================

# ---------- Этап 1: сборка jar ----------
FROM eclipse-temurin:17-jdk AS build
WORKDIR /workspace

# Копируем Gradle Wrapper (зафиксированная версия 8.14.3)
COPY gradlew ./
COPY gradle/wrapper ./gradle/wrapper
COPY build.gradle settings.gradle LICENSE ./

# Копируем исходники и запускаем сборку bootJar
COPY src ./src
RUN --mount=type=cache,target=/root/.gradle chmod +x gradlew && ./gradlew bootJar --no-daemon

# ---------- Этап 2: рантайм ----------
FROM eclipse-temurin:17-jre
WORKDIR /app

# curl нужен для Docker healthcheck (в eclipse-temurin:17-jre нет ни curl, ни wget)
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

# В build/libs теперь только один jar (plain-jar отключён в build.gradle)
COPY --from=build /workspace/build/libs/*.jar app.jar

EXPOSE 8080

# Запуск без root-прав
RUN useradd --system --uid 10001 appuser && mkdir /app/media && chown appuser /app/media
ENV MEDIA_DIRECTORY=/app/media
USER appuser

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
