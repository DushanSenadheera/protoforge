import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
/** External modules each unit may import. Keep docs/architecture.md in step. */
const allowed: Record<string, string[]> = {
  'packages/core': [],
  'packages/workspace': ['@protoforge/core'],
  'packages/simulator': ['@protoforge/core', 'avr8js'],
  'apps/web': [
    '@protoforge/core',
    '@protoforge/simulator',
    '@protoforge/workspace',
    'lucide-react',
    'react',
    'react-dom/client',
  ],
}
test('units import only their declared dependencies', () => {
  for (const [unit, modules] of Object.entries(allowed)) {
    const files = globSync(unit + '/src/**/*.{ts,tsx}', { cwd: root })
    assert.ok(files.length, unit)
    for (const file of files) {
      const source = readFileSync(root + file, 'utf8')
      for (const [, target] of source.matchAll(
        /^(?:import|export|\}).*? from '([^']+)'$/gm,
      )) {
        const local =
          target.startsWith('.') &&
          !relative(
            root + unit,
            resolve(root, dirname(file), target),
          ).startsWith('..')
        assert.ok(
          local || modules.includes(target),
          `${file} imports ${target}`,
        )
      }
    }
  }
})
test('only one module uses the emulator', () => {
  const users = globSync('packages/*/src/**/*.ts', { cwd: root }).filter((f) =>
    readFileSync(root + f, 'utf8').includes("from 'avr8js'"),
  )
  assert.deepEqual(users, ['packages/simulator/src/avr.ts'])
})
