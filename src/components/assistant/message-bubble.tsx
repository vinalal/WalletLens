import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function MessageBubble({ role, children }: { role: 'user' | 'assistant'; children: ReactNode }) {
  return (
    <div className={cn('max-w-3xl rounded-3xl px-5 py-4 text-sm leading-6', role === 'user' ? 'ml-auto bg-primary text-primary-foreground' : 'bg-card border border-border/70')}>
      {children}
    </div>
  )
}