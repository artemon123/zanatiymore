/// <reference types="vite/client" />
// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.

interface ImportMetaEnv {
  readonly VITE_API_PROXY_TARGET?: string
  readonly VITE_YANDEX_MAPS_API_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
