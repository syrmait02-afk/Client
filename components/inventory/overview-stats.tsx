import { Cpu, HardDrive, MemoryStick, Monitor, Network, Package } from 'lucide-react'
import { formatBytes } from '@/lib/format'
import type { InventorySnapshot } from '@/lib/types'

export function OverviewStats({ snapshot }: { snapshot: InventorySnapshot }) {
  const { hardware, operatingSystem, storage, network, software } = snapshot
  const defaultAdapter = network?.adapters.find((a) => a.isDefault) ?? network?.adapters[0]
  const stats = [
    { icon: Monitor, label: 'Operating system', value: operatingSystem?.name || '—', sub: operatingSystem?.bitness },
    { icon: Cpu, label: 'Processor', value: hardware?.cpu.brand || '—', sub: hardware ? `${hardware.cpu.physicalCores} cores · ${hardware.cpu.speedGHz} GHz` : '' },
    { icon: MemoryStick, label: 'Memory', value: formatBytes(hardware?.memory.totalBytes ?? 0), sub: `${formatBytes(hardware?.memory.availableBytes ?? 0)} available` },
    { icon: HardDrive, label: 'Storage', value: formatBytes(storage.totals.capacityBytes), sub: `${formatBytes(storage.totals.freeBytes)} free` },
    { icon: Network, label: 'IP address', value: defaultAdapter?.ipv4 || '—', sub: defaultAdapter?.mac },
    { icon: Package, label: 'Applications', value: String(software.length), sub: 'installed' },
  ]
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
      {stats.map((s) => (
        <li key={s.label} className="flex flex-col gap-1 rounded-2xl border border-border bg-card/90 p-4">
          <s.icon className="mb-1 size-4 text-primary" aria-hidden="true" />
          <span className="text-xs text-muted-foreground">{s.label}</span>
          <span className="truncate text-sm font-semibold" title={s.value}>
            {s.value}
          </span>
          {s.sub && <span className="truncate font-mono text-[11px] text-muted-foreground">{s.sub}</span>}
        </li>
      ))}
    </ul>
  )
}
