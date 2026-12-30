import { connect, createServer, type Socket } from 'node:net'

/**
 * Passes connections from the published port to the isolated app container.
 * Used only by compose.yaml. The app still checks every request itself.
 */
const port = Number(process.env.PORT ?? 4174)
const host = process.env.GATEWAY_TARGET
if (!host) throw Error('Set GATEWAY_TARGET to the app host')

const open = new Set<Socket>()
const server = createServer((client) => {
  const upstream = connect({ host, port })
  client.pipe(upstream).pipe(client)
  for (const socket of [client, upstream]) {
    open.add(socket)
    socket.on('close', () => open.delete(socket))
  }
  client.on('error', () => upstream.destroy())
  upstream.on('error', () => client.destroy())
  // A closed browser connection must reach the app, which cancels the build.
  // The other way, pipe ends the client once everything is delivered.
  client.on('close', () => upstream.destroy())
})
server.listen(port, '0.0.0.0', () =>
  console.log(`Open http://127.0.0.1:${port}/`),
)
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, () => {
    server.close()
    for (const socket of open) socket.destroy()
  })
