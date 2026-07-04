import { z } from 'zod'
import { createExpense, deleteExpense, fetchExpensesWithRelations, updateExpense } from '@/repositories/expense-repository'
import { clearExpenseTags, createTag, linkExpenseTags } from '@/repositories/tag-repository'
import type { ExpenseFilters, ExpenseFormValues } from '@/types/domain'

export const expenseFormSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  amount: z.number().min(0, 'Amount cannot be negative'),
  currency: z.string().min(1, 'Currency is required'),
  purpose: z.enum(['needs', 'wants', 'financial', 'investment', 'taxes', 'gifts', 'business']),
  category_id: z.string().min(1, 'Category is required'),
  subcategory_id: z.string().min(1, 'Subcategory is required'),
  custom_subcategory: z.string().trim().optional().nullable(),
  merchant: z.string().trim().optional().nullable(),
  payment_method: z.string().trim().optional().nullable(),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'quarterly', 'half_yearly', 'yearly', 'custom', 'one_time']),
  essentiality: z.enum(['essential', 'important', 'discretionary']),
  planned: z.boolean(),
  shared: z.boolean(),
  allocation_type: z.enum(['none', 'annual', 'custom']),
  allocation_months: z.number().int().positive().optional().nullable(),
  allocation_start: z.string().optional().nullable(),
  allocation_end: z.string().optional().nullable(),
  asset_life_months: z.number().int().positive().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
  tag_names: z.array(z.string().trim().min(1)).default([])
}).superRefine((value, ctx) => {
  if (value.frequency !== 'one_time' && !value.frequency) {
    ctx.addIssue({ code: 'custom', message: 'Recurring expenses require a frequency', path: ['frequency'] })
  }

  if (value.allocation_type !== 'none') {
    if (!value.allocation_months || value.allocation_months <= 0) {
      ctx.addIssue({ code: 'custom', message: 'Allocation months must be greater than zero', path: ['allocation_months'] })
    }

    if (!value.allocation_start || !value.allocation_end) {
      ctx.addIssue({ code: 'custom', message: 'Allocation dates are required', path: ['allocation_end'] })
    }

    if (value.allocation_start && value.allocation_end && new Date(value.allocation_end) <= new Date(value.allocation_start)) {
      ctx.addIssue({ code: 'custom', message: 'Allocation end must be after start', path: ['allocation_end'] })
    }
  }
})

export function toExpensePayload(values: ExpenseFormValues) {
  return {
    ...values,
    custom_subcategory: values.custom_subcategory?.trim() || null,
    merchant: values.merchant?.trim() || null,
    payment_method: values.payment_method?.trim() || null,
    notes: values.notes?.trim() || null,
    allocation_months: values.allocation_months ?? null,
    allocation_start: values.allocation_start ?? null,
    allocation_end: values.allocation_end ?? null,
    asset_life_months: values.asset_life_months ?? null,
    tag_names: values.tag_names.filter(Boolean)
  }
}

export async function loadExpenses(filters: ExpenseFilters) {
  return fetchExpensesWithRelations(filters)
}

export async function saveExpense(userId: string, values: ExpenseFormValues, expenseId?: string) {
  const payload = toExpensePayload(values)
  const normalizedTagNames = payload.tag_names.map((tag) => tag.trim()).filter(Boolean)

  if (expenseId) {
    const expense = await updateExpense(expenseId, payload)
    const tags = await Promise.all(normalizedTagNames.map((tagName) => createTag(userId, tagName)))
    await clearExpenseTags(expenseId)
    await linkExpenseTags(expense.id, tags.map((tag) => tag.id))
    return expense
  }

  const expense = await createExpense({ ...payload, user_id: userId })
  const tags = await Promise.all(normalizedTagNames.map((tagName) => createTag(userId, tagName)))
  await linkExpenseTags(expense.id, tags.map((tag) => tag.id))
  return expense
}

export async function removeExpense(id: string) {
  return deleteExpense(id)
}
