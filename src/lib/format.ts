import { format, parseISO } from 'date-fns'

export function formatMoney(amount: number | string, currency = 'INR', locale = 'en-IN') {
  const value = typeof amount === 'string' ? Number(amount) : amount
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2
  }).format(Number.isFinite(value) ? value : 0)
}

export function formatShortDate(value: string) {
  return format(parseISO(value), 'dd MMM yyyy')
}

export function formatMonthLabel(value: string) {
  return format(parseISO(`${value}-01`), 'MMM yyyy')
}
