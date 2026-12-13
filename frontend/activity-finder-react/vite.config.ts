// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const mapsKey = env.VITE_YANDEX_MAPS_API_KEY?.trim()
  if (/^(github_pat_|gh[pousr]_)/i.test(mapsKey ?? '')) {
    throw new Error('Refusing to publish a GitHub token as a Yandex Maps key.')
  }
  if (!mapsKey) {
    console.warn('Yandex Maps key missing. Set VITE_YANDEX_MAPS_API_KEY in .env.local before building.')
  }
  const target =
    process.env.VITE_API_PROXY_TARGET || env.VITE_API_PROXY_TARGET || 'http://localhost:8080'
  const proxy = {
    '/api': {
      target,
      changeOrigin: true,
    },
  }
  return {
    plugins: [react()],
    server: { proxy },
    preview: { proxy },
  }
})
