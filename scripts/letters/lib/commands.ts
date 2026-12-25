import type { Commands } from '../../lib/type.ts'
import { addVariant } from './add-variant.ts'

export const commands: Commands = {
  'variant:add': (rootDir, { letter, variant }) => addVariant(rootDir, letter, variant)
}
