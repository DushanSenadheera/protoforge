import type { Sketch } from '@protoforge/core'
import { useRef, useState } from 'react'

/** Sends a sketch to the local compiler. A newer request replaces an older one. */
export function useCompiler() {
  const job = useRef<AbortController | null>(null)
  const [building, setBuilding] = useState(false)
  const [result, setResult] = useState('')
  const [failed, setFailed] = useState(false)

  function cancel() {
    job.current?.abort()
    job.current = null
    setBuilding(false)
    setResult('')
    setFailed(false)
  }
  /** Resolves to HEX, or to undefined after a cancellation. Rejects on errors. */
  async function compile({ source, files }: Sketch, board: string) {
    cancel()
    const controller = new AbortController()
    job.current = controller
    setBuilding(true)
    try {
      const response = await fetch('/compile', {
        method: 'POST',
        headers: {
          'X-Protoforge': 'compile',
          'X-Protoforge-Board': board,
          ...(files?.length ? { 'X-Protoforge-Tree': '2' } : {}),
        },
        body: files?.length ? JSON.stringify({ source, files }) : source,
        signal: controller.signal,
      })
      const text = await response.text()
      if (controller !== job.current) return undefined
      if (!response.ok) throw Error(text || 'Compiler unavailable')
      return text
    } catch (e) {
      if (controller !== job.current) return undefined
      throw e
    } finally {
      if (controller === job.current) {
        job.current = null
        setBuilding(false)
      }
    }
  }
  function report(message: string, error = false) {
    setResult(message)
    setFailed(error)
  }
  return { building, result, failed, compile, cancel, report }
}
export type Compiler = ReturnType<typeof useCompiler>
