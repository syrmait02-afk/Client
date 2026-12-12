'use client'

import { useState } from 'react'
import { Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { REQUEST_TYPES } from '@/lib/constants'
import { apiFetch } from '@/lib/fetcher'

const selectClass =
  'h-9 w-full rounded-lg border border-input bg-input/30 px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50'

export function RequestForm({ onCreated }: { onCreated: () => Promise<unknown> }) {
  const [type, setType] = useState(REQUEST_TYPES[0])
  const [priority, setPriority] = useState<'Normal' | 'Urgent'>('Normal')
  const [details, setDetails] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPending(true)
    try {
      const res = await apiFetch<{ delivered: boolean; message: string }>('/api/requests', {
        method: 'POST',
        body: JSON.stringify({ type, priority, details }),
      })
      res.delivered ? toast.success(res.message) : toast.warning(res.message)
      setDetails('')
      setPriority('Normal')
      await onCreated()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send request')
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-2xl border border-border bg-card/90 p-5">
      <div>
        <h2 className="text-sm font-semibold">Apply for authorization</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Your request is sent to the admin portal along with this PC&apos;s device ID. Its status updates here once
          it is reviewed.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="rType">What do you need?</Label>
        <select id="rType" className={selectClass} value={type} onChange={(e) => setType(e.target.value)}>
          {REQUEST_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="rUrg">Priority</Label>
        <select
          id="rUrg"
          className={selectClass}
          value={priority}
          onChange={(e) => setPriority(e.target.value as 'Normal' | 'Urgent')}
        >
          <option>Normal</option>
          <option>Urgent</option>
        </select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="rDet">Details</Label>
        <Textarea
          id="rDet"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          maxLength={500}
          minLength={5}
          required
          rows={5}
          placeholder="What do you need and why?"
        />
        <span className="self-end text-[11px] text-muted-foreground tabular-nums">{details.length}/500</span>
      </div>
      <Button type="submit" disabled={pending} className="h-10">
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
        Send to admin
      </Button>
    </form>
  )
}
