import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {onRequest} from '../functions/api/crash.js'
import retention from '../maintenance/retention.js'

const site = 'https://astravaultapp.pages.dev/api/crash'
const sample = {
  version: '1.5.3', device: 'Example Phone', sdk: 34, ramMB: 7801, abi: 'arm64-v8a',
  error: 'android.example.TestException', trace: 'q3.G.<init>:17\nApp$Test.-$$Nest$mload:-1'
}
function post(env, value = sample, headers = {}, url = site) {
  const body = typeof value === 'string' || value instanceof Uint8Array ? value : JSON.stringify(value)
  return onRequest({request: new Request(url, {method: 'POST', body,
    headers: {'Content-Type': 'application/json; charset=utf-8', ...headers}}), env})
}

// Execute the real statements against disposable SQLite with a fixed clock.
// No fetch, live credentials or connection to D1 is used.
function database(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  let time = 1800000000
  db.function('unixepoch', () => time)
  const REPORTS = {
    prepare: sql => ({sql, bind: (...args) => ({sql, args})}),
    batch(statements) {
      db.exec('BEGIN')
      try {
        const result = statements.map(({sql, args}) =>
          ({success: true, meta: db.prepare(sql).run(...(args || []))}))
        db.exec('COMMIT')
        return result
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    }
  }
  return {REPORTS, advance: seconds => { time += seconds },
    rows: () => db.prepare('SELECT report FROM crashes').all().map(r => JSON.parse(r.report))}
}

test('preserves Android acknowledgment, excludes headers and rounds RAM', async t => {
  const env = database(t)
  for (const version of ['1.5.3','1.6.0']) {
    const res = await post(env, {...sample, version}, {'X-Test':'ignore'})
    assert.equal(res.status,201)
    assert.equal(res.headers.get('X-Astra-Report'), 'stored')
    assert.equal(res.headers.get('Cache-Control'), 'no-store')
    assert.equal(await res.text(), '')
    assert.deepEqual(env.rows().at(-1), {...sample, version, ramMB:7680})
  }
})

test('cron cleans a quiet database at the cutoff and tolerates repeat runs', async t => {
  const env = database(t)
  await retention.scheduled({},env)
  await post(env)
  env.advance(1)
  await post(env, {...sample,version:'1.6.0'})
  env.advance(2591999)
  await retention.scheduled({},env)
  await retention.scheduled({},env)
  assert.deepEqual(env.rows().map(r => r.version), ['1.6.0'])
  env.advance(1)
  await retention.scheduled({},env)
  assert.deepEqual(env.rows(), [])
  assert.equal(retention.fetch, undefined)
})

test('fallback on POST and global hourly limit', async t => {
  const env = database(t)
  for (let i = 0; i < 120; i++) assert.equal((await post(env)).status,201)
  assert.equal((await post(env)).status,429)
  assert.equal(env.rows().length,120)
  env.advance(3600)
  assert.equal((await post(env)).status,201)
  env.advance(2592000)
  assert.equal((await post(env)).status,201)
  assert.equal(env.rows().length,1)
})

test('rejects unsupported types, fields, malformed payloads and byte overruns', async t => {
  const env = database(t)
  await retention.scheduled({},env)
  for (const value of ['null', '[1]', '{', new Uint8Array([255]), {...sample, sdk:25},
    {...sample, extra:'unexpected'}, {...sample, trace:'not a frame'},
    {...sample, trace:Array(23).fill('a.b:1').join('\n')}, {...sample, device:'x\ny'},
    {...sample, error:'message with spaces'}, {...sample, abi:undefined}]) {
    assert.equal((await post(env, value)).status,400)
  }
  assert.equal((await post(env,sample,{'Content-Type':'text/plain'})).status,415)
  assert.equal((await post(env,sample,{'Content-Length':'1'})).status,400)
  assert.equal((await post(env,sample,{'Content-Length':'8193'})).status,413)
  assert.equal((await post(env,'€'.repeat(3000),{'Content-Length':'42'})).status,413)
  assert.equal((await post(env,' '.repeat(8193))).status,413)
  assert.deepEqual(env.rows(),[])
})

test('no public reads, preview writes or diagnostic leaks', async t => {
  const env = database(t)
  await retention.scheduled({}, env)
  for (const method of ['GET','DELETE','OPTIONS','HEAD']) {
    const res = await onRequest({request:new Request(site,{method}),env})
    assert.equal(res.status,method === 'HEAD' ? 204 : 405)
    assert.equal(res.headers.get('Cache-Control'),'no-store')
    assert.equal(await res.text(),'')
  }
  assert.equal((await post(env,sample,{},'https://preview.astravaultapp.pages.dev/api/crash')).status,404)
  assert.deepEqual(env.rows(),[])
  const broken = {REPORTS:{...env.REPORTS,batch(){throw Error('private')}}}
  for (const bad of [{}, broken]) {
    const res = await post(bad)
    assert.equal(res.status,503)
    assert.equal(await res.text(),'')
    assert.equal(res.headers.has('X-Astra-Report'),false)
    await assert.rejects(retention.scheduled({},bad), {message:'Crash retention job failed'})
  }
})
