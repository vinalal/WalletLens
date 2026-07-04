import { Pencil, Trash2 } from 'lucide-react'
import type { ExpenseWithRelations, TagRow } from '@/types/domain'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

export function ExpenseTable({
  expenses,
  onEdit,
  onDelete
}: {
  expenses: ExpenseWithRelations[]
  onEdit: (expense: ExpenseWithRelations) => void
  onDelete: (expense: ExpenseWithRelations) => void
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-border/70 bg-card">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Purpose</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Merchant</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                  No expenses found.
                </TableCell>
              </TableRow>
            ) : null}
            {expenses.map((expense) => (
              <TableRow key={expense.id}>
                <TableCell className="whitespace-nowrap">{formatDate(expense.date)}</TableCell>
                <TableCell className="capitalize">{expense.purpose}</TableCell>
                <TableCell>
                  <div className="space-y-1">
                    <p className="font-medium">{expense.category?.name ?? 'Uncategorized'}</p>
                    <p className="text-xs text-muted-foreground">{expense.subcategory?.name ?? expense.custom_subcategory ?? 'Other'}</p>
                  </div>
                </TableCell>
                <TableCell>{expense.merchant ?? '—'}</TableCell>
                <TableCell className="font-semibold">{formatCurrency(Number(expense.amount), expense.currency)}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-2">
                    {expense.tags.slice(0, 3).map((tag: TagRow) => (
                      <Badge key={tag.id} className="bg-muted text-foreground">
                        {tag.name}
                      </Badge>
                    ))}
                    {expense.tags.length > 3 ? <Badge className="bg-muted text-foreground">+{expense.tags.length - 3}</Badge> : null}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="icon" onClick={() => onEdit(expense)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => onDelete(expense)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}