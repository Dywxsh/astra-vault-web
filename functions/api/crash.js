// Bind a private D1 database as REPORTS. No public read endpoint.
export async function onRequest({request, env}) {
  const fail = status => new Response(null, {status})
  if (request.method === "HEAD") return fail(env.REPORTS ? 204 : 503)
  if (request.method !== 'POST') return fail(405)
  if (!env.REPORTS) return fail(503)
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return fail(415)
  const length = Number(request.headers.get('content-length'))
  if (!length || length > 8192) return fail(413)
  let data
  try { data = await request.json() } catch { return fail(400) }
  const limits = {version: 40, device: 100, abi: 40, error: 180, trace: 3000}
  if (!data || Object.keys(data).length !== 7 ||
      !Number.isInteger(data.sdk) || data.sdk < 26 || data.sdk > 200 ||
      !Number.isInteger(data.ramMB) || data.ramMB < 0 || data.ramMB > 1048576 ||
      Object.entries(limits).some(([k,n]) => typeof data[k] !== 'string' || data[k].length > n) ||
      !data.trace.split('\n').every(line => /^[^\s:/]+:-?\d+$/.test(line))) return fail(400)
  try {
    const db = env.REPORTS
    await db.prepare('CREATE TABLE IF NOT EXISTS crashes (received INTEGER NOT NULL, report TEXT NOT NULL)').run()
    await db.prepare('CREATE INDEX IF NOT EXISTS reports_by_time ON crashes(received)').run()
    const [, saved] = await db.batch([
      db.prepare('DELETE FROM crashes WHERE received < unixepoch() - 2592000'),
      db.prepare('INSERT INTO crashes SELECT unixepoch(), ? WHERE (SELECT count(*) FROM crashes WHERE received > unixepoch()-3600) < 120').bind(JSON.stringify(data))
    ])
    if (!saved.meta.changes) return fail(429)
    return new Response(null, {status:201, headers:{'X-Astra-Report':'stored','Cache-Control':'no-store'}})
  } catch { return fail(503) }
}
