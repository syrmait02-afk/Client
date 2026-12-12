import { SectionCard } from '@/components/inventory/spec-list'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatBytes } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { StorageInfo } from '@/lib/types'

export function StorageSection({ storage }: { storage: StorageInfo }) {
  return (
    <div className="flex flex-col gap-4">
      <SectionCard
        title="Physical drives"
        description={`${storage.disks.length} drive(s) · ${formatBytes(storage.totals.capacityBytes)} total capacity`}
      >
        {storage.disks.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Device</TableHead>
                <TableHead>Model</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Interface</TableHead>
                <TableHead className="text-right">Capacity</TableHead>
                <TableHead>Serial</TableHead>
                <TableHead>SMART</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {storage.disks.map((d) => (
                <TableRow key={d.device + d.serialNumber}>
                  <TableCell className="font-mono text-xs">{d.device}</TableCell>
                  <TableCell>{[d.vendor, d.name].filter(Boolean).join(' ') || '—'}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{d.type}</Badge>
                  </TableCell>
                  <TableCell>{d.interfaceType || '—'}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatBytes(d.sizeBytes)}</TableCell>
                  <TableCell className="font-mono text-xs">{d.serialNumber || '—'}</TableCell>
                  <TableCell>{d.smartStatus || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="text-sm text-muted-foreground">No physical drives reported.</p>
        )}
      </SectionCard>

      <SectionCard
        title="Partitions & volumes"
        description={`${formatBytes(storage.totals.freeBytes)} free across mounted volumes`}
      >
        <ul className="flex flex-col gap-4">
          {storage.partitions.map((p) => (
            <li key={p.device + p.mount} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">
                  <span className="font-mono">{p.mount}</span>
                  <span className="ml-2 text-xs text-muted-foreground">
                    {p.fileSystem || 'unknown fs'} · {p.device}
                  </span>
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {formatBytes(p.freeBytes)} free of {formatBytes(p.sizeBytes)}
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-secondary"
                role="progressbar"
                aria-label={`${p.mount} used space`}
                aria-valuenow={p.usePercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={cn(
                    'h-full rounded-full',
                    p.usePercent > 90 ? 'bg-destructive' : p.usePercent > 75 ? 'bg-warning' : 'bg-primary',
                  )}
                  style={{ width: `${Math.min(100, p.usePercent)}%` }}
                />
              </div>
            </li>
          ))}
          {!storage.partitions.length && <li className="text-sm text-muted-foreground">No volumes reported.</li>}
        </ul>
      </SectionCard>
    </div>
  )
}
