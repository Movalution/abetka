import { existsSync } from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'
import type { CasePair, LetterFile } from '../type.ts'
import letterSchema from '../../../schemas/letter.schema.json' with { type: 'json' }
import ukCyrl from '../../../data/uk-cyrl.json' with { type: 'json' }
import { checkLetter } from './check.ts'

const LETTERS_DIR = letterSchema['x-path']

const fileNameOf = ({ lower, upper }: CasePair) => `${lower}${upper}.json`

/** Repo-relative path of a letter's file. */
const letterFile = (letter: CasePair) => path.join(LETTERS_DIR, fileNameOf(letter))

export const findLetter = (lower: unknown): CasePair => {
  const letter = ukCyrl.find((candidate) => candidate.lower === lower)
  if (!letter) throw new Error(`Not a lowercase letter of data/uk-cyrl.json: ${JSON.stringify(lower)}`)
  return letter
}

export const emptyLetter = ({ lower }: CasePair): LetterFile => ({
  $schema: path.relative(LETTERS_DIR, 'schemas/letter.schema.json'),
  schemaVersion: letterSchema.properties.schemaVersion.const as LetterFile['schemaVersion'],
  letter: lower,
  variants: []
})

export const readLetter = async (rootDir: string, letter: CasePair) => {
  const file = path.join(rootDir, letterFile(letter))
  if (!existsSync(file)) return undefined
  return checkLetter(JSON.parse(await fs.readFile(file, 'utf8')), letter, fileNameOf(letter))
}

export const writeLetter = async (rootDir: string, letter: CasePair, content: LetterFile) => {
  checkLetter(content, letter, fileNameOf(letter))
  const file = letterFile(letter)
  await fs.mkdir(path.join(rootDir, LETTERS_DIR), { recursive: true })
  await fs.writeFile(path.join(rootDir, file), `${JSON.stringify(content, null, 2)}\n`)
  return file
}

/** `readLetter` looks files up by name, so a misnamed one would be skipped silently. */
export const checkFileNames = async (rootDir: string) => {
  const expected = new Set(ukCyrl.map(fileNameOf))
  const names = (await fs.readdir(path.join(rootDir, LETTERS_DIR))).filter((name) => name.endsWith('.json'))
  const wrong = names.filter((name) => !expected.has(name))
  if (wrong.length > 0) throw new Error(`Not named after a letter of data/uk-cyrl.json: ${wrong.join(', ')}`)
}
