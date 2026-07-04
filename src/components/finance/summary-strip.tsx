import { Card } from '@/components/ui/card'

export function SummaryStrip({ children }: { children: React.ReactNode }) {
  return <Card className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{children}</Card>
}