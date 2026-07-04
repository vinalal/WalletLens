import { supabase } from '@/lib/supabase'
import type { AssetRow } from '@/types/domain'

export async function listAssets() {
  const { data, error } = await supabase.from('assets').select('*').order('created_at', { ascending: false })
  if (error) {
    throw error
  }

  return (data ?? []) as AssetRow[]
}

export async function saveAsset(input: Partial<AssetRow> & { user_id: string }) {
  const { data, error } = await supabase.from('assets').upsert(input).select('*').single()
  if (error) {
    throw error
  }

  return data as AssetRow
}
