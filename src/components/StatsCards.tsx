import type { Ticket } from '../types'
import { isClosedThisWeek, isOverdue } from '../lib/date'
import { IconAlert, IconCheck, IconTicket } from './icons'

interface Props {
  tickets: Ticket[]
}

export default function StatsCards({ tickets }: Props) {
  const total = tickets.length
  const overdue = tickets.filter(isOverdue).length
  const closedThisWeek = tickets.filter(isClosedThisWeek).length
  const open = tickets.filter((t) => t.status !== '已闭环').length

  const cards = [
    {
      label: '工单总数',
      value: total,
      hint: `未闭环 ${open} 条`,
      icon: <IconTicket className="h-5 w-5" />,
      accent: 'from-indigo-500 to-violet-500',
      valueClass: 'text-slate-900 dark:text-white',
    },
    {
      label: '逾期工单',
      value: overdue,
      hint: overdue > 0 ? '需要优先跟进' : '当前无逾期',
      icon: <IconAlert className="h-5 w-5" />,
      accent: 'from-rose-500 to-orange-400',
      valueClass: overdue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white',
    },
    {
      label: '本周闭环',
      value: closedThisWeek,
      hint: '周一 00:00 至今',
      icon: <IconCheck className="h-5 w-5" />,
      accent: 'from-emerald-500 to-teal-400',
      valueClass: 'text-emerald-600 dark:text-emerald-400',
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {cards.map((card) => (
        <div key={card.label} className="card relative overflow-hidden p-5">
          <div
            className={`absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br ${card.accent} opacity-10`}
          />
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{card.label}</p>
              <p className={`mt-2 text-3xl font-semibold tabular-nums ${card.valueClass}`}>
                {card.value}
              </p>
            </div>
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${card.accent} text-white shadow-sm`}
            >
              {card.icon}
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">{card.hint}</p>
        </div>
      ))}
    </div>
  )
}
