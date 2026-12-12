import { ConsoleHeader } from '@/components/console-header'
import { requireSession } from '@/lib/server/auth'

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession()
  return (
    <div className="min-h-dvh">
      <ConsoleHeader name={session.name} role={session.role} />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-6 pb-16 md:px-6">{children}</main>
    </div>
  )
}
