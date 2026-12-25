import assert from 'node:assert/strict'
import { test } from 'node:test'
import letters from '../../data/uk-cyrl.json' with { type: 'json' }

const all = letters.flatMap(({ lower, upper }) => [lower, upper])

test('has the 33 letters of the Ukrainian alphabet, each once', () => {
  assert.equal(letters.length, 33)
  assert.equal(new Set(all).size, 66)
})

test('every letter is a single Cyrillic character, not a Latin lookalike', () => {
  for (const letter of all) assert.match(letter, /^\p{Script=Cyrillic}$/u)
})

test('lower and upper are the same letter', () => {
  for (const { lower, upper } of letters) {
    assert.equal(lower.toLocaleUpperCase('uk'), upper)
    assert.equal(upper.toLocaleLowerCase('uk'), lower)
  }
})
