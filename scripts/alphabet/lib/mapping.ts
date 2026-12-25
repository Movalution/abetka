import type { Alphabet, CasePair, ChosenVariants } from '../type.ts'

export const buildAlphabet = (letters: CasePair[], chosen: ChosenVariants): Alphabet => {
  const byLower = new Map(letters.map((letter) => [letter.lower, letter]))

  const resolve = (letter: CasePair, path: string[] = []): CasePair => {
    if (path.includes(letter.lower)) {
      throw new Error(`Letters replace each other in a circle: ${[...path, letter.lower].join(' → ')}`)
    }
    const variant = chosen.get(letter.lower)
    if (!variant) return letter
    if (variant.sameAs === undefined) return { lower: variant.lower!, upper: variant.upper! }

    const other = byLower.get(variant.sameAs)
    if (!other) throw new Error(`"${letter.lower}" is the same as "${variant.sameAs}", which is not in the alphabet`)
    return resolve(other, [...path, letter.lower])
  }

  return letters
    .filter(({ lower }) => chosen.has(lower))
    .map((source) => ({ source, target: resolve(source) }))
}
