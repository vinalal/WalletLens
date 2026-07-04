import { type ReactNode } from 'react'

export function MetricChip({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'success' | 'warning' | 'info'; icon?: ReactNode }) {
  const toneClasses = {
    default: 'bg-muted text-foreground',
    success: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    warning: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
    info: 'bg-sky-500/10 text-sky-700 dark:text-sky-300'
  }

  return (
    <div className={`rounded-3xl px-4 py-3 ${toneClasses[tone]}`}>
      <p className="text-xs uppercase tracking-[0.2em] opacity-70">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  )
}