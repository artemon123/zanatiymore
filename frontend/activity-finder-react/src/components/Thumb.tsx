// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import type { CSSProperties } from 'react'
import type { ActivityListItem } from '../api/types'
import { categoryColor, categoryIcon } from '../utils/format'

/** Обложка занятия. Фото в API пока нет, поэтому рисуем цветную обложку по категории. */
export default function Thumb({ activity, className = '' }: { activity: ActivityListItem; className?: string }) {
  const color = categoryColor(activity.color)
  return (
    <div className={`thumb ${className}`} style={{ '--c': color } as CSSProperties}>
      <span className="thumb-icon">{categoryIcon(activity)}</span>
    </div>
  )
}
