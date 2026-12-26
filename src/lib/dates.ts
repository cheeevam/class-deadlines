import type { Deadline } from '../types'

export type GroupKey = 'overdue' | 'todayTomorrow' | 'thisWeek' | 'later' | 'past'

export const GROUP_ORDER: GroupKey[] = ['overdue', 'todayTomorrow', 'thisWeek', 'later', 'past']

export const GROUP_LABELS: Record<GroupKey, string> = {
  overdue: 'Overdue',
  todayTomorrow: 'Today & Tomorrow',
  thisWeek: 'This Week',
  later: 'Later',
  past: 'Past',
}

const DAY = 24 * 60 * 60 * 1000

export function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

/** Whole calendar days from today to the due date (negative = in the past). */
export function dayDiff(due: Date, now: Date): number {
  return Math.round((startOfDay(due).getTime() - startOfDay(now).getTime()) / DAY)
}

/** End of the current week, treating Sunday as the last day. */
export function endOfWeek(now: Date): Date {
  const start = startOfDay(now)
  const dow = start.getDay() // 0 = Sunday
  const daysUntilSunday = (7 - dow) % 7
  const end = addDays(start, daysUntilSunday + 1) // exclusive boundary: Monday 00:00
  return end
}

export function groupFor(deadline: Deadline, now: Date): GroupKey {
  const due = new Date(deadline.due_at)
  const diff = dayDiff(due, now)
  if (due.getTime() < now.getTime()) {
    // Past-due items from earlier days go to "Past"; ones due earlier today stay "Overdue".
    return diff < 0 ? 'past' : 'overdue'
  }
  if (diff <= 1) return 'todayTomorrow'
  if (due.getTime() < endOfWeek(now).getTime()) return 'thisWeek'
  return 'later'
}

export interface Countdown {
  label: string
  tone: 'overdue' | 'today' | 'soon' | 'later' | 'past'
}

export function countdown(deadline: Deadline, now: Date): Countdown {
  const due = new Date(deadline.due_at)
  const diff = dayDiff(due, now)
  if (due.getTime() < now.getTime()) {
    if (diff === 0) return { label: 'Overdue today', tone: 'overdue' }
    const days = Math.abs(diff)
    return { label: days === 1 ? '1d overdue' : days + 'd overdue', tone: 'past' }
  }
  if (diff === 0) return { label: 'Due today', tone: 'today' }
  if (diff === 1) return { label: 'Tomorrow', tone: 'soon' }
  if (diff < 7) return { label: 'In ' + diff + ' days', tone: 'soon' }
  if (diff < 14) return { label: 'In ' + diff + ' days', tone: 'later' }
  const weeks = Math.round(diff / 7)
  return { label: 'In ' + diff + ' days (~' + weeks + 'w)', tone: 'later' }
}

export function formatDue(iso: string): string {
  const d = new Date(iso)
  const date = d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  const year = d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''
  return date + year + ' · ' + time
}

/** yyyy-mm-dd in local time, for <input type="date">. */
export function toDateInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}

/** HH:MM in local time, for <input type="time">. */
export function toTimeInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return pad(d.getHours()) + ':' + pad(d.getMinutes())
}

/** Combine local date + optional time (defaults to 23:59) into an ISO string. */
export function combineDateTime(date: string, time: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = (time || '23:59').split(':').map(Number)
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0).toISOString()
}
