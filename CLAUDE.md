# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this project is

`abetka` is the foundation repository of **Movalution**, an open-source, community-driven project exploring a Latin-based writing system for Ukrainian. It is primarily a **data repository**: per-letter JSON source files are validated against JSON Schemas and compiled into a single public alphabet file, `abetka.json`, intended for consumption by websites, converters, browser extensions, and other tools.

Read `MANIFESTO.md` before making non-trivial decisions — it defines the project's philosophy, the role AI agents should play (assist and validate, never decide; the community decides), the tone (human, not bureaucratic), and rules for accepting letter variants (no emoji, random symbols, numbers, or Cyrillic in proposed Latin variants).

## Commands

Uses **pnpm** (declared in `devEngines`; auto-downloaded on mismatch).

```sh
pnpm install
pnpm build                 # validate all letter files and regenerate abetka.json (version defaults to "draft")
pnpm build -- 1.0.0        # build with an explicit semver abetkaVersion
pnpm types:generate        # regenerate types/generated/*.ts from the JSON Schemas
```

There are no tests or linters configured. Validation happens inside `pnpm build` via Ajv.

## Architecture / data flow

```
schemas/letter.schema.json ──json2ts──▶ types/generated/letter.ts
schemas/abetka.schema.json ──json2ts──▶ types/generated/abetka.ts
                                              │
data/letters/*.json ──▶ scripts/build.ts ─────┴──▶ abetka.json (committed)
```

1. **`data/letters/`** — one JSON file per Cyrillic letter, named `<lower><Upper>.json` (e.g. `аА.json`, `їЇ.json`). Each file gives the source letter (lower/upper, with explicit `U+XXXX` codePoints), one or more Latin `variants`, and a `defaultVariantId` selecting the currently-winning variant.
2. **`schemas/`** — JSON Schema (draft 2020-12) definitions for letter source files and the generated output. Both schemas pin `schemaVersion: "0.0.1"` as a const; the abetka schema also pins `conversion` to `uk-cyrl → uk-movalution-latn`.
3. **`scripts/build.ts`** — reads all letter files (sorted), validates each against the letter schema with Ajv, resolves each letter's default variant, builds the `alphabet` array and the flat char-to-string `map`, rejects duplicate source letters, validates the result against the abetka schema, and writes `abetka.json` at the repo root.
4. **`types/generated/`** — TypeScript types generated from the schemas; do not edit by hand. Regenerate with `pnpm types:generate` after any schema change, since `build.ts` imports these types.
5. **`abetka.json`** — the generated public artifact, committed to the repo. Never edit it directly; change the letter files or schemas and rebuild.

## Conventions and constraints

- Adding a letter = adding one file to `data/letters/` matching `letter.schema.json`, then running `pnpm build`. Every character value must carry its exact Unicode codePoints; source values are exactly 1 char, target values 1–8 chars.
- Variant ids are kebab-case (`^[a-z0-9][a-z0-9-]*$`), e.g. `yi`, `latin-i-diaeresis`.
- The build fails on duplicate source letters and on a `defaultVariantId` that doesn't match any variant — mapping conflicts (e.g. the contested `Ґ`/`Г` → `G` question) are meant to be surfaced, not silently resolved.
- Git history is treated as the project's decision memory: changes to letters, variants, and defaults should leave a clear, explainable trace.
- ESM throughout (`"type": "module"`); scripts run via `tsx`.
