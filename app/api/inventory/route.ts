import { NextResponse } from 'next/server'
import { guard } from '@/lib/server/api'
import { getOrCollectInventory, refreshInventory } from '@/lib/server/admin-client'
import { getState, listOutbox } from '@/lib/server/store'

export const dynamic = 'force-dynamic'

async function respond(snapshotPromise: ReturnType<typeof refreshInventory>) {
  const snapshot = await snapshotPromise
  const [state, outbox] = await Promise.all([getState(), listOutbox()])
  return NextResponse.json({ snapshot, state, outboxCount: outbox.length })
}

export async function GET() {
  const { error } = await guard()
  if (error) return error
  return respond(getOrCollectInventory())
}

export async function POST() {
  const { error } = await guard()
  if (error) return error
  return respond(refreshInventory())
}
