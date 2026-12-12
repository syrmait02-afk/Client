'use client'

import useSWR from 'swr'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { apiFetch, fetcher } from '@/lib/fetcher'
import { formatBytes, formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { OutboxItem, TransferLogEntry } from '@/lib/types'

interface TransfersResponse {
  transfers: TransferLogEntry[]
  outbox: Omit<OutboxItem, 'payload'>[]
}

export function TransferLog() {
  const { data, mutate } = useSWR<TransfersResponse>('/api/transfers', fetcher, { refreshInterval: 10_000 })

  async function clearOutbox() {
    await apiFetch('/api/transfers', { method: 'DELETE' })
    toast.success('Outbox cleared')
    await mutate()
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border border-border bg-card/90 p-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Offline outbox</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Payloads that could not reach the admin portal. They retry on every sync.
            </p>
          </div>
          {!!data?.outbox.length && (
            <Button variant="outline" size="sm" onClick={clearOutbox}>
              <Trash2 aria-hidden="true" />
              Clear
            </Button>
          )}
        </div>
        {data?.outbox.length ? (
          <ul className="flex flex-col gap-2">
            {data.outbox.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/50 px-3 py-2 text-xs">
                <span className="font-semibold capitalize">{o.kind}</span>
                <span className="text-muted-foreground">
                  queued {formatDateTime(o.queuedAt)} · {o.attempts} attempt(s)
                </span>
                <span className="w-full truncate text-warning" title={o.lastError}>
                  {o.lastError}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Nothing queued. All data has been delivered.</p>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card/90 p-5">
        <h2 className="text-sm font-semibold">Transfer log</h2>
        <p className="mb-3 mt-1 text-xs text-muted-foreground">Last 200 API calls made to the admin backend.</p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Time</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Trigger</TableHead>
              <TableHead>Result</TableHead>
              <TableHead className="text-right">Size</TableHead>
              <TableHead className="text-right">Duration</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data?.transfers ?? []).map((t) => (
              <TableRow key={t.id}>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDateTime(t.at)}</TableCell>
                <TableCell className="text-xs font-medium capitalize">{t.kind}</TableCell>
                <TableCell className="text-xs capitalize text-muted-foreground">{t.trigger}</TableCell>
                <TableCell className="max-w-80">
                  <span className={cn('block truncate text-xs font-medium', t.ok ? 'text-success' : 'text-warning')} title={`${t.url}\n${t.message}`}>
                    {t.message}
                  </span>
                  <span className="block truncate font-mono text-[11px] text-muted-foreground">{t.url}</span>
                </TableCell>
                <TableCell className="text-right text-xs tabular-nums">{formatBytes(t.bytes)}</TableCell>
                <TableCell className="text-right text-xs tabular-nums">{t.durationMs} ms</TableCell>
              </TableRow>
            ))}
            {!data?.transfers.length && (
              <TableRow>
                <TableCell colSpan={6} className="py-6 text-center text-muted-foreground">
                  No transfers yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </section>
    </div>
  )
}
