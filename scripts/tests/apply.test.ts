import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'
import { accountFile } from '../accounts/lib/files.ts'
import { commands } from '../accounts/lib/commands.ts'
import { runBatch } from '../lib/batch.ts'

const A = `ab${'0'.repeat(62)}`
const B = `cd${'0'.repeat(62)}`

const apply = (root: string, batch: unknown) => runBatch(root, batch, commands)

let rootDir: string
beforeEach(async () => {
  rootDir = await fs.mkdtemp(path.join(os.tmpdir(), 'abetka-apply-'))
})
afterEach(async () => {
  await fs.rm(rootDir, { recursive: true, force: true })
})

const read = async (id: string) => JSON.parse(await fs.readFile(path.join(rootDir, accountFile(id)), 'utf8'))

describe('apply', () => {
  it('runs the items in order and reports each', async () => {
    const results = await apply(rootDir, [
      { command: 'account:create', args: [A, 'Old', 'ol***d@e***.com'] },
      { command: 'account:name', args: [A, 'New', 'ne***w@e***.com'] },
      { command: 'account:create', args: [B, 'Bee', 'b***@e***.com'] }
    ])
    assert.deepEqual(results, [
      { ok: true, file: accountFile(A) },
      { ok: true, file: accountFile(A) },
      { ok: true, file: accountFile(B) }
    ])
    assert.equal((await read(A)).name, 'New')
    assert.equal((await read(A)).emailMask, 'ne***w@e***.com')
    assert.equal((await read(B)).name, 'Bee')
  })

  it('ignores fields it does not know', async () => {
    const [result] = await apply(rootDir, [{ note: 'x', command: 'account:create', args: [A, 'X', 'x***@e***.com'] }])
    assert.deepEqual(result, { ok: true, file: accountFile(A) })
  })

  it('keeps going after a failed item', async () => {
    const results = await apply(rootDir, [
      { command: 'account:name', args: [A, 'New', 'ne***w@e***.com'] },
      { command: 'account:create', args: [B, '   ', 'b***@e***.com'] },
      { command: 'account:create', args: [A, 'Aye', 'a***@e***.com'] }
    ])
    assert.match(results[0].ok ? '' : results[0].error, /Account not found/)
    assert.match(results[1].ok ? '' : results[1].error, /Invalid account/)
    assert.deepEqual(results[2], { ok: true, file: accountFile(A) })
  })

  it('rejects unknown commands, wrong arguments and malformed items', async () => {
    const results = await apply(rootDir, [
      { command: 'letter:delete', args: [] },
      { command: 'account:create', args: [A, 'X'] },
      { command: 'account:create', args: [A, 'X', 1] },
      'account:create',
      null
    ])
    assert.deepEqual(results, [
      { ok: false, error: 'Unknown command: letter:delete' },
      { ok: false, error: 'account:create takes 3 arguments' },
      { ok: false, error: 'Not a { command, args } item' },
      { ok: false, error: 'Not a { command, … } item' },
      { ok: false, error: 'Not a { command, … } item' }
    ])
    await assert.rejects(fs.access(path.join(rootDir, 'data')))
  })

  it('refuses anything but an array', async () => {
    await assert.rejects(apply(rootDir, { command: 'account:create' }), /A batch is a JSON array/)
  })
})
