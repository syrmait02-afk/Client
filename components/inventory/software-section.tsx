'use client'

import { useDeferredValue, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { SectionCard } from '@/components/inventory/spec-list'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { SoftwareItem } from '@/lib/types'

const PAGE_SIZE = 50

export function SoftwareSection({ software }: { software: SoftwareItem[] }) {
  const [query, setQuery] = useState('')
  const [visible, setVisible] = useState(PAGE_SIZE)
  const deferred = useDeferredValue(query)

  const filtered = useMemo(() => {
    const q = deferred.trim().toLowerCase()
    if (!q) return software
    return software.filter((s) => `${s.name} ${s.publisher} ${s.version}`.toLowerCase().includes(q))
  }, [software, deferred])

  return (
    <SectionCard
      title="Installed software"
      description={`${software.length} application(s) · source: ${software[0]?.source ?? 'n/a'}`}
      action={
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Search installed software"
            placeholder="Search name or publisher"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setVisible(PAGE_SIZE)
            }}
            className="pl-8"
          />
        </div>
      }
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Version</TableHead>
            <TableHead>Publisher</TableHead>
            <TableHead>Installed</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.slice(0, visible).map((s) => (
            <TableRow key={`${s.name}|${s.version}|${s.source}`}>
              <TableCell className="max-w-72 truncate font-medium" title={s.name}>
                {s.name}
              </TableCell>
              <TableCell className="max-w-40 truncate font-mono text-xs" title={s.version}>
                {s.version || '—'}
              </TableCell>
              <TableCell className="max-w-60 truncate text-muted-foreground" title={s.publisher}>
                {s.publisher || '—'}
              </TableCell>
              <TableCell className="text-muted-foreground tabular-nums">{s.installDate || '—'}</TableCell>
            </TableRow>
          ))}
          {!filtered.length && (
            <TableRow>
              <TableCell colSpan={4} className="py-6 text-center text-muted-foreground">
                No applications match &quot;{query}&quot;.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {filtered.length > visible && (
        <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            Showing {visible} of {filtered.length}
          </span>
          <Button variant="outline" size="sm" onClick={() => setVisible((v) => v + PAGE_SIZE * 2)}>
            Show more
          </Button>
        </div>
      )}
    </SectionCard>
  )
}
