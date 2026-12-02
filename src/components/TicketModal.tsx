import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { EMPTY_DRAFT, FACTORIES, STATUSES, TICKET_TYPES } from '../types'
import type { Ticket, TicketDraft } from '../types'
import { todayStr } from '../lib/date'
import { IconClose } from './icons'

interface Props {
  open: boolean
  editing: Ticket | null
  onClose: () => void
  onSubmit: (draft: TicketDraft) => void
}

type FormErrors = { title?: string; dueDate?: string }

function toDraft(ticket: Ticket | null): TicketDraft {
  if (!ticket) return { ...EMPTY_DRAFT, dueDate: todayStr() }
  return {
    title: ticket.title,
    factory: ticket.factory,
    type: ticket.type,
    status: ticket.status,
    owner: ticket.owner,
    dueDate: ticket.dueDate,
    description: ticket.description,
  }
}

export default function TicketModal({ open, editing, onClose, onSubmit }: Props) {
  const [draft, setDraft] = useState<TicketDraft>(() => toDraft(editing))
  const [errors, setErrors] = useState<FormErrors>({})

  const isCreate = !editing
  const today = todayStr()

  useEffect(() => {
    if (open) {
      setDraft(toDraft(editing))
      setErrors({})
    }
  }, [open, editing])

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  const patch = (next: Partial<TicketDraft>) => {
    setDraft((prev) => ({ ...prev, ...next }))
    if (next.title !== undefined) setErrors((prev) => ({ ...prev, title: undefined }))
    if (next.dueDate !== undefined) setErrors((prev) => ({ ...prev, dueDate: undefined }))
  }

  const validate = (): FormErrors => {
    const next: FormErrors = {}
    if (!draft.title.trim()) {
      next.title = '请填写工单标题'
    }
    // 新建时不允许选过去的日期；编辑时保留原本已逾期的截止日不受限制
    const keepsOriginalDate = !isCreate && editing !== null && draft.dueDate === editing.dueDate
    if (draft.dueDate && draft.dueDate < today && !keepsOriginalDate) {
      next.dueDate = '截止日不能早于今天'
    }
    return next
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const nextErrors = validate()
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }
    onSubmit({
      ...draft,
      title: draft.title.trim(),
      owner: draft.owner.trim(),
      description: draft.description.trim(),
    })
  }

  return (
    <div
      className={
        isCreate
          ? 'fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-sm sm:items-center sm:p-6'
          : 'fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm'
      }
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
        className={
          isCreate
            ? 'max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900'
            : 'h-full w-full max-w-md overflow-y-auto border-l border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900'
        }
      >
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {editing ? '编辑工单' : '新建工单'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
              {editing ? `创建于 ${new Date(editing.createdAt).toLocaleString('zh-CN')}` : '数据保存在本地 IndexedDB'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="关闭"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
              标题 <span className="text-rose-500">*</span>
            </label>
            <input
              autoFocus
              value={draft.title}
              onChange={(e) => patch({ title: e.target.value })}
              placeholder="例如：装配车间设备点检记录缺失"
              aria-invalid={Boolean(errors.title)}
              className={`field ${errors.title ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-500/20' : ''}`}
            />
            {errors.title && <p className="mt-1 text-xs text-rose-500">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">厂区</label>
              <select
                value={draft.factory}
                onChange={(e) => patch({ factory: e.target.value as TicketDraft['factory'] })}
                className="field"
              >
                {FACTORIES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">类型</label>
              <select
                value={draft.type}
                onChange={(e) => patch({ type: e.target.value as TicketDraft['type'] })}
                className="field"
              >
                {TICKET_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">状态</label>
              <select
                value={draft.status}
                onChange={(e) => patch({ status: e.target.value as TicketDraft['status'] })}
                className="field"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">负责人</label>
              <input
                value={draft.owner}
                onChange={(e) => patch({ owner: e.target.value })}
                placeholder="姓名"
                className="field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">截止日</label>
              <input
                type="date"
                value={draft.dueDate}
                min={isCreate ? today : undefined}
                onChange={(e) => patch({ dueDate: e.target.value })}
                aria-invalid={Boolean(errors.dueDate)}
                className={`field ${errors.dueDate ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-500/20' : ''}`}
              />
              {errors.dueDate && <p className="mt-1 text-xs text-rose-500">{errors.dueDate}</p>}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">描述</label>
            <textarea
              value={draft.description}
              onChange={(e) => patch({ description: e.target.value })}
              rows={3}
              placeholder="补充现场情况、整改要求等"
              className="field resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn-ghost">
              取消
            </button>
            <button type="submit" className="btn-primary">
              {editing ? '保存修改' : '创建工单'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
