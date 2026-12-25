---
name: letters
description: Use when adding or reviewing a proposed Latin variant, removing a letter or replacing it with another one, hiding a variant or bringing it back, or explaining why a letter maps to what it does — anything in abetka's data/letters.
---

A file in `data/letters/` holds the variants people proposed for one letter of
`data/uk-cyrl.json`; it is named `<lower><Upper>.json` (`аА.json`) and shaped by
`schemas/letter.schema.json`. No proposals, no file. A letter with competing variants:
`data/letters/їЇ.json`. After any change run `pnpm alphabet:build` and commit the
regenerated `abetka.json` with it (schemas skill).

## Rules

- Variant ids are kebab-case (`^[a-z0-9][a-z0-9-]*$`), named after the spelling or the character
  (`yi`, `latin-i-diaeresis`).
- **Removing a letter is a variant too:** `sameAs` names the Ukrainian letter to write instead (`ґ` as
  `г`), and the letter then becomes whatever that one becomes (`scripts/alphabet/lib/mapping.ts`). It
  competes with the Latin variants; a removal without a replacement is not possible.
- **Add a variant with `pnpm -s letters:apply`** (`scripts/README.md`): it creates the file when needed and
  refuses a wrong or repeated proposal. A new action is a file in `scripts/letters/lib/` and a line in
  `commands.ts` there.
- **The first variant that is not hidden goes into `abetka.json`.** Add a new proposal at the end of
  the list, so it changes nothing by itself; moving one to the top is a community decision.
- **Never delete a variant or reuse its id:** votes point at it. `hidden: true` takes it out of use,
  with the issue that asked for it in `hiddenIssue`; dropping both brings it back. Hiding is a
  community decision (`AGENTS.md`).
- **A proposed variant is rejected** if it contains emoji, digits, Cyrillic, random symbols or spam
  (manifesto, *User-proposed variants*). Explain a rejection plainly.

## What the build checks — and what it doesn't

`scripts/alphabet/build.ts` fails on schema errors, on a file that is not named after its
letter, on a repeated id or replacement, on a wrong `sameAs` and on letters that replace each other in a
circle. It does **not** check:

- that a variant has no Cyrillic lookalikes (`а` for `a`) — verify it yourself;
- that two letters map to the same **target** (`Г` and `Ґ` both to `G`). The manifesto
  requires such conflicts to be surfaced, not silently resolved: point them out to the user.
