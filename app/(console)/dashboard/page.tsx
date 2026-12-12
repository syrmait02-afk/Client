import type { Metadata } from 'next'
import { DeviceDashboard } from '@/components/device-dashboard'

export const metadata: Metadata = { title: 'My device' }

export default function DashboardPage() {
  return <DeviceDashboard />
}
