import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Ajv2020, type ErrorObject } from 'ajv/dist/2020.js'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const fix = process.argv.includes('--fix')

/** Each schema names, in `x-path`, the file or directory (searched recursively) of JSON built on it. */
const PATH_KEYWORD = 'x-path'

const strict = new Ajv2020({ allErrors: true }).addKeyword(PATH_KEYWORD)
const fixer = new Ajv2020({ allErrors: true, removeAdditional: true, useDefaults: true }).addKeyword(PATH_KEYWORD)

const describe = (error: ErrorObject) => {
  const extra = 'additionalProperty' in error.params ? ` (${error.params.additionalProperty})` : ''
  return `${error.instancePath || '/'} ${error.message}${extra}`
}

const indentOf = (content: string) => content.match(/^\{\r?\n([ \t]+)/)?.[1] ?? '  '

const listJson = async (target: string): Promise<string[]> => {
  const stat = await fs.stat(path.join(rootDir, target))
  if (!stat.isDirectory()) return [target]
  const entries = await fs.readdir(path.join(rootDir, target), { withFileTypes: true })
  const nested = await Promise.all(
    entries.map((entry) => {
      const child = path.join(target, entry.name)
      if (entry.isDirectory()) return listJson(child)
      return entry.name.endsWith('.json') ? [child] : []
    })
  )
  return nested.flat().sort()
}

const readSchemas = async () => {
  const names = (await fs.readdir(path.join(rootDir, 'schemas'))).filter((name) => name.endsWith('.json')).sort()
  return Promise.all(
    names.map(async (name) => {
      const file = path.join('schemas', name)
      const schema = JSON.parse(await fs.readFile(path.join(rootDir, file), 'utf8'))
      const target = schema[PATH_KEYWORD]
      if (typeof target !== 'string') throw new Error(`${file}: no "${PATH_KEYWORD}"`)
      return { file, schema, target }
    })
  )
}

let broken = 0
let fixable = 0

for (const { file: schemaFile, schema, target } of await readSchemas()) {
  const check = strict.compile(schema)
  const repair = fixer.compile(schema)
  const version = schema.properties?.schemaVersion?.const
  const files = await listJson(target).catch(() => {
    throw new Error(`${schemaFile}: "${PATH_KEYWORD}" ${target} does not exist`)
  })

  for (const file of files) {
    const content = await fs.readFile(path.join(rootDir, file), 'utf8')
    const data = JSON.parse(content)
    if (check(data)) continue

    const repaired = structuredClone(data)
    if (version !== undefined) repaired.schemaVersion = version
    const left = repair(repaired) ? [] : (repair.errors ?? [])

    if (fix) {
      const next = JSON.stringify(repaired, null, indentOf(content)) + '\n'
      if (next !== content) await fs.writeFile(path.join(rootDir, file), next)
      if (left.length === 0) {
        console.log(`fixed  ${file}`)
        continue
      }
    }

    if (left.length === 0) fixable++
    else broken++
    console.log(`${left.length === 0 ? 'fixable' : 'error'}  ${file}  (${schemaFile})`)
    for (const error of fix ? left : (check.errors ?? [])) console.log(`  ${describe(error)}`)
  }
}

if (fixable > 0) console.log(`\n${fixable} file(s) can be fixed: pnpm schema:lint --fix`)
if (broken > 0) console.log(`\n${broken} file(s) need a hand edit or a schema default`)
if (broken + fixable > 0) process.exit(1)
