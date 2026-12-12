import crypto from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getSessionSecret } from '@/lib/server/store'
import type { Role, Session } from '@/lib/types'

export const SESSION_COOKIE = 'itam_session'
const SESSION_TTL_SECONDS = 60 * 60 * 8

interface Account {
  id: string
  password: string
  name: string
  role: Role
}

/**
 * Temporary testing-mode accounts. Override with env vars before rolling out:
 * MASTER_ID / MASTER_PASSWORD and USER_ID / USER_PASSWORD.
 */
function getAccounts(): Account[] {
  return [
    {
      id: (process.env.MASTER_ID || 'admin').toLowerCase(),
      password: process.env.MASTER_PASSWORD || 'admin123',
      name: 'IT Master',
      role: 'master',
    },
    {
      id: (process.env.USER_ID || 'user01').toLowerCase(),
      password: process.env.USER_PASSWORD || 'user123',
      name: 'Ravi Kumar',
      role: 'user',
    },
    { id: 'user02', password: 'user123', name: 'Meena S', role: 'user' },
  ]
}

export function usingTemporaryCredentials() {
  return !process.env.MASTER_PASSWORD
}

function safeEqual(a: string, b: string) {
  const ha = crypto.createHash('sha256').update(a).digest()
  const hb = crypto.createHash('sha256').update(b).digest()
  return crypto.timingSafeEqual(ha, hb)
}

export function verifyCredentials(role: Role, id: string, password: string) {
  const normalized = id.trim().toLowerCase()
  let match: Account | null = null
  for (const account of getAccounts()) {
    const idOk = safeEqual(account.id, normalized)
    const pwOk = safeEqual(account.password, password)
    if (idOk && pwOk && account.role === role) match = account
  }
  return match
}

async function sign(payload: string) {
  const secret = await getSessionSecret()
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url')
}

export async function createSessionToken(account: { id: string; name: string; role: Role }) {
  const session: Session = {
    id: account.id,
    name: account.name,
    role: account.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  }
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url')
  return `${payload}.${await sign(payload)}`
}

async function readToken(token: string | undefined): Promise<Session | null> {
  if (!token) return null
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return null
  const expected = await sign(payload)
  if (!safeEqual(expected, signature)) return null
  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Session
    if (session.exp < Math.floor(Date.now() / 1000)) return null
    return session
  } catch {
    return null
  }
}

export async function getSession() {
  const store = await cookies()
  return readToken(store.get(SESSION_COOKIE)?.value)
}

export async function requireSession(role?: Role) {
  const session = await getSession()
  if (!session) redirect('/login')
  if (role && session.role !== role) redirect('/dashboard')
  return session
}

export async function cookieOptions() {
  const h = await headers()
  const host = h.get('host') ?? ''
  const proto = h.get('x-forwarded-proto') ?? ''
  const isLocalhost = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)
  const secure = proto === 'https' || isLocalhost
  return {
    httpOnly: true,
    secure,
    sameSite: secure ? ('none' as const) : ('lax' as const),
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  }
}

export function verifyAgentKey(provided: string | null, expected: string) {
  if (!provided) return false
  return safeEqual(provided, expected)
}
