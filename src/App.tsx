import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '@/context/auth-context'
import { AppShell } from '@/components/layout/app-shell'
import { AuthPage } from '@/pages/auth-page'
import { DashboardPage } from '@/pages/dashboard-page'
import { ExpensesPage } from '@/pages/expenses-page'
import { AssistantPage } from '@/pages/assistant-page'
import { SettingsPage } from '@/pages/settings-page'
import { AssetsPage } from '@/pages/assets-page'
import { BudgetsPage } from '@/pages/budgets-page'
import { LoadingScreen } from '@/components/layout/loading-screen'

function ProtectedApp() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/expenses" element={<ExpensesPage />} />
        <Route path="/assistant" element={<AssistantPage />} />
        <Route path="/assets" element={<AssetsPage />} />
        <Route path="/budgets" element={<BudgetsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}

export default function App() {
  const { loading, session } = useAuth()

  if (loading) {
    return <LoadingScreen />
  }

  return (
    <Routes>
      <Route path="/auth" element={session ? <Navigate to="/" replace /> : <AuthPage />} />
      <Route path="/*" element={session ? <ProtectedApp /> : <Navigate to="/auth" replace />} />
    </Routes>
  )
}