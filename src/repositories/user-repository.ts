import { supabase } from '@/lib/supabase'
import type { ThemeMode, UserProfile } from '@/types/domain'

export async function getCurrentUserProfile(userId: string) {
  const { data, error } = await supabase.from('users').select('*').eq('id', userId).maybeSingle()
  if (error) {
    throw error
  }

  return (data ?? null) as UserProfile | null
}

export async function updateUserPreferences(userId: string, input: { theme?: ThemeMode; default_currency?: string }) {
  const { data, error } = await supabase.from('users').update(input).eq('id', userId).select('*').single()
  if (error) {
    throw error
  }

  return data as UserProfile
}
