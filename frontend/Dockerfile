# ============================================================
# Zanatiymore frontend — многоэтапная сборка (Vite -> nginx)
# Контекст сборки: папка frontend/
# ============================================================

# ---------- Этап 1: сборка статики ----------
FROM node:20-alpine AS build
WORKDIR /app

# Сначала только зависимости — для кэширования слоя
COPY package.json package-lock.json ./
RUN npm ci

# Исходники
COPY . .

# Ключ Яндекс.Карт запекается в бандл на этапе сборки
ARG VITE_YANDEX_MAPS_API_KEY
ENV VITE_YANDEX_MAPS_API_KEY=$VITE_YANDEX_MAPS_API_KEY

# Сборка продакшен-бандла в /app/dist
RUN npm run build

# ---------- Этап 2: nginx ----------
FROM nginx:1.27-alpine

# Шаблон конфига и entrypoint (подстановка BACKEND_URL через envsubst)
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY entrypoint.sh /docker-entrypoint.d/40-envsubst.sh
RUN chmod +x /docker-entrypoint.d/40-envsubst.sh

# Статика
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

# nginx:1.27-alpine официальный entrypoint сам выполнит /docker-entrypoint.d/*.sh
