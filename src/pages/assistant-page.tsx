import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Wand2 } from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { InlineNotice } from '@/components/ui/toast'
import { isGeminiConfigured } from '@/services/gemini-service'
import { runAssistantQuestion } from '@/services/assistant-service'
import { MessageBubble } from '@/components/assistant/message-bubble'
import { formatCurrency } from '@/lib/utils'

const exampleQuestions = [
  'How much did I spend eating out this year?',
  'What are my biggest recurring expenses?',
  'How much am I actually spending every month after allocation?',
  'Why was March expensive?',
  'Show expenses related to Goa.'
]

export function AssistantPage() {
  const { profile } = useAuth()
  const [question, setQuestion] = useState('')
  const [sql, setSql] = useState('')
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([])
  const [answer, setAnswer] = useState('')

  const mutation = useMutation({
    mutationFn: async () => runAssistantQuestion(question, profile?.id ?? ''),
    onSuccess: (result) => {
      setAnswer(result.answer)
      setSql(result.sql)
      setRows(result.rows)
    }
  })

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">AI assistant</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight">Ask your finance knowledge base</h1>
        <p className="mt-2 max-w-3xl text-muted-foreground">Gemini generates safe read-only SQL, Supabase executes it, and the model turns the result into a human answer.</p>
      </div>

      {!isGeminiConfigured() ? (
        <InlineNotice title="Gemini is not configured" description="Set VITE_GEMINI_API_KEY before using the assistant." />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Ask a question</CardTitle>
          <CardDescription>Use a natural question and the assistant will translate it into structured SQL.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="How much did I spend eating out this year?" />
          <div className="flex flex-wrap gap-2">
            {exampleQuestions.map((item) => (
              <Button key={item} type="button" variant="secondary" size="sm" onClick={() => setQuestion(item)}>
                {item}
              </Button>
            ))}
          </div>
          <Button disabled={mutation.isPending || !question.trim()} onClick={() => void mutation.mutateAsync()}>
            <Wand2 className="h-4 w-4" />
            {mutation.isPending ? 'Thinking...' : 'Run assistant'}
          </Button>
        </CardContent>
      </Card>

      {answer ? (
        <div className="space-y-4">
          <MessageBubble role="assistant">{answer}</MessageBubble>
          <Card>
            <CardHeader>
              <CardTitle>Generated SQL</CardTitle>
              <CardDescription>Read-only query returned by Gemini.</CardDescription>
            </CardHeader>
            <CardContent>
              <pre className="overflow-x-auto rounded-2xl bg-muted p-4 text-sm">{sql}</pre>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Rows</CardTitle>
              <CardDescription>Result set used for the response.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto rounded-2xl border border-border/70">
                <table className="w-full text-sm">
                  <thead className="bg-muted/70 text-left text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    <tr>
                      {Object.keys(rows[0] ?? { message: 'No rows' }).map((key) => (
                        <th key={key} className="px-4 py-3">{key}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length > 0 ? rows.map((row, rowIndex) => (
                      <tr key={rowIndex} className="border-t border-border/70">
                        {Object.values(row).map((value, cellIndex) => (
                          <td key={cellIndex} className="px-4 py-3 align-top">
                            {typeof value === 'number' ? formatCurrency(value, profile?.default_currency ?? 'INR') : String(value ?? '—')}
                          </td>
                        ))}
                      </tr>
                    )) : (
                      <tr><td className="px-4 py-6 text-center text-muted-foreground" colSpan={1}>No rows returned</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  )
}