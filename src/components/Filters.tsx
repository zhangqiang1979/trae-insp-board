import { FACTORIES, STATUSES, TICKET_TYPES } from '../types'
import type { Factory, TicketStatus, TicketType } from '../types'
import { IconSearch } from './icons'

export interface ListFilters {
  factory: Factory | '全部'
  type: TicketType | '全部'
  status: TicketStatus | '全部'
  query: string
}

export const DEFAULT_FILTERS: ListFilters = {
  factory: '全部',
  type: '全部',
  status: '全部',
  query: '',
}

interface Props {
  filters: ListFilters
  resultCount: number
  onChange: (filters: ListFilters) => void
}

export default function Filters({ filters, resultCount, onChange }: Props) {
  const patch = (next: Partial<ListFilters>) => onChange({ ...filters, ...next })
  const dirty =
    filters.factory !== '全部' ||
    filters.type !== '全部' ||
    filters.status !== '全部' ||
    filters.query.trim() !== ''

  return (
    <div className="card flex flex-wrap items-center gap-2.5 p-3">
      <div className="relative min-w-[180px] flex-1">
        <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={filters.query}
          onChange={(e) => patch({ query: e.target.value })}
          placeholder="搜索工单标题…"
          className="field pl-9"
        />
      </div>

      <select
        value={filters.factory}
        onChange={(e) => patch({ factory: e.target.value as ListFilters['factory'] })}
        className="field w-auto min-w-[104px]"
      >
        <option value="全部">全部厂区</option>
        {FACTORIES.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>

      <select
        value={filters.type}
        onChange={(e) => patch({ type: e.target.value as ListFilters['type'] })}
        className="field w-auto min-w-[104px]"
      >
        <option value="全部">全部类型</option>
        {TICKET_TYPES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>

      <select
        value={filters.status}
        onChange={(e) => patch({ status: e.target.value as ListFilters['status'] })}
        className="field w-auto min-w-[104px]"
      >
        <option value="全部">全部状态</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>

      <span className="px-1 text-xs tabular-nums text-slate-400 dark:text-slate-500">
        {resultCount} 条结果
      </span>

      {dirty && (
        <button type="button" onClick={() => onChange(DEFAULT_FILTERS)} className="btn-ghost px-2.5 py-1.5 text-xs">
          重置
        </button>
      )}
    </div>
  )
}
