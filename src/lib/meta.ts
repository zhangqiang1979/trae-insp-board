import type { Factory, TicketStatus, TicketType } from '../types'

export const FACTORY_BADGE: Record<Factory, string> = {
  天津厂:
    'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/30',
  清河厂:
    'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30',
  盐城厂:
    'bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/30',
}

export const TYPE_BADGE: Record<TicketType, string> = {
  '5S': 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30',
  设备: 'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/30',
  安全: 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30',
  质量: 'bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-500/30',
}

export const STATUS_DOT: Record<TicketStatus, string> = {
  待处理: 'bg-amber-500',
  处理中: 'bg-sky-500',
  已闭环: 'bg-emerald-500',
}

export const STATUS_BAR_FILL: Record<TicketStatus, string> = {
  待处理: '#f59e0b',
  处理中: '#0ea5e9',
  已闭环: '#10b981',
}

export const TYPE_HEX: Record<TicketType, string> = {
  '5S': '#f59e0b',
  设备: '#3b82f6',
  安全: '#f43f5e',
  质量: '#6366f1',
}
