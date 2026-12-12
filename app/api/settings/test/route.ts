import { NextResponse } from 'next/server'
import { guard } from '@/lib/server/api'
import { testAdminConnection } from '@/lib/server/admin-client'

export async function POST() {
  const { error } = await guard('master')
  if (error) return error
  const result = await testAdminConnection()
  return NextResponse.json({ ok: result.ok, status: result.status, message: result.message })
}
