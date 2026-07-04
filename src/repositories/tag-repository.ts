import { supabase } from '@/lib/supabase'
import type { TagRow } from '@/types/domain'

export async function listTags() {
  const { data, error } = await supabase.from('tags').select('*').order('name', { ascending: true })
  if (error) {
    throw error
  }

  return (data ?? []) as TagRow[]
}

export async function createTag(userId: string, name: string, color = '#0f766e') {
  const { data, error } = await supabase.from('tags').upsert({ user_id: userId, name, color }, { onConflict: 'user_id,name' }).select('*').single()
  if (error) {
    throw error
  }

  return data as TagRow
}

export async function linkExpenseTags(expenseId: string, tagIds: string[]) {
  if (tagIds.length === 0) {
    return
  }

  const { error } = await supabase.from('expense_tags').upsert(
    tagIds.map((tagId) => ({ expense_id: expenseId, tag_id: tagId })),
    { onConflict: 'expense_id,tag_id' }
  )

  if (error) {
    throw error
  }
}

export async function clearExpenseTags(expenseId: string) {
  const { error } = await supabase.from('expense_tags').delete().eq('expense_id', expenseId)
  if (error) {
    throw error
  }
}
