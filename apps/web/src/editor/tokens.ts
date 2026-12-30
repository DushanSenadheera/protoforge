/**
 * Splits Arduino C++ into colored runs. Display only: it knows spelling, not
 * meaning, and never affects what is compiled.
 */
export type TokenKind =
  | 'comment'
  | 'string'
  | 'number'
  | 'keyword'
  | 'type'
  | 'function'
  | 'constant'
  | 'directive'
export type Token = { text: string; kind?: TokenKind }
/** Text that ends a block comment or raw string left open, or ''. */
export type Open = string

const words = (s: string) => new Set(s.split(' '))
const keywords = words(
  'alignas alignof asm auto break case catch class const const_cast constexpr continue decltype default delete do dynamic_cast else enum explicit extern final for friend goto if inline mutable namespace new noexcept operator override private protected public register reinterpret_cast return sizeof static static_assert static_cast struct switch template this thread_local throw try typedef typeid typename union using virtual volatile while',
)
const types = words(
  'bool boolean byte char double float int long short signed size_t unsigned void wchar_t word',
)
const literals = words('false nullptr true')

/** Groups: line comment, block comment, raw string and its delimiter, string, directive, number, word. */
const pattern =
  /(\/\/.*)|(\/\*)|((?:u8|[uUL])?R"([^()\\\s]{0,16})\()|((?:u8|[uUL])?(?:"(?:[^"\\]|\\.)*(?:"|\\?$)|'(?:[^'\\]|\\.)*(?:'|\\?$)))|(^\s*#\s*\w+(?:(?<=include)\s*<[^>]*>?)?)|(\.?\d(?:[\w.]|'\w|(?<=[eEpP])[+-])*)|([A-Za-z_]\w*)/g

function wordKind(word: string, called: boolean): TokenKind | undefined {
  if (keywords.has(word)) return 'keyword'
  if (types.has(word) || /^u?int\w*_t$/.test(word)) return 'type'
  if (literals.has(word)) return 'constant'
  if (called) return 'function'
  if (/^[A-Z][A-Z\d_]+$/.test(word)) return 'constant'
  if (/^[A-Z]\w*[a-z]/.test(word)) return 'type'
}

/** `open` is the value returned for the previous line. */
export function tokenizeLine(line: string, open: Open = '') {
  const tokens: Token[] = []
  let at = 0
  function push(end: number, kind?: TokenKind) {
    if (end > at) tokens.push({ text: line.slice(at, end), kind })
    at = end
  }
  /** Consumes up to the end of the open comment or raw string. */
  function close(from: number) {
    const end = line.indexOf(open, from)
    const kind = open === '*/' ? 'comment' : 'string'
    push(end < 0 ? line.length : end + open.length, kind)
    if (end >= 0) open = ''
  }
  if (open) close(0)
  while (at < line.length) {
    pattern.lastIndex = at
    const match = pattern.exec(line)
    if (!match) break
    const [text, comment, block, raw, delimiter, string, directive, number] =
      match
    push(match.index)
    const end = at + text.length
    if (block || raw) {
      open = block ? '*/' : ')' + delimiter + '"'
      close(end)
    } else if (comment) push(end, 'comment')
    else if (string) push(end, 'string')
    else if (directive) {
      const header = text.indexOf('<')
      if (header >= 0) push(at + header, 'directive')
      push(end, header < 0 ? 'directive' : 'string')
    } else if (number) push(end, 'number')
    else push(end, wordKind(text, /^\s*\(/.test(line.slice(end, end + 9))))
  }
  push(line.length)
  return { tokens, open }
}
