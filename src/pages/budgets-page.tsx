import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useAuth } from '@/context/auth-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { EmptyState } from '@/components/finance/empty-state'
import { listBudgets, saveBudget } from '@/repositories/budget-repository'
import { fetchTaxonomy } from '@/repositories/taxonomy-repository'
import { queryClient } from '@/lib/query-client'
import { formatCurrency } from '@/lib/utils'
import { purposeOptions } from '@/lib/taxonomy'
import type { ExpensePurpose } from '@/types/domain'

interface BudgetFormValues {
  name: string
  scope: 'overall' | 'purpose' | 'category' | 'subcategory'
  purpose: string
  category_id: string
  subcategory_id: string
  amount: number
  currency: string
  period_start: string
  period_end: string
  rollover: boolean
  notes: string
}

export function BudgetsPage() {
  const { profile } = useAuth()
  const [message, setMessage] = useState<string | null>(null)
  const budgetsQuery = useQuery({ queryKey: ['budgets', profile?.id], enabled: Boolean(profile?.id), queryFn: listBudgets })
  const taxonomyQuery = useQuery({ queryKey: ['budgets-taxonomy'], queryFn: fetchTaxonomy })

  const form = useForm<BudgetFormValues>({
    defaultValues: {
      name: '',
      scope: 'overall',
      purpose: '',
      category_id: '',
      subcategory_id: '',
      amount: 0,
      currency: profile?.default_currency ?? 'INR',
      period_start: new Date().toISOString().slice(0, 10),
      period_end: new Date().toISOString().slice(0, 10),
      rollover: false,
      notes: ''
    }
  })

  const mutation = useMutation({
    mutationFn: async (values: BudgetFormValues) => {
      if (!profile?.id) {
        throw new Error('Missing profile')
      }

      await saveBudget({
        user_id: profile.id,
        name: values.name,
        scope: values.scope,
        purpose: values.purpose ? (values.purpose as ExpensePurpose) : null,
        category_id: values.category_id || null,
        subcategory_id: values.subcategory_id || null,
        amount: values.amount.toString(),
        currency: values.currency,
        period_start: values.period_start,
        period_end: values.period_end,
        rollover: values.rollover,
        notes: values.notes || null
      })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['budgets'] })
      setMessage('Budget saved.')
      form.reset()
    }
  })

  const categories = taxonomyQuery.data?.categories ?? []
  const subcategories = taxonomyQuery.data?.subcategories ?? []

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Budgets</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight">Budget guardrails</h1>
        <p className="mt-2 text-muted-foreground">Set spending targets at overall, purpose, category, or subcategory level.</p>
      </div>

      {message ? <div className="rounded-2xl border border-border/70 bg-card px-4 py-3 text-sm">{message}</div> : null}

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <CardHeader>
            <CardTitle>Add budget</CardTitle>
            <CardDescription>Choose a scope and define a spending ceiling.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={form.handleSubmit((values) => void mutation.mutateAsync(values))}>
              <div className="space-y-2"><Label>Name</Label><Input {...form.register('name')} /></div>
              <div className="space-y-2"><Label>Scope</Label><Select {...form.register('scope')}><option value="overall">Overall</option><option value="purpose">Purpose</option><option value="category">Category</option><option value="subcategory">Subcategory</option></Select></div>
              <div className="space-y-2"><Label>Purpose</Label><Select {...form.register('purpose')}><option value="">All</option>{purposeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select></div>
              <div className="space-y-2"><Label>Category</Label><Select {...form.register('category_id')}><option value="">Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</Select></div>
              <div className="space-y-2"><Label>Subcategory</Label><Select {...form.register('subcategory_id')}><option value="">Select subcategory</option>{subcategories.map((subcategory) => <option key={subcategory.id} value={subcategory.id}>{subcategory.name}</option>)}</Select></div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2"><Label>Amount</Label><Input type="number" min="0" step="0.01" {...form.register('amount', { valueAsNumber: true })} /></div>
                <div className="space-y-2"><Label>Currency</Label><Input {...form.register('currency')} /></div>
                <div className="space-y-2"><Label>Period start</Label><Input type="date" {...form.register('period_start')} /></div>
                <div className="space-y-2"><Label>Period end</Label><Input type="date" {...form.register('period_end')} /></div>
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...form.register('rollover')} /> Rollover unspent amount</label>
              <div className="space-y-2"><Label>Notes</Label><Input {...form.register('notes')} /></div>
              <Button type="submit" disabled={mutation.isPending}>Save budget</Button>
            </form>
          </CardContent>
        </Card>

        {budgetsQuery.data?.length ? (
          <div className="space-y-4">
            {budgetsQuery.data.map((budget) => (
              <Card key={budget.id}>
                <CardHeader>
                  <CardTitle>{budget.name}</CardTitle>
                  <CardDescription>{budget.scope}</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-2 md:grid-cols-2">
                  <p className="text-sm text-muted-foreground">Amount</p><p className="text-sm font-medium">{formatCurrency(Number(budget.amount), budget.currency)}</p>
                  <p className="text-sm text-muted-foreground">Period</p><p className="text-sm font-medium">{budget.period_start} to {budget.period_end}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState title="No budgets yet" description="Create one to track budget remaining on the dashboard." />
        )}
      </div>
    </div>
  )
}