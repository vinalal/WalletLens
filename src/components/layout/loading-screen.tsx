export function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="glass-panel flex w-full max-w-md flex-col items-center gap-4 rounded-3xl p-8 text-center">
        <div className="h-12 w-12 animate-pulse rounded-2xl bg-primary/15" />
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">WalletLens</h1>
          <p className="mt-2 text-sm text-muted-foreground">Preparing your financial workspace</p>
        </div>
      </div>
    </div>
  )
}