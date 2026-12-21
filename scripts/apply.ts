import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { apply } from './lib/apply.ts'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

let input = ''
for await (const chunk of process.stdin) input += chunk
if (!input.trim()) throw new Error('Usage: pnpm -s apply < batch.json')
console.log(JSON.stringify(await apply(rootDir, JSON.parse(input))))
