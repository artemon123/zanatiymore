// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
import type { ActivityListItem, ScheduleSlot } from '../api/types'
import { toMinutes } from './format'

export type SlotState = 'past' | 'ongoing' | 'next' | 'later'

export interface TodaySlot {
  start: number
  end: number
  startLabel: string
  endLabel: string
  state: SlotState
}

/** 0 = понедельник … 6 = воскресенье (как на бэкенде). */
export function weekdayIndex(d: Date): number {
  return (d.getDay() + 6) % 7
}

function isoDate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function isToday(slot: ScheduleSlot, now: Date): boolean {
  if (slot.type === 'ONE_TIME') return slot.date === isoDate(now)
  return slot.weekday === weekdayIndex(now)
}

export function minutesToLabel(min: number): string {
  const h = Math.floor(min / 60) % 24
  const m = min % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Слоты на сегодня с вычисленным состоянием относительно текущего времени. */
export function todaySlots(activity: ActivityListItem, now: Date): TodaySlot[] {
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const seen = new Set<string>()
  const slots = activity.schedule
    .filter((s) => isToday(s, now))
    .map((s) => {
      const start = toMinutes(s.startTime)
      const end = s.endTime ? toMinutes(s.endTime) : start + 60
      return { start, end: end > start ? end : start + 60 }
    })
    .filter((s) => {
      const key = `${s.start}-${s.end}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => a.start - b.start)

  let nextAssigned = false
  return slots.map((s) => {
    let state: SlotState
    if (s.end <= nowMin) state = 'past'
    else if (s.start <= nowMin) state = 'ongoing'
    else if (!nextAssigned) {
      state = 'next'
      nextAssigned = true
    } else state = 'later'
    return { ...s, startLabel: minutesToLabel(s.start), endLabel: minutesToLabel(s.end), state }
  })
}

/** Отбирает окно из нескольких слотов вокруг текущего момента, чтобы шкала не была слишком длинной. */
export function visibleWindow(slots: TodaySlot[], max = 4): TodaySlot[] {
  const firstActive = slots.findIndex((s) => s.state !== 'past')
  if (firstActive === -1) return slots.slice(-Math.min(max, 2))
  const from = Math.max(0, firstActive - (slots[firstActive].state === 'ongoing' ? 0 : 1))
  return slots.slice(from, from + max)
}

export function formatIn(minutes: number): string {
  if (minutes < 60) return `${minutes} мин`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h} ч ${m} мин` : `${h} ч`
}
