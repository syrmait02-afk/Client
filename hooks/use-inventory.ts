'use client'

import useSWR from 'swr'
import { fetcher } from '@/lib/fetcher'
import type { AgentState, InventorySnapshot } from '@/lib/types'

export interface InventoryResponse {
  snapshot: InventorySnapshot
  state: AgentState
  outboxCount: number
}

export function useInventory() {
  return useSWR<InventoryResponse>('/api/inventory', fetcher, {
    refreshInterval: 30_000,
    revalidateOnFocus: true,
  })
}
