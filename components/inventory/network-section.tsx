import { SectionCard, SpecList } from '@/components/inventory/spec-list'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { NetworkInfo } from '@/lib/types'

export function NetworkSection({ network }: { network: NetworkInfo | null }) {
  if (!network) return <p className="text-sm text-muted-foreground">Network details could not be read.</p>
  return (
    <div className="flex flex-col gap-4">
      <SectionCard title="Identity">
        <SpecList
          items={[
            ['Hostname', network.hostname, true],
            ['FQDN', network.fqdn, true],
            ['Domain / workgroup', network.domain],
            ['Default gateway', network.defaultGateway, true],
            ['Default adapter', network.defaultInterface],
            ['DNS servers', network.dnsServers.join(', '), true],
          ]}
        />
      </SectionCard>
      <SectionCard title="Network adapters" description={`${network.adapters.length} adapter(s)`}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Adapter</TableHead>
              <TableHead>IPv4 / Subnet</TableHead>
              <TableHead>MAC address</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Speed</TableHead>
              <TableHead>State</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {network.adapters.map((a) => (
              <TableRow key={a.name + a.mac}>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-medium">
                      {a.name}
                      {a.isDefault && (
                        <Badge className="ml-2" variant="default">
                          Default
                        </Badge>
                      )}
                    </span>
                    {a.description && a.description !== a.name && (
                      <span className="text-xs text-muted-foreground">{a.description}</span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {a.ipv4 || '—'}
                  {a.subnetMask && <span className="block text-muted-foreground">{a.subnetMask}</span>}
                </TableCell>
                <TableCell className="font-mono text-xs">{a.mac || '—'}</TableCell>
                <TableCell>
                  {a.type || '—'}
                  {a.dhcp && <span className="block text-xs text-muted-foreground">DHCP</span>}
                </TableCell>
                <TableCell>{a.speedMbps ? `${a.speedMbps} Mbps` : '—'}</TableCell>
                <TableCell>
                  <Badge variant={a.state === 'up' ? 'default' : 'secondary'}>{a.state || 'unknown'}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </SectionCard>
    </div>
  )
}
