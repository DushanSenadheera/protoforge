import { cp, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

// --hosted builds the static editor for a file host, without server features.
const hosted = process.argv.includes('--hosted')
const local = fileURLToPath(new URL('../dist/web/', import.meta.url))
const web = fileURLToPath(new URL('../apps/web/', import.meta.url))
const outdir = hosted
  ? fileURLToPath(new URL('../dist/hosted/', import.meta.url))
  : local
await mkdir(outdir, { recursive: true })
await build({
  entryPoints: {
    app: web + 'src/main.tsx',
    style: web + 'src/style.css',
    worker: fileURLToPath(import.meta.resolve('@protoforge/simulator/worker')),
  },
  outdir,
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  jsx: 'automatic',
  define: {
    'process.env.NODE_ENV': '"production"',
    PROTOFORGE_HOSTED: String(hosted),
  },
  logLevel: 'info',
})
await cp(web + 'public', outdir, { recursive: true })
// Fails if the examples were not built, instead of publishing without them.
if (hosted) await cp(local + 'firmware.json', outdir + 'firmware.json')
