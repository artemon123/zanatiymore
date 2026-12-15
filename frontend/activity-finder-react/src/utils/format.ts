// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import type { ActivityListItem, PriceDto } from '../api/types'

export function formatPrice(price: PriceDto): string {
  if (price.free) return 'Бесплатно'
  if (price.from == null) return ''
  const num = new Intl.NumberFormat('ru-RU').format(price.from)
  return `от ${num} ₽`
}

export function formatAge(activity: ActivityListItem): string {
  if (activity.age.adultOnly) return '18+'
  if (activity.age.minAge != null) return `от ${activity.age.minAge} лет`
  return 'Любой возраст'
}

export function formatDistance(km: number | null): string | null {
  if (km == null) return null
  if (km < 1) return `${Math.round(km * 1000)} м`
  return `${km.toFixed(1).replace('.', ',')} км`
}

export function formatSeats(n: number): string {
  if (n <= 0) return 'Нет мест'
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return `${n} место`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${n} места`
  return `${n} мест`
}

export function categoryIcon(activity: ActivityListItem): string {
  const cat = activity.taxonomies.find((t) => t.type === 'CATEGORY' && t.icon)
  return cat?.icon ?? '✦'
}

export function categoryColor(color: string | null): string {
  return color ?? '#397e65'
}

export function activityType(activity: ActivityListItem): string {
  return activity.type ?? activity.primaryCategory ?? 'Занятие'
}

/** Превращает строку "HH:mm" в минуты от полуночи. */
export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((x) => parseInt(x, 10) || 0)
  return h * 60 + m
}

/** Позиция события в процентах внутри временной шкалы (08:00–22:00). */
export function timelineTop(startTime: string): number {
  const start = 8 * 60
  const end = 22 * 60
  const p = ((toMinutes(startTime) - start) / (end - start)) * 100
  return Math.max(0, Math.min(100, p))
}

export function timelineHeight(startTime: string, endTime: string): number {
  const start = 8 * 60
  const end = 22 * 60
  const h = ((toMinutes(endTime) - toMinutes(startTime)) / (end - start)) * 100
  return Math.max(6, Math.min(100, h))
}
