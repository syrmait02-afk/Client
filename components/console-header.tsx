'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { BrandLogo } from '@/components/brand-logo'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Role } from '@/lib/types'

const NAV = [
  { href: '/dashboard', label: 'My device', masterOnly: false },
  { href: '/requests', label: 'Requests', masterOnly: false },
  { href: '/agent', label: 'Agent & transfers', masterOnly: true },
]

export function ConsoleHeader({ name, role }: { name: string; role: Role }) {
  const pathname = usePathname()
  const router = useRouter()

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.replace('/login')
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-10 border-b border-border bg-background/75 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 md:px-6">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" aria-label="Anaithiorin home">
            <BrandLogo />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1">
            {NAV.filter((n) => !n.masterOnly || role === 'master').map((n) => {
              const active = pathname.startsWith(n.href)
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                    active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {n.label}
                </Link>
              )
            })}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="hidden sm:inline">
            Signed in as <b className="font-semibold text-foreground">{name}</b>
          </span>
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">
            {role === 'master' ? 'MASTER' : 'USER'}
          </span>
          <Button variant="outline" size="sm" onClick={signOut} className="rounded-full">
            <LogOut aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </div>
    </header>
  )
}
