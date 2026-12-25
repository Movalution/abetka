import { existsSync } from 'node:fs'
import fs from 'node:fs/promises'
import type { CasePair, LetterFile } from '../type.ts'
import letterSchema from '../../../schemas/letter.schema.json' with { type: 'json' }
import ukCyrl from '../../../data/uk-cyrl.json' with { type: 'json' }
import { validator } from './validator.ts'

const LETTERS_DIR = new URL('../../../data/letters/', import.meta.url)

const validateLetter = validator<LetterFile>(letterSchema)

const fileNameOf = ({ lower, upper }: CasePair) => `${lower}${upper}.json`

/** `readLetter` looks files up by name, so a misnamed one would be skipped silently. */
export const checkFileNames = async () => {
  const expected = new Set(ukCyrl.map(fileNameOf))
  const names = (await fs.readdir(LETTERS_DIR)).filter((name) => name.endsWith('.json'))
  const wrong = names.filter((name) => !expected.has(name))
  if (wrong.length > 0) throw new Error(`Not named after a letter of data/uk-cyrl.json: ${wrong.join(', ')}`)
}

export const readLetter = async (letter: CasePair) => {
  const fileName = fileNameOf(letter)
  const url = new URL(fileName, LETTERS_DIR)
  if (!existsSync(url)) return undefined

  const file = validateLetter(JSON.parse(await fs.readFile(url, 'utf8')), fileName)
  checkContent(file, letter, fileName)
  return file
}

const checkContent = (file: LetterFile, { lower }: CasePair, fileName: string) => {
  if (file.letter !== lower) {
    throw new Error(`${fileName}: its letter is "${file.letter}", expected "${lower}"`)
  }

  const ids = new Set(file.variants.map(({ id }) => id))
  if (ids.size !== file.variants.length) throw new Error(`${fileName}: two variants share an id`)

  for (const { id, sameAs } of file.variants) {
    if (sameAs === undefined) continue
    const exists = ukCyrl.some((letter) => letter.lower === sameAs)
    if (!exists || sameAs === lower) throw new Error(`${fileName}: "${id}" has a wrong sameAs "${sameAs}"`)
  }
}
