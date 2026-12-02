import { FACTORIES } from '../types'
import type { Factory, Ticket, TicketStatus } from '../types'
import { isOverdue, startOfWeek, toDateInput } from './date'

const API_URL = 'https://api.deepseek.com/v1/chat/completions'
const DEFAULT_MODEL = 'deepseek-chat'
const MAX_SUMMARY_LENGTH = 200

const SYSTEM_PROMPT = [
  '你是制造业巡检管理助手。根据用户提供的本周工单统计写一段中文小结：',
  '1. 先用一句话概括总体情况（总数、逾期数、闭环情况）；',
  '2. 再按厂区点出重点风险和跟进建议，不要逐条罗列全部数据；',
  '3. 全文不超过 200 字，语言简洁、面向生产管理者。',
  '只返回 JSON：{"summary":"摘要正文"}，不要 markdown 代码块，不要任何额外说明。',
].join('\n')

export interface FactoryDigest {
  factory: Factory
  total: number
  overdue: number
  status: Record<TicketStatus, number>
  samples: string[]
}

export interface WeeklyDigest {
  weekStart: string
  weekEnd: string
  total: number
  overdue: number
  closed: number
  byFactory: FactoryDigest[]
  overdueTitles: string[]
}

/** 本周工单：本周新建、本周闭环，或仍未闭环的历史工单 */
function isThisWeekTicket(ticket: Ticket, weekStart: number): boolean {
  if (ticket.createdAt >= weekStart) return true
  if (ticket.closedAt && ticket.closedAt >= weekStart) return true
  return ticket.status !== '已闭环'
}

export function buildWeeklyDigest(tickets: Ticket[], now = new Date()): WeeklyDigest {
  const start = startOfWeek(now)
  const weekStart = start.getTime()
  const weekEnd = toDateInput(new Date(weekStart + 6 * 86_400_000))
  const weekTickets = tickets.filter((ticket) => isThisWeekTicket(ticket, weekStart))

  const byFactory = FACTORIES.map((factory) => {
    const items = weekTickets.filter((ticket) => ticket.factory === factory)
    const status: Record<TicketStatus, number> = { 待处理: 0, 处理中: 0, 已闭环: 0 }
    items.forEach((ticket) => {
      status[ticket.status] += 1
    })
    return {
      factory,
      total: items.length,
      overdue: items.filter(isOverdue).length,
      status,
      samples: items.slice(0, 3).map((ticket) => ticket.title),
    }
  })

  return {
    weekStart: toDateInput(start),
    weekEnd,
    total: weekTickets.length,
    overdue: weekTickets.filter(isOverdue).length,
    closed: weekTickets.filter((ticket) => ticket.status === '已闭环').length,
    byFactory,
    overdueTitles: weekTickets.filter(isOverdue).slice(0, 5).map((ticket) => ticket.title),
  }
}

/** 拼给模型的纯文本统计，不传原始工单，避免无关信息 */
export function digestToText(digest: WeeklyDigest): string {
  const lines = [
    `统计区间：${digest.weekStart} ~ ${digest.weekEnd}`,
    `本周工单 ${digest.total} 单，其中逾期 ${digest.overdue} 单，已闭环 ${digest.closed} 单。`,
  ]
  digest.byFactory.forEach((item) => {
    lines.push(
      `${item.factory}：${item.total} 单（待处理 ${item.status['待处理']} / 处理中 ${item.status['处理中']} / 已闭环 ${item.status['已闭环']}），逾期 ${item.overdue} 单${
        item.samples.length > 0 ? `，示例：${item.samples.join('、')}` : ''
      }`,
    )
  })
  if (digest.overdueTitles.length > 0) {
    lines.push(`逾期未闭环示例：${digest.overdueTitles.join('、')}`)
  }
  return lines.join('\n')
}

function clampSummary(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, MAX_SUMMARY_LENGTH)
}

/**
 * 容错解析模型返回：
 * 1. 剥掉 ```json / ``` 代码块；
 * 2. 先整体 JSON.parse，失败再截取第一个 { 到最后一个 } 重试；
 * 3. 都失败则把纯文本当作摘要。
 */
export function parseSummaryText(raw: string): string {
  const cleaned = raw.replace(/```[a-zA-Z]*/g, '').trim()
  if (!cleaned) return ''

  const candidates = [cleaned]
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start >= 0 && end > start) candidates.push(cleaned.slice(start, end + 1))

  for (const candidate of candidates) {
    try {
      const parsed: unknown = JSON.parse(candidate)
      if (parsed && typeof parsed === 'object') {
        const record = parsed as Record<string, unknown>
        const value = record.summary ?? record['摘要'] ?? record.text
        if (typeof value === 'string' && value.trim()) return clampSummary(value)
      }
    } catch {
      // 继续尝试下一种候选
    }
  }
  return clampSummary(cleaned)
}

export interface WeeklySummaryResult {
  text: string
  source: 'ai' | 'mock'
  digest: WeeklyDigest
}

/** 生成本周小结：无 key 时直接返回模拟摘要，不发起请求 */
export async function generateWeeklySummary(tickets: Ticket[]): Promise<WeeklySummaryResult> {
  const digest = buildWeeklyDigest(tickets)
  const key = (import.meta.env.VITE_DEEPSEEK_KEY ?? '').trim()

  if (!key) {
    return {
      text: `模拟摘要：本周共 ${digest.total} 单，逾期 ${digest.overdue} 单。`,
      source: 'mock',
      digest,
    }
  }

  const model = (import.meta.env.VITE_DEEPSEEK_MODEL ?? '').trim() || DEFAULT_MODEL
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      max_tokens: 500,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: digestToText(digest) },
      ],
    }),
    signal: AbortSignal.timeout(30_000),
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(
      `DeepSeek 请求失败（HTTP ${response.status}）${detail ? `：${detail.slice(0, 120)}` : ''}`,
    )
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[]
  }
  const content = data.choices?.[0]?.message?.content ?? ''
  const text = parseSummaryText(content)
  if (!text) throw new Error('DeepSeek 返回了空摘要')

  return { text, source: 'ai', digest }
}
