import { supabase } from '@/lib/supabase'
import type { BudgetRow } from '@/types/domain'

export async function listBudgets() {
  const { data, error } = await supabase.from('budgets').select('*').order('period_start', { ascending: false })
  if (error) {
    throw error
  }

  return (data ?? []) as BudgetRow[]
}

export async function saveBudget(input: Partial<BudgetRow> & { user_id: string }) {
  const { data, error } = await supabase.from('budgets').upsert(input).select('*').single()
  if (error) {
    throw error
  }

  return data as BudgetRow
}
