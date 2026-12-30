import { enabled, type Voltages } from '@protoforge/core'
import type { Part } from '@protoforge/workspace'
import { useEffect, useRef, useState } from 'react'

/** Optional sound for powered buzzers. Never feeds back into the simulation. */
export function useAlarm(parts: Part[], volts: Voltages, running: boolean) {
  const [sound, setSound] = useState(false)
  const audio = useRef<AudioContext | null>(null)
  const active =
    running && parts.some((p) => p.kind === 'buzzer' && enabled(volts, p.id))
  useEffect(() => {
    const ctx = audio.current
    if (!sound || !active || !ctx) return
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain()
    oscillator.frequency.value = 1200
    gain.gain.value = 0.025
    oscillator.connect(gain).connect(ctx.destination)
    oscillator.start()
    return () => {
      oscillator.stop()
      oscillator.disconnect()
      gain.disconnect()
    }
  }, [sound, active])
  useEffect(
    () => () => {
      void audio.current?.close()
    },
    [],
  )
  return {
    sound,
    toggle: () => {
      if (!sound) {
        audio.current ??= new AudioContext()
        void audio.current.resume()
      }
      setSound(!sound)
    },
  }
}
