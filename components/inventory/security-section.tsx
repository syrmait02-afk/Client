import { ShieldAlert, ShieldCheck } from 'lucide-react'
import { SectionCard } from '@/components/inventory/spec-list'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import type { SecurityInfo } from '@/lib/types'

function StatusRow({ label, ok, detail }: { label: string; ok: boolean; detail: string }) {
  const Icon = ok ? ShieldCheck : ShieldAlert
  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 px-3 py-2.5">
      <span className="flex items-center gap-2 text-sm font-medium">
        <Icon className={cn('size-4', ok ? 'text-success' : 'text-warning')} aria-hidden="true" />
        {label}
      </span>
      <span className={cn('text-xs font-semibold', ok ? 'text-success' : 'text-warning')}>{detail}</span>
    </li>
  )
}

export function SecuritySection({ security }: { security: SecurityInfo }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Antivirus" description="Active endpoint protection products">
          <ul className="flex flex-col gap-2">
            {security.antivirus.map((a) => (
              <StatusRow
                key={a.name}
                label={a.name}
                ok={a.state !== 'Disabled' && a.upToDate !== false}
                detail={`${a.state}${a.upToDate === false ? ' · definitions outdated' : a.upToDate ? ' · up to date' : ''}`}
              />
            ))}
            {!security.antivirus.length && (
              <StatusRow label="No antivirus detected" ok={false} detail="Not protected" />
            )}
          </ul>
        </SectionCard>
        <SectionCard title="Firewall">
          <ul className="flex flex-col gap-2">
            {security.firewall.map((f) => (
              <StatusRow key={f.name} label={f.name} ok={f.enabled} detail={f.enabled ? 'Enabled' : 'Off'} />
            ))}
            {!security.firewall.length && <StatusRow label="Firewall" ok={false} detail="Unknown" />}
          </ul>
        </SectionCard>
      </div>
      <SectionCard title="Hotfixes & patches" description={`${security.hotfixes.length} installed update(s), newest first`}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Installed on</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {security.hotfixes.slice(0, 100).map((h, i) => (
              <TableRow key={`${h.id}-${i}`}>
                <TableCell className="max-w-80 truncate font-mono text-xs" title={h.id}>
                  {h.id}
                </TableCell>
                <TableCell>{h.description || '—'}</TableCell>
                <TableCell className="tabular-nums text-muted-foreground">{h.installedOn || '—'}</TableCell>
              </TableRow>
            ))}
            {!security.hotfixes.length && (
              <TableRow>
                <TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
                  No patch history available.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </SectionCard>
    </div>
  )
}
