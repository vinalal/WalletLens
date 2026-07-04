import { supabase } from '@/lib/supabase'
import { generateGeminiText } from '@/services/gemini-service'
import type { AssistantResult } from '@/types/domain'

interface AssistantSqlDraft {
  sql: string
  title?: string
  explanation?: string
}

function cleanJsonPayload(text: string) {
  const trimmed = text.trim()
  const fenced = trimmed.match(/```json\s*([\s\S]*?)\s*```/i)
  return fenced ? fenced[1] : trimmed
}

function assistantSqlPrompt(question: string) {
  return `You are translating a personal finance question into a single PostgreSQL SELECT query for Supabase.
Rules:
- Return strict JSON with keys sql, title, explanation.
- Use only SELECT queries.
- Read only from these relations: expenses, expense_rollup, categories, subcategories, tags, budgets, assets, expense_tags, users.
- Prefer expense_rollup for monthly summaries.
- Use auth-agnostic queries filtered by the current user_id column where relevant.
- Never use semicolons.
- Limit result sets to 50 rows unless aggregation is used.
- Include allocation-aware logic when the question mentions actual monthly spend or recurring expenses.

Question: ${question}`
}

function answerPrompt(question: string, sql: string, rows: unknown[]) {
  return `You are a finance assistant. Answer the user using the SQL result only.
Question: ${question}
SQL: ${sql}
Rows: ${JSON.stringify(rows)}
Respond in concise, natural language. Mention uncertainty if the data is incomplete.`
}

export async function runAssistantQuestion(question: string, _userId: string): Promise<AssistantResult> {
  const sqlDraftText = await generateGeminiText(assistantSqlPrompt(question))
  const sqlDraft = JSON.parse(cleanJsonPayload(sqlDraftText)) as AssistantSqlDraft

  if (!sqlDraft.sql?.toLowerCase().startsWith('select')) {
    throw new Error('Assistant must generate a SELECT query')
  }

  const { data, error } = await supabase.rpc('run_safe_analytics_sql', { sql_query: sqlDraft.sql })
  if (error) {
    throw error
  }

  const rows = Array.isArray(data) ? data : []
  const answer = await generateGeminiText(answerPrompt(question, sqlDraft.sql, rows))

  return {
    answer,
    sql: sqlDraft.sql,
    rows
  }
}

export async function explainRecurringExpensePatterns(userId: string) {
  const { data, error } = await supabase
    .from('expenses')
    .select('id, amount, currency, date, merchant, frequency, allocation_type, monthly_allocated_amount, purpose, category_id, subcategory_id')
    .eq('user_id', userId)
    .in('frequency', ['monthly', 'quarterly', 'half_yearly', 'yearly', 'custom'])
    .order('date', { ascending: false })

  if (error) {
    throw error
  }

  return data ?? []
}
