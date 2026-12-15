# Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY dist /srv
RUN chmod -R a+rX /srv && chmod 644 /etc/caddy/Caddyfile
