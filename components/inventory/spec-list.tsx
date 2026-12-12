import { orDash } from '@/lib/format'
import { cn } from '@/lib/utils'

export type SpecItem = [label: string, value: string | number | null | undefined, mono?: boolean]

export function SpecList({ items, className }: { items: SpecItem[]; className?: string }) {
  return (
    <dl className={cn('grid gap-x-6 gap-y-3 sm:grid-cols-2', className)}>
      {items.map(([label, value, mono]) => (
        <div key={label} className="flex flex-col gap-0.5 border-b border-border/60 pb-2">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className={cn('text-sm break-words text-foreground', mono && 'font-mono text-[13px]')}>
            {orDash(value)}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function SectionCard({
  title,
  description,
  children,
  action,
}: {
  title: string
  description?: string
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <section className="rounded-2xl border border-border bg-card/90 p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
