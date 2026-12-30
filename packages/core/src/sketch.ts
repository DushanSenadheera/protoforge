export type Entry = { path: string; text: string }
export type Sketch = { source: string; files?: Entry[] }
export const main = 'sketch.ino'
export function revision({ source, files }: Sketch) {
  return files?.length
    ? JSON.stringify([source, ...files.map((f) => [f.path, f.text])])
    : source
}
export function parent(path: string) {
  const name = path.replace(/\/$/, '')
  return name.slice(0, name.lastIndexOf('/') + 1)
}
// Explicit folder entries end with a slash, including empty directories.
export function checkTree(files: Entry[]) {
  if (!Array.isArray(files) || files.length > 96)
    throw Error('Maximum 96 additional files and folders')
  const used = new Set([main]),
    folders = new Set([''])
  for (const entry of files) {
    if (
      !entry ||
      typeof entry.path !== 'string' ||
      typeof entry.text !== 'string'
    )
      throw Error('Invalid sketch entry')
    const { path, text } = entry,
      folder = path.endsWith('/'),
      name = path.replace(/\/$/, '')
    if (
      !name ||
      path.length > 180 ||
      name
        .split('/')
        .some(
          (n) =>
            !/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,62}$/.test(n) ||
            n.endsWith('.') ||
            n.includes('..'),
        )
    )
      throw Error(
        'Use short names with letters, numbers, dots, underscores or hyphens.',
      )
    if (used.has(name.toLowerCase()))
      throw Error('Duplicate file or folder: ' + name)
    used.add(name.toLowerCase())
    if (folder) {
      if (text || !path.startsWith('src/'))
        throw Error('Create folders under src/, for example src/sensors.')
      folders.add(path)
    } else if (!/\.(h|hpp|cpp|c)$/.test(path) && !/^[^/]+\.ino$/.test(path))
      throw Error('Use .h, .hpp, .c, .cpp or a top-level .ino file.')
  }
  for (const f of files)
    if (!folders.has(parent(f.path)))
      throw Error('Missing parent folder for ' + f.path)
}
