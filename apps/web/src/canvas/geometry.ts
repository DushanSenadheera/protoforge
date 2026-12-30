import { library, type Part, type XY } from '@protoforge/workspace'

const LABEL_HEIGHT = 28

/** Opposite corners of a rotated part including its caption. */
export function partBounds(v: Part): XY[] {
  const { w, h } = library[v.kind]
  const dx = (v.r % 2 ? h : w) / 2
  const dy = (v.r % 2 ? w : h) / 2
  return [
    { x: v.x - dx, y: v.y - dy },
    { x: v.x + dx, y: v.y + dy + LABEL_HEIGHT },
  ]
}
/** Index of the path segment nearest to a point. */
export function closestSegment(path: XY[], q: XY) {
  let best = Infinity
  let index = 0
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]
    const dx = path[i].x - a.x
    const dy = path[i].y - a.y
    const along =
      ((q.x - a.x) * dx + (q.y - a.y) * dy) / (dx * dx + dy * dy || 1)
    const t = Math.max(0, Math.min(1, along))
    const distance = Math.hypot(a.x + t * dx - q.x, a.y + t * dy - q.y)
    if (distance < best) {
      best = distance
      index = i - 1
    }
  }
  return index
}
