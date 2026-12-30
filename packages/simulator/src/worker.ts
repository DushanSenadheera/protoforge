import type { Command } from './protocol.ts'
import { createSession } from './session.ts'

const send = createSession((message) => postMessage(message))
onmessage = ({ data }: MessageEvent<Command>) => send(data)
