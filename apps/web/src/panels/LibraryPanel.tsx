import { isESP } from '@protoforge/core'
import {
  categories,
  kinds,
  library,
  starterProject,
  starters,
  type Category,
  type Kind,
} from '@protoforge/workspace'
import { Boxes, Cable, Grid2X2, PanelLeft, Search } from 'lucide-react'
import { Image } from '../art/Art'
import {
  basics,
  blinkProject,
  demos,
  type ExampleEntry,
} from '../workbench/examples'
import type { Workbench } from '../workbench/useWorkbench'

const ALL = 'All parts'
export type Filters = { category: Category | typeof ALL; query: string }
export const noFilters: Filters = { category: ALL, query: '' }

const searchText = (k: Kind) =>
  [library[k].name, k, library[k].keywords ?? ''].join(' ').toLowerCase()

/** Part library, examples and the list of placed parts. */
export function LibraryPanel({
  bench,
  filters,
  setFilters,
  select,
  add,
  openExample,
  startWire,
  hide,
}: {
  bench: Workbench
  filters: Filters
  setFilters: (filters: Filters) => void
  select: (id: string) => void
  add: (kind: Kind) => void
  openExample: (entry: ExampleEntry) => void
  startWire: () => void
  hide: () => void
}) {
  const { fw, project } = bench
  const { category, query } = filters
  const term = query.trim().toLowerCase()
  const visible = kinds.filter(
    (k) =>
      (category === ALL || library[k].categories.includes(category)) &&
      searchText(k).includes(term),
  )
  // The jumper is a connection tool, not a part.
  const jumper =
    (category === ALL || category === 'Power & wiring') &&
    'jumper wire'.includes(term)

  function openStarter(id: string) {
    const lesson = starters.find((x) => x.id === id)
    const built = fw[id]
    if (!lesson || !built) return
    openExample({
      title: lesson.name,
      create: () => starterProject(lesson, built),
      select: 'Sensor',
      monitor: lesson.id === 'cloud' ? 'Wi-Fi' : 'Dashboard',
    })
    setFilters({ category: 'Beginner IoT', query: '' })
  }
  const examples = (entries: ExampleEntry[]) =>
    entries
      .filter(({ sketch }) => !sketch || fw[sketch])
      .map((entry) => (
        <button
          key={entry.title}
          className="load"
          onClick={() => openExample(entry)}
        >
          {entry.title}
        </button>
      ))
  return (
    <aside className="library">
      <h2>
        <Boxes />
        Components
        <button title="Hide components" onClick={hide}>
          <PanelLeft />
        </button>
      </h2>
      <select
        className="starter"
        aria-label="Beginner IoT projects"
        value=""
        onChange={(e) => openStarter(e.target.value)}
      >
        <option value="" disabled>
          Beginner IoT projects
        </option>
        {starters.map((x) => (
          <option key={x.id} value={x.id} disabled={!fw[x.id]}>
            {x.name}
          </option>
        ))}
      </select>
      <label className="search">
        <Search />
        <input
          placeholder="Search parts"
          value={query}
          onChange={(e) => setFilters({ category, query: e.target.value })}
        />
      </label>
      <select
        aria-label="Part category"
        className="categories"
        value={category}
        onChange={(e) =>
          setFilters({ query, category: e.target.value as Filters['category'] })
        }
      >
        {[ALL, ...categories].map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <div className="overline">
        Library <span>{visible.length + Number(jumper)}</span>
      </div>
      {!visible.length && !jumper && (
        <button onClick={() => setFilters(noFilters)}>
          No matches · Clear filters
        </button>
      )}
      <div className="tiles">
        {visible.map((k) => (
          <button
            key={k}
            draggable
            aria-label={library[k].name}
            title={'Add ' + library[k].name}
            onDragStart={(e) => e.dataTransfer.setData('text/plain', k)}
            onClick={() => add(k)}
          >
            <Image kind={k} />
            <span style={{ whiteSpace: 'normal' }}>{library[k].name}</span>
            {isESP(k) && <small>Manual GPIO</small>}
          </button>
        ))}
        {jumper && (
          <button onClick={startWire}>
            <Cable size={44} color="#7453de" />
            Jumper wire
          </button>
        )}
      </div>
      <p>Drag parts onto the canvas. Click two pins to connect them.</p>
      {examples(demos)}
      <div className="list">
        <div className="overline">
          On canvas <span>{project.parts.length}</span>
        </div>
        {project.parts.map((v, i) => (
          <button
            key={v.id}
            className={v === bench.part ? 'chosen' : ''}
            onClick={() => select(v.id)}
          >
            <Grid2X2 />
            {library[v.kind].name}
            <small>
              {v.kind === 'resistor' ? v.ohms + ' Ω' : '#' + (i + 1)}
            </small>
          </button>
        ))}
      </div>
      <button
        className="example"
        onClick={() =>
          openExample({ title: 'Blink', create: () => blinkProject(fw) })
        }
      >
        Open blink example
      </button>
      {examples(basics)}
    </aside>
  )
}
