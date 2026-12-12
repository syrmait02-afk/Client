'use client'

import { AlertTriangle, Loader2 } from 'lucide-react'
import { HardwareSection } from '@/components/inventory/hardware-section'
import { NetworkSection } from '@/components/inventory/network-section'
import { OsSection } from '@/components/inventory/os-section'
import { OverviewStats } from '@/components/inventory/overview-stats'
import { SecuritySection } from '@/components/inventory/security-section'
import { SoftwareSection } from '@/components/inventory/software-section'
import { StorageSection } from '@/components/inventory/storage-section'
import { SyncStatusCard } from '@/components/sync-status-card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useInventory } from '@/hooks/use-inventory'
import { formatDateTime } from '@/lib/format'

const TABS = [
  { value: 'hardware', label: 'Hardware' },
  { value: 'storage', label: 'Storage' },
  { value: 'os', label: 'Operating system' },
  { value: 'network', label: 'Network' },
  { value: 'software', label: 'Software' },
  { value: 'security', label: 'Security & updates' },
]

export function DeviceDashboard() {
  const { data, error, isLoading, mutate } = useInventory()

  if (isLoading) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card/90 p-8 text-center">
        <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
        <p className="text-sm font-medium">Scanning this PC…</p>
        <p className="max-w-sm text-xs text-muted-foreground">
          Reading hardware, storage, OS, network, installed software and security details. The first scan can take
          up to a minute.
        </p>
      </div>
    )
  }

  if (error || !data) {
    return (
      <p role="alert" className="rounded-2xl border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive">
        {error?.message ?? 'Could not load inventory.'}
      </p>
    )
  }

  const { snapshot } = data

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-balance text-2xl font-semibold">{snapshot.network?.hostname ?? 'This device'}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Device ID <span className="font-mono text-foreground">{snapshot.deviceId}</span> · scanned{' '}
            {formatDateTime(snapshot.collectedAt)} in {(snapshot.collectionMs / 1000).toFixed(1)}s · agent v
            {snapshot.agentVersion}
          </p>
        </div>
      </div>

      <SyncStatusCard data={data} onChange={() => mutate()} />
      <OverviewStats snapshot={snapshot} />

      {snapshot.warnings.length > 0 && (
        <div className="flex gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-xs text-warning">
          <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
          <ul className="flex flex-col gap-1">
            {snapshot.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <Tabs defaultValue="hardware" className="gap-4">
        <div className="overflow-x-auto">
          <TabsList className="h-auto bg-secondary">
            {TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value} className="px-3 py-1.5">
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="hardware">
          <HardwareSection hardware={snapshot.hardware} />
        </TabsContent>
        <TabsContent value="storage">
          <StorageSection storage={snapshot.storage} />
        </TabsContent>
        <TabsContent value="os">
          <OsSection os={snapshot.operatingSystem} />
        </TabsContent>
        <TabsContent value="network">
          <NetworkSection network={snapshot.network} />
        </TabsContent>
        <TabsContent value="software">
          <SoftwareSection software={snapshot.software} />
        </TabsContent>
        <TabsContent value="security">
          <SecuritySection security={snapshot.security} />
        </TabsContent>
      </Tabs>
    </>
  )
}
