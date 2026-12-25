import type { Variant } from '../type.ts'
import { emptyLetter, findLetter, readLetter, writeLetter } from './file.ts'

/** The variant goes last: the build takes the first one, so a new proposal changes nothing by itself. */
export const addVariant = async (rootDir: string, lower: unknown, variant: unknown) => {
  const letter = findLetter(lower)
  const file = (await readLetter(rootDir, letter)) ?? emptyLetter(letter)
  return writeLetter(rootDir, letter, { ...file, variants: [...file.variants, variant as Variant] })
}
