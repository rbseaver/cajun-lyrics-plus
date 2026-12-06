// Smoke test for the containerized serving path: builds the SPA, stages it
// into the API's wwwroot, runs the API in the Docker environment (no Scalar
// redirect, static-file fallback like production), and asserts the pages and
// deep links respond correctly over HTTP. No browser required.
//
// Usage: node scripts/smoke.mjs   (or `npm run smoke`)

import { spawn, spawnSync } from 'node:child_process'
import { cpSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const WEB_DIR = resolve(ROOT, 'CajunLyrics.Web')
const API_DIR = resolve(ROOT, 'CajunLyrics.Api')
const BASE_URL = 'http://127.0.0.1:5199'
const READY_TIMEOUT_MS = 120_000

const failures = []
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
  if (!ok) failures.push(name)
}

const run = (cmd, args, options = {}) =>
  spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', ...options })

// 1. Build the frontend and stage it where the API's static-file middleware
//    finds it (same layout the Dockerfile produces).
console.log('==> Building frontend')
let result = run('npm', ['--prefix', 'CajunLyrics.Web', 'run', 'build'])
if (result.status !== 0) {
  console.error('Frontend build failed')
  process.exit(1)
}
cpSync(resolve(WEB_DIR, 'dist'), resolve(API_DIR, 'wwwroot'), { recursive: true })

// 2. Start the API in the Docker environment so it serves the SPA fallback
//    exactly like the deployed container.
console.log('==> Starting API (ASPNETCORE_ENVIRONMENT=Docker)')
const api = spawn('dotnet', ['run', '--project', 'CajunLyrics.Api', '--no-launch-profile'], {
  cwd: ROOT,
  env: {
    ...process.env,
    ASPNETCORE_ENVIRONMENT: 'Docker',
    ASPNETCORE_URLS: BASE_URL,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
})
api.stderr.on('data', (d) => process.stderr.write(d))

const shutdown = () => {
  api.kill('SIGTERM')
  setTimeout(() => api.kill('SIGKILL'), 5000).unref()
}
process.on('SIGINT', () => { shutdown(); process.exit(130) })

try {
  // 3. Wait for readiness.
  const deadline = Date.now() + READY_TIMEOUT_MS
  let ready = false
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE_URL}/health`)
      if (res.ok) { ready = true; break }
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 1000))
  }
  check('API becomes ready (/health)', ready)
  if (!ready) throw new Error('API did not start in time')

  // 4. Assert SPA serving: root + deep links all return the app shell.
  const shellChecks = ['/', '/resources', '/resources/', '/changelog', '/changelog/']
  let indexHtml = ''
  for (const path of shellChecks) {
    const res = await fetch(`${BASE_URL}${path}`)
    const body = await res.text()
    const isHtml = (res.headers.get('content-type') ?? '').includes('text/html')
    const hasRoot = body.includes('id="root"')
    check(`GET ${path} serves the SPA`, res.status === 200 && isHtml && hasRoot,
      `status=${res.status} html=${isHtml} root=${hasRoot}`)
    if (path === '/') indexHtml = body
  }

  // 5. The bundled JS should carry the same version+sha stamp the footer shows.
  const scriptSrc = indexHtml.match(/src="(\/assets\/index-[^"]+\.js)"/)?.[1]
  check('index.html references a JS bundle', Boolean(scriptSrc), scriptSrc ?? 'none found')
  if (scriptSrc) {
    const { version } = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'))
    const js = await (await fetch(`${BASE_URL}${scriptSrc}`)).text()
    check('bundle contains version+sha stamp', js.includes(`${version}+sha.`))
  }
} catch (err) {
  check('smoke run completed', false, err.message)
} finally {
  shutdown()
}

if (failures.length > 0) {
  console.error(`\n${failures.length} smoke check(s) failed`)
  process.exit(1)
}
console.log('\nAll smoke checks passed')
