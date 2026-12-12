import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/login-form'
import { getSession, usingTemporaryCredentials } from '@/lib/server/auth'

export const metadata: Metadata = { title: 'Sign in' }

export default async function LoginPage() {
  if (await getSession()) redirect('/dashboard')
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <LoginForm showTemporaryCredentials={usingTemporaryCredentials()} />
    </main>
  )
}
