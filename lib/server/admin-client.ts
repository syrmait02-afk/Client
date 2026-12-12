import { collectInventory, AGENT_VERSION } from '@/lib/server/inventory'
import {
  appendTransfer,
  enqueueOutbox,
  getInventory,
  getSettings,
  listOutbox,
  listRequests,
  patchRequests,
  patchState,
  replaceOutbox,
  saveInventory,
} from '@/lib/server/store'
import type {
  AgentSettings,
  AuthorizationRequest,
  InventorySnapshot,
  RequestStatus,
  TransferKind,
  TransferLogEntry,
} from '@/lib/types'

const REQUEST_TIMEOUT_MS = 20000

function joinUrl(base: string, path: string) {
  return `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
}

interface CallResult {
  ok: boolean
  status: number | null
  message: string
  body: unknown
}

async function callAdmin(
  settings: AgentSettings,
  kind: TransferKind,
  trigger: TransferLogEntry['trigger'],
  path: string,
  init: { method: 'GET' | 'POST'; body?: unknown; deviceId: string; query?: Record<string, string> },
): Promise<CallResult> {
  const url = new URL(joinUrl(settings.adminApiUrl, path))
  for (const [k, v] of Object.entries(init.query ?? {})) url.searchParams.set(k, v)
  const payload = init.body === undefined ? undefined : JSON.stringify(init.body)
  const started = Date.now()

  let result: CallResult
  try {
    const res = await fetch(url, {
      method: init.method,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Agent-Key': settings.agentKey,
        'X-Device-Id': init.deviceId,
        'X-Agent-Version': AGENT_VERSION,
      },
      body: payload,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: 'no-store',
    })
    const text = await res.text()
    let body: unknown = text
    try {
      body = text ? JSON.parse(text) : null
    } catch {}
    result = {
      ok: res.ok,
      status: res.status,
      message: res.ok ? `Accepted by admin (${res.status})` : `Admin responded ${res.status} ${res.statusText}`.trim(),
      body,
    }
  } catch (error) {
    const reason =
      error instanceof Error
        ? error.name === 'TimeoutError'
          ? `timed out after ${REQUEST_TIMEOUT_MS / 1000}s`
          : ((error.cause as Error | undefined)?.message ?? error.message)
        : 'unknown error'
    result = { ok: false, status: null, message: `Admin unreachable: ${reason}`, body: null }
  }

  await appendTransfer({
    kind,
    trigger,
    url: url.toString(),
    ok: result.ok,
    status: result.status,
    message: result.message,
    bytes: payload ? Buffer.byteLength(payload) : 0,
    durationMs: Date.now() - started,
  })
  return result
}

export function buildInventoryPayload(snapshot: InventorySnapshot) {
  return {
    type: 'inventory' as const,
    deviceId: snapshot.deviceId,
    hostname: snapshot.network?.hostname ?? '',
    agentVersion: AGENT_VERSION,
    sentAt: new Date().toISOString(),
    inventory: snapshot,
  }
}

function buildRequestPayload(request: AuthorizationRequest) {
  return { type: 'authorization-request' as const, sentAt: new Date().toISOString(), request }
}

let collecting: Promise<InventorySnapshot> | null = null

export function refreshInventory() {
  if (!collecting) {
    collecting = collectInventory()
      .then(async (snapshot) => {
        await saveInventory(snapshot)
        await patchState({ lastCollectedAt: snapshot.collectedAt })
        return snapshot
      })
      .finally(() => {
        collecting = null
      })
  }
  return collecting
}

export async function getOrCollectInventory() {
  return (await getInventory()) ?? refreshInventory()
}

export async function sendRequestToAdmin(request: AuthorizationRequest, trigger: TransferLogEntry['trigger']) {
  const settings = await getSettings()
  const result = await callAdmin(settings, 'request', trigger, settings.requestsPath, {
    method: 'POST',
    body: buildRequestPayload(request),
    deviceId: request.deviceId,
  })
  if (result.ok) {
    await patchRequests([{ id: request.id, deliveredToAdmin: true }])
  } else if (trigger !== 'outbox') {
    await enqueueOutbox({ kind: 'request', payload: request, lastError: result.message })
  }
  return result
}

async function flushOutbox(deviceId: string) {
  const items = await listOutbox()
  if (!items.length) return { sent: 0, remaining: 0 }
  const settings = await getSettings()
  const remaining = []
  let sent = 0
  for (const item of items) {
    const result =
      item.kind === 'request'
        ? await sendRequestToAdmin(item.payload as AuthorizationRequest, 'outbox')
        : await callAdmin(settings, 'inventory', 'outbox', settings.inventoryPath, {
            method: 'POST',
            body: buildInventoryPayload(item.payload as InventorySnapshot),
            deviceId,
          })
    if (result.ok) sent++
    else remaining.push({ ...item, attempts: item.attempts + 1, lastError: result.message })
    if (!result.ok && result.status === null) {
      remaining.push(...items.slice(items.indexOf(item) + 1))
      break
    }
  }
  await replaceOutbox(remaining)
  return { sent, remaining: remaining.length }
}

const VALID_STATUS: RequestStatus[] = ['pending', 'approved', 'rejected']

async function pullRequestStatuses(deviceId: string, trigger: TransferLogEntry['trigger']) {
  const local = await listRequests()
  if (!local.some((r) => r.status === 'pending')) return 0
  const settings = await getSettings()
  const result = await callAdmin(settings, 'status-pull', trigger, settings.requestsPath, {
    method: 'GET',
    deviceId,
    query: { deviceId },
  })
  if (!result.ok || !result.body) return 0
  const body = result.body as { requests?: unknown } | unknown[]
  const rows = (Array.isArray(body) ? body : Array.isArray((body as { requests?: unknown }).requests) ? (body as { requests: unknown[] }).requests : []) as Array<Record<string, unknown>>
  const patches = rows
    .filter((r) => typeof r.id === 'string' && VALID_STATUS.includes(r.status as RequestStatus))
    .filter((r) => local.some((l) => l.id === r.id && l.status !== r.status))
    .map((r) => ({
      id: r.id as string,
      status: r.status as RequestStatus,
      adminNote: typeof r.adminNote === 'string' ? r.adminNote.slice(0, 500) : '',
    }))
  if (patches.length) await patchRequests(patches)
  return patches.length
}

let syncing: Promise<SyncResult> | null = null

export interface SyncResult {
  ok: boolean
  message: string
  outboxRemaining: number
  statusUpdates: number
}

export function syncWithAdmin(trigger: 'manual' | 'auto', recollect: boolean) {
  if (syncing) return syncing
  syncing = (async (): Promise<SyncResult> => {
    const snapshot = recollect ? await refreshInventory() : await getOrCollectInventory()
    const settings = await getSettings()
    const result = await callAdmin(settings, 'inventory', trigger, settings.inventoryPath, {
      method: 'POST',
      body: buildInventoryPayload(snapshot),
      deviceId: snapshot.deviceId,
    })
    if (!result.ok) {
      await enqueueOutbox({ kind: 'inventory', payload: snapshot, lastError: result.message })
    }
    const outbox = result.ok ? await flushOutbox(snapshot.deviceId) : { sent: 0, remaining: (await listOutbox()).length }
    const statusUpdates = result.ok ? await pullRequestStatuses(snapshot.deviceId, trigger) : 0
    const message = result.ok
      ? `Inventory delivered${outbox.sent ? `, ${outbox.sent} queued item(s) flushed` : ''}${statusUpdates ? `, ${statusUpdates} request update(s)` : ''}`
      : `${result.message}. Data queued and will retry automatically.`
    await patchState({ lastSyncAt: new Date().toISOString(), lastSyncOk: result.ok, lastSyncMessage: message })
    return { ok: result.ok, message, outboxRemaining: outbox.remaining, statusUpdates }
  })().finally(() => {
    syncing = null
  })
  return syncing
}

export async function testAdminConnection() {
  const settings = await getSettings()
  const snapshot = await getInventory()
  return callAdmin(settings, 'test', 'manual', settings.heartbeatPath, {
    method: 'POST',
    deviceId: snapshot?.deviceId ?? 'unknown',
    body: {
      type: 'heartbeat',
      deviceId: snapshot?.deviceId ?? 'unknown',
      hostname: snapshot?.network?.hostname ?? '',
      agentVersion: AGENT_VERSION,
      sentAt: new Date().toISOString(),
    },
  })
}
