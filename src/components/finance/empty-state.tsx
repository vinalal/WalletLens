import { type ReactNode } from 'react'
import { Card } from '@/components/ui/card'

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <Card className="text-center">
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-10">
        <div className="h-14 w-14 rounded-3xl bg-primary/10" />
        <div>
          <h3 className="text-lg font-semibold">{title}</h3>
          {description ? <p className="mt-2 text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {action ? <div>{action}</div> : null}
      </div>
    </Card>
  )
}