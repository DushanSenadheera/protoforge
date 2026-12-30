import { DEFAULT_BOARD, isBoard, isESP } from '@protoforge/core'
import { boardKinds, library, type Kind } from '@protoforge/workspace'
import { Upload } from 'lucide-react'
import { useRef } from 'react'
import { hosted } from '../hosting'
import { download } from '../workbench/storage'
import type { Workbench } from '../workbench/useWorkbench'
import { REPOSITORY } from './Header'
import { SketchEditor } from './SketchEditor'

/** Board choice, source editor and firmware build. */
export function CodePanel({
  bench,
  add,
}: {
  bench: Workbench
  add: (kind: Kind) => void
}) {
  const { project, avr, boardName, compiler, ready, fw } = bench
  const hex = useRef<HTMLInputElement>(null)
  const presets = ['7', '8'].flatMap((pin) => {
    const built = fw[pin]
    return built ? [{ pin, ...built }] : []
  })
  return (
    <>
      <label className="board-choice">
        Board
        <select
          aria-label="Board model"
          value={bench.kind ?? ''}
          onChange={(e) => {
            if (isBoard(e.target.value)) add(e.target.value)
          }}
        >
          <option disabled value="">
            Add a board
          </option>
          {boardKinds.map((k) => (
            <option key={k} value={k}>
              {library[k].name}
              {isESP(k) ? ' · GPIO only' : ''}
            </option>
          ))}
        </select>
      </label>
      <SketchEditor
        key={bench.opened}
        p={project}
        commit={bench.commit}
        download={download}
      />
      <div className="firmware">
        {bench.esp ? (
          <p>
            {boardName} · GPIO test mode. Source editing is available. ESP
            compilation and CPU execution are unavailable.
          </p>
        ) : (
          <>
            <div className="overline">{boardName} firmware</div>
            <select
              aria-label="Firmware"
              disabled={
                !!project.files?.length || (!!avr && avr !== DEFAULT_BOARD)
              }
              value={
                presets.find(
                  ({ hex, sketch }) =>
                    ready && hex === project.hex && sketch === project.source,
                )?.pin ?? ''
              }
              onChange={(e) => {
                const { hex, sketch } = presets.find(
                  ({ pin }) => pin === e.target.value,
                )!
                bench.commit({
                  ...project,
                  source: sketch,
                  built: sketch,
                  hex,
                })
              }}
            >
              <option value="" disabled>
                {ready ? 'Project firmware' : 'Build required'}
              </option>
              {presets.map(({ pin }) => (
                <option key={pin} value={pin}>
                  Blink · Digital pin {pin}
                </option>
              ))}
            </select>
            {!hosted && (
              <button
                className="compile"
                onClick={compiler.building ? compiler.cancel : bench.build}
              >
                {compiler.building ? 'Cancel build' : 'Compile sketch'}
              </button>
            )}
            {compiler.result && (
              <pre className="diagnostic">{compiler.result}</pre>
            )}
            {hosted ? (
              <p>
                Compiling is not available on this site. Run an example, load a
                HEX file, or{' '}
                <a
                  href={REPOSITORY + '#quick-start'}
                  target="_blank"
                  rel="noreferrer"
                >
                  run Protoforge on your computer
                </a>{' '}
                to compile sketches.
              </p>
            ) : (
              <p>
                Compile trusted sketches locally. Put nested C/C++ files in src/
                and include headers by their relative path.
              </p>
            )}
            <button className="load" onClick={() => hex.current?.click()}>
              <Upload />
              Load {avr && avr !== DEFAULT_BOARD ? 'AVR' : 'Uno'} HEX
            </button>
            <input
              type="file"
              hidden
              accept=".hex"
              ref={hex}
              onChange={(e) => void bench.loadHex(e.target)}
            />
          </>
        )}
      </div>
    </>
  )
}
