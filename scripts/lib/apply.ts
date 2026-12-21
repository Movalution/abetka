import { createAccount, updateAccountName } from './accounts.ts'

/** One change; other fields are ignored. */
export interface ApplyItem {
  command: string
  args: string[]
}

export type ApplyResult = { ok: true; file: string } | { ok: false; error: string }

const commands: Record<string, (rootDir: string, args: string[]) => Promise<string>> = {
  'account:create': (rootDir, [accountId, name, emailMask]) => createAccount(rootDir, accountId, name, emailMask),
  'account:name': (rootDir, [accountId, name, emailMask]) => updateAccountName(rootDir, accountId, name, emailMask)
}

const ARG_COUNT: Record<string, number> = { 'account:create': 3, 'account:name': 3 }

const isItem = (value: unknown): value is ApplyItem =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as ApplyItem).command === 'string' &&
  Array.isArray((value as ApplyItem).args) &&
  (value as ApplyItem).args.every((arg) => typeof arg === 'string')

/** Runs every item in order under `rootDir`; one failing never stops the rest. Results match the batch by index. */
export const apply = async (rootDir: string, batch: unknown): Promise<ApplyResult[]> => {
  if (!Array.isArray(batch)) throw new Error('A batch is a JSON array')
  const results: ApplyResult[] = []
  for (const item of batch) {
    if (!isItem(item)) {
      results.push({ ok: false, error: 'Not a { command, args } item' })
      continue
    }
    const run = commands[item.command]
    if (!run) {
      results.push({ ok: false, error: `Unknown command: ${item.command}` })
      continue
    }
    if (item.args.length !== ARG_COUNT[item.command]) {
      results.push({ ok: false, error: `${item.command} takes ${ARG_COUNT[item.command]} arguments` })
      continue
    }
    try {
      results.push({ ok: true, file: await run(rootDir, item.args) })
    } catch (error) {
      results.push({ ok: false, error: error instanceof Error ? error.message : String(error) })
    }
  }
  return results
}
