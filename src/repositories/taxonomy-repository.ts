import { supabase } from '@/lib/supabase'
import type { CategoryRow, SubcategoryRow } from '@/types/domain'

export async function fetchCategories() {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('purpose', { ascending: true })
    .order('sort_order', { ascending: true })

  if (error) {
    throw error
  }

  return (data ?? []) as CategoryRow[]
}

export async function fetchSubcategories() {
  const { data, error } = await supabase
    .from('subcategories')
    .select('*')
    .order('sort_order', { ascending: true })

  if (error) {
    throw error
  }

  return (data ?? []) as SubcategoryRow[]
}

export async function fetchTaxonomy() {
  const [categories, subcategories] = await Promise.all([fetchCategories(), fetchSubcategories()])
  return { categories, subcategories }
}
