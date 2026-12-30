import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../../', import.meta.url))
/** Absolute locations, so commands work from any directory. */
export const tools = {
  cli: root + '.tools/arduino-cli',
  data: root + '.tools/data',
  downloads: root + '.tools/downloads',
  user: root + '.tools/user',
}
export const examples = root + 'examples/'
export const publicDir = root + 'dist/web/'
export const cacheDir = root + 'dist/firmware/'
