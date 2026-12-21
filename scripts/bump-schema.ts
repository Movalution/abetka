import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const schemaFiles = ['schemas/abetka.schema.json', 'schemas/letter.schema.json']
const SCHEMA_CONST = /("schemaVersion":\s*\{[^}]*?"const":\s*")(\d+\.\d+\.\d+)(")/
const DATA_VERSION = /("schemaVersion":\s*")(\d+\.\d+\.\d+)(")/

const listLetters = async () =>
  (await fs.readdir(path.join(rootDir, 'data/letters')))
    .filter((name) => name.endsWith('.json'))
    .map((name) => path.join('data/letters', name))

const readVersion = (content: string, pattern: RegExp, file: string) => {
  const version = content.match(pattern)?.[2]
  if (!version) throw new Error(`${file}: no schemaVersion`)
  return version
}

const files = [
  ...schemaFiles.map((file) => ({ file, pattern: SCHEMA_CONST })),
  ...(await listLetters()).map((file) => ({ file, pattern: DATA_VERSION }))
]
const contents = await Promise.all(files.map(({ file }) => fs.readFile(path.join(rootDir, file), 'utf8')))

const current = readVersion(contents[0], SCHEMA_CONST, schemaFiles[0])
files.forEach(({ file, pattern }, i) => {
  const version = readVersion(contents[i], pattern, file)
  if (version !== current) {
    throw new Error(`${file}: schemaVersion ${version}, expected ${current} — finish with pnpm schema:lint --fix`)
  }
})

const next = `${Number(current.split('.')[0]) + 1}.0.0`
await Promise.all(
  schemaFiles.map((file, i) => fs.writeFile(path.join(rootDir, file), contents[i].replace(SCHEMA_CONST, `$1${next}$3`)))
)
console.log(`schemaVersion ${current} → ${next} in the schemas`)
