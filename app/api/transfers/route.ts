import { NextResponse } from 'next/server'
import { guard } from '@/lib/server/api'
import { listOutbox, listTransfers, replaceOutbox } from '@/lib/server/store'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { error } = await guard('master')
  if (error) return error
  const [transfers, outbox] = await Promise.all([listTransfers(), listOutbox()])
  return NextResponse.json({
    transfers,
    outbox: outbox.map(({ payload: _payload, ...rest }) => rest),
  })
}

export async function DELETE() {
  const { error } = await guard('master')
  if (error) return error
  await replaceOutbox([])
  return NextResponse.json({ ok: true })
}
