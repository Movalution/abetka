import assert from 'node:assert/strict'
import { test } from 'node:test'
import ukCyrl from '../../data/uk-cyrl.json' with { type: 'json' }
import type { Variant } from '../../types/generated/letter.schema.js'
import { buildAlphabet } from '../alphabet/mapping.ts'

const h: Variant = { id: 'h', lower: 'h', upper: 'H' }
const asHe: Variant = { id: 'as-he', sameAs: 'г' }

const targets = (winners: Record<string, Variant>) =>
  buildAlphabet(ukCyrl, new Map(Object.entries(winners))).map(({ source, target }) => [source.lower, target])

test('leaves out letters without a winner', () => {
  assert.deepEqual(targets({}), [])
  assert.deepEqual(targets({ г: h }), [['г', { lower: 'h', upper: 'H' }]])
})

test('sameAs takes whatever the other letter becomes', () => {
  assert.deepEqual(targets({ г: h, ґ: asHe }), [
    ['г', { lower: 'h', upper: 'H' }],
    ['ґ', { lower: 'h', upper: 'H' }]
  ])
})

test('sameAs gives the other Cyrillic letter while that one has no winner', () => {
  assert.deepEqual(targets({ ґ: asHe }), [['ґ', { lower: 'г', upper: 'Г' }]])
})

test('sameAs works through several letters', () => {
  const winners = { г: h, ґ: asHe, к: { id: 'as-ge', sameAs: 'ґ' } }
  assert.deepEqual(targets(winners).at(-1), ['к', { lower: 'h', upper: 'H' }])
})

test('refuses letters that replace each other in a circle', () => {
  assert.throws(() => targets({ г: { id: 'as-ge', sameAs: 'ґ' }, ґ: asHe }), /г → ґ → г/)
})
