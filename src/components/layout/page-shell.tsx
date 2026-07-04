import { type ReactNode } from 'react'
import { Card } from '@/components/ui/card'

export function PageShell({ title, description, children, actions }: { title: string; description?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">WalletLens</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1>
          {description ? <p className="max-w-3xl text-sm text-muted-foreground md:text-base">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
      </div>
      <Card className="overflow-hidden">
        {children}
      </Card>
    </div>
  )
}