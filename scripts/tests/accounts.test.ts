import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'
import { accountFile, createAccount, updateAccountName } from '../accounts/lib/files.ts'

const ID = `ab${'0'.repeat(62)}`

let rootDir: string
beforeEach(async () => {
  rootDir = await fs.mkdtemp(path.join(os.tmpdir(), 'abetka-accounts-'))
})
afterEach(async () => {
  await fs.rm(rootDir, { recursive: true, force: true })
})

const read = async (file: string) => JSON.parse(await fs.readFile(path.join(rootDir, file), 'utf8'))

describe('accountFile', () => {
  it('splits the first two characters of the id into folders', () => {
    assert.equal(accountFile(ID), path.join('data/accounts/a/b', `${'0'.repeat(62)}.json`))
  })

  it('rejects anything but a 64-character hex id', () => {
    for (const id of ['abc', ID.toUpperCase(), `${ID}0`, `zz${'0'.repeat(62)}`, '']) {
      assert.throws(() => accountFile(id), /Not an account id/)
    }
  })
})

describe('createAccount', () => {
  it('writes a schema-valid file with a trimmed name and the mask as given', async () => {
    const file = await createAccount(rootDir, ID, '  Тест Тестович ', ' te***r@e***.com ')
    assert.equal(file, accountFile(ID))
    assert.deepEqual(await read(file), {
      $schema: '../../../../schemas/account.schema.json',
      schemaVersion: '0.0.1',
      name: 'Тест Тестович',
      emailMask: 'te***r@e***.com'
    })
  })

  it('on an existing account changes only the name and the mask', async () => {
    const file = await createAccount(rootDir, ID, 'First', 'fi***t@e***.com')
    const stored = await read(file)
    assert.equal(await createAccount(rootDir, ID, ' Second ', 'se***d@e***.com'), file)
    assert.deepEqual(await read(file), { ...stored, name: 'Second', emailMask: 'se***d@e***.com' })
  })

  it('rejects a name the schema forbids and writes nothing', async () => {
    for (const name of ['   ', 'x'.repeat(51)]) {
      await assert.rejects(createAccount(rootDir, ID, name, 'te***r@e***.com'), /Invalid account/)
    }
    await assert.rejects(fs.access(path.join(rootDir, 'data')))
  })

  it('rejects an empty mask', async () => {
    await assert.rejects(createAccount(rootDir, ID, 'Тест', '  '), /Invalid account/)
  })
})

describe('updateAccountName', () => {
  it('changes the name, stores the current mask and keeps the rest', async () => {
    const file = await createAccount(rootDir, ID, 'Old', 'ol***d@e***.com')
    const stored = await read(file)
    await updateAccountName(rootDir, ID, '  New ', ' ne***w@e***.com ')
    assert.deepEqual(await read(file), { ...stored, name: 'New', emailMask: 'ne***w@e***.com' })
  })

  it('fails when the account does not exist', async () => {
    await assert.rejects(updateAccountName(rootDir, ID, 'New', 'ne***w@e***.com'), /Account not found/)
  })

  it('rejects a name the schema forbids and keeps the file', async () => {
    const file = await createAccount(rootDir, ID, 'Old', 'ol***d@e***.com')
    for (const name of ['   ', 'x'.repeat(51)]) {
      await assert.rejects(updateAccountName(rootDir, ID, name, 'ol***d@e***.com'), /Invalid account/)
    }
    assert.equal((await read(file)).name, 'Old')
  })
})
