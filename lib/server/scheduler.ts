import { syncWithAdmin } from '@/lib/server/admin-client'
import { getSettings, getState, patchState } from '@/lib/server/store'

const TICK_MS = 60_000
const FIRST_RUN_DELAY_MS = 15_000

const globalForScheduler = globalThis as unknown as { __itamScheduler?: NodeJS.Timeout }

async function tick() {
  try {
    const [settings, state] = await Promise.all([getSettings(), getState()])
    if (!settings.autoSyncEnabled) {
      if (state.nextAutoSyncAt) await patchState({ nextAutoSyncAt: null })
      return
    }
    const intervalMs = Math.max(5, settings.autoSyncMinutes) * 60_000
    const last = state.lastSyncAt ? new Date(state.lastSyncAt).getTime() : 0
    const due = last + intervalMs
    if (Date.now() >= due) {
      await syncWithAdmin('auto', true)
      await patchState({ nextAutoSyncAt: new Date(Date.now() + intervalMs).toISOString() })
    } else if (state.nextAutoSyncAt !== new Date(due).toISOString()) {
      await patchState({ nextAutoSyncAt: new Date(due).toISOString() })
    }
  } catch (error) {
    console.error('[itam-agent] auto-sync tick failed', error)
  }
}

export function startScheduler() {
  if (globalForScheduler.__itamScheduler) return
  globalForScheduler.__itamScheduler = setInterval(tick, TICK_MS)
  globalForScheduler.__itamScheduler.unref?.()
  setTimeout(tick, FIRST_RUN_DELAY_MS).unref?.()
  console.log('[itam-agent] auto-sync scheduler started')
}
