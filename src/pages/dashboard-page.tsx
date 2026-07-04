import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowDownRight, ArrowUpRight, CreditCard, PiggyBank, Wallet } from 'lucide-react'
import { fetchDashboardOverview } from '@/services/dashboard-service'
import { loadExpenses } from '@/services/expense-service'
import { useAuth } from '@/context/auth-context'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/finance/empty-state'
import { StatCard } from '@/components/finance/stat-card'
import { ChartCard } from '@/components/ui/chart-card'
import { formatCurrency } from '@/lib/utils'
import { AreaChart, Area, BarChart, Bar, CartesianGrid, Cell, Legend, PieChart, Pie, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

function aggregateByKey<T extends Record<string, unknown>>(items: T[], key: keyof T) {
  const map = new Map<string, number>()
  for (const item of items) {
    const value = String(item[key] ?? 'Unknown')
    map.set(value, (map.get(value) ?? 0) + Number(item.amount ?? 0))
  }
  return Array.from(map, ([name, value]) => ({ name, value })).sort((left, right) => right.value - left.value)
}

type DashboardExpense = {
  amount: string
  date: string
  purpose: 'needs' | 'wants' | 'financial' | 'investment' | 'taxes' | 'gifts' | 'business'
  category?: { name?: string | null } | null
  payment_method?: string | null
}

type RenewalExpense = {
  id?: string
  merchant: string | null
  allocation_end: string | null
  amount: string
}

function monthlyTotals(items: Array<{ date: string; amount: string }>) {
  const map = new Map<string, number>()
  for (const item of items) {
    const month = item.date.slice(0, 7)
    map.set(month, (map.get(month) ?? 0) + Number(item.amount))
  }
  return Array.from(map, ([month, amount]) => ({ month, amount })).sort((a, b) => a.month.localeCompare(b.month))
}

export function DashboardPage() {
  const { profile } = useAuth()
  const userId = profile?.id ?? ''

  const overviewQuery = useQuery({
    queryKey: ['dashboard-overview', userId],
    enabled: Boolean(userId),
    queryFn: () => fetchDashboardOverview(userId)
  })

  const expenseQuery = useQuery({
    queryKey: ['dashboard-expenses', userId],
    enabled: Boolean(userId),
    queryFn: () => loadExpenses({})
  })

  const summary = useMemo(() => {
    const currentMonth = (overviewQuery.data?.currentMonth ?? []) as DashboardExpense[]
    const allExpenses = (expenseQuery.data ?? []) as DashboardExpense[]
    const totalSpend = currentMonth.reduce((sum, expense) => sum + Number(expense.amount), 0)
    const needs = currentMonth.filter((expense) => expense.purpose === 'needs').reduce((sum, expense) => sum + Number(expense.amount), 0)
    const wants = currentMonth.filter((expense) => expense.purpose === 'wants').reduce((sum, expense) => sum + Number(expense.amount), 0)
    const investments = currentMonth.filter((expense) => expense.purpose === 'investment').reduce((sum, expense) => sum + Number(expense.amount), 0)
    const savings = currentMonth.filter((expense) => expense.purpose === 'financial').reduce((sum, expense) => sum + Number(expense.amount), 0)
    const budgetTotal = (overviewQuery.data?.budgets ?? []).reduce((sum, budget) => sum + Number(budget.amount), 0)
    const budgetRemaining = budgetTotal - totalSpend

    const categoryBreakdown = Array.from(
      currentMonth.reduce((map, expense) => {
        const name = expense.category?.name ?? 'Uncategorized'
        map.set(name, (map.get(name) ?? 0) + Number(expense.amount))
        return map
      }, new Map<string, number>()),
      ([name, value]) => ({ name, value })
    ).sort((left, right) => right.value - left.value)
    const purposeBreakdown = [
      { name: 'Needs', value: needs },
      { name: 'Wants', value: wants },
      { name: 'Investment', value: investments },
      { name: 'Savings', value: savings }
    ]
    const monthlyTrend = monthlyTotals(allExpenses)
    const paymentMethods = aggregateByKey(currentMonth as unknown as Array<Record<string, unknown>>, 'payment_method')
    const recurring = (overviewQuery.data?.recurring ?? []).map((expense) => ({
      name: expense.merchant ?? expense.date,
      amount: Number(expense.monthly_allocated_amount ?? expense.amount)
    }))

    return {
      totalSpend,
      needs,
      wants,
      investments,
      savings,
      budgetRemaining,
      categoryBreakdown,
      purposeBreakdown,
      monthlyTrend,
      paymentMethods,
      recurring,
      renewals: (overviewQuery.data?.renewals ?? []) as unknown as RenewalExpense[]
    }
  }, [overviewQuery.data, expenseQuery.data])

  if (overviewQuery.isLoading || expenseQuery.isLoading) {
    return <div className="grid gap-4 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, index) => <div key={index} className="h-28 animate-pulse rounded-3xl border border-border/70 bg-card" />)}</div>
  }

  if (!expenseQuery.data?.length) {
    return (
      <EmptyState
        title="Start by capturing your first expense"
        description="Once you add transactions, this dashboard will surface monthly spending, category breakdowns, recurring commitments, and allocation-adjusted totals."
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 xl:grid-cols-3">
        <StatCard label="Monthly Spend" value={formatCurrency(summary.totalSpend, profile?.default_currency ?? 'INR')} hint="Current month actual spend" icon={<Wallet className="h-5 w-5" />} />
        <StatCard label="Needs" value={formatCurrency(summary.needs, profile?.default_currency ?? 'INR')} hint="Essential spending" icon={<ArrowDownRight className="h-5 w-5" />} />
        <StatCard label="Wants" value={formatCurrency(summary.wants, profile?.default_currency ?? 'INR')} hint="Discretionary spending" icon={<ArrowUpRight className="h-5 w-5" />} />
        <StatCard label="Investments" value={formatCurrency(summary.investments, profile?.default_currency ?? 'INR')} hint="Wealth building" icon={<CreditCard className="h-5 w-5" />} />
        <StatCard label="Savings" value={formatCurrency(summary.savings, profile?.default_currency ?? 'INR')} hint="Transfers and savings" icon={<PiggyBank className="h-5 w-5" />} />
        <StatCard label="Budget Remaining" value={formatCurrency(summary.budgetRemaining, profile?.default_currency ?? 'INR')} hint="Across active budgets" icon={<Wallet className="h-5 w-5" />} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="Monthly Trend" description="Total spend by month">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={summary.monthlyTrend}>
              <defs>
                <linearGradient id="fillTrend" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0f766e" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value: number) => formatCurrency(value, profile?.default_currency ?? 'INR')} />
              <Area type="monotone" dataKey="amount" stroke="#0f766e" fillOpacity={1} fill="url(#fillTrend)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Need vs Want" description="Current month allocation pattern">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={summary.purposeBreakdown} dataKey="value" nameKey="name" innerRadius={72} outerRadius={110} paddingAngle={5}>
                {summary.purposeBreakdown.map((entry, index) => (
                  <Cell key={entry.name} fill={['#0f766e', '#0891b2', '#2563eb', '#7c3aed'][index % 4]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => formatCurrency(value, profile?.default_currency ?? 'INR')} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <ChartCard title="Category Breakdown" description="Current month spend by category">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={summary.categoryBreakdown.slice(0, 8)}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(value: number) => formatCurrency(value, profile?.default_currency ?? 'INR')} />
              <Bar dataKey="value" fill="#0f766e" radius={[10, 10, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Payment Method" description="How money leaves your account">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={summary.paymentMethods} dataKey="value" nameKey="name" innerRadius={60} outerRadius={110}>
                {summary.paymentMethods.map((entry, index) => (
                  <Cell key={entry.name} fill={['#0f766e', '#0284c7', '#14b8a6', '#334155', '#7c3aed'][index % 5]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => formatCurrency(value, profile?.default_currency ?? 'INR')} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <Card>
          <CardHeader>
            <CardTitle>Recurring Expenses</CardTitle>
            <CardDescription>Allocation-aware monthly commitments</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {summary.recurring.slice(0, 6).map((item, index) => (
              <div key={`${item.name}-${index}`} className="rounded-2xl border border-border/70 px-4 py-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">Monthly allocated spend</p>
                  </div>
                  <p className="font-semibold">{formatCurrency(item.amount, profile?.default_currency ?? 'INR')}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Annual Renewals</CardTitle>
            <CardDescription>Expenses with allocation end dates approaching</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(summary.renewals ?? []).slice(0, 6).map((expense) => (
              <div key={expense.id} className="rounded-2xl border border-border/70 px-4 py-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium">{expense.merchant ?? 'Renewal'}</p>
                    <p className="text-xs text-muted-foreground">Ends on {expense.allocation_end}</p>
                  </div>
                  <p className="font-semibold">{formatCurrency(Number(expense.amount), profile?.default_currency ?? 'INR')}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Categories</CardTitle>
            <CardDescription>Largest current-month spend buckets</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {summary.categoryBreakdown.slice(0, 6).map((category) => (
              <div key={category.name} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>{category.name}</span>
                  <span className="font-medium">{formatCurrency(category.value, profile?.default_currency ?? 'INR')}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (category.value / (summary.categoryBreakdown[0]?.value || 1)) * 100)}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}