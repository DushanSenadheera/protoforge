import {
  Check,
  CircuitBoard,
  Download,
  FilePlus2,
  FolderOpen,
  Github,
  Moon,
  Pause,
  Play,
  Redo2,
  Square,
  Sun,
  Undo2,
} from 'lucide-react'
import type { Project } from '@protoforge/workspace'
import { useRef } from 'react'
import { blinkProject } from '../workbench/examples'
import { download } from '../workbench/storage'
import { useTheme } from '../workbench/theme'
import type { Workbench } from '../workbench/useWorkbench'

export const REPOSITORY = 'https://github.com/DushanSenadheera/protoforge'

/** Project actions and run controls. */
export function Header({
  bench,
  onOpen,
}: {
  bench: Workbench
  onOpen: () => void
}) {
  const { project, avr, compiler, simulation: s } = bench
  const { theme, toggle } = useTheme()
  const file = useRef<HTMLInputElement>(null)
  function open(next: Project) {
    bench.open(next)
    onOpen()
  }
  return (
    <header>
      <div className="brand">
        <b>
          <CircuitBoard size={23} />
        </b>
        Protoforge
      </div>
      <i />
      <input
        aria-label="Project name"
        className="name"
        value={project.name}
        maxLength={100}
        onChange={(e) =>
          bench.commit({ ...project, name: e.target.value }, false)
        }
      />
      <div className="saved">
        {bench.saved && (
          <>
            <Check /> Saved locally
          </>
        )}
      </div>
      <div className="actions">
        <button
          title="New blank project"
          onClick={() =>
            open({
              ...blinkProject(bench.fw),
              name: 'Untitled circuit',
              parts: [],
              wires: [],
            })
          }
        >
          <FilePlus2 />
        </button>
        <button title="Open project" onClick={() => file.current?.click()}>
          <FolderOpen />
        </button>
        <input
          hidden
          type="file"
          accept=".json"
          ref={file}
          onChange={(e) => {
            void bench.openFile(e.target)
            onOpen()
          }}
        />
        <button
          title="Export project"
          onClick={() =>
            download(
              (project.name || 'circuit') + '.json',
              JSON.stringify(bench.snapshot(), null, 2),
            )
          }
        >
          <Download />
        </button>
        <i />
        <button title="Undo" disabled={!bench.canUndo} onClick={bench.undo}>
          <Undo2 />
        </button>
        <button title="Redo" disabled={!bench.canRedo} onClick={bench.redo}>
          <Redo2 />
        </button>
        <i />
        <button
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          onClick={toggle}
        >
          {theme === 'dark' ? <Sun /> : <Moon />}
        </button>
        <a
          className="repository"
          href={REPOSITORY}
          target="_blank"
          rel="noopener noreferrer"
          title="Contribute on GitHub"
          aria-label="Contribute on GitHub (opens in a new tab)"
        >
          <Github />
        </a>
      </div>
      {s.network.connected && (
        <button
          className="live-link"
          title={'Disconnect from ' + s.network.host}
          onClick={() => s.network.toggle('')}
        >
          Disconnect Wi-Fi
        </button>
      )}
      <button
        className="run"
        disabled={!!avr && (compiler.building || compiler.failed)}
        onClick={() => {
          bench.warn('')
          s.toggle(project)
        }}
      >
        {s.status === 'Running' ? <Pause /> : <Play />}
        {s.status === 'Running'
          ? 'Pause'
          : s.status === 'Paused'
            ? 'Resume'
            : bench.esp
              ? 'Run GPIO'
              : 'Run simulation'}
      </button>
      <button title="Stop and reset" className="stop" onClick={() => s.stop()}>
        <Square />
      </button>
    </header>
  )
}
