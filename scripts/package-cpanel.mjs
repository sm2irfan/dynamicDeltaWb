// Packs a finished `vite build` (dist/) plus the PHP backend (server/api,
// server/ddadmin) into a zip for cPanel's File Manager → Extract.
//
//   node scripts/package-cpanel.mjs <zip-name>
//
// The settings template (server/careers-config.sample.php) is deliberately
// NOT included: the real careers-config.php is created by hand above
// public_html, never uploaded inside the site.

import { cpSync, existsSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const zipName = process.argv[2]
if (!zipName) {
  console.error('usage: node scripts/package-cpanel.mjs <zip-name>')
  process.exit(1)
}

const root = process.cwd()
const dist = join(root, 'dist')
if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/ is missing — run vite build first')
  process.exit(1)
}

for (const dir of ['api', 'ddadmin']) {
  cpSync(join(root, 'server', dir), join(dist, dir), { recursive: true })
}

// Windows' bundled bsdtar writes standard forward-slash zip paths; PowerShell's
// Compress-Archive writes backslashes, which unpack as literal file names on Linux.
const tar = process.platform === 'win32' ? join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'zip'
const zipPath = join(root, zipName)
rmSync(zipPath, { force: true })
if (process.platform === 'win32') {
  execFileSync(tar, ['-a', '-cf', zipPath, '-C', dist, '.'], { stdio: 'inherit' })
} else {
  execFileSync('zip', ['-qr', zipPath, '.'], { cwd: dist, stdio: 'inherit' })
}

console.log(`Created ${zipName}`)
