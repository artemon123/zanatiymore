# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
FROM eclipse-temurin:17-jre
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir /app/media && chown 10001:10001 /app/media
COPY --chown=10001:10001 app.jar .
ENV MEDIA_DIRECTORY=/app/media
USER 10001:10001
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
