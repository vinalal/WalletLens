export type ThemeMode = 'light' | 'dark' | 'system'
export type ExpensePurpose = 'needs' | 'wants' | 'financial' | 'investment' | 'taxes' | 'gifts' | 'business'
export type ExpenseFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'half_yearly' | 'yearly' | 'custom' | 'one_time'
export type EssentialityLevel = 'essential' | 'important' | 'discretionary'
export type AllocationType = 'none' | 'annual' | 'custom'
export type BudgetScope = 'overall' | 'purpose' | 'category' | 'subcategory'

export interface UserProfile {
  id: string
  email: string | null
  full_name: string | null
  avatar_url: string | null
  default_currency: string
  theme: ThemeMode
  created_at: string
  updated_at: string
}

export interface CategoryRow {
  id: string
  user_id: string | null
  purpose: ExpensePurpose
  slug: string
  name: string
  is_system: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface SubcategoryRow {
  id: string
  user_id: string | null
  category_id: string
  slug: string
  name: string
  is_system: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface TagRow {
  id: string
  user_id: string
  name: string
  color: string
  created_at: string
  updated_at: string
}

export interface BudgetRow {
  id: string
  user_id: string
  name: string
  scope: BudgetScope
  purpose: ExpensePurpose | null
  category_id: string | null
  subcategory_id: string | null
  amount: string
  currency: string
  period_start: string
  period_end: string
  rollover: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export interface AssetRow {
  id: string
  user_id: string
  name: string
  asset_type: string
  current_value: string
  purchase_value: string | null
  quantity: string
  acquired_on: string | null
  maturity_date: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface ExpenseRow {
  id: string
  user_id: string
  date: string
  amount: string
  currency: string
  purpose: ExpensePurpose
  category_id: string
  subcategory_id: string
  custom_subcategory: string | null
  merchant: string | null
  payment_method: string | null
  frequency: ExpenseFrequency
  essentiality: EssentialityLevel
  planned: boolean
  shared: boolean
  allocation_type: AllocationType
  allocation_months: number | null
  allocation_start: string | null
  allocation_end: string | null
  monthly_allocated_amount: string | null
  asset_life_months: number | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface ExpenseTagRow {
  expense_id: string
  tag_id: string
  created_at: string
}

export interface ExpenseWithRelations extends ExpenseRow {
  category?: CategoryRow | null
  subcategory?: SubcategoryRow | null
  tags: TagRow[]
}

export interface ExpenseFormValues {
  date: string
  amount: number
  currency: string
  purpose: ExpensePurpose
  category_id: string
  subcategory_id: string
  custom_subcategory?: string | null
  merchant?: string | null
  payment_method?: string | null
  frequency: ExpenseFrequency
  essentiality: EssentialityLevel
  planned: boolean
  shared: boolean
  allocation_type: AllocationType
  allocation_months?: number | null
  allocation_start?: string | null
  allocation_end?: string | null
  asset_life_months?: number | null
  notes?: string | null
  tag_names: string[]
}

export interface ExpenseFilters {
  startDate?: string
  endDate?: string
  minAmount?: number
  maxAmount?: number
  purpose?: ExpensePurpose | 'all'
  categoryId?: string | 'all'
  subcategoryId?: string | 'all'
  merchant?: string
  tags?: string[]
  frequency?: ExpenseFrequency | 'all'
  paymentMethod?: string
  search?: string
}

export interface AssistantResult {
  answer: string
  sql: string
  rows: Array<Record<string, unknown>>
}
