import { openDB } from 'idb'
import type { DBSchema, IDBPDatabase } from 'idb'
import type { Factory, Ticket, TicketStatus } from './types'

const DB_NAME = 'insp-board'
const DB_VERSION = 1
const STORE = 'tickets'

export interface InspBoardSchema extends DBSchema {
  tickets: {
    key: string
    value: Ticket
    indexes: {
      status: TicketStatus
      factory: Factory
      createdAt: number
    }
  }
}

let dbPromise: Promise<IDBPDatabase<InspBoardSchema>> | null = null

/** 打开数据库，首次访问时建表建索引（单例，避免重复 open） */
export function open(): Promise<IDBPDatabase<InspBoardSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<InspBoardSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: 'id' })
          store.createIndex('status', 'status')
          store.createIndex('factory', 'factory')
          store.createIndex('createdAt', 'createdAt')
        }
      },
      blocked() {
        console.warn('[insp-board] 数据库被其他标签页占用，请关闭旧标签页')
      },
    })
  }
  return dbPromise
}

/** 查询全部工单，按创建时间倒序 */
export async function queryAll(): Promise<Ticket[]> {
  const db = await open()
  const tickets = await db.getAll(STORE)
  return tickets.sort((a, b) => b.createdAt - a.createdAt)
}

/** 新增单条工单；id 已存在会抛 ConstraintError */
export async function add(ticket: Ticket): Promise<string> {
  const db = await open()
  return db.add(STORE, ticket)
}

/** 按 id 覆盖更新单条工单 */
export async function update(ticket: Ticket): Promise<string> {
  const db = await open()
  return db.put(STORE, ticket)
}

/** 删除单条工单（delete 为保留字，故导出名 remove） */
export async function remove(id: string): Promise<void> {
  const db = await open()
  await db.delete(STORE, id)
}

/** 批量写入，用于 CSV 导入与示例数据 */
export async function putMany(tickets: Ticket[]): Promise<void> {
  if (tickets.length === 0) return
  const db = await open()
  const tx = db.transaction(STORE, 'readwrite')
  await Promise.all(tickets.map((ticket) => tx.store.put(ticket)))
  await tx.done
}
