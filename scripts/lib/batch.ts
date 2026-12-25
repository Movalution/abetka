import type { BatchItem, BatchResult, Commands } from './type.ts'

/** Runs every item in order under `rootDir`; one failing never stops the rest. Results match the batch by index. */
export const runBatch = async (rootDir: string, batch: unknown, commands: Commands): Promise<BatchResult[]> => {
  if (!Array.isArray(batch)) throw new Error('A batch is a JSON array')

  const results: BatchResult[] = []
  for (const item of batch) {
    try {
      results.push({ ok: true, file: await runItem(rootDir, item, commands) })
    } catch (error) {
      results.push({ ok: false, error: error instanceof Error ? error.message : String(error) })
    }
  }
  return results
}

export const readBatch = async (usage: string): Promise<unknown> => {
  let input = ''
  for await (const chunk of process.stdin) input += chunk
  if (!input.trim()) throw new Error(`Usage: ${usage}`)
  return JSON.parse(input)
}

const runItem = async (rootDir: string, item: unknown, commands: Commands) => {
  if (!isItem(item)) throw new Error('Not a { command, … } item')
  if (!Object.hasOwn(commands, item.command)) throw new Error(`Unknown command: ${item.command}`)
  return commands[item.command](rootDir, item)
}

const isItem = (value: unknown): value is BatchItem =>
  typeof value === 'object' && value !== null && typeof (value as BatchItem).command === 'string'
