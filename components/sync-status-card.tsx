'use client'

import { useState } from 'react'
import { CloudUpload, Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { apiFetch } from '@/lib/fetcher'
import { formatDateTime, formatRelative } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { InventoryResponse } from '@/hooks/use-inventory'

interface SyncResult {
  ok: boolean
  message: string
}

export function SyncStatusCard({
  data,
  onChange,
}: {
  data: InventoryResponse
  onChange: () => Promise<unknown>
}) {
  const [busy, setBusy] = useState<'sync' | 'scan' | null>(null)
  const { state, outboxCount } = data
  const tone = state.lastSyncOk === null ? 'idle' : state.lastSyncOk ? 'ok' : 'error'

  async function syncNow() {
    setBusy('sync')
    try {
      const result = await apiFetch<SyncResult>('/api/sync', { method: 'POST', body: JSON.stringify({ recollect: true }) })
      result.ok ? toast.success(result.message) : toast.warning(result.message)
      await onChange()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Sync failed')
    } finally {
      setBusy(null)
    }
  }

  async function rescan() {
    setBusy('scan')
    try {
      await apiFetch('/api/inventory', { method: 'POST' })
      toast.success('Rescan complete')
      await onChange()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Rescan failed')
    } finally {
      setBusy(null)
    }
  }

  return (
    <section
      aria-label="Admin sync status"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card/90 p-5 md:flex-row md:items-center md:justify-between"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'mt-1.5 size-2.5 shrink-0 rounded-full',
            tone === 'ok' && 'bg-success shadow-[0_0_10px] shadow-success',
            tone === 'error' && 'bg-warning shadow-[0_0_10px] shadow-warning',
            tone === 'idle' && 'bg-muted-foreground',
          )}
        />
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-semibold">
            {tone === 'ok' ? 'Connected to admin portal' : tone === 'error' ? 'Admin portal unreachable' : 'Waiting for first sync'}
          </h2>
          <p className="text-pretty text-xs text-muted-foreground">{state.lastSyncMessage}</p>
          <dl className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
            <div className="flex gap-1">
              <dt>Last scan:</dt>
              <dd className="text-foreground" title={formatDateTime(state.lastCollectedAt)}>
                {formatRelative(state.lastCollectedAt)}
              </dd>
            </div>
            <div className="flex gap-1">
              <dt>Last sync:</dt>
              <dd className="text-foreground" title={formatDateTime(state.lastSyncAt)}>
                {formatRelative(state.lastSyncAt)}
              </dd>
            </div>
            <div className="flex gap-1">
              <dt>Next auto sync:</dt>
              <dd className="text-foreground">{state.nextAutoSyncAt ? formatRelative(state.nextAutoSyncAt) : 'off'}</dd>
            </div>
            <div className="flex gap-1">
              <dt>Queued:</dt>
              <dd className={cn(outboxCount ? 'text-warning' : 'text-foreground')}>{outboxCount}</dd>
            </div>
          </dl>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button variant="outline" onClick={rescan} disabled={busy !== null}>
          {busy === 'scan' ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}
          Rescan PC
        </Button>
        <Button onClick={syncNow} disabled={busy !== null}>
          {busy === 'sync' ? <Loader2 className="animate-spin" aria-hidden="true" /> : <CloudUpload aria-hidden="true" />}
          Send to admin
        </Button>
      </div>
    </section>
  )
}
