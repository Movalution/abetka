import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'
import { commands } from '../letters/lib/commands.ts'
import { runBatch } from '../lib/batch.ts'

const FILE = 'data/letters/їЇ.json'
const YI = { id: 'yi', lower: 'yi', upper: 'Yi', issue: 12 }
const I = { id: 'latin-i-diaeresis', lower: 'ï', upper: 'Ï' }

let rootDir: string
beforeEach(async () => {
  rootDir = await fs.mkdtemp(path.join(os.tmpdir(), 'abetka-letters-'))
})
afterEach(async () => {
  await fs.rm(rootDir, { recursive: true, force: true })
})

const add = (...variants: unknown[]) =>
  runBatch(
    rootDir,
    variants.map((variant) => ({ command: 'variant:add', letter: 'ї', variant })),
    commands
  )
const read = async () => JSON.parse(await fs.readFile(path.join(rootDir, FILE), 'utf8'))

const assertRefused = async (variant: unknown, reason: RegExp) => {
  const result = (await add(variant)).at(-1)!
  assert.match(result.ok ? 'accepted' : result.error, reason)
}

describe('variant:add', () => {
  it('creates the file with the first variant', async () => {
    assert.deepEqual(await add(YI), [{ ok: true, file: FILE }])
    assert.deepEqual(await read(), {
      $schema: '../../schemas/letter.schema.json',
      schemaVersion: (await read()).schemaVersion,
      letter: 'ї',
      variants: [YI]
    })
  })

  it('puts a new variant after the others', async () => {
    await add(YI)
    await add(I)
    assert.deepEqual((await read()).variants, [YI, I])
  })

  it('takes another Ukrainian letter as a variant', async () => {
    const asI = { id: 'as-i', sameAs: 'і' }
    await add(asI)
    assert.deepEqual((await read()).variants, [asI])
  })

  it('refuses a repeated id or replacement, a hidden one too', async () => {
    await add({ ...YI, hidden: true })
    await assertRefused({ ...I, id: 'yi' }, /two variants have the id "yi"/)
    await assertRefused({ ...YI, id: 'other' }, /"other" proposes the same as "yi"/)
    assert.equal((await read()).variants.length, 1)
  })

  it('refuses a wrong variant and writes nothing', async () => {
    await assertRefused({ id: 'yi', lower: 'yi' }, /Invalid їЇ\.json/)
    await assertRefused({ id: 'self', sameAs: 'ї' }, /wrong sameAs/)
    await assertRefused(null, /Invalid їЇ\.json/)
    await assertRefused(undefined, /Invalid їЇ\.json/)
    await assert.rejects(fs.access(path.join(rootDir, FILE)))
  })

  it('refuses a letter that is not in the alphabet, a Latin lookalike too', async () => {
    const batch = ['i', 'Ї', undefined].map((letter) => ({ command: 'variant:add', letter, variant: YI }))
    for (const result of await runBatch(rootDir, batch, commands)) {
      assert.match(result.ok ? 'accepted' : result.error, /Not a lowercase letter/)
    }
  })
})
