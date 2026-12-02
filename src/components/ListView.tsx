import { STATUSES } from '../types'
import type { Ticket, TicketStatus } from '../types'
import { isOverdue } from '../lib/date'
import { FACTORY_BADGE, TYPE_BADGE } from '../lib/meta'
import { IconTrash } from './icons'

interface Props {
  tickets: Ticket[]
  onStatusChange: (id: string, status: TicketStatus) => void
  onEdit: (ticket: Ticket) => void
  onDelete: (ticket: Ticket) => void
}

export default function ListView({ tickets, onStatusChange, onEdit, onDelete }: Props) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-left text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <th className="px-4 py-3">标题</th>
              <th className="px-4 py-3">厂区</th>
              <th className="px-4 py-3">类型</th>
              <th className="px-4 py-3">状态</th>
              <th className="px-4 py-3">负责人</th>
              <th className="px-4 py-3">截止日</th>
              <th className="px-4 py-3 text-right">操作</th>
            </tr>
          </thead>
          <tbody>
            {tickets.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-16 text-center text-sm text-slate-400 dark:text-slate-500">
                  没有匹配的工单
                </td>
              </tr>
            ) : (
              tickets.map((ticket) => (
                <tr
                  key={ticket.id}
                  className="group border-b border-slate-100 transition last:border-0 hover:bg-slate-50/70 dark:border-slate-800/70 dark:hover:bg-slate-800/30"
                >
                  <td className="max-w-[280px] px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onEdit(ticket)}
                      title={ticket.description || ticket.title}
                      className="block truncate text-left font-medium text-slate-800 hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-400"
                    >
                      {ticket.title}
                    </button>
                    {ticket.description && (
                      <p className="mt-0.5 truncate text-xs text-slate-400 dark:text-slate-500">
                        {ticket.description}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${FACTORY_BADGE[ticket.factory]}`}
                    >
                      {ticket.factory}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${TYPE_BADGE[ticket.type]}`}
                    >
                      {ticket.type}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={ticket.status}
                      onChange={(e) => onStatusChange(ticket.id, e.target.value as TicketStatus)}
                      className="rounded-md border border-slate-200 bg-white px-1.5 py-1 text-xs text-slate-600 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{ticket.owner || '—'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        isOverdue(ticket)
                          ? 'font-medium text-rose-600 dark:text-rose-400'
                          : 'tabular-nums text-slate-600 dark:text-slate-300'
                      }
                    >
                      {ticket.dueDate || '—'}
                      {isOverdue(ticket) && <span className="ml-1.5 text-[11px]">逾期</span>}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1 opacity-0 transition group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => onEdit(ticket)}
                        className="rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        编辑
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(ticket)}
                        title="删除"
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"
                      >
                        <IconTrash className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
