export type Role = 'user' | 'master'

export interface Session {
  role: Role
  id: string
  name: string
  exp: number
}

export interface HardwareInfo {
  manufacturer: string
  model: string
  serialNumber: string
  systemUuid: string
  sku: string
  isVirtual: boolean
  bios: {
    vendor: string
    version: string
    releaseDate: string
    revision: string
  }
  cpu: {
    manufacturer: string
    brand: string
    family: string
    model: string
    speedGHz: number
    speedMaxGHz: number
    physicalCores: number
    logicalCores: number
    processors: number
    socket: string
  }
  memory: {
    totalBytes: number
    availableBytes: number
    modules: Array<{
      sizeBytes: number
      type: string
      clockSpeedMHz: number
      manufacturer: string
      partNumber: string
      bank: string
    }>
  }
  motherboard: {
    manufacturer: string
    model: string
    version: string
    serialNumber: string
    assetTag: string
    memorySlots: number
  }
}

export interface StorageInfo {
  disks: Array<{
    device: string
    name: string
    vendor: string
    type: 'HDD' | 'SSD' | 'NVMe' | 'Unknown'
    interfaceType: string
    sizeBytes: number
    serialNumber: string
    smartStatus: string
  }>
  partitions: Array<{
    mount: string
    fileSystem: string
    device: string
    sizeBytes: number
    usedBytes: number
    freeBytes: number
    usePercent: number
  }>
  totals: {
    capacityBytes: number
    freeBytes: number
  }
}

export interface OperatingSystemInfo {
  name: string
  platform: string
  distro: string
  release: string
  version: string
  build: string
  codename: string
  kernel: string
  architecture: string
  bitness: '32-bit' | '64-bit' | 'Unknown'
  servicePack: string
  productId: string
  uefi: boolean
  installDate: string
  lastBoot: string
}

export interface NetworkInfo {
  hostname: string
  fqdn: string
  domain: string
  defaultGateway: string
  defaultInterface: string
  dnsServers: string[]
  adapters: Array<{
    name: string
    description: string
    type: string
    mac: string
    ipv4: string
    subnetMask: string
    ipv6: string
    dhcp: boolean
    speedMbps: number | null
    state: string
    isDefault: boolean
    isVirtual: boolean
  }>
}

export interface SoftwareItem {
  name: string
  version: string
  publisher: string
  installDate: string
  source: string
}

export interface SecurityInfo {
  hotfixes: Array<{
    id: string
    description: string
    installedOn: string
  }>
  antivirus: Array<{
    name: string
    state: string
    upToDate: boolean | null
  }>
  firewall: Array<{
    name: string
    enabled: boolean
  }>
}

export interface InventorySnapshot {
  schemaVersion: 1
  agentVersion: string
  deviceId: string
  collectedAt: string
  collectionMs: number
  loggedInUser: string
  hardware: HardwareInfo
  storage: StorageInfo
  operatingSystem: OperatingSystemInfo
  network: NetworkInfo
  software: SoftwareItem[]
  security: SecurityInfo
  warnings: string[]
}

export type RequestStatus = 'pending' | 'approved' | 'rejected'

export interface AuthorizationRequest {
  id: string
  deviceId: string
  hostname: string
  userId: string
  userName: string
  type: string
  priority: 'Normal' | 'Urgent'
  details: string
  status: RequestStatus
  adminNote: string
  createdAt: string
  updatedAt: string
  deliveredToAdmin: boolean
}

export interface AgentSettings {
  adminApiUrl: string
  inventoryPath: string
  requestsPath: string
  heartbeatPath: string
  agentKey: string
  autoSyncEnabled: boolean
  autoSyncMinutes: number
}

export type TransferKind = 'inventory' | 'request' | 'heartbeat' | 'status-pull' | 'test'

export interface TransferLogEntry {
  id: string
  kind: TransferKind
  url: string
  ok: boolean
  status: number | null
  message: string
  bytes: number
  durationMs: number
  at: string
  trigger: 'manual' | 'auto' | 'outbox'
}

export interface OutboxItem {
  id: string
  kind: 'inventory' | 'request'
  payload: unknown
  attempts: number
  lastError: string
  queuedAt: string
}

export interface AgentState {
  lastCollectedAt: string | null
  lastSyncAt: string | null
  lastSyncOk: boolean | null
  lastSyncMessage: string
  nextAutoSyncAt: string | null
}
