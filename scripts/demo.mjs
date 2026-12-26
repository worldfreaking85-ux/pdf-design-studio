import { build } from 'esbuild'
import { writeFileSync } from 'node:fs'
const { outputFiles } = await build({
  entryPoints: ['src/renderer/src/demo.tsx'], bundle:true, write:false, outfile:'out/demo.js',
  tsconfig:'tsconfig.web.json', jsx:'automatic', minify:true, define:{'import.meta.env.DEV':'false','process.env.NODE_ENV':'"production"'},
  loader:{'.woff2':'dataurl','.woff':'dataurl'}
})
const asset = ext => outputFiles.find(f=>f.path.endsWith(ext)).text
writeFileSync('NewsDesk.html',`<!doctype html><html lang="te"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NewsDesk • తెలుగు ఎడిషన్</title><style>${asset('.css')}</style><body><div id="root"></div><script>${asset('.js').replaceAll('</script','<\\/script')}</script></body></html>`)
console.log('Open NewsDesk.html in Chrome or Edge')
