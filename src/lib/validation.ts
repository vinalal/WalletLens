import { z } from 'zod'

export const positiveMoneySchema = z.number().min(0, 'Amount cannot be negative')
export const dateSchema = z.string().min(1, 'Date is required')

export function isAllocationValid(start?: string | null, end?: string | null) {
  if (!start || !end) {
    return false
  }

  return new Date(end).getTime() > new Date(start).getTime()
}
