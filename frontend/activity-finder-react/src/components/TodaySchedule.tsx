// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import type { ActivityListItem } from '../api/types'
import { formatIn, minutesToLabel, todaySlots, visibleWindow } from '../utils/schedule'

const PX_PER_HOUR = 42

export default function TodaySchedule({ activity, now }: { activity: ActivityListItem; now: Date }) {
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const slots = visibleWindow(todaySlots(activity, now), 3)

  if (!slots.length) {
    return (
      <div className="today-empty">
        <span>Сегодня занятий нет</span>
        {activity.times.length > 0 && (
          <div className="today-empty-times">
            Ближайшие: {activity.times.slice(0, 4).map((t) => <b key={t}>{t}</b>)}
          </div>
        )}
      </div>
    )
  }

  const minStart = Math.min(...slots.map((s) => s.start))
  const maxEnd = Math.max(...slots.map((s) => s.end))
  // Включаем «сейчас» в шкалу, если оно недалеко от занятий
  const nowNear = nowMin >= minStart - 120 && nowMin <= maxEnd + 120
  const fromHour = Math.floor(Math.min(minStart, nowNear ? nowMin : minStart) / 60)
  const toHour = Math.ceil(Math.max(maxEnd, nowNear ? nowMin : maxEnd) / 60)
  const hours = Array.from({ length: toHour - fromHour + 1 }, (_, i) => fromHour + i)
  const rangeStart = fromHour * 60
  const height = (toHour - fromHour) * PX_PER_HOUR
  const y = (min: number) => ((min - rangeStart) / 60) * PX_PER_HOUR
  const nowY = Math.max(0, Math.min(height, y(nowMin)))

  return (
    <div className="today">
      <div className="today-scale" style={{ height }}>
        <div className="ruler" />
        <div className="hour-labels">
          {hours.map((h) => (
            <span key={h} style={{ top: y(h * 60) }}>{minutesToLabel(h * 60)}</span>
          ))}
        </div>
        <div className="axis">
          <div className="axis-past" style={{ height: nowY }} />
          <div className="axis-future" style={{ top: nowY }} />
          {slots.map((s) => (
            <i key={`d${s.start}`} className={`axis-dot ${s.state}`} style={{ top: y(s.start) }} />
          ))}
          {nowNear && <i className="axis-dot now" style={{ top: nowY }} />}
        </div>
        <div className="bubbles">
          {slots.map((s) => (
            <div key={`b${s.start}`} className={`bubble ${s.state}`} style={{ top: y(s.start) }}>
              {s.state === 'ongoing' && <>Идёт занятие <small>(до {s.endLabel})</small></>}
              {s.state === 'next' && <>Начало через {formatIn(s.start - nowMin)}</>}
              {s.state === 'later' && <>Занятие {s.startLabel}–{s.endLabel}</>}
              {s.state === 'past' && <>Прошло {s.startLabel}–{s.endLabel}</>}
            </div>
          ))}
        </div>
      </div>
      <div className="now-label">Сейчас {minutesToLabel(nowMin)}</div>
    </div>
  )
}
