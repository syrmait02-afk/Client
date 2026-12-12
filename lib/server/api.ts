import { NextResponse } from 'next/server'
import { getSession } from '@/lib/server/auth'
import type { Role, Session } from '@/lib/types'

type Guard = { session: Session; error?: never } | { session?: never; error: NextResponse }

export async function guard(role?: Role): Promise<Guard> {
  const session = await getSession()
  if (!session) return { error: NextResponse.json({ error: 'Not signed in' }, { status: 401 }) }
  if (role && session.role !== role) {
    return { error: NextResponse.json({ error: 'Master access required' }, { status: 403 }) }
  }
  return { session }
}

const attempts = new Map<string, { count: number; resetAt: number }>()

export function rateLimited(key: string, limit = 8, windowMs = 60_000) {
  const now = Date.now()
  const entry = attempts.get(key)
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs })
    return false
  }
  entry.count++
  return entry.count > limit
}
