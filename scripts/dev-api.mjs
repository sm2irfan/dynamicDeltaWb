// Runs the careers PHP backend locally:  npm run dev:api
//   API    http://localhost:8000/api/jobs.php
//   Admin  http://localhost:8000/ddadmin/
//
// Starts PHP's built-in server on server/ with the extensions the backend
// needs switched on just for this process — works with a bare PHP install
// that has no php.ini (no global PHP settings are changed).
//
// Needs a local MySQL/MariaDB and a careers-config.php in the project root
// (git-ignored); see "Testing the careers backend locally" in README.md.

import { spawn, execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { existsSync } from 'node:fs'

const PORT = 8000
// gd + exif: project photo uploads (resize, WebP, rotation) in the admin's Projects tab
const EXTENSIONS = ['pdo_mysql', 'mysqli', 'fileinfo', 'mbstring', 'curl', 'openssl', 'gd', 'exif']

// Locate php.exe and its ext/ folder
const php = (() => {
  try {
    const cmd = process.platform === 'win32' ? 'where' : 'which'
    return execFileSync(cmd, ['php'], { encoding: 'utf8' }).split(/\r?\n/)[0].trim()
  } catch {
    console.error('PHP was not found on PATH. Install PHP 8.1+ (e.g. `winget install PHP.PHP.8.2`).')
    process.exit(1)
  }
})()
const extDir = join(dirname(php), 'ext')

const loaded = execFileSync(php, ['-m'], { encoding: 'utf8' }).toLowerCase()
const flags = []
if (existsSync(extDir)) flags.push('-d', `extension_dir=${extDir}`)
for (const ext of EXTENSIONS) {
  if (!loaded.includes(`\n${ext}`)) flags.push('-d', `extension=${ext}`)
}
// Same limits as server/ddadmin/.user.ini (the built-in server ignores .user.ini files)
flags.push(
  '-d', 'upload_max_filesize=16M',
  '-d', 'post_max_size=160M',
  '-d', 'max_file_uploads=30',
  '-d', 'memory_limit=384M',
  '-d', 'max_execution_time=180',
  '-d', 'display_errors=0',
  '-d', 'log_errors=1',
)

if (!existsSync('careers-config.php')) {
  console.warn('\n⚠  careers-config.php not found in the project root — the API will return errors until you create it.\n')
}

console.log(`Careers API  → http://localhost:${PORT}/api/jobs.php`)
console.log(`Projects API → http://localhost:${PORT}/api/projects.php`)
console.log(`Admin        → http://localhost:${PORT}/ddadmin/`)
console.log(`Photos       → server/media/projects/ (served at http://localhost:${PORT}/media/projects/)\n`)

const child = spawn(php, [...flags, '-S', `localhost:${PORT}`, '-t', 'server'], { stdio: 'inherit' })
child.on('exit', (code) => process.exit(code ?? 0))
