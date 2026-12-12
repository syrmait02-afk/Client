// Reference receiver for the agent API contract. Use it to test the user console
// when the real admin backend (port 5000) is not running: `pnpm mock-admin`.
import http from 'node:http'

const PORT = Number(process.env.PORT || 5000)
const AGENT_KEY = process.env.AGENT_KEY || 'temp-agent-key-change-me'

const devices = new Map()
const requests = new Map()

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = ''
    req.on('data', (c) => (raw += c))
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        resolve(null)
      }
    })
  })
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`)
    if (req.headers['x-agent-key'] !== AGENT_KEY) return send(res, 401, { error: 'Invalid agent key' })

    if (req.method === 'POST' && url.pathname === '/api/agent/inventory') {
      const body = await readBody(req)
      if (!body?.inventory) return send(res, 400, { error: 'inventory missing' })
      devices.set(body.deviceId, { ...body, receivedAt: new Date().toISOString() })
      console.log(`[mock-admin] inventory from ${body.hostname} (${body.deviceId}) · ${body.inventory.software.length} apps`)
      return send(res, 200, { ok: true, devices: devices.size })
    }

    if (req.method === 'POST' && url.pathname === '/api/agent/requests') {
      const body = await readBody(req)
      if (!body?.request?.id) return send(res, 400, { error: 'request missing' })
      requests.set(body.request.id, { ...body.request })
      console.log(`[mock-admin] request ${body.request.id}: ${body.request.type} from ${body.request.userName}`)
      return send(res, 201, { ok: true })
    }

    if (req.method === 'GET' && url.pathname === '/api/agent/requests') {
      const deviceId = url.searchParams.get('deviceId')
      const list = [...requests.values()].filter((r) => !deviceId || r.deviceId === deviceId)
      return send(res, 200, { requests: list.map(({ id, status, adminNote }) => ({ id, status, adminNote })) })
    }

    // Test helper: POST /api/agent/requests/<id>/decision { status, adminNote }
    const decision = url.pathname.match(/^\/api\/agent\/requests\/([\w-]+)\/decision$/)
    if (req.method === 'POST' && decision) {
      const existing = requests.get(decision[1])
      if (!existing) return send(res, 404, { error: 'unknown request' })
      const body = await readBody(req)
      requests.set(existing.id, { ...existing, status: body.status, adminNote: body.adminNote ?? '' })
      return send(res, 200, { ok: true })
    }

    if (req.method === 'POST' && url.pathname === '/api/agent/heartbeat') {
      const body = await readBody(req)
      console.log(`[mock-admin] heartbeat from ${body?.hostname ?? 'unknown'}`)
      return send(res, 200, { ok: true, serverTime: new Date().toISOString() })
    }

    send(res, 404, { error: 'not found' })
  })
  .listen(PORT, () => console.log(`[mock-admin] listening on http://localhost:${PORT}`))
