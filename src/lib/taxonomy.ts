import type { ExpensePurpose } from '@/types/domain'

export const purposeOptions: Array<{ value: ExpensePurpose; label: string }> = [
  { value: 'needs', label: 'Needs' },
  { value: 'wants', label: 'Wants' },
  { value: 'financial', label: 'Financial' },
  { value: 'investment', label: 'Investment' },
  { value: 'taxes', label: 'Taxes' },
  { value: 'gifts', label: 'Gifts' },
  { value: 'business', label: 'Business' }
]

export const frequencyOptions = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'half_yearly', label: 'Half Yearly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'custom', label: 'Custom' },
  { value: 'one_time', label: 'One Time' }
] as const

export const essentialityOptions = [
  { value: 'essential', label: 'Essential' },
  { value: 'important', label: 'Important' },
  { value: 'discretionary', label: 'Discretionary' }
] as const

export const allocationOptions = [
  { value: 'none', label: 'No allocation' },
  { value: 'annual', label: 'Annual spread' },
  { value: 'custom', label: 'Custom spread' }
] as const
