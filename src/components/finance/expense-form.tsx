import { useEffect, useMemo, useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { expenseFormSchema } from '@/services/expense-service'
import { essentialityOptions, allocationOptions, frequencyOptions, purposeOptions } from '@/lib/taxonomy'
import { fetchCategories, fetchSubcategories } from '@/repositories/taxonomy-repository'
import type { ExpenseFormValues } from '@/types/domain'
import { useQuery } from '@tanstack/react-query'
import { InlineNotice } from '@/components/ui/toast'

const defaultValues: ExpenseFormValues = {
  date: new Date().toISOString().slice(0, 10),
  amount: 0,
  currency: 'INR',
  purpose: 'needs',
  category_id: '',
  subcategory_id: '',
  custom_subcategory: null,
  merchant: null,
  payment_method: null,
  frequency: 'one_time',
  essentiality: 'essential',
  planned: false,
  shared: false,
  allocation_type: 'none',
  allocation_months: null,
  allocation_start: null,
  allocation_end: null,
  asset_life_months: null,
  notes: null,
  tag_names: []
}

export function ExpenseForm({
  initialValue,
  onSubmit,
  saving,
  submitLabel = 'Save expense'
}: {
  initialValue?: ExpenseFormValues & { id?: string }
  onSubmit: (values: ExpenseFormValues) => Promise<void> | void
  saving?: boolean
  submitLabel?: string
}) {
  const { data: categories = [] } = useQuery({ queryKey: ['taxonomy', 'categories'], queryFn: fetchCategories })
  const { data: subcategories = [] } = useQuery({ queryKey: ['taxonomy', 'subcategories'], queryFn: fetchSubcategories })
  const [tagText, setTagText] = useState(initialValue?.tag_names.join(', ') ?? '')

  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema) as Resolver<ExpenseFormValues>,
    defaultValues: initialValue ?? defaultValues
  })

  const purpose = form.watch('purpose')
  const categoryId = form.watch('category_id')
  const subcategoryId = form.watch('subcategory_id')
  const allocationType = form.watch('allocation_type')
  const availableCategories = useMemo(() => categories.filter((item) => item.purpose === purpose), [categories, purpose])
  const availableSubcategories = useMemo(() => subcategories.filter((item) => item.category_id === categoryId), [subcategories, categoryId])
  const selectedSubcategory = useMemo(() => subcategories.find((item) => item.id === subcategoryId), [subcategories, subcategoryId])

  useEffect(() => {
    if (!initialValue) {
      return
    }

    form.reset(initialValue)
    setTagText(initialValue.tag_names.join(', '))
  }, [form, initialValue])

  useEffect(() => {
    if (selectedSubcategory?.id && selectedSubcategory.category_id !== categoryId) {
      form.setValue('subcategory_id', '')
    }
  }, [categoryId, form, selectedSubcategory?.category_id, selectedSubcategory?.id])

  return (
    <form
      className="space-y-5"
      onSubmit={form.handleSubmit(async (values) => {
        await onSubmit({
          ...values,
          tag_names: tagText
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean)
        } as ExpenseFormValues)
      })}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Date</Label>
          <Input type="date" {...form.register('date')} />
          {form.formState.errors.date ? <p className="text-xs text-destructive">{form.formState.errors.date.message}</p> : null}
        </div>
        <div className="space-y-2">
          <Label>Amount</Label>
          <Input type="number" step="0.01" min="0" {...form.register('amount', { valueAsNumber: true })} />
          {form.formState.errors.amount ? <p className="text-xs text-destructive">{form.formState.errors.amount.message}</p> : null}
        </div>
        <div className="space-y-2">
          <Label>Currency</Label>
          <Input {...form.register('currency')} />
        </div>
        <div className="space-y-2">
          <Label>Purpose</Label>
          <Select {...form.register('purpose')}>
            {purposeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Category</Label>
          <Select {...form.register('category_id')}>
            <option value="">Select category</option>
            {availableCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Subcategory</Label>
          <Select {...form.register('subcategory_id')}>
            <option value="">Select subcategory</option>
            {availableSubcategories.map((subcategory) => (
              <option key={subcategory.id} value={subcategory.id}>
                {subcategory.name}
              </option>
            ))}
          </Select>
        </div>
        {selectedSubcategory?.name === 'Other' ? (
          <div className="space-y-2 md:col-span-2">
            <Label>Custom subcategory</Label>
            <Input placeholder="Describe the custom subcategory" {...form.register('custom_subcategory')} />
          </div>
        ) : null}
        <div className="space-y-2">
          <Label>Merchant</Label>
          <Input placeholder="Merchant or vendor" {...form.register('merchant')} />
        </div>
        <div className="space-y-2">
          <Label>Payment method</Label>
          <Input placeholder="UPI, card, cash" {...form.register('payment_method')} />
        </div>
        <div className="space-y-2">
          <Label>Frequency</Label>
          <Select {...form.register('frequency')}>
            {frequencyOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Essentiality</Label>
          <Select {...form.register('essentiality')}>
            {essentialityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex items-center gap-6 rounded-2xl border border-border/70 px-4 py-3 md:col-span-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...form.register('planned')} /> Planned
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...form.register('shared')} /> Shared
          </label>
        </div>
        <div className="space-y-2">
          <Label>Allocation type</Label>
          <Select {...form.register('allocation_type')}>
            {allocationOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        {allocationType !== 'none' ? (
          <>
            <div className="space-y-2">
              <Label>Allocation months</Label>
              <Input type="number" min="1" step="1" {...form.register('allocation_months', { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <Label>Allocation start</Label>
              <Input type="date" {...form.register('allocation_start')} />
            </div>
            <div className="space-y-2">
              <Label>Allocation end</Label>
              <Input type="date" {...form.register('allocation_end')} />
            </div>
          </>
        ) : null}
        <div className="space-y-2">
          <Label>Asset life months</Label>
          <Input type="number" min="1" step="1" {...form.register('asset_life_months', { valueAsNumber: true })} />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label>Tags</Label>
          <Input
            value={tagText}
            onChange={(event) => setTagText(event.target.value)}
            placeholder="Vacation, Goa, Office"
          />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label>Notes</Label>
          <Textarea rows={4} placeholder="Optional notes" {...form.register('notes')} />
        </div>
      </div>

      {form.formState.errors.root ? (
        <InlineNotice title="Validation error" description={form.formState.errors.root.message} />
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : submitLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            form.reset(defaultValues)
            setTagText('')
          }}
        >
          Reset
        </Button>
      </div>
    </form>
  )
}