// `npm run dev:local`: the app plus the in-memory stand-in backend. Nothing leaves this machine, nothing is saved.
import { spawn } from 'node:child_process'
import { CODE, PORT, start } from './local-backend.ts'

const appPort = process.env.PORT ?? '3100'
await start(`http://localhost:${appPort}`)
console.log(`Local backend on http://127.0.0.1:${PORT}. Email links: http://127.0.0.1:${PORT}/dev/mail (the code is always ${CODE}).`)

const app = spawn('npx', ['next', 'dev', '-p', appPort, '-H', 'localhost'], {
  stdio: 'inherit',
  // Set in the process, so these win over anything in .env.local: a real project is never contacted.
  env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${PORT}`, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'local-only' },
})
app.on('exit', (code) => process.exit(code ?? 0))
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => app.kill(signal))
