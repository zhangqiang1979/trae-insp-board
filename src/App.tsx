import { useEffect, useMemo, useRef, useState } from 'react'
import { add, putMany, queryAll, remove, update } from './db'
import type { Ticket, TicketDraft, TicketStatus } from './types'
import { toDateInput } from './lib/date'
import { csvToTickets, downloadCSV, ticketsToCSV } from './lib/csv'
import { useTheme } from './hooks/useTheme'
import StatsCards from './components/StatsCards'
import ChartsSection from './components/ChartsSection'
import KanbanBoard from './components/KanbanBoard'
import ListView from './components/ListView'
import WeeklySummary from './components/WeeklySummary'
import Filters, { DEFAULT_FILTERS } from './components/Filters'
import type { ListFilters } from './components/Filters'
import TicketModal from './components/TicketModal'
import {
  IconBoard,
  IconDownload,
  IconList,
  IconMoon,
  IconPlus,
  IconSun,
  IconUpload,
} from './components/icons'

type ViewMode = 'kanban' | 'list'

export default function App() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<ViewMode>('kanban')
  const [filters, setFilters] = useState<ListFilters>(DEFAULT_FILTERS)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Ticket | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const { theme, toggle } = useTheme()

  useEffect(() => {
    queryAll()
      .then(setTickets)
      .catch(() => setToast('本地数据读取失败，请检查浏览器存储权限'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  const filteredTickets = useMemo(() => {
    const keyword = filters.query.trim().toLowerCase()
    return tickets.filter(
      (t) =>
        (filters.factory === '全部' || t.factory === filters.factory) &&
        (filters.type === '全部' || t.type === filters.type) &&
        (filters.status === '全部' || t.status === filters.status) &&
        (!keyword || t.title.toLowerCase().includes(keyword)),
    )
  }, [tickets, filters])

  const openCreate = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (ticket: Ticket) => {
    setEditing(ticket)
    setModalOpen(true)
  }

  const handleSubmit = async (draft: TicketDraft) => {
    const now = Date.now()
    let next: Ticket

    if (editing) {
      next = {
        ...editing,
        ...draft,
        updatedAt: now,
        closedAt: draft.status === '已闭环' ? (editing.closedAt ?? now) : null,
      }
    } else {
      next = {
        id: crypto.randomUUID(),
        ...draft,
        createdAt: now,
        updatedAt: now,
        closedAt: draft.status === '已闭环' ? now : null,
      }
    }

    await (editing ? update(next) : add(next))
    setTickets((prev) =>
      editing
        ? prev.map((t) => (t.id === next.id ? next : t))
        : [next, ...prev],
    )
    setModalOpen(false)
    setEditing(null)
    setToast(editing ? '工单已更新' : '工单已创建')
  }

  const handleStatusChange = async (id: string, status: TicketStatus) => {
    const target = tickets.find((t) => t.id === id)
    if (!target || target.status === status) return

    const now = Date.now()
    const next: Ticket = {
      ...target,
      status,
      updatedAt: now,
      closedAt: status === '已闭环' ? (target.closedAt ?? now) : null,
    }
    setTickets((prev) => prev.map((t) => (t.id === id ? next : t)))
    await update(next)
  }

  const handleDelete = async (ticket: Ticket) => {
    const ok = window.confirm(`确定删除工单「${ticket.title}」？此操作不可撤销。`)
    if (!ok) return
    setTickets((prev) => prev.filter((t) => t.id !== ticket.id))
    await remove(ticket.id)
    setToast('工单已删除')
  }

  const handleExport = () => {
    if (filteredTickets.length === 0) {
      setToast('当前筛选条件下没有可导出的工单')
      return
    }
    downloadCSV(`巡检工单_${toDateInput(new Date())}.csv`, ticketsToCSV(filteredTickets))
    setToast(`已导出 ${filteredTickets.length} 条工单（含 UTF-8 BOM，Excel 直接打开不乱码）`)
  }

  const handleImportFile = async (file: File) => {
    try {
      const { tickets: imported, skipped } = csvToTickets(await file.text())
      if (imported.length === 0) {
        setToast('没有解析到有效数据，请检查表头与枚举值')
        return
      }
      await putMany(imported)
      setTickets(await queryAll())
      setToast(`已导入 ${imported.length} 条${skipped ? `，跳过 ${skipped} 条无效行` : ''}`)
    } catch {
      setToast('导入失败，请确认文件为 UTF-8 编码的 CSV')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const seedDemoData = async () => {
    const base = new Date()
    const shift = (days: number) => toDateInput(new Date(base.getTime() + days * 86_400_000))
    const now = Date.now()

    const samples: Ticket[] = [
      {
        id: crypto.randomUUID(),
        title: '装配车间工位 5S 定置线磨损',
        factory: '天津厂',
        type: '5S',
        status: '处理中',
        owner: '张伟',
        dueDate: shift(3),
        description: 'A 区 3 号工位定置线脱落，需要重新划线并补齐标识牌。',
        createdAt: now - 5 * 86_400_000,
        updatedAt: now - 86_400_000,
        closedAt: null,
      },
      {
        id: crypto.randomUUID(),
        title: '空压机压力表读数异常',
        factory: '清河厂',
        type: '设备',
        status: '待处理',
        owner: '李娜',
        dueDate: shift(-2),
        description: '压力表指针抖动明显，疑似表头损坏，需校验或更换。',
        createdAt: now - 3 * 86_400_000,
        updatedAt: now - 3 * 86_400_000,
        closedAt: null,
      },
      {
        id: crypto.randomUUID(),
        title: '仓库消防通道被货物占用',
        factory: '盐城厂',
        type: '安全',
        status: '待处理',
        owner: '王强',
        dueDate: shift(1),
        description: '成品仓东侧通道堆放托盘，立即清理并设置警示标线。',
        createdAt: now - 2 * 86_400_000,
        updatedAt: now - 2 * 86_400_000,
        closedAt: null,
      },
      {
        id: crypto.randomUUID(),
        title: '来料检验记录填写不规范',
        factory: '天津厂',
        type: '质量',
        status: '已闭环',
        owner: '赵敏',
        dueDate: shift(-1),
        description: '对检验员进行记录规范培训，抽查 10 份记录全部合格。',
        createdAt: now - 9 * 86_400_000,
        updatedAt: now - 86_400_000,
        closedAt: now - 86_400_000,
      },
      {
        id: crypto.randomUUID(),
        title: '冲压线安全光栅灵敏度下降',
        factory: '清河厂',
        type: '安全',
        status: '处理中',
        owner: '陈磊',
        dueDate: shift(5),
        description: '已联系供应商到场，等待备件更换。',
        createdAt: now - 4 * 86_400_000,
        updatedAt: now - 2 * 86_400_000,
        closedAt: null,
      },
      {
        id: crypto.randomUUID(),
        title: '喷涂线过滤棉更换',
        factory: '盐城厂',
        type: '设备',
        status: '已闭环',
        owner: '刘洋',
        dueDate: shift(-3),
        description: '按保养计划完成过滤棉更换，压差恢复正常。',
        createdAt: now - 12 * 86_400_000,
        updatedAt: now - 2 * 86_400_000,
        closedAt: now - 2 * 86_400_000,
      },
      {
        id: crypto.randomUUID(),
        title: '更衣室 5S 检查问题整改',
        factory: '清河厂',
        type: '5S',
        status: '已闭环',
        owner: '孙丽',
        dueDate: shift(-6),
        description: '鞋柜编号补齐，增设地面引导线。',
        createdAt: now - 15 * 86_400_000,
        updatedAt: now - 4 * 86_400_000,
        closedAt: now - 4 * 86_400_000,
      },
    ]

    await putMany(samples)
    setTickets(await queryAll())
    setToast('已载入 7 条示例工单')
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2.5 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/30">
              <IconBoard className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <h1 className="text-sm font-semibold tracking-tight text-slate-900 sm:text-base dark:text-white">
                项目巡检工单看板
              </h1>
              <p className="hidden text-[11px] text-slate-400 sm:block dark:text-slate-500">
                本地 IndexedDB 存储 · 无需后端
              </p>
            </div>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              {(
                [
                  { key: 'kanban', label: '看板', icon: <IconBoard className="h-3.5 w-3.5" /> },
                  { key: 'list', label: '列表', icon: <IconList className="h-3.5 w-3.5" /> },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setView(item.key)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                    view === item.key
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>

            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void handleImportFile(file)
              }}
            />
            <button type="button" onClick={() => fileRef.current?.click()} className="btn-ghost px-2.5 py-1.5 text-xs">
              <IconUpload className="h-4 w-4" />
              <span className="hidden sm:inline">导入</span>
            </button>
            <button type="button" onClick={handleExport} className="btn-ghost px-2.5 py-1.5 text-xs">
              <IconDownload className="h-4 w-4" />
              <span className="hidden sm:inline">导出</span>
            </button>
            <button type="button" onClick={openCreate} className="btn-primary px-3 py-1.5 text-xs">
              <IconPlus className="h-4 w-4" />
              新建工单
            </button>
            <button
              type="button"
              onClick={toggle}
              title={theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'}
              className="btn-ghost px-2 py-1.5"
            >
              {theme === 'dark' ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6 sm:py-6">
        <StatsCards tickets={tickets} />
        <Filters filters={filters} resultCount={filteredTickets.length} onChange={setFilters} />
        <ChartsSection tickets={filteredTickets} theme={theme} />

        {!loading && tickets.length === 0 && (
          <div className="card flex flex-col items-center justify-center gap-3 border-dashed p-10 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">还没有任何巡检工单</p>
            <p className="max-w-md text-xs text-slate-400 dark:text-slate-500">
              新建第一条工单，或载入示例数据快速体验看板拖拽、筛选与图表统计。
            </p>
            <div className="mt-1 flex gap-2">
              <button type="button" onClick={openCreate} className="btn-primary">
                <IconPlus className="h-4 w-4" />
                新建工单
              </button>
              <button type="button" onClick={() => void seedDemoData()} className="btn-ghost">
                载入示例数据
              </button>
            </div>
          </div>
        )}

        {!loading && tickets.length > 0 && filteredTickets.length === 0 && (
          <div className="card flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
            <span>当前筛选条件下没有匹配的工单。</span>
            <button type="button" onClick={() => setFilters(DEFAULT_FILTERS)} className="btn-ghost px-2.5 py-1.5 text-xs">
              重置筛选
            </button>
          </div>
        )}

        {view === 'kanban' ? (
          <KanbanBoard
            tickets={filteredTickets}
            onMove={handleStatusChange}
            onEdit={openEdit}
            onDelete={handleDelete}
          />
        ) : (
          <>
            <WeeklySummary tickets={tickets} />
            <ListView
              tickets={filteredTickets}
              onStatusChange={handleStatusChange}
              onEdit={openEdit}
              onDelete={handleDelete}
            />
          </>
        )}

        <footer className="pb-6 pt-2 text-center text-[11px] text-slate-400 dark:text-slate-600">
          共 {tickets.length} 条工单 · 待处理 / 处理中 / 已闭环 三态流转 · 数据仅保存在当前浏览器
        </footer>
      </main>

      <TicketModal
        open={modalOpen}
        editing={editing}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        onSubmit={handleSubmit}
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:bg-slate-100 dark:text-slate-900">
          {toast}
        </div>
      )}
    </div>
  )
}
