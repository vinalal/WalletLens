import Papa from 'papaparse'
import { parseCsv } from '@/lib/csv'
import type { ExpenseFormValues } from '@/types/domain'

export type ExportableExpense = ExpenseFormValues & { id: string }

export function exportExpensesToJson(expenses: ExportableExpense[]) {
  return JSON.stringify(expenses, null, 2)
}

export function exportExpensesToCsv(expenses: ExportableExpense[]) {
  return Papa.unparse(expenses)
}

export async function importExpensesFromCsv(file: File) {
  const result = await parseCsv<Record<string, string>>(file)
  if (result.errors.length > 0) {
    throw new Error(result.errors[0]?.message ?? 'CSV import failed')
  }

  return result.data
}
