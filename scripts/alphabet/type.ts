import type { CasePair, LetterMapping, MovalutionAbetka } from '../../types/generated/abetka.schema.js'
import type { MovalutionLetterSource, Variant } from '../../types/generated/letter.schema.js'

export type { CasePair, Variant }

export type LetterFile = MovalutionLetterSource

/** Keyed by the lowercase letter. */
export type ChosenVariants = Map<string, Variant>

export type Alphabet = LetterMapping[]

export type Abetka = MovalutionAbetka
