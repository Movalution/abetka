import type { CasePair, LetterFile, Variant } from '../type.ts'
import letterSchema from '../../../schemas/letter.schema.json' with { type: 'json' }
import ukCyrl from '../../../data/uk-cyrl.json' with { type: 'json' }
import { validator } from '../../lib/validator.ts'

const validateLetter = validator<LetterFile>(letterSchema)

export const checkLetter = (value: unknown, { lower }: CasePair, fileName: string) => {
  const file = validateLetter(value, fileName)

  if (file.letter !== lower) {
    throw new Error(`${fileName}: its letter is "${file.letter}", expected "${lower}"`)
  }
  file.variants.forEach((variant, index) => {
    checkSameAs(variant, lower, fileName)
    checkRepeats(variant, file.variants.slice(0, index), fileName)
  })
  return file
}

const checkSameAs = ({ id, sameAs }: Variant, lower: string, fileName: string) => {
  if (sameAs === undefined) return
  const exists = ukCyrl.some((letter) => letter.lower === sameAs)
  if (!exists || sameAs === lower) throw new Error(`${fileName}: "${id}" has a wrong sameAs "${sameAs}"`)
}

const checkRepeats = (variant: Variant, earlier: Variant[], fileName: string) => {
  if (earlier.some(({ id }) => id === variant.id)) {
    throw new Error(`${fileName}: two variants have the id "${variant.id}"`)
  }
  const same = earlier.find(
    ({ lower, upper, sameAs }) => lower === variant.lower && upper === variant.upper && sameAs === variant.sameAs
  )
  if (same) throw new Error(`${fileName}: "${variant.id}" proposes the same as "${same.id}"`)
}
