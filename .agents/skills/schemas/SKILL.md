---
name: schemas
description: Use when changing abetka's JSON Schemas, the shape of abetka.json, scripts/build.ts, or the generated types.
---

- `schemas/letter.schema.json` shapes the source files; `schemas/abetka.schema.json` shapes the
  public output. Both are JSON Schema draft 2020-12.
- **Both pin `schemaVersion` as a const**, and the output schema pins `conversion`
  (`uk-cyrl` → `uk-movalution-latn`). `scripts/build.ts` reads these consts from the schema, so a
  version bump is a schema edit only.
- After any schema change run `pnpm types:generate` before `pnpm build`: `build.ts` imports the
  generated types from `types/generated/` (git-ignored, never edited by hand).
- **`abetka.json` is generated and committed — never edit it by hand.** Pass a release version as
  `pnpm build -- 1.0.0`; without it the version is `draft`.
- **`abetka.json` is a public contract.** the Movalution server serves it as is (`GET /abetka`)
  and outside tools are meant to consume it. A change to its shape needs a `schemaVersion` bump and
  the user's agreement.
