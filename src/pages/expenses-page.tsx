import { useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Download, FileJson, Upload } from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { ExpenseFiltersPanel } from '@/components/finance/expense-filters'
import { ExpenseForm } from '@/components/finance/expense-form'
import { ExpenseTable } from '@/components/finance/expense-table'
import { EmptyState } from '@/components/finance/empty-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { InlineNotice } from '@/components/ui/toast'
import { fetchTaxonomy } from '@/repositories/taxonomy-repository'
import { loadExpenses, removeExpense, saveExpense } from '@/services/expense-service'
import { exportExpensesToCsv, importExpensesFromCsv } from '@/services/import-export-service'
import type { ExportableExpense } from '@/services/import-export-service'
import type { ExpenseFilters, ExpenseFormValues, ExpenseWithRelations, TagRow } from '@/types/domain'
import { queryClient } from '@/lib/query-client'

function toExpenseFormValues(expense: ExpenseWithRelations): ExpenseFormValues {
  return {
    date: expense.date,
    amount: Number(expense.amount),
    currency: expense.currency,
    purpose: expense.purpose,
    category_id: expense.category_id,
    subcategory_id: expense.subcategory_id,
    custom_subcategory: expense.custom_subcategory,
    merchant: expense.merchant,
    payment_method: expense.payment_method,
    frequency: expense.frequency,
    essentiality: expense.essentiality,
    planned: expense.planned,
    shared: expense.shared,
    allocation_type: expense.allocation_type,
    allocation_months: expense.allocation_months,
    allocation_start: expense.allocation_start,
    allocation_end: expense.allocation_end,
    asset_life_months: expense.asset_life_months,
    notes: expense.notes,
    tag_names: expense.tags.map((tag) => tag.name)
  }
}

export function ExpensesPage() {
  const { profile } = useAuth()
  const userId = profile?.id ?? ''
  const [filters, setFilters] = useState<ExpenseFilters>({})
  const [selectedExpense, setSelectedExpense] = useState<ExpenseWithRelations | null>(null)
  const [importMessage, setImportMessage] = useState<string | null>(null)

  const { data: taxonomy } = useQuery({ queryKey: ['taxonomy'], queryFn: fetchTaxonomy })
  const expensesQuery = useQuery({
    queryKey: ['expenses', userId, filters],
    enabled: Boolean(userId),
    queryFn: () => loadExpenses(filters)
  })

  const saveMutation = useMutation({
    mutationFn: async (values: ExpenseFormValues) => saveExpense(userId, values, selectedExpense?.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['expenses'] })
      await queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] })
      setSelectedExpense(null)
    }
  })

  const deleteMutation = useMutation({
    mutationFn: removeExpense,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['expenses'] })
      await queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] })
    }
  })

  const exportRows = useMemo(() => expensesQuery.data ?? [], [expensesQuery.data])

  const handleImport = async (file: File) => {
    const rows = await importExpensesFromCsv(file)
    for (const row of rows) {
      const parsed = {
        date: row.date,
        amount: Number(row.amount),
        currency: row.currency,
        purpose: row.purpose as ExpenseFormValues['purpose'],
        category_id: row.category_id,
        subcategory_id: row.subcategory_id,
        custom_subcategory: row.custom_subcategory || null,
        merchant: row.merchant || null,
        payment_method: row.payment_method || null,
        frequency: row.frequency as ExpenseFormValues['frequency'],
        essentiality: (row.essentiality as ExpenseFormValues['essentiality']) ?? 'essential',
        planned: row.planned === 'true',
        shared: row.shared === 'true',
        allocation_type: (row.allocation_type as ExpenseFormValues['allocation_type']) ?? 'none',
        allocation_months: row.allocation_months ? Number(row.allocation_months) : null,
        allocation_start: row.allocation_start || null,
        allocation_end: row.allocation_end || null,
        asset_life_months: row.asset_life_months ? Number(row.asset_life_months) : null,
        notes: row.notes || null,
        tag_names: row.tag_names ? String(row.tag_names).split(',').map((tag) => tag.trim()).filter(Boolean) : []
      }

      const validation = await saveExpense(userId, parsed)
      void validation
    }

    await queryClient.invalidateQueries({ queryKey: ['expenses'] })
    setImportMessage(`Imported ${rows.length} expense rows.`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Ledger</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight">Expenses</h1>
          <p className="mt-2 max-w-3xl text-muted-foreground">Capture allocation-aware spending, tags, merchants, and recurring commitments without duplicating records.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => exportRows.length > 0 && downloadJson(exportRows)}>
            <FileJson className="h-4 w-4" />
            Export JSON
          </Button>
          <Button variant="secondary" onClick={() => exportRows.length > 0 && downloadCsv(exportRows)}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-border bg-background px-4 py-2 text-sm font-medium">
            <Upload className="h-4 w-4" />
            Import CSV
            <input type="file" accept=".csv" className="hidden" onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) {
                void handleImport(file)
              }
            }} />
          </label>
        </div>
      </div>

      {importMessage ? <InlineNotice title="Import complete" description={importMessage} /> : null}

      {taxonomy ? (
        <ExpenseFiltersPanel
          value={filters}
          onChange={setFilters}
          categories={taxonomy.categories}
          subcategories={taxonomy.subcategories}
        />
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <CardHeader>
            <CardTitle>{selectedExpense ? 'Edit expense' : 'Add expense'}</CardTitle>
            <CardDescription>{selectedExpense ? 'Update a saved transaction.' : 'Record a new transaction or commitment.'}</CardDescription>
          </CardHeader>
          <CardContent>
            <ExpenseForm
              initialValue={selectedExpense ? toExpenseFormValues(selectedExpense) : undefined}
              onSubmit={async (values) => {
                await saveMutation.mutateAsync(values)
              }}
              saving={saveMutation.isPending}
              submitLabel={selectedExpense ? 'Update expense' : 'Save expense'}
            />
          </CardContent>
        </Card>

        <div className="space-y-4">
          {expensesQuery.data?.length ? (
            <ExpenseTable
              expenses={expensesQuery.data}
              onEdit={(expense) => setSelectedExpense(expense)}
              onDelete={(expense) => {
                if (window.confirm('Delete this expense?')) {
                  void deleteMutation.mutateAsync(expense.id)
                }
              }}
            />
          ) : (
            <EmptyState title="No expenses yet" description="Use the form to capture the first entry." />
          )}
        </div>
      </div>
    </div>
  )
}

function downloadJson(rows: unknown[]) {
  const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'walletlens-expenses.json'
  anchor.click()
  URL.revokeObjectURL(url)
}

function downloadCsv(rows: ExpenseWithRelations[]) {
  const flattened: ExportableExpense[] = rows.map((expense) => ({
    id: expense.id,
    date: expense.date,
    amount: Number(expense.amount),
    currency: expense.currency,
    purpose: expense.purpose,
    category_id: expense.category_id,
    subcategory_id: expense.subcategory_id,
    custom_subcategory: expense.custom_subcategory,
    merchant: expense.merchant,
    payment_method: expense.payment_method,
    frequency: expense.frequency,
    essentiality: expense.essentiality,
    planned: expense.planned,
    shared: expense.shared,
    allocation_type: expense.allocation_type,
    allocation_months: expense.allocation_months,
    allocation_start: expense.allocation_start,
    allocation_end: expense.allocation_end,
    asset_life_months: expense.asset_life_months,
    notes: expense.notes,
    tag_names: expense.tags.map((tag: TagRow) => tag.name)
  }))
  const csv = exportExpensesToCsv(flattened)
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'walletlens-expenses.csv'
  anchor.click()
  URL.revokeObjectURL(url)
}
