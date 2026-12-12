import { NextResponse, type NextRequest } from 'next/server'
import { cookieOptions, createSessionToken, SESSION_COOKIE, verifyCredentials } from '@/lib/server/auth'
import { rateLimited } from '@/lib/server/api'

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  if (rateLimited(`login:${ip}`)) {
    return NextResponse.json({ error: 'Too many attempts. Wait a minute and try again.' }, { status: 429 })
  }

  const body = (await req.json().catch(() => null)) as { role?: string; id?: string; password?: string } | null
  const role = body?.role === 'master' ? 'master' : 'user'
  const id = typeof body?.id === 'string' ? body.id.slice(0, 64) : ''
  const password = typeof body?.password === 'string' ? body.password.slice(0, 128) : ''
  if (!id || !password) {
    return NextResponse.json({ error: 'Enter your ID and password.' }, { status: 400 })
  }

  const account = verifyCredentials(role, id, password)
  if (!account) {
    return NextResponse.json({ error: 'ID or password is incorrect. Check them and try again.' }, { status: 401 })
  }

  const res = NextResponse.json({ ok: true, role: account.role })
  res.cookies.set(SESSION_COOKIE, await createSessionToken(account), await cookieOptions())
  return res
}
