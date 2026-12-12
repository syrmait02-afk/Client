import { NextResponse, type NextRequest } from 'next/server'
import { guard } from '@/lib/server/api'
import { syncWithAdmin } from '@/lib/server/admin-client'

export async function POST(req: NextRequest) {
  const { error } = await guard()
  if (error) return error
  const body = (await req.json().catch(() => ({}))) as { recollect?: boolean }
  const result = await syncWithAdmin('manual', body.recollect !== false)
  return NextResponse.json(result)
}
