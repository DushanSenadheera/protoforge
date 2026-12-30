import { memo, useMemo, useRef } from 'react'
import { tokenizeLine, type Open } from './tokens'

const Line = memo(function Line({ text, open }: { text: string; open: Open }) {
  return (
    <>
      {tokenizeLine(text, open).tokens.map(({ text, kind }, i) =>
        kind ? (
          <span key={i} className={'token-' + kind}>
            {text}
          </span>
        ) : (
          text
        ),
      )}
      {'\n'}
    </>
  )
})

/**
 * A native textarea with transparent text over a colored copy of it. Both must
 * keep the same font, padding and tab size, so tokens never change the weight.
 */
export function CodeEditor({
  text,
  label,
  onFocus,
  onChange,
}: {
  text: string
  label: string
  onFocus: () => void
  onChange: (text: string) => void
}) {
  const gutter = useRef<HTMLElement>(null)
  const colors = useRef<HTMLElement>(null)
  const lines = useMemo(() => {
    let open: Open = ''
    return text.split('\n').map((text) => {
      const line = { text, open }
      open = tokenizeLine(text, open).open
      return line
    })
  }, [text])
  return (
    <div className="editor">
      <pre aria-hidden className="gutter">
        <code ref={gutter}>{lines.map((_, i) => i + 1).join('\n')}</code>
      </pre>
      <pre aria-hidden className="highlight">
        <code ref={colors}>
          {lines.map((line, i) => (
            <Line key={i} {...line} />
          ))}
        </code>
      </pre>
      <textarea
        aria-label={label}
        spellCheck={false}
        wrap="off"
        value={text}
        onFocus={onFocus}
        onScroll={({ currentTarget: { scrollLeft, scrollTop } }) => {
          gutter.current!.style.transform = `translateY(${-scrollTop}px)`
          colors.current!.style.transform = `translate(${-scrollLeft}px, ${-scrollTop}px)`
        }}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
