export function formatBytes(bytes: number, digits = 1) {
  if (!bytes || bytes <= 0) return '—'
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : digits)} ${units[i]}`
}

export function formatDateTime(iso: string | null | undefined) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function formatRelative(iso: string | null | undefined) {
  if (!iso) return 'never'
  const diff = Date.now() - new Date(iso).getTime()
  const abs = Math.abs(diff)
  const future = diff < 0
  const mins = Math.round(abs / 60000)
  let text: string
  if (mins < 1) text = 'just now'
  else if (mins < 60) text = `${mins} min`
  else if (mins < 60 * 24) text = `${Math.round(mins / 60)} h`
  else text = `${Math.round(mins / 1440)} d`
  if (text === 'just now') return text
  return future ? `in ${text}` : `${text} ago`
}

export const orDash = (v: string | number | null | undefined) =>
  v === null || v === undefined || v === '' ? '—' : String(v)
