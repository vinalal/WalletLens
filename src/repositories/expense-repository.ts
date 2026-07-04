import { supabase } from '@/lib/supabase'
import type { ExpenseFilters, ExpenseFormValues, ExpenseRow, ExpenseWithRelations } from '@/types/domain'

export async function listExpenses(filters: ExpenseFilters = {}) {
  let query = supabase.from('expenses').select('*').order('date', { ascending: false }).order('created_at', { ascending: false })

  if (filters.startDate) {
    query = query.gte('date', filters.startDate)
  }

  if (filters.endDate) {
    query = query.lte('date', filters.endDate)
  }

  if (filters.minAmount !== undefined) {
    query = query.gte('amount', filters.minAmount)
  }

  if (filters.maxAmount !== undefined) {
    query = query.lte('amount', filters.maxAmount)
  }

  if (filters.purpose && filters.purpose !== 'all') {
    query = query.eq('purpose', filters.purpose)
  }

  if (filters.categoryId && filters.categoryId !== 'all') {
    query = query.eq('category_id', filters.categoryId)
  }

  if (filters.subcategoryId && filters.subcategoryId !== 'all') {
    query = query.eq('subcategory_id', filters.subcategoryId)
  }

  if (filters.frequency && filters.frequency !== 'all') {
    query = query.eq('frequency', filters.frequency)
  }

  if (filters.paymentMethod) {
    query = query.ilike('payment_method', `%${filters.paymentMethod}%`)
  }

  if (filters.merchant) {
    query = query.ilike('merchant', `%${filters.merchant}%`)
  }

  if (filters.search) {
    query = query.or(
      [
        `merchant.ilike.%${filters.search}%`,
        `notes.ilike.%${filters.search}%`,
        `purpose.ilike.%${filters.search}%`,
        `custom_subcategory.ilike.%${filters.search}%`
      ].join(',')
    )
  }

  const { data, error } = await query
  if (error) {
    throw error
  }

  return (data ?? []) as ExpenseRow[]
}

export async function getExpenseById(id: string) {
  const { data, error } = await supabase.from('expenses').select('*').eq('id', id).maybeSingle()
  if (error) {
    throw error
  }

  return (data ?? null) as ExpenseRow | null
}

export async function createExpense(input: Omit<ExpenseFormValues, 'amount'> & { amount: number; user_id?: string }) {
  const payload = {
    date: input.date,
    amount: input.amount,
    currency: input.currency,
    purpose: input.purpose,
    category_id: input.category_id,
    subcategory_id: input.subcategory_id,
    custom_subcategory: input.custom_subcategory ?? null,
    merchant: input.merchant ?? null,
    payment_method: input.payment_method ?? null,
    frequency: input.frequency,
    essentiality: input.essentiality,
    planned: input.planned,
    shared: input.shared,
    allocation_type: input.allocation_type,
    allocation_months: input.allocation_months ?? null,
    allocation_start: input.allocation_start ?? null,
    allocation_end: input.allocation_end ?? null,
    asset_life_months: input.asset_life_months ?? null,
    notes: input.notes ?? null,
    user_id: input.user_id
  }

  const { data, error } = await supabase.from('expenses').insert(payload).select('*').single()
  if (error) {
    throw error
  }

  return data as ExpenseRow
}

export async function updateExpense(id: string, input: Partial<ExpenseFormValues>) {
  const payload = {
    ...input,
    custom_subcategory: input.custom_subcategory ?? null,
    merchant: input.merchant ?? null,
    payment_method: input.payment_method ?? null,
    allocation_months: input.allocation_months ?? null,
    allocation_start: input.allocation_start ?? null,
    allocation_end: input.allocation_end ?? null,
    asset_life_months: input.asset_life_months ?? null,
    notes: input.notes ?? null
  }

  const { data, error } = await supabase.from('expenses').update(payload).eq('id', id).select('*').single()
  if (error) {
    throw error
  }

  return data as ExpenseRow
}

export async function deleteExpense(id: string) {
  const { error } = await supabase.from('expenses').delete().eq('id', id)
  if (error) {
    throw error
  }
}

export async function fetchExpenseTags(expenseIds: string[]) {
  if (expenseIds.length === 0) {
    return []
  }

  const { data, error } = await supabase
    .from('expense_tags')
    .select('expense_id, tag:tags(*)')
    .in('expense_id', expenseIds)

  if (error) {
    throw error
  }

  return data ?? []
}

export async function fetchExpensesWithRelations(filters: ExpenseFilters = {}) {
  const expenses = await listExpenses(filters)
  const expenseIds = expenses.map((expense) => expense.id)
  const [categoriesResult, subcategoriesResult, tagsResult] = await Promise.all([
    supabase.from('categories').select('*'),
    supabase.from('subcategories').select('*'),
    fetchExpenseTags(expenseIds)
  ])

  if (categoriesResult.error) throw categoriesResult.error
  if (subcategoriesResult.error) throw subcategoriesResult.error

  const categoryMap = new Map((categoriesResult.data ?? []).map((category) => [category.id, category]))
  const subcategoryMap = new Map((subcategoriesResult.data ?? []).map((subcategory) => [subcategory.id, subcategory]))
  const tagsByExpenseId = new Map<string, Array<{ tag: unknown }>>()

  for (const item of tagsResult) {
    const current = tagsByExpenseId.get(item.expense_id) ?? []
    current.push(item as { tag: unknown })
    tagsByExpenseId.set(item.expense_id, current)
  }

  return expenses.map((expense) => ({
    ...expense,
    category: categoryMap.get(expense.category_id) ?? null,
    subcategory: subcategoryMap.get(expense.subcategory_id) ?? null,
    tags: (tagsByExpenseId.get(expense.id) ?? []).map((item) => item.tag as never)
  })) as ExpenseWithRelations[]
}
