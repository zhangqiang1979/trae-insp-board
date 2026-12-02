import type { Ticket } from '../types'

/** 格式化为 yyyy-MM-dd（本地时区） */
export function toDateInput(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function todayStr(): string {
  return toDateInput(new Date())
}

/** 未闭环且截止日早于今天 */
export function isOverdue(ticket: Ticket): boolean {
  return ticket.status !== '已闭环' && !!ticket.dueDate && ticket.dueDate < todayStr()
}

/** 本周一 00:00（本地时区） */
export function startOfWeek(date = new Date()): Date {
  const d = new Date(date)
  const offset = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - offset)
  d.setHours(0, 0, 0, 0)
  return d
}

export function isClosedThisWeek(ticket: Ticket): boolean {
  if (ticket.status !== '已闭环' || !ticket.closedAt) return false
  return ticket.closedAt >= startOfWeek().getTime()
}

/** 距离截止日还有几天，负数表示已逾期 */
export function daysUntil(dueDate: string): number | null {
  if (!dueDate) return null
  const due = new Date(`${dueDate}T00:00:00`)
  if (Number.isNaN(due.getTime())) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((due.getTime() - today.getTime()) / 86_400_000)
}
