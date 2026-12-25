import fs from 'node:fs/promises'
import path from 'node:path'
import { Ajv2020 } from 'ajv/dist/2020.js'
import type { MovalutionAccount } from '../../types/generated/account.schema.js'
import accountSchema from '../../schemas/account.schema.json' with { type: 'json' }

const ACCOUNT_ID = /^[0-9a-f]{64}$/

const validate = new Ajv2020({ allErrors: true }).addKeyword('x-path').compile(accountSchema)

/** Repo-relative path of an account's file. */
export const accountFile = (accountId: string) => {
  if (!ACCOUNT_ID.test(accountId)) throw new Error(`Not an account id: ${accountId}`)
  return path.join(accountSchema['x-path'], accountId[0], accountId[1], `${accountId.slice(2)}.json`)
}

/** Writes a new account file under `rootDir`; when it exists, only its name and mask change. Returns its repo-relative path. */
export const createAccount = async (rootDir: string, accountId: string, name: string, emailMask: string) => {
  const file = accountFile(accountId)
  const account: MovalutionAccount = {
    $schema: path.relative(path.dirname(file), 'schemas/account.schema.json'),
    schemaVersion: accountSchema.properties.schemaVersion.const as MovalutionAccount['schemaVersion'],
    name: name.trim(),
    emailMask: emailMask.trim()
  }
  if (!validate(account)) throw new Error(`Invalid account\n${JSON.stringify(validate.errors, null, 2)}`)

  await fs.mkdir(path.join(rootDir, path.dirname(file)), { recursive: true })
  try {
    await fs.writeFile(path.join(rootDir, file), JSON.stringify(account, null, 2) + '\n', { flag: 'wx' })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return updateAccountName(rootDir, accountId, name, emailMask)
    throw error
  }
  return file
}

/** Sets the name of an existing account and stores the current mask; keeps everything else. Returns its repo-relative path. */
export const updateAccountName = async (rootDir: string, accountId: string, name: string, emailMask: string) => {
  const file = accountFile(accountId)
  const text = await fs.readFile(path.join(rootDir, file), 'utf8').catch((error) => {
    if (error.code === 'ENOENT') throw new Error(`Account not found: ${file}`)
    throw error
  })
  const account: MovalutionAccount = { ...JSON.parse(text), name: name.trim(), emailMask: emailMask.trim() }
  if (!validate(account)) throw new Error(`Invalid account\n${JSON.stringify(validate.errors, null, 2)}`)

  await fs.writeFile(path.join(rootDir, file), JSON.stringify(account, null, 2) + '\n')
  return file
}
