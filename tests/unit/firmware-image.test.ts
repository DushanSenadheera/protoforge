import assert from 'node:assert/strict'
import { test } from 'node:test'
import { flash } from '@protoforge/core'
import { hex, selfLoop } from '../support/avr-program.ts'

test('loads little-endian words', () => {
  const words = flash(selfLoop)
  assert.equal(words[0], 0xcfff)
  assert.equal(words[1], 0xffff)
})
test('rejects damaged images', () => {
  assert.throws(() => flash('garbage'), /HEX record/)
  assert.throws(() => flash(selfLoop.split(':00000001')[0]), /EOF/)
  assert.throws(() => flash(selfLoop + selfLoop), /record/)
  assert.throws(() => flash(selfLoop.replace(':02', ':03')), /checksum/)
  assert.throws(() => flash(hex([0], 32256)), /application range/)
})
