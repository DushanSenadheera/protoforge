import { fits, readBody, sameOriginPost, send, type Handler } from './http.ts'

function validReadings(body: string) {
  const readings = JSON.parse(body)?.readings
  if (!readings || typeof readings !== 'object' || Array.isArray(readings))
    return false
  const values = Object.values(readings)
  return values.length > 0 && values.every(Number.isFinite)
}
/** Local stand-in for a webhook. Validates readings and stores nothing. */
export const telemetryRoute: Handler = async (req, res, host) => {
  if (!sameOriginPost(req, host, 'application/json')) return send(res, 403)
  if (!fits(req, 2048)) return send(res, 413)
  try {
    if (validReadings(await readBody(req)))
      res.writeHead(204, { 'Cache-Control': 'no-store' }).end()
    else send(res, 400)
  } catch {
    send(res, 400)
  }
}
