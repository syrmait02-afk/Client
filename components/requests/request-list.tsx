import { CloudOff } from 'lucide-react'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { AuthorizationRequest } from '@/lib/types'

const STATUS_STYLES = {
  pending: 'bg-warning/15 text-warning',
  approved: 'bg-success/15 text-success',
  rejected: 'bg-destructive/15 text-destructive',
}

export function RequestList({ requests, showOwner }: { requests: AuthorizationRequest[]; showOwner: boolean }) {
  if (!requests.length) {
    return <p className="py-6 text-sm text-muted-foreground">No requests yet. Fill in the form to send your first one.</p>
  }
  return (
    <ul className="divide-y divide-border">
      {requests.map((r) => (
        <li key={r.id} className="flex flex-col gap-1.5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">
              {r.type}
              {r.priority === 'Urgent' && <span className="ml-2 text-xs font-bold text-destructive">URGENT</span>}
            </span>
            <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold capitalize', STATUS_STYLES[r.status])}>
              {r.status}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {showOwner && `${r.userName} · `}
            {r.hostname} · {formatDateTime(r.createdAt)}
          </p>
          <p className="text-sm leading-relaxed break-words text-foreground/85">{r.details}</p>
          {r.adminNote && (
            <p className="rounded-lg bg-secondary px-3 py-2 text-xs text-muted-foreground">
              <b className="text-foreground">Admin note:</b> {r.adminNote}
            </p>
          )}
          {!r.deliveredToAdmin && (
            <p className="flex items-center gap-1.5 text-xs text-warning">
              <CloudOff className="size-3.5" aria-hidden="true" />
              Queued — will be delivered when the admin portal is reachable
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}
