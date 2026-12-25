import type { ChosenVariants } from './type.ts'
import ukCyrl from '../../data/uk-cyrl.json' with { type: 'json' }
import { checkFileNames, readLetter } from '../letters/lib/file.ts'
import { rootDir } from '../lib/root.ts'
import { buildAlphabet } from './lib/mapping.ts'
import { writeAbetka } from './lib/output.ts'

await checkFileNames(rootDir)

const chosen: ChosenVariants = new Map()

for (const letter of ukCyrl) {
  const file = await readLetter(rootDir, letter)
  const variant = file?.variants.find(({ hidden }) => !hidden)
  if (variant) chosen.set(letter.lower, variant)
}

const version = process.argv[2] ?? 'draft'
await writeAbetka(buildAlphabet(ukCyrl, chosen), version)
