import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Ajv2020, type ValidateFunction } from 'ajv/dist/2020.js'
import type { MovalutionAbetka } from '../../types/generated/abetka.schema.js'
import type { MovalutionLetterSource, Variant } from '../../types/generated/letter.schema.js'
import abetkaSchema from '../../schemas/abetka.schema.json' with { type: 'json' }
import letterSchema from '../../schemas/letter.schema.json' with { type: 'json' }
import ukCyrl from '../../data/uk-cyrl.json' with { type: 'json' }
import { buildAlphabet } from './mapping.ts'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const readJson = async <T>(filePath: string) => {
  const content = await fs.readFile(filePath, 'utf8')
  return JSON.parse(content) as T
}

const assertValid: <T>(validate: ValidateFunction<T>, value: unknown, label: string) => asserts value is T = (
  validate,
  value,
  label
) => {
  if (!validate(value)) {
    throw new Error(`${label}\n${JSON.stringify(validate.errors, null, 2)}`)
  }
}

/** Votes will pick the winner. They are not counted yet, so no letter is replaced. */
const pickWinner = (_variants: Variant[]): Variant | undefined => undefined

const main = async () => {
  const ajv = new Ajv2020({
    allErrors: true
  }).addKeyword('x-path')

  const validateLetter: ValidateFunction<MovalutionLetterSource> = ajv.compile<MovalutionLetterSource>(letterSchema)
  const validateAbetka: ValidateFunction<MovalutionAbetka> = ajv.compile<MovalutionAbetka>(abetkaSchema)

  const lettersDir = path.join(rootDir, 'data/letters')
  const fileNames = (await fs.readdir(lettersDir)).filter((fileName) => fileName.endsWith('.json')).sort()

  const variantsByLetter = new Map<string, Variant[]>()

  for (const fileName of fileNames) {
    const file = await readJson<unknown>(path.join(lettersDir, fileName))

    assertValid(validateLetter, file, `Invalid letter file: ${fileName}`)

    if (!ukCyrl.some(({ lower }) => lower === file.letter)) {
      throw new Error(`${fileName}: "${file.letter}" is not in data/uk-cyrl.json`)
    }
    if (variantsByLetter.has(file.letter)) {
      throw new Error(`${fileName}: another file already describes "${file.letter}"`)
    }
    if (new Set(file.variants.map(({ id }) => id)).size !== file.variants.length) {
      throw new Error(`${fileName}: two variants share an id`)
    }
    for (const { id, sameAs } of file.variants) {
      if (sameAs === undefined) continue
      if (sameAs === file.letter || !ukCyrl.some(({ lower }) => lower === sameAs)) {
        throw new Error(`${fileName}: "${id}" has a wrong sameAs "${sameAs}"`)
      }
    }

    variantsByLetter.set(file.letter, file.variants)
  }

  const winners = new Map<string, Variant>()

  for (const [letter, variants] of variantsByLetter) {
    const winner = pickWinner(variants.filter(({ hidden }) => !hidden))
    if (winner) winners.set(letter, winner)
  }

  const alphabet = buildAlphabet(ukCyrl, winners)
  const map = Object.fromEntries(
    alphabet.flatMap(({ source, target }) => [
      [source.lower, target.lower],
      [source.upper, target.upper]
    ])
  )

  const abetka = {
    $schema: abetkaSchema.properties.$schema.const,
    schemaVersion: abetkaSchema.properties.schemaVersion.const,
    abetkaVersion: process.argv[2] ?? 'draft',
    conversion: {
      from: abetkaSchema.properties.conversion.properties.from.const,
      to: abetkaSchema.properties.conversion.properties.to.const
    },
    alphabet,
    map
  }

  assertValid(validateAbetka, abetka, 'Invalid generated abetka.json')

  const outputPath = path.join(rootDir, 'abetka.json')

  await fs.mkdir(path.dirname(outputPath), { recursive: true })
  await fs.writeFile(outputPath, `${JSON.stringify(abetka, null, 2)}\n`)

}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
