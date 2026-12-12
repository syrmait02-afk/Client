import { SectionCard, SpecList } from '@/components/inventory/spec-list'
import { formatDateTime } from '@/lib/format'
import type { OperatingSystemInfo } from '@/lib/types'

export function OsSection({ os }: { os: OperatingSystemInfo | null }) {
  if (!os) return <p className="text-sm text-muted-foreground">Operating system details could not be read.</p>
  return (
    <SectionCard title="Operating system" description={os.name}>
      <SpecList
        items={[
          ['OS name', os.name],
          ['Platform', os.platform],
          ['Version', os.version, true],
          ['Build', os.build, true],
          ['Architecture', `${os.architecture} (${os.bitness})`],
          ['Service pack', os.servicePack || 'None'],
          ['Product ID', os.productId, true],
          ['Kernel', os.kernel, true],
          ['Codename', os.codename],
          ['Boot mode', os.uefi ? 'UEFI' : 'Legacy BIOS'],
          ['Install date', formatDateTime(os.installDate)],
          ['Last boot', formatDateTime(os.lastBoot)],
        ]}
      />
    </SectionCard>
  )
}
