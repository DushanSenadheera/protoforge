import {
  avrBoards,
  checkTree,
  DEFAULT_BOARD,
  flash,
  isAVR,
  parent,
  type Sketch,
} from '@protoforge/core'
import { spawn } from 'node:child_process'
import { mkdtemp, writeFile, rm, readFile, mkdir } from 'node:fs/promises'
import { containerized } from './container.ts'
import { tools } from './paths.ts'

const { data, cli } = tools
export const MAX_SOURCE_BYTES = 65536
const MAX_LOG_CHARS = 32768
const TIMEOUT_MS = 15000
/** Per file. Normal builds stay below 1 MiB, but assembler directives can ask for gigabytes. */
const MAX_FILE_KIB = 8192

/** Denies network access and limits writes to `dir`. */
const macPolicy = (dir: string) => `(version 1)
 (deny default)
 (allow process-fork sysctl-read file-read-metadata)
 (allow process-exec (literal "${cli}") (subpath "${data}/packages") (subpath "/usr/libexec/rosetta"))
 (allow file-map-executable file-read* (literal "${cli}") (subpath "${data}") (subpath "/System") (subpath "/private/var/db/dyld") (subpath "/usr/bin") (subpath "/usr/lib") (subpath "/usr/libexec/rosetta") (subpath "/usr/share") (subpath "/Library/Apple") (subpath "/private/var/db/oah") (literal "/dev/urandom") (literal "/") (literal "/private") (literal "/private/var") (subpath "/private/var/db/timezone"))
 (allow file-read* file-write* (subpath "${dir}") (literal "/dev/null"))`

/** Runs Arduino CLI inside the macOS sandbox or the container. */
function tool(dir: string, args: string[], signal?: AbortSignal) {
  const sandbox = containerized
    ? []
    : ['/usr/bin/sandbox-exec', '-p', macPolicy(dir)]
  // Debian's sh counts file size in 512 byte blocks. Bash and macOS use KiB.
  const shell = containerized ? '/bin/bash' : '/bin/sh'
  return new Promise<void>((ok, fail) => {
    // The shell only sets the limit. Its script is fixed and arguments stay separate.
    const limited = ['-c', `ulimit -f ${MAX_FILE_KIB} && exec "$@"`, 'sh']
    const command = [...sandbox, cli, ...args]
    const proc = spawn(shell, [...limited, ...command], {
      cwd: dir,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        HOME: dir,
        TMPDIR: dir,
        PATH: '/usr/bin:/bin',
        ARDUINO_DIRECTORIES_DOWNLOADS: dir + '/downloads',
        ARDUINO_DIRECTORIES_DATA: data,
        ARDUINO_DIRECTORIES_USER: dir + '/user',
        ARDUINO_BUILD_CACHE_PATH: dir + '/cache',
        ARDUINO_UPDATER_ENABLE_NOTIFICATION: 'false',
      },
    })
    let output = '',
      reason = ''
    function kill(msg: string) {
      reason = msg
      if (proc.pid)
        try {
          process.kill(-proc.pid, 'SIGKILL')
        } catch {}
    }
    const abort = () => kill('Build cancelled')
    const timer = setTimeout(() => kill('Build timed out'), TIMEOUT_MS)
    signal?.addEventListener('abort', abort)
    if (signal?.aborted) abort()
    for (const stream of [proc.stderr, proc.stdout])
      stream.on('data', (chunk) => {
        if (output.length < MAX_LOG_CHARS) output += chunk
        else kill('Build log too large')
      })
    proc.on('error', fail)
    proc.on('close', (code, sig) => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', abort)
      if (code === 0 && !reason) ok()
      else
        fail(
          Error(
            reason ||
              output
                .replaceAll(dir, '')
                .replaceAll(data, 'tools')
                .slice(0, 3000) ||
              'Build failed ' + sig + ' ' + code,
          ),
        )
    })
  })
}
/** Compiles a trusted sketch and returns validated application HEX. */
export async function compile(
  input: string | Sketch,
  signal?: AbortSignal,
  board: string = DEFAULT_BOARD,
) {
  if (typeof board !== 'string' || !isAVR(board))
    throw Error('Unsupported firmware target')
  const profile = avrBoards[board]
  const { source, files = [] } =
    typeof input === 'string' ? { source: input, files: [] } : (input ?? {})
  checkTree(files)
  if (
    typeof source !== 'string' ||
    !source.trim() ||
    Buffer.byteLength(source) +
      files.reduce((sum, f) => sum + Buffer.byteLength(f.text), 0) >
      MAX_SOURCE_BYTES
  )
    throw Error(`Enter a sketch of 1–${MAX_SOURCE_BYTES} bytes`)
  if (!containerized && process.platform !== 'darwin')
    throw Error('Compiling needs macOS or the Docker setup')
  if (/["\\\n]/.test(data)) throw Error('Unsupported install path')
  const dir = await mkdtemp(
    (containerized ? '/tmp' : '/private/tmp') + '/protoforge-',
  )
  try {
    await mkdir(dir + '/sketch')
    await writeFile(dir + '/sketch/sketch.ino', source)
    for (const { path, text } of files) {
      if (path.endsWith('/')) continue
      const root = dir + '/sketch/'
      await mkdir(root + parent(path), { recursive: true })
      await writeFile(root + path, text, { flag: 'wx' })
    }
    await tool(
      dir,
      [
        'compile',
        '--fqbn',
        profile.target,
        '--build-path',
        dir + '/out',
        dir + '/sketch',
      ],
      signal,
    )
    const hex = await readFile(dir + '/out/sketch.ino.hex', 'utf8')
    flash(hex, profile.limit)
    return hex
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
