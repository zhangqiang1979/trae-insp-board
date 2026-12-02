import { useState } from 'react'
import type { Ticket } from '../types'
import { generateWeeklySummary } from '../lib/ai'
import { IconSparkle } from './icons'

interface Props {
  tickets: Ticket[]
}

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; text: string; source: 'ai' | 'mock' }
  | { status: 'error'; message: string }

export default function WeeklySummary({ tickets }: Props) {
  const [state, setState] = useState<State>({ status: 'idle' })

  const run = async () => {
    setState({ status: 'loading' })
    try {
      const result = await generateWeeklySummary(tickets)
      setState({ status: 'done', text: result.text, source: result.source })
    } catch (error) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : '生成失败，请稍后重试',
      })
    }
  }

  const loading = state.status === 'loading'

  return (
    <section className="card p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
            <IconSparkle className="h-4 w-4 text-indigo-500" />
            本周巡检小结
          </h2>
          <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
            按厂区聚合本周工单，DeepSeek 生成 200 字以内摘要
          </p>
        </div>
        <button
          type="button"
          onClick={() => void run()}
          disabled={loading}
          className="btn-primary px-3 py-1.5 text-xs"
        >
          <IconSparkle className={`h-4 w-4 ${loading ? 'animate-pulse' : ''}`} />
          {loading ? '生成中…' : 'AI 本周小结'}
        </button>
      </header>

      <div className="mt-3.5">
        {state.status === 'idle' && (
          <p className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
            点击「AI 本周小结」生成摘要；未配置 VITE_DEEPSEEK_KEY 时展示模拟摘要。
          </p>
        )}

        {loading && (
          <div className="space-y-2" aria-busy="true">
            {[100, 92, 64].map((width) => (
              <div
                key={width}
                style={{ width: `${width}%` }}
                className="h-3.5 animate-pulse rounded bg-slate-100 dark:bg-slate-800"
              />
            ))}
          </div>
        )}

        {state.status === 'done' && (
          <div className="rounded-xl bg-indigo-50/70 p-3.5 dark:bg-indigo-500/10">
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {state.text}
            </p>
            <span
              className={`mt-2 inline-block rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${
                state.source === 'ai'
                  ? 'bg-indigo-100 text-indigo-700 ring-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:ring-indigo-500/30'
                  : 'bg-slate-100 text-slate-500 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700'
              }`}
            >
              {state.source === 'ai' ? 'DeepSeek 生成' : '模拟摘要 · 未配置 VITE_DEEPSEEK_KEY'}
            </span>
          </div>
        )}

        {state.status === 'error' && (
          <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5 text-xs text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            <p className="font-medium">摘要生成失败</p>
            <p className="mt-1 break-all opacity-90">{state.message}</p>
            <button
              type="button"
              onClick={() => void run()}
              className="mt-2 rounded-md border border-rose-300 px-2 py-1 font-medium text-rose-600 transition hover:bg-rose-100 dark:border-rose-500/40 dark:text-rose-300 dark:hover:bg-rose-500/10"
            >
              重试
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
