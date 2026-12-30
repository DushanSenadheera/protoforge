import { containerized } from './container.ts'
import { createServer, HOST } from './server.ts'

const port = Number(process.env.PORT ?? 4174)
const server = createServer()
// A container has its own loopback, so published ports need all interfaces.
server.listen(port, containerized ? '0.0.0.0' : HOST, () =>
  console.log(`http://${HOST}:${port}`),
)
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, () => {
    server.close()
    // Closing connections also cancels a running build.
    server.closeAllConnections()
  })
