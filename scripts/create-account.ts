import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createAccount } from './lib/accounts.ts'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const [accountId, name, emailMask] = process.argv.slice(2)
if (!accountId || !name || !emailMask) throw new Error('Usage: pnpm account:create <accountId> <name> <emailMask>')

console.log(`created ${await createAccount(rootDir, accountId, name, emailMask)}`)
