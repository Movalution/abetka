import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Ajv2020, type ValidateFunction } from 'ajv/dist/2020.js'
import type { MovalutionAbetka } from '../types/generated/abetka.js'
import type { MovalutionLetterSource } from '../types/generated/letter.js'
import abetkaSchema from '../schemas/abetka.schema.json' with { type: 'json' }
import letterSchema from '../schemas/letter.schema.json' with { type: 'json' }

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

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

const main = async () => {
  const ajv = new Ajv2020({
    allErrors: true
  }).addKeyword('x-path')

  const validateLetter: ValidateFunction<MovalutionLetterSource> = ajv.compile<MovalutionLetterSource>(letterSchema)
  const validateAbetka: ValidateFunction<MovalutionAbetka> = ajv.compile<MovalutionAbetka>(abetkaSchema)

  const lettersDir = path.join(rootDir, 'data/letters')
  const fileNames = await fs.readdir(lettersDir)

  console.log(`Found `, fileNames)

  const letterFiles = fileNames
    .filter((fileName: string) => fileName.endsWith('.json'))
    .sort()

  const allLetters: MovalutionLetterSource[] = []

  for (const fileName of letterFiles) {
    const filePath = path.join(lettersDir, fileName)
    const letter = await readJson<unknown>(filePath)

    assertValid(validateLetter, letter, `Invalid letter file: ${filePath}`)

    allLetters.push(letter)
  }

  const letters = allLetters.filter((letter) => letter.defaultVisible)

  const map: Record<string, string> = {}

  for (const letter of letters) {
    const selectedVariant = letter.variants.find((variant) => {
      return variant.id === letter.defaultVariantId
    })

    if (!selectedVariant) {
      throw new Error(`Default variant not found: ${letter.defaultVariantId}`)
    }

    const sourceLower = letter.source.lower.value
    const sourceUpper = letter.source.upper.value

    const targetLower = selectedVariant.target.lower.value
    const targetUpper = selectedVariant.target.upper.value

    for (const sourceLetter of [sourceLower, sourceUpper]) {
      if (sourceLetter in map) {
        throw new Error(`Duplicate source letter: ${sourceLetter}`)
      }
    }

    map[sourceLower] = targetLower
    map[sourceUpper] = targetUpper
  }

  const abetka = {
    $schema: abetkaSchema.properties.$schema.const,
    schemaVersion: abetkaSchema.properties.schemaVersion.const,
    abetkaVersion: process.argv[2] ?? 'draft',
    conversion: {
      from: abetkaSchema.properties.conversion.properties.from.const,
      to: abetkaSchema.properties.conversion.properties.to.const
    },
    alphabet: letters.map((letter) => {
      const selectedVariant = letter.variants.find((variant) => {
        return variant.id === letter.defaultVariantId
      })

      if (!selectedVariant) {
        throw new Error(`Default variant not found: ${letter.defaultVariantId}`)
      }

      return {
        source: {
          lower: letter.source.lower.value,
          upper: letter.source.upper.value
        },
        target: {
          lower: selectedVariant.target.lower.value,
          upper: selectedVariant.target.upper.value
        }
      }
    }),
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
