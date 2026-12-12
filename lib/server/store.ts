import { promises as fs } from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import type {
  AgentSettings,
  AgentState,
  AuthorizationRequest,
  InventorySnapshot,
  OutboxItem,
  TransferLogEntry,
} from '@/lib/types'

const DATA_DIR = process.env.ITAM_DATA_DIR || path.join(process.cwd(), 'data')

const MAX_LOG_ENTRIES = 200
const MAX_OUTBOX_ITEMS = 100

export const DEFAULT_SETTINGS: AgentSettings = {
  adminApiUrl: process.env.ADMIN_API_URL || 'http://localhost:5000',
  inventoryPath: '/api/agent/inventory',
  requestsPath: '/api/agent/requests',
  heartbeatPath: '/api/agent/heartbeat',
  agentKey: process.env.AGENT_KEY || 'temp-agent-key-change-me',
  autoSyncEnabled: true,
  autoSyncMinutes: 60,
}

const DEFAULT_STATE: AgentState = {
  lastCollectedAt: null,
  lastSyncAt: null,
  lastSyncOk: null,
  lastSyncMessage: 'Not synced yet',
  nextAutoSyncAt: null,
}

type FileName =
  | 'settings.json'
  | 'state.json'
  | 'inventory.json'
  | 'requests.json'
  | 'transfers.json'
  | 'outbox.json'

const locks = new Map<string, Promise<unknown>>()

function withLock<T>(file: string, fn: () => Promise<T>): Promise<T> {
  const previous = locks.get(file) ?? Promise.resolve()
  const next = previous.then(fn, fn)
  locks.set(
    file,
    next.catch(() => undefined),
  )
  return next
}

async function ensureDir() {
  await fs.mkdir(DATA_DIR, { recursive: true })
}

async function readJson<T>(file: FileName, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, file), 'utf8')
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

async function writeJson(file: FileName, value: unknown) {
  await ensureDir()
  const target = path.join(DATA_DIR, file)
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`
  await fs.writeFile(tmp, JSON.stringify(value, null, 2), 'utf8')
  await fs.rename(tmp, target)
}

function update<T>(file: FileName, fallback: T, mutate: (current: T) => T): Promise<T> {
  return withLock(file, async () => {
    const current = await readJson(file, fallback)
    const next = mutate(current)
    await writeJson(file, next)
    return next
  })
}

export function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${crypto.randomBytes(4).toString('hex')}`
}

export async function getSessionSecret(): Promise<string> {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET
  const file = path.join(DATA_DIR, '.session-secret')
  return withLock('.session-secret', async () => {
    try {
      return (await fs.readFile(file, 'utf8')).trim()
    } catch {
      await ensureDir()
      const secret = crypto.randomBytes(32).toString('hex')
      await fs.writeFile(file, secret, { encoding: 'utf8', mode: 0o600 })
      return secret
    }
  })
}

export async function getSettings(): Promise<AgentSettings> {
  const saved = await readJson<Partial<AgentSettings>>('settings.json', {})
  return { ...DEFAULT_SETTINGS, ...saved }
}

export function saveSettings(patch: Partial<AgentSettings>) {
  return update<Partial<AgentSettings>>('settings.json', {}, (current) => ({
    ...DEFAULT_SETTINGS,
    ...current,
    ...patch,
  })) as Promise<AgentSettings>
}

export async function getState(): Promise<AgentState> {
  return { ...DEFAULT_STATE, ...(await readJson<Partial<AgentState>>('state.json', {})) }
}

export function patchState(patch: Partial<AgentState>) {
  return update<AgentState>('state.json', DEFAULT_STATE, (current) => ({
    ...DEFAULT_STATE,
    ...current,
    ...patch,
  }))
}

export function getInventory() {
  return readJson<InventorySnapshot | null>('inventory.json', null)
}

export function saveInventory(snapshot: InventorySnapshot) {
  return withLock('inventory.json', () => writeJson('inventory.json', snapshot))
}

export function listRequests() {
  return readJson<AuthorizationRequest[]>('requests.json', [])
}

export function upsertRequest(request: AuthorizationRequest) {
  return update<AuthorizationRequest[]>('requests.json', [], (all) => {
    const index = all.findIndex((r) => r.id === request.id)
    if (index === -1) return [...all, request]
    const copy = [...all]
    copy[index] = request
    return copy
  })
}

export function patchRequests(
  patches: Array<{ id: string } & Partial<AuthorizationRequest>>,
) {
  return update<AuthorizationRequest[]>('requests.json', [], (all) =>
    all.map((r) => {
      const patch = patches.find((p) => p.id === r.id)
      return patch ? { ...r, ...patch, updatedAt: new Date().toISOString() } : r
    }),
  )
}

export function listTransfers() {
  return readJson<TransferLogEntry[]>('transfers.json', [])
}

export function appendTransfer(entry: Omit<TransferLogEntry, 'id' | 'at'>) {
  const full: TransferLogEntry = { ...entry, id: newId('tx'), at: new Date().toISOString() }
  return update<TransferLogEntry[]>('transfers.json', [], (all) =>
    [full, ...all].slice(0, MAX_LOG_ENTRIES),
  ).then(() => full)
}

export function listOutbox() {
  return readJson<OutboxItem[]>('outbox.json', [])
}

export function enqueueOutbox(item: Omit<OutboxItem, 'id' | 'queuedAt' | 'attempts'>) {
  return update<OutboxItem[]>('outbox.json', [], (all) => {
    const withoutStaleInventory =
      item.kind === 'inventory' ? all.filter((i) => i.kind !== 'inventory') : all
    return [
      ...withoutStaleInventory,
      { ...item, id: newId('ob'), queuedAt: new Date().toISOString(), attempts: 1 },
    ].slice(-MAX_OUTBOX_ITEMS)
  })
}

export function replaceOutbox(items: OutboxItem[]) {
  return withLock('outbox.json', () => writeJson('outbox.json', items))
}
