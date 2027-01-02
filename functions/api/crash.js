import { maintenance } from '../../maintenance/retention.js'

const limit = 8192
const reply = (status, headers = {}) => new Response(null, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers }
})

// Check the bytes actually read, including when the client streams its request.
async function readReport(request) {
  const length = request.headers.get('Content-Length')
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > limit)) return 413
  if (!request.body) return 400
  const reader = request.body.getReader()
  const buffer = new Uint8Array(limit)
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (size + value.byteLength > limit) {
        await reader.cancel().catch(() => {})
        return 413
      }
      buffer.set(value, size)
      size += value.byteLength
    }
  } finally {
    reader.releaseLock()
  }
  if (!size || (length !== null && size !== Number(length))) return 400
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, size)))
}

function sanitize(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).length !== 7) return
  const {version, device, sdk, ramMB, abi, error, trace} = data
  const validText = (s, max) => typeof s === 'string' && s.length <= max && s.trim().length > 0
  if (!validText(version, 40) || !/^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(version) ||
      !validText(device, 100) || /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(device) ||
      !Number.isInteger(sdk) || sdk < 26 || sdk > 200 ||
      !Number.isInteger(ramMB) || ramMB < 0 || ramMB > 1048576 ||
      !validText(abi, 40) || !/^[\w.-]+$/.test(abi) ||
      !validText(error, 180) || !/^[\p{L}\p{N}_$.-]+$/u.test(error) ||
      !validText(trace, 3000)) return
  const frames = trace.split('\n')
  if (frames.length > 22 || frames.some(line => !/^[\p{L}\p{N}_$.-]+\.[\p{L}\p{N}_$<>-]+:-?\d{1,10}$/u.test(line))) return
  // Approximate memory suffices for diagnostics. Never persist request headers.
  return {version, device, sdk, ramMB: Math.round(ramMB / 512) * 512, abi, error, trace}
}

export async function onRequest({request, env}) {
  // Preview builds must never write to the production crash database.
  if (new URL(request.url).origin !== 'https://astravaultapp.pages.dev') return reply(404)
  if (request.method === 'HEAD') return reply(env.REPORTS ? 204 : 503)
  if (request.method !== 'POST') return reply(405, { Allow: 'HEAD, POST' })
  if (!env.REPORTS) return reply(503)
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json' ||
      request.headers.has('Content-Encoding')) return reply(415)
  let payload
  try { payload = await readReport(request) } catch { return reply(400) }
  if (payload === 413) return reply(413)
  const report = sanitize(payload)
  if (!report) return reply(400)
  try {
    const db = env.REPORTS
    const results = await db.batch([
      ...maintenance(db),
      db.prepare('INSERT INTO crashes (received, report) SELECT unixepoch(), ? WHERE (SELECT count(*) FROM crashes WHERE received > unixepoch()-3600) < 120').bind(JSON.stringify(report))
    ])
    if (results.length !== 4 || !results.every(r => r.success)) return reply(503)
    if (results[3].meta.changes === 0) return reply(429, { 'Retry-After': '3600' })
    if (results[3].meta.changes !== 1) return reply(503)
    return reply(201, { 'X-Astra-Report': 'stored' })
  } catch { return reply(503) }
}
