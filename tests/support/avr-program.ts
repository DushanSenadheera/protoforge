/** Encodes 16-bit AVR opcodes as Intel HEX. */
export function hex(words: number[], address = 0) {
  const record = (bytes: number[]) => {
    const sum = bytes.reduce((a, b) => a + b, 0)
    return (
      ':' +
      [...bytes, -sum & 255]
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    )
  }
  const lines = words.map((w, i) => {
    const at = address + i * 2
    return record([2, at >> 8, at & 255, 0, w & 255, w >> 8])
  })
  return [...lines, ':00000001FF'].join('\n') + '\n'
}
/** `rjmp .-2` */
export const selfLoop = hex([0xcfff])
/** Toggles D7 forever: `sbi DDRD,7`, then `sbi PIND,7` and `rjmp` back. */
export const toggleD7 = hex([0x9a57, 0x9a4f, 0xcffe])
