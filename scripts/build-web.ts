import { cp, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const web = fileURLToPath(new URL('../apps/web/', import.meta.url))
const outdir = fileURLToPath(new URL('../dist/web/', import.meta.url))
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
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'info',
})
await cp(web + 'public', outdir, { recursive: true })
