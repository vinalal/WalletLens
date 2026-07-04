import { type ReactNode } from 'react'
import { Card } from '@/components/ui/card'

export function StatCard({ label, value, hint, icon }: { label: string; value: string; hint?: string; icon?: ReactNode }) {
  return (
    <Card className="relative overflow-hidden border-border/70 bg-card/90">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">{label}</p>
          <div className="mt-2 text-2xl font-semibold tracking-tight">{value}</div>
          {hint ? <p className="mt-2 text-sm text-muted-foreground">{hint}</p> : null}
        </div>
        {icon ? <div className="rounded-2xl bg-primary/10 p-3 text-primary">{icon}</div> : null}
      </div>
    </Card>
  )
}