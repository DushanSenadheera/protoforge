export type Sketch = { hex: string; sketch: string }
/** Example sketches compiled by scripts/build-firmware.ts, by folder name. */
export type Firmware = Partial<Record<string, Sketch>>

export async function loadFirmware(): Promise<Firmware> {
  try {
    const response = await fetch('/firmware.json')
    return (await response.json()).artifacts
  } catch {
    // The editor stays usable. Examples that need firmware are hidden.
    return {}
  }
}
