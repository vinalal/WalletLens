import { subMonths, startOfMonth, endOfMonth, format } from 'date-fns'
import { supabase } from '@/lib/supabase'

export async function fetchDashboardOverview(userId: string) {
  const now = new Date()
  const monthStart = startOfMonth(now).toISOString().slice(0, 10)
  const monthEnd = endOfMonth(now).toISOString().slice(0, 10)

  const [currentMonth, currentYear, recurring, renewals, budgets] = await Promise.all([
    supabase.from('expenses').select('amount, purpose, allocation_type, monthly_allocated_amount, merchant, frequency, date').eq('user_id', userId).gte('date', monthStart).lte('date', monthEnd),
    supabase.from('expenses').select('amount, purpose, allocation_type, monthly_allocated_amount, merchant, frequency, date').eq('user_id', userId).gte('date', startOfMonth(subMonths(now, 11)).toISOString().slice(0, 10)),
    supabase.from('expenses').select('amount, purpose, allocation_type, monthly_allocated_amount, merchant, frequency, date').eq('user_id', userId).in('frequency', ['monthly', 'quarterly', 'half_yearly', 'yearly', 'custom']),
    supabase.from('expenses').select('id, amount, merchant, allocation_type, allocation_end, date, category_id, subcategory_id').eq('user_id', userId).not('allocation_end', 'is', null).gte('allocation_end', monthStart).lte('allocation_end', format(endOfMonth(now), 'yyyy-MM-dd')),
    supabase.from('budgets').select('amount, name, currency, scope, period_start, period_end').eq('user_id', userId)
  ])

  if (currentMonth.error) throw currentMonth.error
  if (currentYear.error) throw currentYear.error
  if (recurring.error) throw recurring.error
  if (renewals.error) throw renewals.error
  if (budgets.error) throw budgets.error

  return {
    currentMonth: currentMonth.data ?? [],
    currentYear: currentYear.data ?? [],
    recurring: recurring.data ?? [],
    renewals: renewals.data ?? [],
    budgets: budgets.data ?? []
  }
}
