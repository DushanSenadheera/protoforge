import type { IncomingMessage, ServerResponse } from 'node:http'

export type Handler = (
  req: IncomingMessage,
  res: ServerResponse,
  host: string,
) => Promise<void> | void

export function send(
  res: ServerResponse,
  status: number,
  body = '',
  type = 'text/plain',
) {
  res
    .writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' })
    .end(body)
}
/** Origin checks stop other sites. They do not authenticate local processes. */
export function sameOriginPost(
  req: IncomingMessage,
  host: string,
  contentType: string,
) {
  return (
    req.method === 'POST' &&
    req.headers.origin === 'http://' + host &&
    req.headers['content-type'] === contentType
  )
}
/** Requires a declared length, which Node enforces while reading. */
export function fits(req: IncomingMessage, limit: number) {
  const length = Number(req.headers['content-length'])
  return Number.isSafeInteger(length) && length <= limit
}
export async function readBody(req: IncomingMessage) {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk)
  return Buffer.concat(chunks).toString('utf8')
}
