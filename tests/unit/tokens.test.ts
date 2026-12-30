import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tokenizeLine } from '../../apps/web/src/editor/tokens.ts'

/** Colored runs of a sketch as `kind:text`, checking that no text is lost. */
function runs(source: string) {
  let open = ''
  return source.split('\n').flatMap((line) => {
    const result = tokenizeLine(line, open)
    open = result.open
    assert.equal(result.tokens.map((t) => t.text).join(''), line)
    return result.tokens.flatMap((t) => (t.kind ? [t.kind + ':' + t.text] : []))
  })
}

test('colors a sketch', () => {
  assert.deepEqual(
    runs(
      '#include <Servo.h>\nconst uint8_t pin = 0x1F; // LED\ndigitalWrite(pin, HIGH);\nServo arm;',
    ),
    [
      'directive:#include ',
      'string:<Servo.h>',
      'keyword:const',
      'type:uint8_t',
      'number:0x1F',
      'comment:// LED',
      'function:digitalWrite',
      'constant:HIGH',
      'type:Servo',
    ],
  )
})
test('carries comments and raw strings across lines', () => {
  assert.deepEqual(runs('/* int\n"a" */ int\nR"x(\n)" 1\n)x" 2'), [
    'comment:/* int',
    'comment:"a" */',
    'type:int',
    'string:R"x(',
    'string:)" 1',
    'string:)x"',
    'number:2',
  ])
  assert.deepEqual(runs('/*/ 1'), ['comment:/*/ 1'])
})
test('ends strings at the closing quote or line end', () => {
  assert.deepEqual(runs(`"a\\"//b" 1\n'\\'' 2\n"open\n3`), [
    'string:"a\\"//b"',
    'number:1',
    "string:'\\''",
    'number:2',
    'string:"open',
    'number:3',
  ])
})
test('reads whole numbers', () => {
  assert.deepEqual(runs("1.5e-3f 1'000 .5 a1-2"), [
    'number:1.5e-3f',
    "number:1'000",
    'number:.5',
    'number:2',
  ])
})
test('keeps unusual text and stays linear on long lines', () => {
  runs('é 😀 @ ` \\ \t#\r\n"\\')
  const started = performance.now()
  for (const s of ['"', '\\', '/*', "'", 'a', '1', ' ', '#', 'R"'])
    runs(s.repeat(100_000))
  assert.ok(performance.now() - started < 2000)
})
