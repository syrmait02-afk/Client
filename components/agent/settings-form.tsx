'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Loader2, PlugZap, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { apiFetch, fetcher } from '@/lib/fetcher'
import type { AgentSettings } from '@/lib/types'

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  )
}

function SettingsFields({ initial, onSaved }: { initial: AgentSettings; onSaved: (s: AgentSettings) => void }) {
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState<'save' | 'test' | null>(null)
  const set = <K extends keyof AgentSettings>(key: K, value: AgentSettings[K]) => setForm((f) => ({ ...f, [key]: value }))

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy('save')
    try {
      const res = await apiFetch<{ settings: AgentSettings }>('/api/settings', {
        method: 'PUT',
        body: JSON.stringify({ ...form, autoSyncMinutes: Number(form.autoSyncMinutes) }),
      })
      onSaved(res.settings)
      toast.success('Agent settings saved')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setBusy(null)
    }
  }

  async function test() {
    setBusy('test')
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>('/api/settings/test', { method: 'POST' })
      res.ok ? toast.success(res.message) : toast.error(res.message)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Test failed')
    } finally {
      setBusy(null)
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <Field id="adminApiUrl" label="Admin backend URL" hint="Base URL of the admin portal API (testing: http://localhost:5000)">
        <Input id="adminApiUrl" value={form.adminApiUrl} onChange={(e) => set('adminApiUrl', e.target.value)} className="font-mono" required />
      </Field>
      <div className="grid gap-4">
        <Field id="inventoryPath" label="Inventory endpoint">
          <Input id="inventoryPath" value={form.inventoryPath} onChange={(e) => set('inventoryPath', e.target.value)} className="font-mono text-xs" />
        </Field>
        <Field id="requestsPath" label="Requests endpoint">
          <Input id="requestsPath" value={form.requestsPath} onChange={(e) => set('requestsPath', e.target.value)} className="font-mono text-xs" />
        </Field>
        <Field id="heartbeatPath" label="Heartbeat endpoint">
          <Input id="heartbeatPath" value={form.heartbeatPath} onChange={(e) => set('heartbeatPath', e.target.value)} className="font-mono text-xs" />
        </Field>
      </div>
      <Field id="agentKey" label="Agent key" hint="Sent as the X-Agent-Key header. Must match the key configured in the admin backend.">
        <Input id="agentKey" value={form.agentKey} onChange={(e) => set('agentKey', e.target.value)} className="font-mono" autoComplete="off" />
      </Field>
      <div className="flex flex-wrap items-end gap-6 rounded-xl border border-border bg-secondary/40 p-4">
        <div className="flex items-center gap-3">
          <Switch id="autoSync" checked={form.autoSyncEnabled} onCheckedChange={(v) => set('autoSyncEnabled', v)} />
          <Label htmlFor="autoSync">Automatic sync</Label>
        </div>
        <Field id="autoSyncMinutes" label="Interval (minutes)">
          <Input
            id="autoSyncMinutes"
            type="number"
            min={5}
            max={1440}
            value={form.autoSyncMinutes}
            onChange={(e) => set('autoSyncMinutes', Number(e.target.value))}
            className="w-32"
            disabled={!form.autoSyncEnabled}
          />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy !== null}>
          {busy === 'save' ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
          Save settings
        </Button>
        <Button type="button" variant="outline" onClick={test} disabled={busy !== null}>
          {busy === 'test' ? <Loader2 className="animate-spin" aria-hidden="true" /> : <PlugZap aria-hidden="true" />}
          Test connection
        </Button>
      </div>
    </form>
  )
}

export function SettingsForm() {
  const { data, mutate } = useSWR<{ settings: AgentSettings }>('/api/settings', fetcher, { revalidateOnFocus: false })
  if (!data) return <p className="text-sm text-muted-foreground">Loading settings…</p>
  return <SettingsFields initial={data.settings} onSaved={(settings) => mutate({ settings }, { revalidate: false })} />
}
