import { NextResponse, type NextRequest } from 'next/server'
import { guard } from '@/lib/server/api'
import { getSettings, saveSettings } from '@/lib/server/store'
import type { AgentSettings } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { error } = await guard('master')
  if (error) return error
  return NextResponse.json({ settings: await getSettings() })
}

const cleanPath = (v: unknown) =>
  typeof v === 'string' && /^\/[\w\-./]*$/.test(v.trim()) ? v.trim().slice(0, 200) : undefined

export async function PUT(req: NextRequest) {
  const { error } = await guard('master')
  if (error) return error
  const body = (await req.json().catch(() => null)) as Partial<AgentSettings> | null
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 })

  const patch: Partial<AgentSettings> = {}
  if (body.adminApiUrl !== undefined) {
    try {
      const url = new URL(String(body.adminApiUrl))
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('protocol')
      patch.adminApiUrl = url.toString().replace(/\/+$/, '')
    } catch {
      return NextResponse.json({ error: 'Admin API URL must be a valid http(s) URL.' }, { status: 400 })
    }
  }
  for (const key of ['inventoryPath', 'requestsPath', 'heartbeatPath'] as const) {
    if (body[key] !== undefined) {
      const value = cleanPath(body[key])
      if (!value) return NextResponse.json({ error: `${key} must start with "/".` }, { status: 400 })
      patch[key] = value
    }
  }
  if (typeof body.agentKey === 'string') {
    if (body.agentKey.trim().length < 8) {
      return NextResponse.json({ error: 'Agent key must be at least 8 characters.' }, { status: 400 })
    }
    patch.agentKey = body.agentKey.trim().slice(0, 200)
  }
  if (typeof body.autoSyncEnabled === 'boolean') patch.autoSyncEnabled = body.autoSyncEnabled
  if (body.autoSyncMinutes !== undefined) {
    const minutes = Number(body.autoSyncMinutes)
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 1440) {
      return NextResponse.json({ error: 'Sync interval must be 5–1440 minutes.' }, { status: 400 })
    }
    patch.autoSyncMinutes = minutes
  }

  return NextResponse.json({ settings: await saveSettings(patch) })
}
