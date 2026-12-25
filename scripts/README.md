# Scripts

A command is named `what:action`, and its code is in the folder of the same name. The files right in
that folder are the ones that run, except `type.ts`, which holds their types; `lib/` holds the code
they use.

| Command | What it does | Who runs it |
| --- | --- | --- |
| `pnpm alphabet:build` | builds `abetka.json` from the letters and their variants | a person; CI, to see that `abetka.json` is up to date; later a scheduled job |
| `pnpm -s accounts:apply < batch.json` | writes a batch of changes to the account files and prints a result per item | an application |
| `pnpm data:check` | checks the files in `data/` and `abetka.json` against the schemas | a person; CI |
| `pnpm data:fix` | the same, and repairs what it can | a person |
| `pnpm schema:types` | generates the TypeScript types from the schemas | a person, after changing a schema; CI |
| `pnpm schema:bump` | moves the alphabet's schemas to the next major version | a person, after changing a schema |
| `pnpm code:lint` | looks for mistakes in the code | a person; CI |
| `pnpm code:format` | formats the code and the schemas; `--check` only reports | a person; CI with `--check` |
| `pnpm test` | runs the tests in `tests/` | a person; CI |
