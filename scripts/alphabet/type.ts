import type { CasePair, LetterMapping, MovalutionAbetka } from '../../types/generated/abetka.schema.js'
import type { Variant } from '../../types/generated/letter.schema.js'

export type { CasePair, Variant }

/** Keyed by the lowercase letter. */
export type ChosenVariants = Map<string, Variant>

export type Alphabet = LetterMapping[]

export type Abetka = MovalutionAbetka
