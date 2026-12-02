export const FACTORIES = ['天津厂', '清河厂', '盐城厂'] as const
export const TICKET_TYPES = ['5S', '设备', '安全', '质量'] as const
export const STATUSES = ['待处理', '处理中', '已闭环'] as const

export type Factory = (typeof FACTORIES)[number]
export type TicketType = (typeof TICKET_TYPES)[number]
export type TicketStatus = (typeof STATUSES)[number]

export interface Ticket {
  id: string
  title: string
  factory: Factory
  type: TicketType
  status: TicketStatus
  owner: string
  /** yyyy-MM-dd */
  dueDate: string
  description: string
  createdAt: number
  updatedAt: number
  /** 闭环时间戳，未闭环为 null */
  closedAt: number | null
}

export type TicketDraft = Pick<
  Ticket,
  'title' | 'factory' | 'type' | 'status' | 'owner' | 'dueDate' | 'description'
>

export const EMPTY_DRAFT: TicketDraft = {
  title: '',
  factory: '天津厂',
  type: '5S',
  status: '待处理',
  owner: '',
  dueDate: '',
  description: '',
}
