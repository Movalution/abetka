# abetka — Movalution alphabet data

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
pnpm schema:bump           # after a hand-edited schema: next major schemaVersion, types, lint (--fix)
pnpm schema:lint           # check data files against the schemas; --fix repairs what it can
pnpm account:create <accountId> <name> <emailMask>   # new account file
pnpm account:name <accountId> <name> <emailMask>     # change the name, store the current mask
pnpm -s apply < batch.json                           # run a JSON batch of the commands above; prints a result per item
pnpm test                  # unit tests
```

Unit tests: `pnpm test` (`node:test` via `tsx`, files `scripts/**/*.test.ts`). Validation happens via Ajv
inside `pnpm build` and `pnpm schema:lint`.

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

## Releases (decided, not built yet)

This is the part of the flow the user has decided; **everything else is open — ask, never fill the
gaps yourself** (how votes and proposals are stored, the cron's exact time and period, what the
log holds, how votes become a winner: the community decides).

- **The draft is the latest, current data:** `main` while the system is being built, a `draft`
  branch in production. It holds users' votes and proposed variants and the current period's
  statistics (a period is not necessarily a day). Today's letter
  files and schemas are development data and will be rewritten (e.g. variants become optional).
- **The alphabet starts empty of replacements:** the first release has only the Cyrillic letters.
  The rule for converters (to be documented): a letter with no variants is not
  replaced.
- **A scheduled job closes a period:** it counts the votes and builds a new `abetka.json`. It
  commits it with all the maps and a hash of the result; **an identical result makes no new
  release**, so not every period produces one.
- **A new `abetka.json` gets a git tag.** Each tag carries its own `abetka.json`; tagging leaves
  the draft as it is. The tags are the alphabet's versions: apps can offer a version select to
  show how the result changed.
- **Tags version the alphabet only:** major — the schema changed; minor — a letter or variant was
  added or removed (CI may tag it); patch — a change inside files, such as a new winner (the
  scheduled job). Accounts, statistics and other changes never tag.

## Accounts (in development)

Decided, not built yet; the file's structure is open and will change — ask before shaping it.

- **One file per logged-in account** in the draft (its id is 64 lowercase hex characters): the id's first two
  characters are two folders and the rest is the file name, so `qweasd…` is
  `data/accounts/q/w/easd….json`. No folder grows too large; the id is the path without
  slashes. Shape: `schemas/account.schema.json` (a first draft).
- It holds the person's display name, the masked email and, later, their votes by letter. Files are
  written only through the account scripts (`pnpm -s apply`), never by hand.
- **Public on purpose — that is how votes are verifiable.** A person votes, opens their file here
  and sees the vote counted; they recognise it by their email mask. The id reveals nothing
  about the person. Withdrawing a vote is a change in the same file.

## Proposed variants (in development)

Decided, not built yet; ask before filling a gap. What becomes of a proposal is for the community.

- **A letter's file says whether variants may be proposed for it** (a field in
  `letter.schema.json`, not added yet).
- **A proposal is a GitHub issue here,** opened by hand or by a script: add a letter, add a variant, remove a variant, or remove the letter. Labels give the letter
  and the kind; the title and description repeat them. Nothing about who, when or why.
- **A CI agent handles every new issue:** a well-formed one passes, anything else is deleted; a
  duplicate is set aside or otherwise handled. It does an accepted one itself or hands it to
  another agent: a branch and a PR, which **only the repo owner merges**. After the merge an issue
  labelled for a new tag is opened, and the CI agent tags the release (minor).
- **A variant in a letter's file keeps its history:** the issue that added it (if any), the issue
  that removed it, and a status. A removed variant stays in the file with a removed status.
- **One decision per person per letter:** a vote for an existing variant, their own variant, or
  removing the letter where the letter allows it; a new one replaces the old, whatever its kind.
  The account file holds it (with the issue number for a proposal) and never reflects the issue's
  fate (accepted, rejected, deleted); whoever wants it follows the issue.
- Later, not decided: who sets a variant's status and when; whether a new letter's file keeps its
  issue number; how a letter without variants looks in `abetka.json`.

## Conventions and constraints

- **abetka knows nothing about the apps that use it** (a server, a website): never name them in
  code, schemas, skills or docs here. Scripts take plain arguments or JSON and print results.
- Adding a letter = adding one file to `data/letters/` matching `letter.schema.json`, then running `pnpm build`. Every character value must carry its exact Unicode codePoints; source values are exactly 1 char, target values 1–8 chars.
- Variant ids are kebab-case (`^[a-z0-9][a-z0-9-]*$`), e.g. `yi`, `latin-i-diaeresis`.
- The build fails on duplicate source letters and on a `defaultVariantId` that doesn't match any variant — mapping conflicts (e.g. the contested `Ґ`/`Г` → `G` question) are meant to be surfaced, not silently resolved.
- Git history is treated as the project's decision memory: changes to letters, variants, and defaults should leave a clear, explainable trace.
- ESM throughout (`"type": "module"`); scripts run via `tsx` and use top-level `await`, with no
  `main()` wrapper.

## Git

- Never stage files yourself. Ask the user to review and stage, then commit what they staged.
- A commit that changes letters, variants or defaults explains what was decided and why.

## Skills

ALWAYS check the relevant skill(s) before working on a task. Follow the documented conventions; if
the user asks for something inconsistent with them, point it out and ask whether to proceed — and
whether the decision should be recorded in the skills. Keep skills up to date with the code.

Skills live in `.agents/skills/` (read by Codex); `.claude/skills` is a symlink to it for Claude.
Paths in skills start from this repo's root.

## Writing skills

A skill holds what the code cannot tell a reader: rules, invariants, gotchas, decisions not yet
made, and the one-line reason an approach was dropped.

- **Point at the code, don't copy it.** `path` → `symbol`, no snippets or directory trees.
- **No hand-kept inventories.** Give the command that lists things.
- **No history.** State the rule as it stands; git history remembers the rest.
- **One home per fact.** Write a rule once, in the skill that owns it, and link to it elsewhere.
  This file carries only what every session needs.
- **Stay small.** `SKILL.md` indexes its reference files and carries the must-knows.
- **The description triggers the skill.** Lead with when to use it, in the words a task would use.

When a change makes a skill wrong, fix the skill in the same change.

## Comments

**Default to no comment.** Write one only when it carries a fact the code, names, types and file
cannot tell a competent reader. Never say what the code does, why an obvious choice was made, or
how a library behaves; never restate the diff or address a reviewer.

The bar: **something outside this file would have to change for the comment to become wrong** — a
constraint enforced elsewhere (a schema, another service), a library or browser bug worked around,
or a deliberate non-obvious choice someone would otherwise "fix". Use the fewest words that carry
it. Prefer a clearer name, a smaller function or a type over a comment.

Doc comments too: `/** … */` only when the signature leaves something open (a contract the
caller must uphold, a unit, a lifetime), never to paraphrase the name. When unsure, leave it out.

## Debugging

Never state a root cause without evidence. Verify (read the source, reproduce, check logs, the
console and network) first; if you can't verify quickly, ask the user instead of guessing.
