'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useInventory } from '@/hooks/use-inventory'

const ENDPOINTS = [
  { method: 'POST', path: '{inventoryPath}', dir: 'Agent → Admin', body: 'Full inventory payload (below)' },
  { method: 'POST', path: '{requestsPath}', dir: 'Agent → Admin', body: '{ type: "authorization-request", sentAt, request }' },
  { method: 'GET', path: '{requestsPath}?deviceId=…', dir: 'Agent → Admin', body: 'Returns [{ id, status, adminNote? }]' },
  { method: 'POST', path: '{heartbeatPath}', dir: 'Agent → Admin', body: '{ type: "heartbeat", deviceId, hostname, agentVersion }' },
  { method: 'GET', path: '/api/agent/inventory', dir: 'Admin → Agent', body: 'Pull this PC\u2019s inventory (add ?fresh=true to rescan)' },
  { method: 'POST', path: '/api/agent/callback', dir: 'Admin → Agent', body: '{ requestId, status, adminNote? }' },
]

export function ApiContract() {
  const { data } = useInventory()
  const [copied, setCopied] = useState(false)
  const payload = data
    ? JSON.stringify(
        {
          type: 'inventory',
          deviceId: data.snapshot.deviceId,
          hostname: data.snapshot.network?.hostname,
          agentVersion: data.snapshot.agentVersion,
          sentAt: new Date().toISOString(),
          inventory: { ...data.snapshot, software: data.snapshot.software.slice(0, 3) },
        },
        null,
        2,
      )
    : ''

  async function copy() {
    await navigator.clipboard.writeText(payload)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <section className="rounded-2xl border border-border bg-card/90 p-5">
      <h2 className="text-sm font-semibold">API contract</h2>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">
        Every call carries <code className="font-mono text-foreground">X-Agent-Key</code>,{' '}
        <code className="font-mono text-foreground">X-Device-Id</code> and{' '}
        <code className="font-mono text-foreground">X-Agent-Version</code> headers. Implement these routes in the admin
        backend (port 5000).
      </p>
      <ul className="mb-5 flex flex-col gap-2">
        {ENDPOINTS.map((e) => (
          <li key={e.method + e.path} className="flex flex-col gap-1 rounded-xl bg-secondary/50 px-3 py-2 text-xs sm:flex-row sm:items-center sm:gap-3">
            <span className="w-12 font-mono font-bold text-primary">{e.method}</span>
            <span className="font-mono text-foreground sm:w-56">{e.path}</span>
            <span className="text-muted-foreground sm:w-28">{e.dir}</span>
            <span className="text-muted-foreground">{e.body}</span>
          </li>
        ))}
      </ul>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-semibold">Live inventory payload (software truncated to 3 rows)</h3>
        <Button variant="outline" size="sm" onClick={copy} disabled={!payload}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <pre className="max-h-96 overflow-auto rounded-xl border border-border bg-background p-4 font-mono text-[11px] leading-relaxed text-muted-foreground">
        {payload || 'Loading…'}
      </pre>
    </section>
  )
}
