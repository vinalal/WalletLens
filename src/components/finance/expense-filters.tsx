import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { purposeOptions, frequencyOptions } from '@/lib/taxonomy'
import type { ExpenseFilters } from '@/types/domain'

interface FilterFormValues {
  search: string
  startDate: string
  endDate: string
  minAmount: string
  maxAmount: string
  purpose: ExpenseFilters['purpose'] | 'all'
  categoryId: string | 'all'
  subcategoryId: string | 'all'
  frequency: ExpenseFilters['frequency'] | 'all'
  paymentMethod: string
}

export function ExpenseFiltersPanel({
  value,
  onChange,
  categories,
  subcategories
}: {
  value: ExpenseFilters
  onChange: (next: ExpenseFilters) => void
  categories: Array<{ id: string; name: string; purpose: string }>
  subcategories: Array<{ id: string; name: string; category_id: string }>
}) {
  const { register, handleSubmit, watch, reset } = useForm<FilterFormValues>({
    defaultValues: {
      search: value.search ?? '',
      startDate: value.startDate ?? '',
      endDate: value.endDate ?? '',
      minAmount: value.minAmount?.toString() ?? '',
      maxAmount: value.maxAmount?.toString() ?? '',
      purpose: value.purpose ?? 'all',
      categoryId: value.categoryId ?? 'all',
      subcategoryId: value.subcategoryId ?? 'all',
      frequency: value.frequency ?? 'all',
      paymentMethod: value.paymentMethod ?? ''
    }
  })

  useEffect(() => {
    reset({
      search: value.search ?? '',
      startDate: value.startDate ?? '',
      endDate: value.endDate ?? '',
      minAmount: value.minAmount?.toString() ?? '',
      maxAmount: value.maxAmount?.toString() ?? '',
      purpose: value.purpose ?? 'all',
      categoryId: value.categoryId ?? 'all',
      subcategoryId: value.subcategoryId ?? 'all',
      frequency: value.frequency ?? 'all',
      paymentMethod: value.paymentMethod ?? ''
    })
  }, [reset, value])

  const selectedCategory = watch('categoryId')
  const filteredSubcategories = selectedCategory === 'all' ? subcategories : subcategories.filter((subcategory) => subcategory.category_id === selectedCategory)

  return (
    <form
      className="grid gap-3 rounded-3xl border border-border/70 bg-background p-4 md:grid-cols-2 xl:grid-cols-5"
      onSubmit={handleSubmit((formValues) => {
        onChange({
          search: formValues.search || undefined,
          startDate: formValues.startDate || undefined,
          endDate: formValues.endDate || undefined,
          minAmount: formValues.minAmount ? Number(formValues.minAmount) : undefined,
          maxAmount: formValues.maxAmount ? Number(formValues.maxAmount) : undefined,
          purpose: formValues.purpose === 'all' ? undefined : formValues.purpose,
          categoryId: formValues.categoryId === 'all' ? undefined : formValues.categoryId,
          subcategoryId: formValues.subcategoryId === 'all' ? undefined : formValues.subcategoryId,
          frequency: formValues.frequency === 'all' ? undefined : formValues.frequency,
          paymentMethod: formValues.paymentMethod || undefined
        })
      })}
    >
      <Input placeholder="Search purpose, merchant, notes" {...register('search')} />
      <Input type="date" {...register('startDate')} />
      <Input type="date" {...register('endDate')} />
      <Input type="number" min="0" step="0.01" placeholder="Min amount" {...register('minAmount')} />
      <Input type="number" min="0" step="0.01" placeholder="Max amount" {...register('maxAmount')} />
      <Select {...register('purpose')}>
        <option value="all">All purposes</option>
        {purposeOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
      <Select {...register('categoryId')}>
        <option value="all">All categories</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </Select>
      <Select {...register('subcategoryId')}>
        <option value="all">All subcategories</option>
        {filteredSubcategories.map((subcategory) => (
          <option key={subcategory.id} value={subcategory.id}>
            {subcategory.name}
          </option>
        ))}
      </Select>
      <Select {...register('frequency')}>
        <option value="all">All frequencies</option>
        {frequencyOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
      <Input placeholder="Payment method" {...register('paymentMethod')} />
      <div className="flex items-end gap-3 xl:col-span-5">
        <Button type="submit">Apply filters</Button>
        <Button type="button" variant="secondary" onClick={() => onChange({})}>
          Reset
        </Button>
      </div>
    </form>
  )
}