---
name: schemas
description: Use when changing abetka's JSON Schemas, the shape of abetka.json, scripts/alphabet/build.ts, or the generated types.
---

- `schemas/letter.schema.json` shapes the source files; `schemas/abetka.schema.json` shapes the
  public output; `schemas/account.schema.json` shapes the account files. All are JSON Schema
  draft 2020-12.
- **Every schema pins `schemaVersion` as a const.** The alphabet's two (`abetka`, `letter`) share one
  version, the tag's major; `account.schema.json` has its own, since accounts never tag.
- **The output schema pins `conversion`** (`uk-cyrl` → `uk-movalution-latn`). `scripts/alphabet/build.ts`
  reads these consts from the schema. Every data file carries its schema's `schemaVersion`.
- **A schema change is edited by hand, then `pnpm schema:bump`** (`scripts/schema/bump.ts`): it
  moves the two alphabet schemas to the next major (`X.0.0`), regenerates the types and lints the data. It
  refuses while any data file is still on an older version (finish the last bump first).
- **Every schema in `schemas/` names its data in `x-path`:** a file or a directory (all `*.json`
  in it, nested too), from the repo root. A new schema needs it, or the lint fails. Ajv knows the
  keyword only where it is registered (`addKeyword('x-path')` in `scripts/alphabet/build.ts` and
  `scripts/data/check.ts`).
- **`pnpm data:check`** (`scripts/data/check.ts`) checks every schema's data against it;
  `pnpm data:fix` (also `pnpm schema:bump --fix`) sets `schemaVersion`, drops properties the schema no
  longer has and fills new ones from their `default`. A new required property without a
  `default` can't be fixed: give it one or edit the files. Code reading a removed property
  (`scripts/alphabet/build.ts`) still has to change by hand.
- After any schema change run `pnpm schema:types` before `pnpm alphabet:build`: `build.ts` imports the
  generated types from `types/generated/` (git-ignored, never edited by hand).
- **`abetka.json` is generated and committed — never edit it by hand.** Pass a release version as
  `pnpm alphabet:build 1.0.0`; without it the version is `draft`.
- **`abetka.json` is a public contract.** outside tools are meant to consume it. A change to its shape needs a `schemaVersion` bump and
  the user's agreement.
