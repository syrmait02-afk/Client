import { useId } from 'react'
import { cn } from '@/lib/utils'

export function BrandLogo({ className, showName = true }: { className?: string; showName?: boolean }) {
  const gradientId = useId()
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <svg className="size-9 shrink-0" viewBox="-50 -50 100 100" aria-hidden="true">
        <defs>
          <radialGradient id={gradientId} cx="38%" cy="32%" r="70%">
            <stop offset="0" stopColor="#e6ffc4" />
            <stop offset=".45" stopColor="#7fd44a" />
            <stop offset="1" stopColor="#1f5a18" />
          </radialGradient>
        </defs>
        <g className="brand-spin">
          <circle r="42" fill="none" stroke="#69b437" strokeOpacity=".7" strokeWidth="4" strokeDasharray="1 3.2" />
        </g>
        <circle r="24" fill={`url(#${gradientId})`} />
      </svg>
      {showName && <span className="text-lg font-semibold tracking-wide">Anaithiorin</span>}
    </div>
  )
}
