import { NextResponse } from 'next/server'
import { cookieOptions, SESSION_COOKIE } from '@/lib/server/auth'

export async function POST() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(SESSION_COOKIE, '', { ...(await cookieOptions()), maxAge: 0 })
  return res
}
