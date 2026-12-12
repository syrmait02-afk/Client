'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { KeyRound, Loader2 } from 'lucide-react'
import { BrandLogo } from '@/components/brand-logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TEMP_CREDENTIALS } from '@/lib/constants'
import { cn } from '@/lib/utils'
import type { Role } from '@/lib/types'

export function LoginForm({ showTemporaryCredentials }: { showTemporaryCredentials: boolean }) {
  const router = useRouter()
  const [role, setRole] = useState<Role>('user')
  const [id, setId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  function switchRole(next: Role) {
    setRole(next)
    setError('')
  }

  function fillTemporary() {
    setId(TEMP_CREDENTIALS[role].id)
    setPassword(TEMP_CREDENTIALS[role].password)
    setError('')
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPending(true)
    setError('')
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, id, password }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Sign in failed.')
        return
      }
      router.replace(data.role === 'master' ? '/agent' : '/dashboard')
      router.refresh()
    } catch {
      setError('Could not reach the agent service on this PC.')
    } finally {
      setPending(false)
    }
  }

  const isUser = role === 'user'

  return (
    <form
      onSubmit={onSubmit}
      className="w-full max-w-md rounded-3xl border border-border bg-card/95 p-8 shadow-2xl shadow-black/70"
    >
      <BrandLogo className="mb-2" />
      <p className="mb-6 text-pretty text-sm leading-relaxed text-muted-foreground">
        This agent reports your PC&apos;s hardware and software inventory to IT. Sign in to view your device details or
        send an authorization request to your admin.
      </p>

      <div role="tablist" aria-label="Login type" className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-secondary p-1">
        {(['user', 'master'] as const).map((r) => (
          <button
            key={r}
            type="button"
            role="tab"
            aria-selected={role === r}
            onClick={() => switchRole(r)}
            className={cn(
              'rounded-full px-3 py-2.5 text-sm font-semibold transition-all',
              role === r
                ? 'bg-primary text-primary-foreground shadow-[0_0_14px_rgb(105_180_55/0.5)]'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {r === 'user' ? 'User Login' : 'Master Login'}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="uid">{isUser ? 'User ID' : 'Master ID'}</Label>
          <Input
            id="uid"
            value={id}
            onChange={(e) => setId(e.target.value)}
            placeholder={isUser ? 'e.g. user01' : 'e.g. admin'}
            autoComplete="username"
            required
            className="h-11"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="pw">Password</Label>
          <div className="relative">
            <Input
              id="pw"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              className="h-11 pr-16"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <p role="alert" className="min-h-5 text-sm text-destructive">
          {error}
        </p>

        <Button type="submit" disabled={pending} className="h-11 w-full rounded-xl text-sm font-semibold">
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {isUser ? 'Sign in as user' : 'Sign in as Master'}
        </Button>
      </div>

      {showTemporaryCredentials && (
        <div className="mt-6 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm">
          <p className="mb-1 flex items-center gap-2 font-semibold text-warning">
            <KeyRound className="size-4" aria-hidden="true" />
            Testing mode · temporary credentials
          </p>
          <p className="text-muted-foreground">
            {isUser ? 'User' : 'Master'}:{' '}
            <code className="font-mono text-foreground">{TEMP_CREDENTIALS[role].id}</code> /{' '}
            <code className="font-mono text-foreground">{TEMP_CREDENTIALS[role].password}</code>
          </p>
          <button
            type="button"
            onClick={fillTemporary}
            className="mt-2 text-xs font-semibold text-primary underline-offset-4 hover:underline"
          >
            Fill in for me
          </button>
        </div>
      )}
    </form>
  )
}
