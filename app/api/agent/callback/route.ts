import { NextResponse, type NextRequest } from 'next/server'
import { verifyAgentKey } from '@/lib/server/auth'
import { getSettings, listRequests, patchRequests } from '@/lib/server/store'
import type { RequestStatus } from '@/lib/types'

/** Push mode: the admin backend notifies this PC when a request is approved or rejected. */
export async function POST(req: NextRequest) {
  const settings = await getSettings()
  if (!verifyAgentKey(req.headers.get('x-agent-key'), settings.agentKey)) {
    return NextResponse.json({ error: 'Invalid agent key' }, { status: 401 })
  }
  const body = (await req.json().catch(() => null)) as {
    requestId?: string
    status?: RequestStatus
    adminNote?: string
  } | null
  if (!body?.requestId || !['pending', 'approved', 'rejected'].includes(body.status ?? '')) {
    return NextResponse.json({ error: 'requestId and a valid status are required' }, { status: 400 })
  }
  const exists = (await listRequests()).some((r) => r.id === body.requestId)
  if (!exists) return NextResponse.json({ error: 'Unknown request' }, { status: 404 })

  await patchRequests([
    {
      id: body.requestId,
      status: body.status as RequestStatus,
      adminNote: typeof body.adminNote === 'string' ? body.adminNote.slice(0, 500) : '',
    },
  ])
  return NextResponse.json({ ok: true })
}
