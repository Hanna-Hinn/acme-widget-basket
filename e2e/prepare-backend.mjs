// Gives the end-to-end tests their own backend settings and a fresh, seeded SQLite database,
// so a test run never touches the development database (backend/database/database.sqlite).
//
// Laravel loads backend/.env.e2e when APP_ENV=e2e — the one variable `artisan serve` passes on
// to the PHP process it starts, so the running server uses this database too.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const backend = resolve(import.meta.dirname, '../backend')
const envFile = resolve(backend, '.env.e2e')
const database = resolve(backend, 'database/e2e.sqlite').replaceAll('\\', '/')

if (!existsSync(envFile)) {
  const example = readFileSync(resolve(backend, '.env.example'), 'utf8')
  writeFileSync(
    envFile,
    example
      .replace(/^APP_ENV=.*$/m, 'APP_ENV=e2e')
      .replace(/^DB_CONNECTION=sqlite$/m, `DB_CONNECTION=sqlite\nDB_DATABASE=${database}`),
  )
}

writeFileSync(database, '') // an empty file: every run starts from a clean database

const artisan = (...args) =>
  execFileSync('php', ['artisan', ...args], { cwd: backend, stdio: 'inherit', env: { ...process.env, APP_ENV: 'e2e' } })

if (!/^APP_KEY=\S/m.test(readFileSync(envFile, 'utf8'))) artisan('key:generate', '--force')
artisan('migrate:fresh', '--seed', '--force')
