import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { flash } from '@protoforge/core'
import {
  cacheDir,
  examples,
  publicDir,
  tools,
} from '../apps/server/src/paths.ts'

/**
 * Compiles every sketch in examples/ for the Uno. Artifacts are reused only if
 * the toolchain, profile, source and HEX digests all match. Use --force to
 * compile everything.
 */
const profile = 'arduino:avr:uno'
const core = '1.8.6'
type Artifact = {
  hex: string
  sketch: string
  source: string
  artifact: string
  ms: number
}
type Manifest = {
  version: string
  profile: string
  core: string
  flags: string
  artifacts: Record<string, Artifact>
}
const digest = (x: string) => createHash('sha256').update(x).digest('hex')
const cli = (...args: string[]) =>
  execFileSync(tools.cli, args, {
    encoding: 'utf8',
    stdio: 'pipe',
    env: {
      ...process.env,
      ARDUINO_DIRECTORIES_DATA: tools.data,
      ARDUINO_DIRECTORIES_DOWNLOADS: tools.downloads,
      ARDUINO_DIRECTORIES_USER: tools.user,
    },
  })

const version = cli('version').trim()
if (
  !version.includes('1.2.2') ||
  !cli('core', 'list')
    .split('\n')
    .some((line) => /^arduino:avr\s+1\.8\.6\s/.test(line))
)
  throw Error('Expected Arduino CLI 1.2.2 and core 1.8.6. Run npm run setup.')

const output = publicDir + 'firmware.json'
function previous(): Manifest['artifacts'] {
  if (process.argv.includes('--force')) return {}
  try {
    const old: Manifest = JSON.parse(readFileSync(output, 'utf8'))
    return old.version === version &&
      old.profile === profile &&
      old.core === core
      ? old.artifacts
      : {}
  } catch {
    return {}
  }
}
const read = (name: string) =>
  readFileSync(`${examples}${name}/${name}.ino`, 'utf8')
const sketches = new Map(
  readdirSync(examples, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'blink')
    .map(({ name }) => [name, read(name)]),
)
// The blink example ships in two pin variants.
for (const pin of ['7', '8'])
  sketches.set(
    pin,
    read('blink').replace('outputPin = 7;', `outputPin = ${pin};`),
  )

const cached = previous()
const artifacts: Manifest['artifacts'] = {}
let compiled = 0
for (const [name, sketch] of sketches) {
  const source = digest(sketch)
  const old = cached[name]
  if (old?.source === source && digest(old.hex) === old.artifact) {
    artifacts[name] = old
    continue
  }
  const dir = cacheDir + name + '/sketch'
  mkdirSync(dir, { recursive: true })
  writeFileSync(dir + '/sketch.ino', sketch)
  const out = cacheDir + name + '/out'
  const start = performance.now()
  cli('compile', '--fqbn', profile, '--build-path', out, dir)
  const hex = readFileSync(out + '/sketch.ino.hex', 'utf8')
  flash(hex)
  artifacts[name] = {
    hex,
    sketch,
    source,
    artifact: digest(hex),
    ms: performance.now() - start,
  }
  compiled++
}
mkdirSync(publicDir, { recursive: true })
const manifest: Manifest = {
  version,
  profile,
  core,
  flags: 'board defaults',
  artifacts,
}
writeFileSync(output, JSON.stringify(manifest))
console.log(
  `Firmware: ${compiled} compiled, ${sketches.size - compiled} reused`,
)
