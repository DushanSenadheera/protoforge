import { validate, type Project } from '@protoforge/workspace'

const key = 'protoforge-v1'
/** Key used before the project was renamed. Read only, never written. */
const legacyKey = 'pinfield-v1'
const MAX_FILE_BYTES = 2e6

/** Returns null when nothing is saved. Throws when saved data is invalid. */
export function loadSaved(): Project | null {
  const saved = localStorage.getItem(key) ?? localStorage.getItem(legacyKey)
  return saved ? validate(JSON.parse(saved)) : null
}
export function save(project: Project) {
  localStorage.setItem(key, JSON.stringify(project))
}
export function download(name: string, content: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
/** Reads the chosen file and clears the input so it can be chosen again. */
export async function readFile(input: HTMLInputElement) {
  const file = input.files?.[0]
  input.value = ''
  if (!file) return undefined
  if (file.size > MAX_FILE_BYTES) throw Error('Maximum file size is 2 MB')
  return file.text()
}
