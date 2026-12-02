import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { FACTORIES, STATUSES, TICKET_TYPES } from '../types'
import type { Ticket } from '../types'
import { STATUS_BAR_FILL, TYPE_HEX } from '../lib/meta'

interface Props {
  tickets: Ticket[]
  theme: 'light' | 'dark'
}

export default function ChartsSection({ tickets, theme }: Props) {
  const isDark = theme === 'dark'
  const axisColor = isDark ? '#64748b' : '#94a3b8'
  const gridColor = isDark ? '#1e293b' : '#e2e8f0'
  const tooltipStyle = {
    borderRadius: 12,
    border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
    background: isDark ? '#0f172a' : '#ffffff',
    color: isDark ? '#e2e8f0' : '#0f172a',
    fontSize: 12,
    boxShadow: '0 8px 24px -12px rgba(15, 23, 42, 0.35)',
  }

  const barData = FACTORIES.map((factory) => {
    const items = tickets.filter((t) => t.factory === factory)
    return {
      name: factory,
      待处理: items.filter((t) => t.status === '待处理').length,
      处理中: items.filter((t) => t.status === '处理中').length,
      已闭环: items.filter((t) => t.status === '已闭环').length,
    }
  })

  const pieData = TICKET_TYPES.map((type) => ({
    name: type,
    value: tickets.filter((t) => t.type === type).length,
  })).filter((item) => item.value > 0)

  const hasData = tickets.length > 0

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <section className="card p-5 lg:col-span-3">
        <header className="mb-4 flex items-baseline justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">各厂区工单分布</h2>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">按状态堆叠 · 随筛选实时统计</p>
          </div>
          <span className="text-xs text-slate-400 dark:text-slate-500">共 {tickets.length} 条</span>
        </header>
        {hasData ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} barSize={26} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: axisColor }} axisLine={false} tickLine={false} />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: axisColor }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: isDark ? '#1e293b55' : '#f1f5f955' }} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 12, color: axisColor, paddingTop: 8 }}
                />
                {STATUSES.map((status) => (
                  <Bar key={status} dataKey={status} stackId="a" fill={STATUS_BAR_FILL[status]} radius={[0, 0, 0, 0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400 dark:border-slate-800 dark:text-slate-500">
            暂无数据
          </div>
        )}
      </section>

      <section className="card p-5 lg:col-span-2">
        <header className="mb-4">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">工单类型占比</h2>
          <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">5S / 设备 / 安全 / 质量 · 随筛选实时统计</p>
        </header>
        {hasData ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                  stroke={isDark ? '#0f172a' : '#ffffff'}
                  strokeWidth={2}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={TYPE_HEX[entry.name as keyof typeof TYPE_HEX]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 12, color: axisColor }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400 dark:border-slate-800 dark:text-slate-500">
            暂无数据
          </div>
        )}
      </section>
    </div>
  )
}
