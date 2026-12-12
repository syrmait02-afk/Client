import type { Metadata } from 'next'
import { RequestsView } from '@/components/requests/requests-view'
import { requireSession } from '@/lib/server/auth'

export const metadata: Metadata = { title: 'Authorization requests' }

export default async function RequestsPage() {
  const session = await requireSession()
  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold">Authorization requests</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ask IT for software installs, device access or temporary admin rights on this PC.
        </p>
      </div>
      <RequestsView role={session.role} />
    </>
  )
}
