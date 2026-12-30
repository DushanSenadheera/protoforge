import { adjustable, controls } from '@protoforge/core'
import { library } from './catalog.ts'
import type { Kind, Part, XY } from './types.ts'

/** Wire insulation colors accepted in project files. */
export const jacketNames = {
  Violet: '#7453de',
  Green: '#09a887',
  Orange: '#eb8a31',
  Black: '#485870',
  Red: '#d73242',
  Blue: '#2785d6',
  Yellow: '#e2ae19',
}
/** The same colors by position, as used by the example layouts. */
export const jacket = Object.values(jacketNames)
export const make = (kind: Kind, id: string, pos: XY): Part => ({
  kind,
  id,
  x: pos.x,
  y: pos.y,
  r: 0,
  ohms: 330,
  ...(adjustable(kind) ? { value: controls[kind].initial } : {}),
})
export function anchor(p: Part, q: XY): XY {
  const { x, y } = q
  const [dx, dy] = [
    [x, y],
    [-y, x],
    [-x, -y],
    [y, -x],
  ][p.r]
  return { x: p.x + dx, y: p.y + dy }
}
export function terminals(parts: Part[]) {
  return new Map(
    parts.flatMap((p) =>
      library[p.kind].pins.map(
        (q) => [p.id + '.' + q.name, anchor(p, q)] as const,
      ),
    ),
  )
}
