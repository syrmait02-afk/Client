import { NextResponse, type NextRequest } from 'next/server'
import { verifyAgentKey } from '@/lib/server/auth'
import { buildInventoryPayload, getOrCollectInventory, refreshInventory } from '@/lib/server/admin-client'
import { getSettings } from '@/lib/server/store'

export const dynamic = 'force-dynamic'

/** Pull mode: the admin backend can fetch this PC's inventory directly with its agent key. */
export async function GET(req: NextRequest) {
  const settings = await getSettings()
  if (!verifyAgentKey(req.headers.get('x-agent-key'), settings.agentKey)) {
    return NextResponse.json({ error: 'Invalid agent key' }, { status: 401 })
  }
  const fresh = req.nextUrl.searchParams.get('fresh') === 'true'
  const snapshot = fresh ? await refreshInventory() : await getOrCollectInventory()
  return NextResponse.json(buildInventoryPayload(snapshot))
}
