import { useState } from 'react'
import {
  FileCode2,
  FilePlus2,
  FolderPlus,
  FolderOpen,
  Pencil,
  Trash2,
  Download,
} from 'lucide-react'
import { checkTree, main, parent, type Entry } from '@protoforge/core'
import type { Project } from '@protoforge/workspace'
import { CodeEditor } from '../editor/CodeEditor'
type Action = 'New file' | 'New folder' | 'Rename'
function withParents(files: Entry[]) {
  const entries = new Map(files.map((f) => [f.path, f]))
  if (entries.size !== files.length) throw Error('That name is already in use.')
  for (const f of files) {
    for (let dir = parent(f.path); dir; dir = parent(dir)) {
      if (!entries.has(dir)) entries.set(dir, { path: dir, text: '' })
    }
  }
  const result = [...entries.values()].sort((a, b) =>
    a.path.localeCompare(b.path),
  )
  checkTree(result)
  return result
}
export function SketchEditor({
  p,
  commit,
  download,
}: {
  p: Project
  commit: (p: Project) => void
  download: (name: string, text: string) => void
}) {
  const files = p.files ?? []
  const [current, focus] = useState(main),
    [selected, select] = useState(main)
  const [action, setAction] = useState<Action | null>(null),
    [name, setName] = useState(''),
    [error, fail] = useState('')
  const active = files.find((f) => f.path === current) ?? {
    path: main,
    text: p.source,
  }
  const target = files.find((f) => f.path === selected)?.path ?? active.path
  const folder = target.endsWith('/')
  const directory = folder ? target : parent(target)
  function pick(path: string) {
    select(path)
    if (!path.endsWith('/')) focus(path)
    setAction(null)
    fail('')
  }
  function start(mode: Action) {
    setName(mode === 'Rename' ? target.replace(/\/$/, '') : directory)
    fail('')
    setAction(mode)
  }
  function update(entries: Entry[], path: string) {
    try {
      const tree = withParents(entries)
      commit({
        ...p,
        version: tree.length ? 2 : 1,
        files: tree.length ? tree : undefined,
        hex: '',
        built: '',
      })
      if (action === 'Rename' && folder && inside(active.path))
        focus(path + active.path.slice(target.length))
      pick(path)
    } catch (e) {
      fail((e as Error).message)
    }
  }
  const inside = (path: string) =>
    path === target || (folder && path.startsWith(target))
  function save() {
    let path = name.trim()
    if (!path || path.endsWith('/'))
      return fail('Enter a name after the last slash.')
    if (action === 'New folder' || (action === 'Rename' && folder)) {
      path += '/'
      if (!path.startsWith('src/')) path = 'src/' + path
    }
    if (action === 'Rename') {
      if (folder && path !== target && path.startsWith(target))
        return fail('A folder cannot contain itself.')
      update(
        files.map((f) =>
          inside(f.path)
            ? { ...f, path: path + f.path.slice(target.length) }
            : f,
        ),
        path,
      )
    } else update([...files, { path, text: '' }], path)
  }
  function row(path: string) {
    const dir = path.endsWith('/')
    const label = path.slice(parent(path).length)
    return (
      <div key={path}>
        <button
          type="button"
          title={path}
          aria-pressed={path === target}
          onClick={() => pick(path)}
          style={{
            paddingLeft: 10 + parent(path).split('/').slice(1).length * 14,
          }}
        >
          {dir ? <FolderOpen /> : <FileCode2 />}
          {label}
        </button>
        {dir &&
          files.filter((f) => parent(f.path) === path).map((f) => row(f.path))}
      </div>
    )
  }
  return (
    <>
      <div className="sketch-tools">
        <b>Sketch files</b>
        <button title="New file" onClick={() => start('New file')}>
          <FilePlus2 />
        </button>
        <button title="New folder" onClick={() => start('New folder')}>
          <FolderPlus />
        </button>
        <button
          title="Rename or move"
          disabled={target === main}
          onClick={() => start('Rename')}
        >
          <Pencil />
        </button>
        <button
          title="Delete file or folder"
          disabled={target === main}
          onClick={() => {
            if (
              confirm(
                'Delete ' + target + (folder ? ' and its contents' : '') + '?',
              )
            )
              update(
                files.filter((f) => !inside(f.path)),
                main,
              )
          }}
        >
          <Trash2 />
        </button>
      </div>
      {action && (
        <form
          className="path-form"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <label>
            {action} ·{' '}
            {action === 'New folder' ? 'inside src/' : 'path from sketch root'}
            <input
              autoFocus
              aria-label="Sketch path"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') pick(target)
              }}
              placeholder={
                action === 'New folder' ? 'sensors' : 'src/sensors/light.cpp'
              }
            />
          </label>
          <button type="submit">
            {action === 'Rename' ? 'Save' : 'Create'}
          </button>
          <button type="button" onClick={() => pick(target)}>
            Cancel
          </button>
        </form>
      )}
      {error && (
        <div role="alert" className="path-error">
          {error}
        </div>
      )}
      <div className="sketch-tree">
        {row(main)}
        {files.filter((f) => !parent(f.path)).map((f) => row(f.path))}
      </div>
      <div className="file">
        <FileCode2 />
        <span title={active.path}>{active.path}</span>
        <button
          title="Download sketch"
          onClick={() => download(active.path.split('/').pop()!, active.text)}
        >
          <Download />
        </button>
      </div>
      <CodeEditor
        key={active.path}
        label="Sketch source"
        text={active.text}
        onFocus={() => pick(active.path)}
        onChange={(text) =>
          commit(
            active.path === main
              ? { ...p, source: text }
              : {
                  ...p,
                  files: files.map((f) =>
                    f.path === active.path ? { ...f, text } : f,
                  ),
                },
          )
        }
      />
    </>
  )
}
