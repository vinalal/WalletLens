import { type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Tabs({ children }: { children: ReactNode }) {
  return <div>{children}</div>
}

export function TabsList({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('inline-flex rounded-2xl border border-border bg-muted p-1', className)} {...props} />
}

interface TabsTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
}

export function TabsTrigger({ className, active, ...props }: TabsTriggerProps) {
  return (
    <button
      type="button"
      className={cn(
        'rounded-xl px-4 py-2 text-sm font-medium transition-all',
        active ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
        className
      )}
      {...props}
    />
  )
}

export function TabsContent({ children }: { children: ReactNode }) {
  return <div className="mt-4">{children}</div>
}