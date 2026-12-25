import { readBatch, runBatch } from '../lib/batch.ts'
import { rootDir } from '../lib/root.ts'
import { commands } from './lib/commands.ts'

const batch = await readBatch('pnpm -s accounts:apply < batch.json')
console.log(JSON.stringify(await runBatch(rootDir, batch, commands)))
