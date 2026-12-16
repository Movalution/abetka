---
name: letters
description: Use when adding a letter to the alphabet, adding or reviewing a proposed Latin variant, changing which variant wins, hiding or showing a letter, or explaining why a letter maps to what it does — anything in abetka's data/letters.
---

One file per Cyrillic letter in `data/letters/`, named `<lower><Upper>.json`
(`аА.json`), shaped by `schemas/letter.schema.json`. A letter with competing variants:
`data/letters/їЇ.json`. After any change run `pnpm build` and commit the
regenerated `abetka.json` with it (schemas skill).

## Rules

- Every character value carries its exact Unicode `codePoints` (`U+XXXX`). Source values are
  exactly 1 character; target values 1–8.
- Variant ids are kebab-case (`^[a-z0-9][a-z0-9-]*$`), named after the spelling or the character
  (`yi`, `latin-i-diaeresis`).
- `defaultVariantId` picks the variant that goes into `abetka.json`; `defaultVisible: false` leaves
  the letter out entirely. Both are community decisions (`AGENTS.md`).
- **A proposed variant is rejected** if it contains emoji, digits, Cyrillic, random symbols or spam
  (manifesto, *User-proposed variants*). Explain a rejection plainly.

## What the build checks — and what it doesn't

`scripts/build.ts` fails on schema errors, on a `defaultVariantId` with no matching variant, and on
two visible letters with the same **source** character. It does **not** check:

- that `codePoints` match `value` — verify them yourself;
- that two visible letters map to the same **target** (`Г` and `Ґ` both to `G`). The manifesto
  requires such conflicts to be surfaced, not silently resolved: point them out to the user.
