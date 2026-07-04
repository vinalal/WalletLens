import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useAuth } from '@/context/auth-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EmptyState } from '@/components/finance/empty-state'
import { listAssets, saveAsset } from '@/repositories/asset-repository'
import { queryClient } from '@/lib/query-client'
import { formatCurrency } from '@/lib/utils'

interface AssetFormValues {
  name: string
  asset_type: string
  current_value: number
  purchase_value?: number
  quantity: number
  acquired_on?: string
  maturity_date?: string
  notes?: string
}

export function AssetsPage() {
  const { profile } = useAuth()
  const [message, setMessage] = useState<string | null>(null)
  const assetsQuery = useQuery({ queryKey: ['assets', profile?.id], enabled: Boolean(profile?.id), queryFn: listAssets })

  const form = useForm<AssetFormValues>({
    defaultValues: {
      name: '',
      asset_type: '',
      current_value: 0,
      purchase_value: undefined,
      quantity: 1,
      acquired_on: '',
      maturity_date: '',
      notes: ''
    }
  })

  const mutation = useMutation({
    mutationFn: async (values: AssetFormValues) => {
      if (!profile?.id) {
        throw new Error('Missing profile')
      }

      await saveAsset({
        user_id: profile.id,
        ...values,
        current_value: values.current_value.toString(),
        purchase_value: values.purchase_value !== undefined ? values.purchase_value.toString() : null,
        quantity: values.quantity.toString(),
        acquired_on: values.acquired_on || null,
        maturity_date: values.maturity_date || null,
        notes: values.notes || null
      })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['assets'] })
      setMessage('Asset saved.')
      form.reset()
    }
  })

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Balance sheet</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight">Assets</h1>
        <p className="mt-2 text-muted-foreground">Track savings, investments, and tangible holdings.</p>
      </div>

      {message ? <div className="rounded-2xl border border-border/70 bg-card px-4 py-3 text-sm">{message}</div> : null}

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Add asset</CardTitle>
            <CardDescription>Record current value and optional acquisition metadata.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={form.handleSubmit((values) => void mutation.mutateAsync(values))}>
              <div className="space-y-2"><Label>Name</Label><Input {...form.register('name')} /></div>
              <div className="space-y-2"><Label>Type</Label><Input {...form.register('asset_type')} placeholder="Bank balance, mutual fund, gold" /></div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2"><Label>Current value</Label><Input type="number" step="0.01" min="0" {...form.register('current_value', { valueAsNumber: true })} /></div>
                <div className="space-y-2"><Label>Purchase value</Label><Input type="number" step="0.01" min="0" {...form.register('purchase_value', { valueAsNumber: true })} /></div>
                <div className="space-y-2"><Label>Quantity</Label><Input type="number" step="0.0001" min="0" {...form.register('quantity', { valueAsNumber: true })} /></div>
                <div className="space-y-2"><Label>Acquired on</Label><Input type="date" {...form.register('acquired_on')} /></div>
                <div className="space-y-2"><Label>Maturity date</Label><Input type="date" {...form.register('maturity_date')} /></div>
              </div>
              <div className="space-y-2"><Label>Notes</Label><Input {...form.register('notes')} /></div>
              <Button type="submit" disabled={mutation.isPending}>Save asset</Button>
            </form>
          </CardContent>
        </Card>

        {assetsQuery.data?.length ? (
          <div className="space-y-4">
            {assetsQuery.data.map((asset) => (
              <Card key={asset.id}>
                <CardHeader>
                  <CardTitle>{asset.name}</CardTitle>
                  <CardDescription>{asset.asset_type}</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-2 md:grid-cols-2">
                  <p className="text-sm text-muted-foreground">Current value</p><p className="text-sm font-medium">{formatCurrency(Number(asset.current_value), profile?.default_currency ?? 'INR')}</p>
                  <p className="text-sm text-muted-foreground">Quantity</p><p className="text-sm font-medium">{asset.quantity}</p>
                  <p className="text-sm text-muted-foreground">Acquired on</p><p className="text-sm font-medium">{asset.acquired_on ?? '—'}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState title="No assets yet" description="Add your first asset to build a fuller balance sheet." />
        )}
      </div>
    </div>
  )
}