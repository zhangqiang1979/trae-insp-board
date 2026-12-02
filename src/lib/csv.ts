import { FACTORIES, STATUSES, TICKET_TYPES } from '../types'
import type { Factory, Ticket, TicketStatus, TicketType } from '../types'

const HEADERS = ['标题', '厂区', '类型', '状态', '负责人', '截止日', '描述'] as const

function escapeCell(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

/** 导出为 CSV 文本（带 BOM，Excel 直接打开不乱码） */
export function ticketsToCSV(tickets: Ticket[]): string {
  const lines = [HEADERS.join(',')]
  for (const t of tickets) {
    lines.push(
      [t.title, t.factory, t.type, t.status, t.owner, t.dueDate, t.description]
        .map((cell) => escapeCell(cell ?? ''))
        .join(','),
    )
  }
  return `\uFEFF${lines.join('\r\n')}`
}

export function downloadCSV(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** 解析一行 CSV，支持双引号包裹与转义 */
function parseLine(line: string): string[] {
  const cells: string[] = []
  let current = ''
  let quoted = false

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]
    if (quoted) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"'
          i += 1
        } else {
          quoted = false
        }
      } else {
        current += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ',') {
      cells.push(current)
      current = ''
    } else {
      current += char
    }
  }
  cells.push(current)
  return cells
}

/** 把 CSV 文本切成行，处理单元格内的换行 */
function splitRows(text: string): string[][] {
  const rows: string[][] = []
  let row = ''
  let quoted = false

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (char === '"') quoted = !quoted
    if (!quoted && (char === '\n' || char === '\r')) {
      if (char === '\r' && text[i + 1] === '\n') i += 1
      if (row.trim() !== '') rows.push(parseLine(row))
      row = ''
      continue
    }
    row += char
  }
  if (row.trim() !== '') rows.push(parseLine(row))
  return rows
}

const HEADER_ALIASES: Record<string, number> = {
  标题: 0,
  title: 0,
  厂区: 1,
  factory: 1,
  类型: 2,
  type: 2,
  状态: 3,
  status: 3,
  负责人: 4,
  owner: 4,
  截止日: 5,
  截止日期: 5,
  duedate: 5,
  'due date': 5,
  描述: 6,
  description: 6,
}

export interface ImportResult {
  tickets: Ticket[]
  skipped: number
}

/** 解析 CSV 为工单草稿；表头支持中英文，非法枚举值会被跳过 */
export function csvToTickets(text: string): ImportResult {
  const rows = splitRows(text.replace(/^\uFEFF/, ''))
  if (rows.length === 0) return { tickets: [], skipped: 0 }

  const header = rows[0].map((cell) => cell.trim().toLowerCase())
  const indexOf = (key: string): number => {
    const idx = header.findIndex((h) => h === key || HEADER_ALIASES[h] === HEADER_ALIASES[key])
    return idx
  }

  const titleIdx = indexOf('标题')
  const factoryIdx = indexOf('厂区')
  const typeIdx = indexOf('类型')
  const statusIdx = indexOf('状态')
  const ownerIdx = indexOf('负责人')
  const dueIdx = indexOf('截止日')
  const descIdx = indexOf('描述')

  const tickets: Ticket[] = []
  let skipped = 0

  for (const cells of rows.slice(1)) {
    const pick = (idx: number) => (idx >= 0 ? (cells[idx] ?? '').trim() : '')
    const title = pick(titleIdx)
    const factory = pick(factoryIdx) as Factory
    const type = pick(typeIdx) as TicketType
    const status = (pick(statusIdx) || '待处理') as TicketStatus

    if (!title || !FACTORIES.includes(factory) || !TICKET_TYPES.includes(type) || !STATUSES.includes(status)) {
      skipped += 1
      continue
    }

    const now = Date.now()
    tickets.push({
      id: crypto.randomUUID(),
      title,
      factory,
      type,
      status,
      owner: pick(ownerIdx),
      dueDate: pick(dueIdx),
      description: pick(descIdx),
      createdAt: now,
      updatedAt: now,
      closedAt: status === '已闭环' ? now : null,
    })
  }

  return { tickets, skipped }
}
