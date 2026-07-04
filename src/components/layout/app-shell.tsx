import { NavLink, useLocation } from 'react-router-dom'
import { BarChart3, BriefcaseBusiness, CircleDollarSign, LayoutDashboard, Menu, Sparkles, Settings, WalletCards } from 'lucide-react'
import { ReactNode, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/auth-context'
import { useTheme } from '@/context/theme-context'
import { cn } from '@/lib/utils'

const navigation = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/expenses', label: 'Expenses', icon: CircleDollarSign },
  { to: '/assistant', label: 'Assistant', icon: Sparkles },
  { to: '/assets', label: 'Assets', icon: WalletCards },
  { to: '/budgets', label: 'Budgets', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings }
]

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const { profile, signOut } = useAuth()
  const { toggleTheme, resolvedTheme } = useTheme()
  const location = useLocation()

  const title = useMemo(() => {
    const current = navigation.find((item) => item.to === location.pathname)
    return current?.label ?? 'WalletLens'
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-[1600px]">
        <aside className="hidden w-80 border-r border-border/70 bg-card/80 px-5 py-6 backdrop-blur xl:flex xl:flex-col">
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-glow">
              <BriefcaseBusiness className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Personal finance</p>
              <h1 className="font-display text-2xl font-semibold">WalletLens</h1>
            </div>
          </div>

          <nav className="mt-10 space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-200',
                      isActive
                        ? 'bg-primary text-primary-foreground shadow-glow'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              )
            })}
          </nav>

          <div className="mt-auto space-y-4 rounded-3xl border border-border/70 bg-background/80 p-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Signed in as</p>
              <p className="mt-1 font-medium">{profile?.full_name ?? profile?.email ?? 'WalletLens user'}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" className="flex-1" onClick={toggleTheme}>
                {resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}
              </Button>
              <Button variant="ghost" className="flex-1" onClick={() => void signOut()}>
                Sign out
              </Button>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 px-4 py-3 backdrop-blur md:px-6 xl:px-8">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" className="xl:hidden" onClick={() => setMobileNavOpen((value) => !value)}>
                  <Menu className="h-5 w-5" />
                </Button>
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">WalletLens</p>
                  <h2 className="text-lg font-semibold tracking-tight md:text-2xl">{title}</h2>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={toggleTheme}>
                  {resolvedTheme === 'dark' ? 'Light' : 'Dark'}
                </Button>
                <div className="hidden rounded-full border border-border/70 bg-card px-3 py-2 text-sm text-muted-foreground md:block">
                  {profile?.email ?? 'Email login'}
                </div>
              </div>
            </div>
          </header>

          {mobileNavOpen ? (
            <div className="border-b border-border/70 bg-card p-4 xl:hidden">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {navigation.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileNavOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2 rounded-2xl px-3 py-3 text-sm font-medium',
                          isActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                        )
                      }
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          ) : null}

          <main className="flex-1 px-4 py-6 md:px-6 xl:px-8">{children}</main>
        </div>
      </div>
    </div>
  )
}