// Deploys dist/ to PythonAnywhere as a static site via the PythonAnywhere API.
//
// Usage:
//   PA_USER=<username> PA_TOKEN=<token> node scripts/deploy-pythonanywhere.mjs [--create]
//
// Steps: zip dist/ -> upload dist.zip + WSGI file -> (create web app with --create)
//        -> reload -> hit /__deploy to unpack -> ensure static mapping "/" -> reload.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const user = process.env.PA_USER
const token = process.env.PA_TOKEN
const host = process.env.PA_HOST ?? 'www.pythonanywhere.com'
const create = process.argv.includes('--create')
if (!user || !token) throw new Error('PA_USER and PA_TOKEN are required')

const domain = `${user}.pythonanywhere.com`
const api = `https://${host}/api/v0/user/${user}`
const remoteBase = `/home/${user}/tabi-techo`
const wsgiPath = `/var/www/${domain.replace(/\./g, '_')}_wsgi.py`

async function call(method, path, body) {
  const res = await fetch(`${api}${path}`, { method, headers: { Authorization: `Token ${token}` }, body })
  const text = await res.text()
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 300)}`)
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

async function upload(remotePath, bytes, name) {
  const form = new FormData()
  form.append('content', new Blob([bytes]), name)
  await call('POST', `/files/path${remotePath}`, form)
  console.log(`uploaded ${remotePath} (${(bytes.length / 1048576).toFixed(1)} MB)`)
}

const form = (obj) => new URLSearchParams(obj)

// 1. Zip the build (skip macOS AppleDouble files created on exFAT volumes)
const dist = join(root, 'dist')
if (!existsSync(join(dist, 'index.html'))) throw new Error('Run npm run build first')
const zipPath = join(root, 'dist.zip')
rmSync(zipPath, { force: true })
execFileSync('zip', ['-r', '-X', '-q', zipPath, '.', '-x', '._*', '*/._*', '.DS_Store', '*/.DS_Store'], { cwd: dist })

// 2. Web app: must exist, or be created with --create
const apps = await call('GET', '/webapps/')
const exists = apps.some((a) => a.domain_name === domain)
if (!exists) {
  if (!create) throw new Error(`No web app ${domain}. Re-run with --create to create it.`)
  await call('POST', '/webapps/', form({ domain_name: domain, python_version: 'python310' }))
  console.log(`created web app ${domain}`)
}

// 3. Upload zip + WSGI entry point
await upload(`${remoteBase}/dist.zip`, readFileSync(zipPath), 'dist.zip')
await upload(wsgiPath, readFileSync(join(root, 'scripts/pa_wsgi.py')), 'wsgi.py')
rmSync(zipPath, { force: true })

// 4. Reload so the WSGI module unpacks the zip, then confirm via /__deploy
await call('POST', `/webapps/${domain}/reload/`)
const status = await (await fetch(`https://${domain}/__deploy`, { cache: 'no-store' })).text()
console.log(`unpack: ${status}`)

// 5. Static mapping "/" -> dist (nginx serves files directly)
const mappings = await call('GET', `/webapps/${domain}/static_files/`)
const target = `${remoteBase}/dist/`
if (!mappings.some((m) => m.url === '/' && m.path.replace(/\/?$/, '/') === target)) {
  for (const m of mappings.filter((m) => m.url === '/')) await call('DELETE', `/webapps/${domain}/static_files/${m.id}/`)
  await call('POST', `/webapps/${domain}/static_files/`, form({ url: '/', path: target }))
  console.log('static mapping / ->', target)
}
await call('POST', `/webapps/${domain}/reload/`)
console.log(`live: https://${domain}/`)
