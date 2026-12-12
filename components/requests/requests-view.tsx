'use client'

import useSWR from 'swr'
import { RequestForm } from '@/components/requests/request-form'
import { RequestList } from '@/components/requests/request-list'
import { fetcher } from '@/lib/fetcher'
import type { AuthorizationRequest, Role } from '@/lib/types'

export function RequestsView({ role }: { role: Role }) {
  const { data, isLoading, mutate } = useSWR<{ requests: AuthorizationRequest[] }>('/api/requests', fetcher, {
    refreshInterval: 20_000,
  })
  const requests = data?.requests ?? []
  const counts = {
    pending: requests.filter((r) => r.status === 'pending').length,
    approved: requests.filter((r) => r.status === 'approved').length,
    rejected: requests.filter((r) => r.status === 'rejected').length,
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[360px_1fr]">
      <RequestForm onCreated={() => mutate()} />
      <section className="rounded-2xl border border-border bg-card/90 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">{role === 'master' ? 'All requests from this PC' : 'My requests'}</h2>
            <p className="mt-1 text-xs text-muted-foreground">Newest first · refreshes automatically</p>
          </div>
          <dl className="flex gap-2 text-center">
            {(Object.keys(counts) as Array<keyof typeof counts>).map((k) => (
              <div key={k} className="min-w-20 rounded-xl border border-border bg-secondary/50 px-3 py-1.5">
                <dd className="text-lg font-semibold tabular-nums">{counts[k]}</dd>
                <dt className="text-[11px] capitalize text-muted-foreground">{k}</dt>
              </div>
            ))}
          </dl>
        </div>
        {isLoading ? (
          <p className="py-6 text-sm text-muted-foreground">Loading requests…</p>
        ) : (
          <RequestList requests={requests} showOwner={role === 'master'} />
        )}
      </section>
    </div>
  )
}
