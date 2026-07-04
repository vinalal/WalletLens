import { useMutation, useQuery } from '@tanstack/react-query'
import { ChangeEvent, useState } from 'react'
import { useAuth } from '@/context/auth-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { InlineNotice } from '@/components/ui/toast'
import { fetchTaxonomy } from '@/repositories/taxonomy-repository'
import { loadExpenses, saveExpense } from '@/services/expense-service'
import { exportExpensesToJson, importExpensesFromCsv } from '@/services/import-export-service'
import { updateCurrencyPreference, updateThemePreference } from '@/services/settings-service'
import { queryClient } from '@/lib/query-client'
import { isSupabaseConfigured } from '@/lib/supabase'
import type { ExpenseFormValues, TagRow } from '@/types/domain'
import type { ExportableExpense } from '@/services/import-export-service'
import { useTheme } from '@/context/theme-context'
import { downloadCsv } from '@/lib/csv'

const purposeValues = ['needs', 'wants', 'financial', 'investment', 'taxes', 'gifts', 'business'] as const
const frequencyValues = ['daily', 'weekly', 'monthly', 'quarterly', 'half_yearly', 'yearly', 'custom', 'one_time'] as const
const essentialityValues = ['essential', 'important', 'discretionary'] as const
const allocationValues = ['none', 'annual', 'custom'] as const

export function SettingsPage() {
  const { profile, refreshProfile } = useAuth()
  const { theme, setTheme } = useTheme()
  const [currency, setCurrency] = useState(profile?.default_currency ?? 'INR')
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)

  const expensesQuery = useQuery({
    queryKey: ['settings-expenses', profile?.id],
    enabled: Boolean(profile?.id),
    queryFn: () => loadExpenses({})
  })
  useQuery({ queryKey: ['settings-taxonomy'], queryFn: fetchTaxonomy })

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!profile?.id) {
        throw new Error('Missing profile')
      }

      await Promise.all([
        updateCurrencyPreference(profile.id, currency),
        updateThemePreference(profile.id, theme)
      ])
      await refreshProfile()
    },
    onSuccess: () => setStatusMessage('Preferences saved.')
  })

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !profile?.id) {
      return
    }

    setImporting(true)
    setStatusMessage(null)
    try {
      const rows = await importExpensesFromCsv(file)
      for (const row of rows) {
        const values: ExpenseFormValues = {
          date: row.date,
          amount: Number(row.amount),
          currency: row.currency ?? currency,
          purpose: purposeValues.includes(row.purpose as (typeof purposeValues)[number]) ? (row.purpose as ExpenseFormValues['purpose']) : 'needs',
          category_id: row.category_id,
          subcategory_id: row.subcategory_id,
          custom_subcategory: row.custom_subcategory || null,
          merchant: row.merchant || null,
          payment_method: row.payment_method || null,
          frequency: frequencyValues.includes(row.frequency as (typeof frequencyValues)[number]) ? (row.frequency as ExpenseFormValues['frequency']) : 'one_time',
          essentiality: essentialityValues.includes(row.essentiality as (typeof essentialityValues)[number]) ? (row.essentiality as ExpenseFormValues['essentiality']) : 'essential',
          planned: String(row.planned) === 'true',
          shared: String(row.shared) === 'true',
          allocation_type: allocationValues.includes(row.allocation_type as (typeof allocationValues)[number]) ? (row.allocation_type as ExpenseFormValues['allocation_type']) : 'none',
          allocation_months: row.allocation_months ? Number(row.allocation_months) : null,
          allocation_start: row.allocation_start || null,
          allocation_end: row.allocation_end || null,
          asset_life_months: row.asset_life_months ? Number(row.asset_life_months) : null,
          notes: row.notes || null,
          tag_names: typeof row.tag_names === 'string' ? row.tag_names.split(',').map((tag) => tag.trim()).filter(Boolean) : []
        }

        await saveExpense(profile.id, values)
      }

      await queryClient.invalidateQueries({ queryKey: ['expenses'] })
      setStatusMessage(`Imported ${rows.length} rows.`)
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Import failed')
    } finally {
      setImporting(false)
      event.target.value = ''
    }
  }

  const exportExpenses = async (kind: 'csv' | 'json') => {
    const rows = expensesQuery.data ?? []
    if (rows.length === 0) {
      setStatusMessage('Nothing to export yet.')
      return
    }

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

    if (kind === 'csv') {
      downloadCsv('walletlens-expenses.csv', flattened)
      setStatusMessage('CSV export downloaded.')
      return
    }

    const blob = new Blob([exportExpensesToJson(flattened)], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'walletlens-expenses.json'
    anchor.click()
    URL.revokeObjectURL(url)
    setStatusMessage('JSON export downloaded.')
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Settings</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight">Workspace preferences</h1>
        <p className="mt-2 text-muted-foreground">Control currency, theme, and data portability.</p>
      </div>

      {!isSupabaseConfigured ? <InlineNotice title="Supabase not configured" description="Set your environment variables to enable auth and persistence." /> : null}

      {statusMessage ? <InlineNotice title="Status" description={statusMessage} /> : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
            <CardDescription>Theme and default currency are stored in your user profile.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Default currency</label>
              <Input value={currency} onChange={(event) => setCurrency(event.target.value)} placeholder="INR" />
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-border/70 px-4 py-3">
              <div>
                <p className="font-medium">Dark mode</p>
                <p className="text-sm text-muted-foreground">Toggle the app theme instantly.</p>
              </div>
              <Switch checked={theme === 'dark'} onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')} />
            </div>
            <Button onClick={() => void saveMutation.mutateAsync()} disabled={saveMutation.isPending}>
              Save preferences
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Import and export</CardTitle>
            <CardDescription>Work with the app's own CSV/JSON format.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => void exportExpenses('csv')}>Export CSV</Button>
              <Button variant="secondary" onClick={() => void exportExpenses('json')}>Export JSON</Button>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Import CSV</label>
              <Input type="file" accept=".csv" onChange={(event) => void handleImport(event)} disabled={importing} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}