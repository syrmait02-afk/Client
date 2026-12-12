import { SectionCard, SpecList } from '@/components/inventory/spec-list'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatBytes } from '@/lib/format'
import type { HardwareInfo } from '@/lib/types'

export function HardwareSection({ hardware }: { hardware: HardwareInfo | null }) {
  if (!hardware) return <p className="text-sm text-muted-foreground">Hardware details could not be read.</p>
  const { cpu, bios, memory, motherboard } = hardware
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <SectionCard title="System" description="Chassis identity reported by firmware">
        <SpecList
          items={[
            ['Manufacturer', hardware.manufacturer],
            ['Model', hardware.model],
            ['Serial number', hardware.serialNumber, true],
            ['System UUID', hardware.systemUuid, true],
            ['SKU', hardware.sku],
            ['Machine type', hardware.isVirtual ? 'Virtual machine' : 'Physical'],
          ]}
        />
      </SectionCard>
      <SectionCard title="BIOS / Firmware">
        <SpecList
          items={[
            ['Vendor', bios.vendor],
            ['Version', bios.version, true],
            ['Release date', bios.releaseDate],
            ['Revision', bios.revision],
          ]}
        />
      </SectionCard>
      <SectionCard title="Processor">
        <SpecList
          items={[
            ['CPU', [cpu.manufacturer, cpu.brand].filter(Boolean).join(' ')],
            ['Base speed', cpu.speedGHz ? `${cpu.speedGHz} GHz` : ''],
            ['Max speed', cpu.speedMaxGHz ? `${cpu.speedMaxGHz} GHz` : ''],
            ['Cores / threads', `${cpu.physicalCores} / ${cpu.logicalCores}`],
            ['Sockets', cpu.processors],
            ['Socket type', cpu.socket],
            ['Family / model', [cpu.family, cpu.model].filter(Boolean).join(' / ')],
          ]}
        />
      </SectionCard>
      <SectionCard title="Motherboard">
        <SpecList
          items={[
            ['Manufacturer', motherboard.manufacturer],
            ['Model', motherboard.model],
            ['Version', motherboard.version],
            ['Serial number', motherboard.serialNumber, true],
            ['Asset tag', motherboard.assetTag],
            ['Memory slots', motherboard.memorySlots || ''],
          ]}
        />
      </SectionCard>
      <div className="lg:col-span-2">
        <SectionCard
          title="Memory"
          description={`${formatBytes(memory.totalBytes)} total physical RAM · ${formatBytes(memory.availableBytes)} available`}
        >
          {memory.modules.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Slot</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Speed</TableHead>
                  <TableHead>Manufacturer</TableHead>
                  <TableHead>Part number</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {memory.modules.map((m, i) => (
                  <TableRow key={`${m.bank}-${i}`}>
                    <TableCell>{m.bank || `#${i + 1}`}</TableCell>
                    <TableCell>{formatBytes(m.sizeBytes, 0)}</TableCell>
                    <TableCell>{m.type || '—'}</TableCell>
                    <TableCell>{m.clockSpeedMHz ? `${m.clockSpeedMHz} MHz` : '—'}</TableCell>
                    <TableCell>{m.manufacturer || '—'}</TableCell>
                    <TableCell className="font-mono text-xs">{m.partNumber || '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground">Per-module details are not exposed on this machine.</p>
          )}
        </SectionCard>
      </div>
    </div>
  )
}
