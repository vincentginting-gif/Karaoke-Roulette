// Startet den lokalen Full-Stack-Server und führt alle E2E-Tests aus.
//   npm run build && npm run test:e2e
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url))
const PORT = process.env.E2E_PORT || '4330'
const server = spawn(process.execPath, [`${here}../party-dev-server.mjs`, PORT], { stdio: ['ignore', 'pipe', 'inherit'] })
await new Promise((resolve) => server.stdout.once('data', resolve))

let failed = 0
for (const test of ['solo', 'party-local', 'party-online']) {
  console.log(`\n▶ ${test}`)
  const code = await new Promise((resolve) => {
    const child = spawn(process.execPath, [`${here}${test}.mjs`], {
      stdio: 'inherit',
      env: { ...process.env, E2E_BASE: `http://localhost:${PORT}` },
    })
    child.on('exit', resolve)
  })
  if (code !== 0) failed++
}
server.kill()
console.log(failed ? `\n${failed} E2E-Suite(n) fehlgeschlagen` : '\nAlle E2E-Suiten grün')
process.exit(failed ? 1 : 0)
