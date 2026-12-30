export function flash(hex: string, limit = 32256) {
  const words = new Uint16Array(16384).fill(0xffff)
  const used = new Set<number>()
  let eof = false
  for (const line of hex.trim().split(/\r?\n/)) {
    if (eof || !/^:(?:[a-f\d]{2}){5,260}$/i.test(line))
      throw Error('HEX record')
    const bytes = line
      .slice(1)
      .match(/../g)!
      .map((pair) => parseInt(pair, 16))
    const [count, hi, lo, type] = bytes
    if (count + 5 !== bytes.length || bytes.reduce((a, b) => a + b) % 256)
      throw Error('HEX checksum or length')
    const addr = hi * 256 + lo
    if (type === 1 && !count && !addr) {
      eof = true
      continue
    }
    if (type !== 0 || addr + count > limit)
      throw Error('HEX type or AVR application range')
    for (let i = 0; i < count; i++) {
      const p = addr + i
      if (used.has(p)) throw Error('HEX overlap')
      used.add(p)
      const shift = 8 * (p % 2)
      words[p >> 1] =
        (words[p >> 1] & ~(255 << shift)) | (bytes[i + 4] << shift)
    }
  }
  if (!eof || !used.has(0) || !used.has(1))
    throw Error('Missing EOF or reset vector')
  return words
}
