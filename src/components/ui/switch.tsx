import { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface SwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

export function Switch({ checked, onCheckedChange, className, ...props }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'inline-flex h-7 w-12 items-center rounded-full border border-border p-1 transition-colors',
        checked ? 'bg-primary' : 'bg-muted',
        className
      )}
      {...props}
    >
      <span className={cn('h-5 w-5 rounded-full bg-background shadow transition-transform', checked && 'translate-x-5')} />
    </button>
  )
}