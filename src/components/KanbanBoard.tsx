import { useState } from 'react'
import { STATUSES } from '../types'
import type { Ticket, TicketStatus } from '../types'
import { daysUntil, isOverdue } from '../lib/date'
import { FACTORY_BADGE, STATUS_DOT, TYPE_BADGE } from '../lib/meta'
import { IconTrash } from './icons'

interface Props {
  tickets: Ticket[]
  onMove: (id: string, status: TicketStatus) => void
  onEdit: (ticket: Ticket) => void
  onDelete: (ticket: Ticket) => void
}

const COLUMN_ACCENT: Record<TicketStatus, string> = {
  待处理: 'from-amber-400/70 to-amber-500/10',
  处理中: 'from-sky-400/70 to-sky-500/10',
  已闭环: 'from-emerald-400/70 to-emerald-500/10',
}

export default function KanbanBoard({ tickets, onMove, onEdit, onDelete }: Props) {
  const [dragOver, setDragOver] = useState<TicketStatus | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {STATUSES.map((status) => {
        const columnTickets = tickets
          .filter((t) => t.status === status)
          .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))

        return (
          <section
            key={status}
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(status)
            }}
            onDragLeave={(e) => {
              if (e.currentTarget.contains(e.relatedTarget as Node | null)) return
              setDragOver((prev) => (prev === status ? null : prev))
            }}
            onDrop={(e) => {
              e.preventDefault()
              const id = e.dataTransfer.getData('text/plain')
              setDragOver(null)
              setDraggingId(null)
              if (id) onMove(id, status)
            }}
            className={`flex flex-col rounded-2xl border p-3 transition ${
              dragOver === status
                ? 'border-indigo-400 bg-indigo-50/60 dark:border-indigo-500/60 dark:bg-indigo-500/5'
                : 'border-slate-200/70 bg-slate-100/60 dark:border-slate-800 dark:bg-slate-900/40'
            }`}
          >
            <header className="mb-3 flex items-center gap-2 px-1">
              <span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[status]}`} />
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{status}</h2>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium tabular-nums text-slate-500 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700">
                {columnTickets.length}
              </span>
            </header>

            <div
              className={`flex-1 space-y-2.5 rounded-xl bg-gradient-to-b ${COLUMN_ACCENT[status]} p-0.5`}
            >
              {columnTickets.length === 0 ? (
                <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/50 text-xs text-slate-400 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-500">
                  拖拽工单到此处
                </div>
              ) : (
                columnTickets.map((ticket) => (
                  <article
                    key={ticket.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', ticket.id)
                      e.dataTransfer.effectAllowed = 'move'
                      setDraggingId(ticket.id)
                    }}
                    onDragEnd={() => {
                      setDraggingId(null)
                      setDragOver(null)
                    }}
                    onClick={() => onEdit(ticket)}
                    className={`group cursor-grab rounded-xl border p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:cursor-grabbing ${
                      isOverdue(ticket)
                        ? 'border-rose-300 bg-rose-50/40 ring-1 ring-rose-200/70 hover:border-rose-400 dark:border-rose-500/50 dark:bg-rose-500/5 dark:ring-rose-500/20'
                        : 'border-slate-200/80 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50'
                    } ${draggingId === ticket.id ? 'opacity-40' : ''}`}
                    title={isOverdue(ticket) ? '已逾期，请尽快处理' : undefined}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-800 dark:text-slate-100">
                        {ticket.title}
                      </h3>
                      <button
                        type="button"
                        title="删除工单"
                        onClick={(e) => {
                          e.stopPropagation()
                          onDelete(ticket)
                        }}
                        className="rounded-md p-1 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100 dark:text-slate-600 dark:hover:bg-rose-500/10"
                      >
                        <IconTrash className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${FACTORY_BADGE[ticket.factory]}`}
                      >
                        {ticket.factory}
                      </span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${TYPE_BADGE[ticket.type]}`}
                      >
                        {ticket.type}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                      <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {ticket.owner ? ticket.owner.slice(0, 1) : '?'}
                        </span>
                        {ticket.owner || '未指派'}
                      </span>
                      <DueBadge ticket={ticket} />
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function DueBadge({ ticket }: { ticket: Ticket }) {
  if (!ticket.dueDate) {
    return <span className="text-slate-400 dark:text-slate-500">无截止日</span>
  }
  if (isOverdue(ticket)) {
    const days = Math.abs(daysUntil(ticket.dueDate) ?? 0)
    return (
      <span className="rounded-md bg-rose-50 px-1.5 py-0.5 font-medium text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
        逾期 {days} 天
      </span>
    )
  }
  return (
    <span className="tabular-nums text-slate-500 dark:text-slate-400">
      {ticket.status === '已闭环' ? '截止 ' : ''}
      {ticket.dueDate}
    </span>
  )
}
