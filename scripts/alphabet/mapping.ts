import type { CasePair, LetterMapping } from '../../types/generated/abetka.schema.js'
import type { Variant } from '../../types/generated/letter.schema.js'

/** `winners` is keyed by the lowercase letter; a letter without a winner is left out of the result. */
export const buildAlphabet = (letters: CasePair[], winners: Map<string, Variant>): LetterMapping[] => {
  const byLower = new Map(letters.map((letter) => [letter.lower, letter]))

  const resolve = (letter: CasePair, path: string[] = []): CasePair => {
    if (path.includes(letter.lower)) {
      throw new Error(`Letters replace each other in a circle: ${[...path, letter.lower].join(' → ')}`)
    }
    const winner = winners.get(letter.lower)
    if (!winner) return letter
    if (winner.sameAs === undefined) return { lower: winner.lower!, upper: winner.upper! }

    const other = byLower.get(winner.sameAs)
    if (!other) throw new Error(`"${letter.lower}" is the same as "${winner.sameAs}", which is not in the alphabet`)
    return resolve(other, [...path, letter.lower])
  }

  return letters
    .filter(({ lower }) => winners.has(lower))
    .map((source) => ({ source, target: resolve(source) }))
}
