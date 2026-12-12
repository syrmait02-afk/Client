import { execFile } from 'node:child_process'
import { promises as fs } from 'node:fs'
import crypto from 'node:crypto'
import os from 'node:os'
import si from 'systeminformation'
import type {
  HardwareInfo,
  InventorySnapshot,
  NetworkInfo,
  OperatingSystemInfo,
  SecurityInfo,
  SoftwareItem,
  StorageInfo,
} from '@/lib/types'

export const AGENT_VERSION = '1.0.0'

const platform = process.platform

function run(cmd: string, args: string[], timeout = 30000): Promise<string> {
  return new Promise((resolve) => {
    execFile(
      cmd,
      args,
      { timeout, maxBuffer: 64 * 1024 * 1024, windowsHide: true },
      (error, stdout) => resolve(error && !stdout ? '' : String(stdout)),
    )
  })
}

async function powershellJson<T>(script: string, timeout = 60000): Promise<T[]> {
  const out = await run(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
    timeout,
  )
  if (!out.trim()) return []
  try {
    const parsed = JSON.parse(out)
    return Array.isArray(parsed) ? parsed : [parsed]
  } catch {
    return []
  }
}

const str = (v: unknown) => (v === null || v === undefined || v === '-' ? '' : String(v).trim())
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

function normalizeDate(raw: string) {
  const v = raw.trim()
  if (/^\d{8}$/.test(v)) return `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`
  if (/^\d{9,11}$/.test(v)) return new Date(Number(v) * 1000).toISOString().slice(0, 10)
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? v : d.toISOString().slice(0, 10)
}

function bitness(arch: string): OperatingSystemInfo['bitness'] {
  if (/64/.test(arch)) return '64-bit'
  if (/(ia32|x86|i[3-6]86|arm$|armv7)/i.test(arch)) return '32-bit'
  return 'Unknown'
}

function diskType(raw: string, iface: string, name: string): StorageInfo['disks'][number]['type'] {
  const all = `${raw} ${iface} ${name}`.toLowerCase()
  if (all.includes('nvme')) return 'NVMe'
  if (all.includes('ssd') || all.includes('solid')) return 'SSD'
  if (all.includes('hd') || all.includes('hdd') || all.includes('rotational')) return 'HDD'
  return 'Unknown'
}

async function collectHardware(): Promise<HardwareInfo> {
  const [system, bios, baseboard, cpu, mem, memLayout] = await Promise.all([
    si.system(),
    si.bios(),
    si.baseboard(),
    si.cpu(),
    si.mem(),
    si.memLayout().catch(() => []),
  ])
  return {
    manufacturer: str(system.manufacturer) || str(baseboard.manufacturer),
    model: str(system.model),
    serialNumber: str(system.serial),
    systemUuid: str(system.uuid),
    sku: str(system.sku),
    isVirtual: Boolean(system.virtual),
    bios: {
      vendor: str(bios.vendor),
      version: str(bios.version),
      releaseDate: str(bios.releaseDate),
      revision: str(bios.revision),
    },
    cpu: {
      manufacturer: str(cpu.manufacturer),
      brand: str(cpu.brand),
      family: str(cpu.family),
      model: str(cpu.model),
      speedGHz: num(cpu.speed),
      speedMaxGHz: num(cpu.speedMax),
      physicalCores: num(cpu.physicalCores),
      logicalCores: num(cpu.cores),
      processors: num(cpu.processors),
      socket: str(cpu.socket),
    },
    memory: {
      totalBytes: num(mem.total),
      availableBytes: num(mem.available),
      modules: memLayout
        .filter((m) => num(m.size) > 0)
        .map((m) => ({
          sizeBytes: num(m.size),
          type: str(m.type),
          clockSpeedMHz: num(m.clockSpeed),
          manufacturer: str(m.manufacturer),
          partNumber: str(m.partNum),
          bank: str(m.bank),
        })),
    },
    motherboard: {
      manufacturer: str(baseboard.manufacturer),
      model: str(baseboard.model),
      version: str(baseboard.version),
      serialNumber: str(baseboard.serial),
      assetTag: str(baseboard.assetTag),
      memorySlots: num(baseboard.memSlots),
    },
  }
}

async function collectStorage(): Promise<StorageInfo> {
  const [layout, fsSize, blocks] = await Promise.all([
    si.diskLayout().catch(() => []),
    si.fsSize().catch(() => []),
    si.blockDevices().catch(() => []),
  ])

  const disks: StorageInfo['disks'] = layout.length
    ? layout.map((d) => ({
        device: str(d.device),
        name: str(d.name),
        vendor: str(d.vendor),
        type: diskType(str(d.type), str(d.interfaceType), str(d.name)),
        interfaceType: str(d.interfaceType),
        sizeBytes: num(d.size),
        serialNumber: str(d.serialNum),
        smartStatus: str(d.smartStatus),
      }))
    : blocks
        .filter((b) => b.type === 'disk')
        .map((b) => ({
          device: str(b.device) || `/dev/${b.name}`,
          name: str(b.model) || str(b.name),
          vendor: '',
          type: diskType(str(b.physical), str(b.protocol), str(b.name)),
          interfaceType: str(b.protocol),
          sizeBytes: num(b.size),
          serialNumber: str(b.serial),
          smartStatus: '',
        }))

  const seen = new Set<string>()
  const partitions: StorageInfo['partitions'] = fsSize
    .filter((f) => num(f.size) > 0 && !/^(tmpfs|devtmpfs|overlay|squashfs)$/i.test(str(f.type)))
    .filter((f) => {
      const key = `${f.fs}|${f.mount}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .map((f) => ({
      mount: str(f.mount),
      fileSystem: str(f.type),
      device: str(f.fs),
      sizeBytes: num(f.size),
      usedBytes: num(f.used),
      freeBytes: num(f.available),
      usePercent: Math.round(num(f.use) * 10) / 10,
    }))

  return {
    disks,
    partitions,
    totals: {
      capacityBytes: disks.reduce((sum, d) => sum + d.sizeBytes, 0),
      freeBytes: partitions.reduce((sum, p) => sum + p.freeBytes, 0),
    },
  }
}

interface WindowsExtras {
  InstallDate?: string
  LastBoot?: string
  Domain?: string
  Dns?: string[] | string
  Version?: string
  Caption?: string
}

async function windowsExtras(): Promise<WindowsExtras> {
  const [result] = await powershellJson<WindowsExtras>(
    `$os = Get-CimInstance Win32_OperatingSystem; $cs = Get-CimInstance Win32_ComputerSystem;
     $dns = @(Get-DnsClientServerAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | ForEach-Object { $_.ServerAddresses } | Select-Object -Unique);
     [pscustomobject]@{ InstallDate = $os.InstallDate.ToString('o'); LastBoot = $os.LastBootUpTime.ToString('o'); Domain = $cs.Domain; Dns = $dns; Version = $os.Version; Caption = $os.Caption } | ConvertTo-Json -Compress`,
  )
  return result ?? {}
}

async function unixInstallDate() {
  try {
    const stat = await fs.stat('/')
    const birth = stat.birthtime.getFullYear() > 1971 ? stat.birthtime : null
    return birth ? birth.toISOString() : ''
  } catch {
    return ''
  }
}

async function unixDnsServers() {
  try {
    const conf = await fs.readFile('/etc/resolv.conf', 'utf8')
    return conf
      .split('\n')
      .filter((l) => l.startsWith('nameserver'))
      .map((l) => l.split(/\s+/)[1])
      .filter(Boolean)
  } catch {
    return []
  }
}

async function collectOs(extras: WindowsExtras): Promise<OperatingSystemInfo> {
  const info = await si.osInfo()
  const uptime = si.time().uptime
  const lastBoot =
    extras.LastBoot || (uptime ? new Date(Date.now() - uptime * 1000).toISOString() : '')
  const installDate = extras.InstallDate || (platform === 'win32' ? '' : await unixInstallDate())
  const name = str(extras.Caption) || [info.distro, info.release].filter(Boolean).join(' ')
  return {
    name,
    platform: str(info.platform),
    distro: str(info.distro),
    release: str(info.release),
    version: str(extras.Version) || str(info.release),
    build: str(info.build),
    codename: str(info.codename),
    kernel: str(info.kernel),
    architecture: str(info.arch),
    bitness: bitness(str(info.arch)),
    servicePack: str(info.servicepack),
    productId: str(info.serial),
    uefi: Boolean(info.uefi),
    installDate,
    lastBoot,
  }
}

async function collectNetwork(extras: WindowsExtras): Promise<NetworkInfo> {
  const [info, ifaces, gateway, defaultIface] = await Promise.all([
    si.osInfo(),
    si.networkInterfaces(),
    si.networkGatewayDefault().catch(() => ''),
    si.networkInterfaceDefault().catch(() => ''),
  ])
  const list = Array.isArray(ifaces) ? ifaces : [ifaces]
  const dns =
    platform === 'win32'
      ? (Array.isArray(extras.Dns) ? extras.Dns : extras.Dns ? [extras.Dns] : []).map(String)
      : await unixDnsServers()
  return {
    hostname: str(info.hostname) || os.hostname(),
    fqdn: str(info.fqdn),
    domain: str(extras.Domain),
    defaultGateway: str(gateway),
    defaultInterface: str(defaultIface),
    dnsServers: dns,
    adapters: list
      .filter((n) => !n.internal)
      .map((n) => ({
        name: str(n.iface),
        description: str(n.ifaceName),
        type: str(n.type),
        mac: str(n.mac),
        ipv4: str(n.ip4),
        subnetMask: str(n.ip4subnet),
        ipv6: str(n.ip6),
        dhcp: Boolean(n.dhcp),
        speedMbps: typeof n.speed === 'number' && n.speed > 0 ? n.speed : null,
        state: str(n.operstate),
        isDefault: Boolean(n.default),
        isVirtual: Boolean(n.virtual),
      })),
  }
}

async function collectSoftware(): Promise<SoftwareItem[]> {
  if (platform === 'win32') {
    const rows = await powershellJson<Record<string, string>>(
      `$paths = 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*';
       Get-ItemProperty $paths -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -and $_.SystemComponent -ne 1 -and -not $_.ParentKeyName } |
       Select-Object DisplayName, DisplayVersion, Publisher, InstallDate, @{n='Hive';e={ if ($_.PSPath -like '*WOW6432Node*') {'Registry (32-bit)'} elseif ($_.PSPath -like '*HKEY_CURRENT_USER*') {'Registry (current user)'} else {'Registry (64-bit)'} }} |
       ConvertTo-Json -Compress`,
      90000,
    )
    const unique = new Map<string, SoftwareItem>()
    for (const r of rows) {
      const item: SoftwareItem = {
        name: str(r.DisplayName),
        version: str(r.DisplayVersion),
        publisher: str(r.Publisher),
        installDate: r.InstallDate ? normalizeDate(str(r.InstallDate)) : '',
        source: str(r.Hive),
      }
      unique.set(`${item.name}|${item.version}`, item)
    }
    return [...unique.values()].sort((a, b) => a.name.localeCompare(b.name))
  }

  if (platform === 'darwin') {
    const out = await run('system_profiler', ['SPApplicationsDataType', '-json'], 120000)
    try {
      const apps = JSON.parse(out).SPApplicationsDataType as Array<Record<string, string>>
      return apps
        .map((a) => ({
          name: str(a._name),
          version: str(a.version),
          publisher: str(a.obtained_from),
          installDate: a.lastModified ? normalizeDate(str(a.lastModified)) : '',
          source: 'Applications',
        }))
        .sort((a, b) => a.name.localeCompare(b.name))
    } catch {
      return []
    }
  }

  const rpm = await run('rpm', [
    '-qa',
    '--queryformat',
    '%{NAME}\\t%{VERSION}-%{RELEASE}\\t%{VENDOR}\\t%{INSTALLTIME}\\n',
  ])
  if (rpm.trim()) {
    return rpm
      .trim()
      .split('\n')
      .map((line) => {
        const [name, version, vendor, time] = line.split('\t')
        return {
          name: str(name),
          version: str(version),
          publisher: vendor === '(none)' ? '' : str(vendor),
          installDate: time ? normalizeDate(time) : '',
          source: 'rpm',
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  const dpkg = await run('dpkg-query', ['-W', '-f=${Package}\\t${Version}\\t${Maintainer}\\n'])
  return dpkg
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [name, version, maintainer] = line.split('\t')
      return {
        name: str(name),
        version: str(version),
        publisher: str(maintainer),
        installDate: '',
        source: 'dpkg',
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}

function decodeProductState(state: number) {
  const hex = state.toString(16).padStart(6, '0')
  return {
    enabled: ['10', '11'].includes(hex.slice(2, 4)),
    upToDate: hex.slice(4, 6) === '00',
  }
}

async function systemdActive(unit: string) {
  const out = await run('systemctl', ['is-active', unit], 5000)
  return out.trim() === 'active'
}

async function collectSecurity(): Promise<SecurityInfo> {
  if (platform === 'win32') {
    const [hotfixes, av, firewall, defender] = await Promise.all([
      powershellJson<Record<string, string>>(
        `Get-HotFix | Select-Object HotFixID, Description, @{n='InstalledOn';e={ if ($_.InstalledOn) { $_.InstalledOn.ToString('yyyy-MM-dd') } else { '' } }} | ConvertTo-Json -Compress`,
      ),
      powershellJson<{ displayName: string; productState: number }>(
        `Get-CimInstance -Namespace root/SecurityCenter2 -ClassName AntiVirusProduct -ErrorAction SilentlyContinue | Select-Object displayName, productState | ConvertTo-Json -Compress`,
      ),
      powershellJson<{ Name: string; Enabled: unknown }>(
        `Get-NetFirewallProfile | Select-Object Name, @{n='Enabled';e={ [bool]$_.Enabled }} | ConvertTo-Json -Compress`,
      ),
      powershellJson<{ AMServiceEnabled: boolean; AntivirusSignatureAge: number }>(
        `Get-MpComputerStatus -ErrorAction SilentlyContinue | Select-Object AMServiceEnabled, AntivirusSignatureAge | ConvertTo-Json -Compress`,
      ),
    ])
    const antivirus: SecurityInfo['antivirus'] = av.map((a) => {
      const decoded = decodeProductState(Number(a.productState) || 0)
      return {
        name: str(a.displayName),
        state: decoded.enabled ? 'Enabled' : 'Disabled',
        upToDate: decoded.upToDate,
      }
    })
    if (!antivirus.length && defender[0]) {
      antivirus.push({
        name: 'Microsoft Defender Antivirus',
        state: defender[0].AMServiceEnabled ? 'Enabled' : 'Disabled',
        upToDate: defender[0].AntivirusSignatureAge <= 7,
      })
    }
    return {
      hotfixes: hotfixes
        .map((h) => ({
          id: str(h.HotFixID),
          description: str(h.Description),
          installedOn: str(h.InstalledOn),
        }))
        .sort((a, b) => b.installedOn.localeCompare(a.installedOn)),
      antivirus,
      firewall: firewall.map((f) => ({
        name: `${str(f.Name)} profile`,
        enabled: f.Enabled === true || f.Enabled === 1 || f.Enabled === 'True',
      })),
    }
  }

  if (platform === 'darwin') {
    const [history, fw] = await Promise.all([
      run('softwareupdate', ['--history'], 30000),
      run('/usr/libexec/ApplicationFirewall/socketfilterfw', ['--getglobalstate'], 5000),
    ])
    const hotfixes = history
      .split('\n')
      .slice(2)
      .filter((l) => l.trim())
      .map((l) => {
        const parts = l.trim().split(/\s{2,}/)
        return { id: str(parts[0]), description: str(parts[1]), installedOn: str(parts[2]) }
      })
    return {
      hotfixes,
      antivirus: [{ name: 'XProtect', state: 'Built-in', upToDate: null }],
      firewall: [{ name: 'Application Firewall', enabled: /enabled/i.test(fw) }],
    }
  }

  const rpmLast = await run('rpm', ['-qa', '--last'], 20000)
  let hotfixes: SecurityInfo['hotfixes'] = []
  if (rpmLast.trim()) {
    hotfixes = rpmLast
      .trim()
      .split('\n')
      .slice(0, 50)
      .map((l) => {
        const [pkg, ...date] = l.trim().split(/\s{2,}/)
        return { id: str(pkg), description: 'Package update', installedOn: normalizeDate(date.join(' ')) }
      })
  } else {
    try {
      const log = await fs.readFile('/var/log/dpkg.log', 'utf8')
      hotfixes = log
        .split('\n')
        .filter((l) => l.includes(' upgrade '))
        .slice(-50)
        .reverse()
        .map((l) => {
          const [date, , , pkg, , to] = l.split(' ')
          return { id: `${pkg} ${to ?? ''}`.trim(), description: 'Package upgrade', installedOn: date }
        })
    } catch {
      hotfixes = []
    }
  }

  const firewallUnits = ['firewalld', 'ufw', 'nftables', 'iptables']
  const avUnits = ['clamav-daemon', 'clamd@scan', 'falcon-sensor', 'mdatp', 'sentinelone']
  const [fwStates, avStates] = await Promise.all([
    Promise.all(firewallUnits.map(systemdActive)),
    Promise.all(avUnits.map(systemdActive)),
  ])
  return {
    hotfixes,
    antivirus: avUnits
      .map((name, i) => ({ name, state: avStates[i] ? 'Running' : '', upToDate: null }))
      .filter((a) => a.state),
    firewall: firewallUnits.map((name, i) => ({ name, enabled: fwStates[i] })),
  }
}

async function getDeviceId() {
  const ids = await si.uuid().catch(() => ({ hardware: '', os: '', macs: [] as string[] }))
  const stable = str(ids.hardware) || str(ids.os)
  if (stable) return stable.toLowerCase()
  return crypto
    .createHash('sha256')
    .update(`${os.hostname()}|${(ids.macs ?? []).join(',')}`)
    .digest('hex')
    .slice(0, 32)
}

async function safe<T>(label: string, fn: () => Promise<T>, fallback: T, warnings: string[]) {
  try {
    return await fn()
  } catch (error) {
    warnings.push(`${label}: ${error instanceof Error ? error.message : 'collection failed'}`)
    return fallback
  }
}

export async function collectInventory(): Promise<InventorySnapshot> {
  const started = Date.now()
  const warnings: string[] = []
  const extras = platform === 'win32' ? await safe('windows', windowsExtras, {}, warnings) : {}

  const [deviceId, hardware, storage, operatingSystem, network, software, security] =
    await Promise.all([
      getDeviceId(),
      safe('hardware', collectHardware, null as unknown as HardwareInfo, warnings),
      safe('storage', collectStorage, { disks: [], partitions: [], totals: { capacityBytes: 0, freeBytes: 0 } }, warnings),
      safe('operatingSystem', () => collectOs(extras), null as unknown as OperatingSystemInfo, warnings),
      safe('network', () => collectNetwork(extras), null as unknown as NetworkInfo, warnings),
      safe('software', collectSoftware, [], warnings),
      safe('security', collectSecurity, { hotfixes: [], antivirus: [], firewall: [] }, warnings),
    ])

  if (!software.length) warnings.push('software: no installed applications could be read on this platform')

  return {
    schemaVersion: 1,
    agentVersion: AGENT_VERSION,
    deviceId,
    collectedAt: new Date().toISOString(),
    collectionMs: Date.now() - started,
    loggedInUser: os.userInfo().username,
    hardware,
    storage,
    operatingSystem,
    network,
    software,
    security,
    warnings,
  }
}
