import { CONTROLLER } from '@protoforge/core'
import type { Command } from '@protoforge/simulator'
import { useState, useRef, useEffect } from 'react'
import { Wifi, WifiOff } from 'lucide-react'
import { hosted } from '../hosting'
import { parseReading } from './readings'

type Link = { write: (bytes: { byte: number }[]) => void; close: () => void }
function destination(address: string) {
  // The test webhook is a route of the local server.
  if (!address && !hosted) return '/telemetry'
  const url = new URL(address)
  if (url.protocol !== 'https:' || url.username || url.password || url.hash)
    throw Error()
  return url.href
}

// The sketch supplies readings only. Only the user can select a destination.
function bridge(
  url: string,
  reply: (line: string) => void,
  report: (message: string) => void,
): Link {
  let line = '',
    active = true,
    busy = false,
    count = 0
  const readings = new Map<string, number>()
  const abort = new AbortController()
  const interval = setInterval(async () => {
    if (!readings.size || busy) return
    busy = true
    const body = JSON.stringify({ readings: Object.fromEntries(readings) })
    readings.clear()

    let result = 'HTTP ERROR'
    try {
      const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(8000)])
      const response = await fetch(url, {
        method: 'POST',
        body,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        signal,
      })
      const command = response.headers.get('X-Protoforge-Command')
      result =
        'HTTP ' +
        response.status +
        (response.ok && (command === '0' || command === '1')
          ? ' ' + command
          : '')
      void response.body?.cancel().catch(() => {})
    } catch {
      // Neither response bodies nor endpoint URLs belong in the recording.
    } finally {
      busy = false
      if (active) {
        reply(result)
        report('#' + ++count + ' · ' + result + ' · ' + body)
      }
    }
  }, 1000)
  return {
    write(bytes) {
      for (const { byte } of bytes) {
        if (byte !== 10) {
          if (line.length < 97) line += String.fromCharCode(byte)
          continue
        }
        const reading = parseReading(line)
        line = ''
        if (reading && (readings.size < 12 || readings.has(reading[0])))
          readings.set(...reading)
      }
    },
    close() {
      active = false
      clearInterval(interval)
      abort.abort()
      readings.clear()
    },
  }
}
export function useNetwork() {
  const link = useRef<Link | null>(null)
  const [message, report] = useState('')
  const [host, setHost] = useState('')
  const connected = !!host
  function reset() {
    link.current?.close()
    link.current = null
    setHost('')
    report('')
  }
  useEffect(() => () => link.current?.close(), [])
  return {
    connected,
    host,
    message,
    reset,
    write: (bytes: { byte: number }[]) => link.current?.write(bytes),
    toggle(worker: Worker, address: string) {
      const reply = (text: string) =>
        worker.postMessage({
          type: 'reply',
          reply: text,
          id: CONTROLLER,
        } satisfies Command)
      if (link.current) {
        reset()
        reply('WIFI DISCONNECTED')
        return
      }
      try {
        const url = destination(address.trim())
        link.current = bridge(url, reply, report)
        reply('WIFI CONNECTED')
        setHost(url === '/telemetry' ? 'local test' : new URL(url).host)
        report('Connected · Waiting for key=value lines on Serial')
      } catch {
        report(
          'Use an HTTPS webhook URL without embedded credentials or fragments.',
        )
      }
    },
  }
}
type Controls = Pick<
  ReturnType<typeof useNetwork>,
  'connected' | 'message' | 'host'
> & { allowed: boolean; toggle: (url: string) => void; playing: boolean }
export function NetworkPanel({ net }: { net: Controls }) {
  const [url, edit] = useState('')
  let host = ''
  try {
    if (url.trim()) host = new URL(destination(url.trim())).host
  } catch {}
  useEffect(() => {
    if (net.connected || !net.allowed) edit('')
  }, [net.connected, net.allowed])
  return (
    <div className="wifi">
      <strong>
        {net.connected ? <Wifi /> : <WifiOff />} Virtual Wi-Fi · Protoforge{' '}
        {net.host && ' → ' + net.host}
      </strong>
      <div>
        {!net.connected && (
          <input
            aria-label="HTTPS webhook"
            type="password"
            autoComplete="off"
            placeholder={
              hosted
                ? 'HTTPS webhook'
                : 'Blank for local test, or HTTPS webhook'
            }
            value={url}
            onChange={(e) => edit(e.target.value)}
          />
        )}
        <button disabled={!net.allowed} onClick={() => net.toggle(url)}>
          {net.connected
            ? 'Disconnect'
            : hosted || url.trim()
              ? 'Connect to cloud'
              : 'Connect locally'}
        </button>
      </div>
      <small>
        {net.playing
          ? 'Offline replay · no requests'
          : host && !net.connected
            ? 'Send numeric Serial readings to ' + host + ' every second.'
            : net.message ||
              (!net.allowed ? 'Run AVR firmware first. ' : '') +
                'Connect to send numeric Serial readings once per second.'}
      </small>
    </div>
  )
}
