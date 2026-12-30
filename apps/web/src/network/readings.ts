/** Parses one `key=value` serial line, for example `Light=80`. */
export function parseReading(line: string): [string, number] | null {
  const m = /^([\w -]{1,22})=(-?\d+(?:\.\d+)?)\r?$/.exec(line)
  const value = m ? Number(m[2]) : NaN
  return m && Number.isFinite(value) ? [m[1], value] : null
}
