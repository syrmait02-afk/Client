import type { Metadata } from 'next'
import { ApiContract } from '@/components/agent/api-contract'
import { SettingsForm } from '@/components/agent/settings-form'
import { TransferLog } from '@/components/agent/transfer-log'
import { requireSession } from '@/lib/server/auth'

export const metadata: Metadata = { title: 'Agent & transfers' }

export default async function AgentPage() {
  await requireSession('master')
  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold">Agent &amp; transfers</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure where this PC sends its inventory and monitor every API transfer to the admin portal.
        </p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card/90 p-5">
          <h2 className="mb-4 text-sm font-semibold">Admin portal connection</h2>
          <SettingsForm />
        </section>
        <ApiContract />
      </div>
      <TransferLog />
    </>
  )
}
