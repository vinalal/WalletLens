import { updateUserPreferences } from '@/repositories/user-repository'
import type { ThemeMode } from '@/types/domain'

export async function updateCurrencyPreference(userId: string, currency: string) {
  return updateUserPreferences(userId, { default_currency: currency })
}

export async function updateThemePreference(userId: string, theme: ThemeMode) {
  return updateUserPreferences(userId, { theme })
}
