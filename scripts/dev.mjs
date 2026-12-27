import { spawn } from 'node:child_process'

if (process.env.CODESPACES === 'true') {
  await import('./web.mjs')
} else {
  const child = spawn(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'dev:desktop'], {
    stdio: 'inherit', shell: process.platform === 'win32'
  })
  child.on('exit', code => { process.exitCode = code ?? 1 })
}
