import type { BatchItem, Commands } from '../../lib/type.ts'
import { createAccount, updateAccountName } from './files.ts'

export const commands: Commands = {
  'account:create': (rootDir, item) => createAccount(rootDir, ...readArgs(item)),
  'account:name': (rootDir, item) => updateAccountName(rootDir, ...readArgs(item))
}

const readArgs = ({ command, args }: BatchItem) => {
  if (!Array.isArray(args) || !args.every((arg) => typeof arg === 'string')) {
    throw new Error('Not a { command, args } item')
  }
  if (args.length !== 3) throw new Error(`${command} takes 3 arguments`)
  return args as [accountId: string, name: string, emailMask: string]
}
