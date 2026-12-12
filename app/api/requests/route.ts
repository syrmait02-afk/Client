import { NextResponse, type NextRequest } from 'next/server'
import { guard } from '@/lib/server/api'
import { getOrCollectInventory, sendRequestToAdmin } from '@/lib/server/admin-client'
import { listRequests, newId, upsertRequest } from '@/lib/server/store'
import { REQUEST_TYPES } from '@/lib/constants'
import type { AuthorizationRequest } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { session, error } = await guard()
  if (error) return error
  const all = await listRequests()
  const visible = session.role === 'master' ? all : all.filter((r) => r.userId === session.id)
  visible.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return NextResponse.json({ requests: visible })
}

export async function POST(req: NextRequest) {
  const { session, error } = await guard()
  if (error) return error

  const body = (await req.json().catch(() => null)) as Partial<AuthorizationRequest> | null
  const type = typeof body?.type === 'string' && REQUEST_TYPES.includes(body.type) ? body.type : null
  const priority = body?.priority === 'Urgent' ? 'Urgent' : 'Normal'
  const details = typeof body?.details === 'string' ? body.details.trim().slice(0, 500) : ''
  if (!type || details.length < 5) {
    return NextResponse.json({ error: 'Choose a request type and describe what you need (min 5 characters).' }, { status: 400 })
  }

  const snapshot = await getOrCollectInventory()
  const now = new Date().toISOString()
  const request: AuthorizationRequest = {
    id: newId('req'),
    deviceId: snapshot.deviceId,
    hostname: snapshot.network?.hostname ?? '',
    userId: session.id,
    userName: session.name,
    type,
    priority,
    details,
    status: 'pending',
    adminNote: '',
    createdAt: now,
    updatedAt: now,
    deliveredToAdmin: false,
  }
  await upsertRequest(request)
  const result = await sendRequestToAdmin(request, 'manual')

  return NextResponse.json(
    {
      request: { ...request, deliveredToAdmin: result.ok },
      delivered: result.ok,
      message: result.ok ? 'Request sent to admin' : 'Admin is offline. Request saved and queued for delivery.',
    },
    { status: 201 },
  )
}
