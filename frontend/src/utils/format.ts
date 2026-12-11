import type { ActivityListItem, PriceDto } from '../api/types'

export function formatPrice(price: PriceDto): string {
  if (price.free) return 'Бесплатно'
  if (price.from == null) return ''
  const num = new Intl.NumberFormat('ru-RU').format(price.from)
  return `от ${num} ₽`
}

export function formatAge(activity: ActivityListItem): string {
  if (activity.age.adultOnly) return '18+'
  if (activity.age.minAge) return `от ${activity.age.minAge} лет`
  return 'Любой возраст'
}

export function formatDistance(km: number | null): string | null {
  if (km == null) return null
  if (km < 1) return `${Math.round(km * 1000)} м`
  return `${km.toFixed(1).replace('.', ',')} км`
}

export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const rad = Math.PI / 180
  const dLat = (bLat - aLat) * rad
  const dLng = (bLng - aLng) * rad
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export function categoryIcon(activity: ActivityListItem): string {
  const cat = activity.taxonomies.find((t) => t.type === 'CATEGORY' && t.icon)
  return cat?.icon ?? '✦'
}

export function categoryColor(color: string | null): string {
  return color ?? '#397e65'
}

export function displayName(activity: ActivityListItem): string {
  return activity.title
}
