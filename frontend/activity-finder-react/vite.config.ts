// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const githubToken = /^\s*(github_pat_|gh[pousr]_)/i
  if (githubToken.test(process.env.VITE_YANDEX_MAPS_API_KEY ?? '')) {
    delete process.env.VITE_YANDEX_MAPS_API_KEY
    console.warn('Ignoring GitHub token in Maps environment variable.')
  }
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const mapsKey = env.VITE_YANDEX_MAPS_API_KEY?.trim()
  if (githubToken.test(mapsKey ?? '')) {
    // Override the value before Vite loads its public environment for the client.
    process.env.VITE_YANDEX_MAPS_API_KEY = ''
    console.warn('Ignoring GitHub token in Maps configuration. Remove it from the local env file.')
  } else if (!mapsKey) {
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
