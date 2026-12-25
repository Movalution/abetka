import fs from 'node:fs/promises'
import type { Abetka, Alphabet } from '../type.ts'
import abetkaSchema from '../../../schemas/abetka.schema.json' with { type: 'json' }
import { validator } from '../../lib/validator.ts'

const ABETKA_FILE = new URL('../../../abetka.json', import.meta.url)

const validateAbetka = validator<Abetka>(abetkaSchema)

export const writeAbetka = async (alphabet: Alphabet, version: string) => {
  const { $schema, schemaVersion, conversion } = abetkaSchema.properties

  const abetka = validateAbetka(
    {
      $schema: $schema.const,
      schemaVersion: schemaVersion.const,
      abetkaVersion: version,
      conversion: {
        from: conversion.properties.from.const,
        to: conversion.properties.to.const
      },
      alphabet,
      map: toMap(alphabet)
    },
    'abetka.json'
  )

  await fs.writeFile(ABETKA_FILE, `${JSON.stringify(abetka, null, 2)}\n`)
}

const toMap = (alphabet: Alphabet) =>
  Object.fromEntries(
    alphabet.flatMap(({ source, target }) => [
      [source.lower, target.lower],
      [source.upper, target.upper]
    ])
  )
