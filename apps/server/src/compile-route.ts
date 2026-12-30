import { compile, MAX_SOURCE_BYTES } from './compiler.ts'
import { fits, readBody, sameOriginPost, send, type Handler } from './http.ts'

/** JSON escaping can expand a source tree well beyond its own size limit. */
const MAX_TREE_REQUEST = 420_000

export function createCompileRoute(): Handler {
  let busy = false
  return async (req, res, host) => {
    if (process.env.PROTOFORGE_LOCAL_BUILD !== '1')
      return send(res, 403, 'Compiler disabled')
    if (
      !sameOriginPost(req, host, 'text/plain;charset=UTF-8') ||
      req.headers['x-protoforge'] !== 'compile'
    )
      return send(res, 403, 'Local editor only')
    const tree = req.headers['x-protoforge-tree'] === '2'
    if (!fits(req, tree ? MAX_TREE_REQUEST : MAX_SOURCE_BYTES))
      return send(res, 413, 'Maximum sketch size is 64 KiB')
    if (busy) return send(res, 429, 'A build is already running')
    busy = true
    const controller = new AbortController()
    res.on('close', () => controller.abort())
    try {
      const body = await readBody(req)
      const board = req.headers['x-protoforge-board']
      const hex = await compile(
        tree ? JSON.parse(body) : body,
        controller.signal,
        Array.isArray(board) ? board[0] : board,
      )
      send(res, 200, hex)
    } catch (e) {
      send(res, 422, e instanceof Error ? e.message : String(e))
    } finally {
      busy = false
    }
  }
}
