import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Chrome, Mail } from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { InlineNotice } from '@/components/ui/toast'
import { isSupabaseConfigured } from '@/lib/supabase'

export function AuthPage() {
  const { signInWithEmail, signInWithGoogle } = useAuth()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const navigate = useNavigate()

  const handleGoogle = async () => {
    setLoading(true)
    setMessage(null)
    try {
      await signInWithGoogle()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Google login failed')
    } finally {
      setLoading(false)
    }
  }

  const handleEmail = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setMessage(null)
    try {
      await signInWithEmail(email)
      setMessage('Check your email for the login link.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Email login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background px-4 py-8 md:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="glass-panel relative overflow-hidden rounded-[2rem] p-8 md:p-12">
          <div className="absolute inset-0 page-grid opacity-40" />
          <div className="relative z-10 flex h-full flex-col justify-between gap-10">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">WalletLens</p>
              <h1 className="mt-4 max-w-2xl font-display text-4xl font-semibold leading-tight text-balance md:text-6xl">
                Build a personal financial knowledge base, not just an expense tracker.
              </h1>
              <p className="mt-6 max-w-2xl text-base text-muted-foreground md:text-lg">
                Track spending, allocations, recurring commitments, assets, budgets, and tags in one structured workspace ready for Gemini-powered questions.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {[
                'Fixed taxonomies',
                'Allocation-aware spend',
                'Google & email auth',
                'Gemini query assistant'
              ].map((item) => (
                <div key={item} className="rounded-3xl border border-border/70 bg-background/80 px-4 py-5 text-sm font-medium backdrop-blur">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Sign in</CardTitle>
              <CardDescription>Use Google or an email login link.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {!isSupabaseConfigured ? (
                <InlineNotice
                  title="Supabase environment is not configured"
                  description="Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY before signing in."
                />
              ) : null}

              <Button className="w-full" onClick={() => void handleGoogle()} disabled={loading}>
                <Chrome className="h-4 w-4" />
                Continue with Google
              </Button>

              <div className="relative text-center text-xs uppercase tracking-[0.3em] text-muted-foreground">
                <span className="bg-card px-2">or email</span>
              </div>

              <form className="space-y-3" onSubmit={(event) => void handleEmail(event)}>
                <Input type="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} />
                <Button type="submit" className="w-full" disabled={loading || !email}>
                  <Mail className="h-4 w-4" />
                  Send login link
                </Button>
              </form>

              {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}

              <Button variant="ghost" className="w-full" onClick={() => navigate('/')}> 
                <ArrowRight className="h-4 w-4" />
                Enter workspace
              </Button>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  )
}