import { context } from 'esbuild'
import { createServer } from 'node:http'
import { basename } from 'node:path'

// Only serve emitted assets, never the repository, backend config or source files.
const assets = new Map()
const app = await context({
  entryPoints: ['src/renderer/src/web.tsx'],
  outfile: 'out/web/editor.js', bundle: true, write: false, tsconfig: 'tsconfig.web.json',
  jsx: 'automatic', define: { 'import.meta.env.DEV': 'true' },
  loader: { '.woff': 'file', '.woff2': 'file' }, logLevel: 'info',
  plugins: [{ name: 'in-memory', setup(build) {
    build.onEnd(result => {
      if (result.errors.length) return
      assets.clear()
      for (const file of result.outputFiles) assets.set('/' + basename(file.path), file.contents)
    })
  }}]
})
await app.rebuild()
if (process.argv.includes('--check')) {
  await app.dispose()
  process.exit(0)
}
await app.watch()
const index = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>NewsDesk Web</title><link rel="stylesheet" href="/editor.css">
<body><div id="root"></div><script src="/editor.js"></script></body></html>`
const types = { js: 'text/javascript', css: 'text/css', woff: 'font/woff', woff2: 'font/woff2' }
const port = Number(process.env.PORT || 5173)
createServer((req, res) => {
  const path = req.url.split('?')[0]
  const content = path === '/' ? index : assets.get(path)
  if (!content) return res.writeHead(404).end()
  res.writeHead(200, {
    'Cache-Control': 'no-store',
    'Content-Type': path === '/' ? 'text/html; charset=utf-8' : types[path.split('.').pop()],
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; object-src 'none'; base-uri 'none'"
  })
  res.end(content)
}).listen(port, process.env.CODESPACES === 'true' ? '0.0.0.0' : '127.0.0.1', () => {
  console.log('NewsDesk web editor: http://localhost:' + port)
  if (process.env.CODESPACE_NAME) console.log('https://' + process.env.CODESPACE_NAME + '-' + port + '.' + (process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN || 'app.github.dev'))
})
