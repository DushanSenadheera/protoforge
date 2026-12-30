import { createServer as createHttpServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { createCompileRoute } from './compile-route.ts'
import { send, type Handler } from './http.ts'
import { staticRoute } from './static-route.ts'
import { telemetryRoute } from './telemetry-route.ts'

export const HOST = '127.0.0.1'

/** Only bundled code runs. HTTPS stays open for the webhook a user enters. */
export const CONTENT_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "worker-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "connect-src 'self' https:",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ')

export function createServer() {
  const routes = new Map<string, Handler>([
    ['/compile', createCompileRoute()],
    ['/telemetry', telemetryRoute],
  ])
  return createHttpServer(async (req, res) => {
    res.setHeader('Content-Security-Policy', CONTENT_POLICY)
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    // A fixed Host header prevents DNS rebinding.
    const host = HOST + ':' + (req.socket.address() as AddressInfo).port
    if (req.headers.host !== host) return send(res, 403)
    try {
      await (routes.get(req.url ?? '') ?? staticRoute)(req, res, host)
    } catch {
      if (!res.headersSent) send(res, 500)
      else res.destroy()
    }
  })
}
