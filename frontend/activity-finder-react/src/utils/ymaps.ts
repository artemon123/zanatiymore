// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
/* eslint-disable @typescript-eslint/no-explicit-any */

// Минимальная типизация: Яндекс Карты 2.1 не поставляют официальные TS-типы.
export type YMaps = any
export type YMap = any

declare global {
  interface Window {
    ymaps?: YMaps
  }
}

/**
 * Ключ берётся из переменной VITE_YANDEX_MAPS_API_KEY:
 *  - из окружения при запуске (PowerShell: $env:VITE_YANDEX_MAPS_API_KEY="...") или
 *  - из файла frontend/activity-finder-react/.env.local (см. .env.example).
 * Vite подставляет значение на этапе dev/build.
 */
export const YANDEX_MAPS_API_KEY: string = (import.meta.env.VITE_YANDEX_MAPS_API_KEY ?? '').trim()

let loading: Promise<YMaps> | null = null

export function loadYandexMaps(): Promise<YMaps> {
  if (window.ymaps?.Map) return Promise.resolve(window.ymaps)
  if (loading) return loading
  loading = new Promise<YMaps>((resolve, reject) => {
    const params = new URLSearchParams({ lang: 'ru_RU' })
    if (YANDEX_MAPS_API_KEY) params.set('apikey', YANDEX_MAPS_API_KEY)
    const script = document.createElement('script')
    script.src = `https://api-maps.yandex.ru/2.1/?${params.toString()}`
    script.async = true
    const timeout = window.setTimeout(() => fail('Яндекс Карты не ответили за 20 секунд'), 20_000)
    function fail(message: string) {
      window.clearTimeout(timeout)
      loading = null
      script.remove()
      reject(new Error(message))
    }
    script.onload = () => {
      const ym = window.ymaps
      if (!ym?.ready) {
        fail('Яндекс Карты не инициализировались')
        return
      }
      ym.ready(() => {
        window.clearTimeout(timeout)
        resolve(ym)
      }, () => fail('Яндекс Карты не инициализировались'))
    }
    script.onerror = () => fail('Не удалось загрузить Яндекс Карты')

    document.head.appendChild(script)
  })
  return loading
}
