import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// Separate projects keep browser and Node types out of the domain packages.
const cwd = fileURLToPath(new URL('../', import.meta.url))
const tsc = cwd + 'node_modules/typescript/bin/tsc'
const projects = [
  'packages/core',
  'packages/workspace',
  'packages/simulator',
  'apps/web',
  '.',
  'tests/e2e',
]
let failed = false
for (const project of projects) {
  const args = [tsc, '-p', project, '--noEmit', '--pretty', 'false']
  const { status } = spawnSync(process.execPath, args, {
    cwd,
    stdio: 'inherit',
  })
  if (status !== 0) failed = true
}
process.exit(failed ? 1 : 0)
