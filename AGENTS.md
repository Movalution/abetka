# abetka — Movalution alphabet data

**Start here:**

- **Building a tool that uses the alphabet** (a converter, an extension, a website): read
  `docs/using-the-alphabet.md`. It is all you need; the rest of this file is not for you.
- **Changing this repository:** read on.

## What this project is

`abetka` is the foundation repository of **Movalution**, an open-source, community-driven project exploring a Latin-based writing system for Ukrainian. It is primarily a **data repository**: per-letter JSON source files are validated against JSON Schemas and compiled into a single public alphabet file, `abetka.json`, intended for consumption by websites, converters, browser extensions, and other tools.

Read `MANIFESTO.md` before making non-trivial decisions — it defines the project's philosophy, the role AI agents should play (assist and validate, never decide; the community decides), the tone (human, not bureaucratic), and rules for accepting letter variants (no emoji, random symbols, numbers, or Cyrillic in proposed Latin variants).

## Commands

Uses **pnpm** (declared in `devEngines`; auto-downloaded on mismatch).

```sh
pnpm install
pnpm alphabet:build             # validate the letter files and regenerate abetka.json (version "draft")
pnpm alphabet:build 1.0.0       # the same with an explicit semver abetkaVersion
pnpm data:check                 # check the data files against the schemas
pnpm test                       # unit tests
pnpm code:lint                  # oxlint
pnpm code:format                # oxfmt; run it after every task, CI fails on unformatted files
```

**`scripts/README.md` lists every command, what it does and which process runs it.** A new command is
named `what:action`, lives in `scripts/<what>/` and gets a row there. Only the files that
commands run and `type.ts` lie directly in that folder; the code they import goes into its `lib/`, or
into `scripts/lib/` when several folders share it.
**`type.ts` is the only file that imports from `types/generated/`** and declares every type its folder
shares; the rest import types from it.

Unit tests: `pnpm test` (`node:test` via `tsx`, files `scripts/tests/*.test.ts`). Validation happens via Ajv
inside `pnpm alphabet:build` and `pnpm data:check`. CI (`.github/workflows/ci.yml`) runs all of these on
every push and pull request, and fails when the committed `abetka.json` is not what the build gives.

## Architecture / data flow

```
schemas/letter.schema.json ──json2ts──▶ types/generated/letter.schema.d.ts
schemas/abetka.schema.json ──json2ts──▶ types/generated/abetka.schema.d.ts
                                              │
data/uk-cyrl.json ───┐                        │
data/letters/*.json ─┴▶ pnpm alphabet:build ──┴──▶ abetka.json (committed)
```

1. **`data/uk-cyrl.json`** — the constant: the 33 letters of the Ukrainian alphabet, in order. **`data/letters/`** — the variants people proposed, one file per letter, named `<lower><Upper>.json`. A letter nobody proposed anything for needs no file.
2. **`schemas/`** — JSON Schema (draft 2020-12) definitions for letter source files and the generated output. Both schemas pin `schemaVersion: "0.0.1"` as a const; the abetka schema also pins `conversion` to `uk-cyrl → uk-movalution-latn`.
3. **`scripts/alphabet/build.ts`** — goes through `data/uk-cyrl.json`, finds each letter's file by its name, takes the first variant that is not `hidden` and writes the `alphabet` array and the flat char-to-string `map` to `abetka.json`, both validated. A letter without a file or a variant is left out, so converters keep it Cyrillic. Until votes are counted, the order in the file decides.
4. **`types/generated/`** — TypeScript types generated from the schemas; do not edit by hand. Regenerate with `pnpm schema:types` after any schema change, since `build.ts` imports these types.
5. **`abetka.json`** — the generated public artifact, committed to the repo. Never edit it directly; change the letter files or schemas and rebuild.

## Releases (decided, not built yet)

This is the part of the flow the user has decided; **everything else is open — ask, never fill the
gaps yourself** (how votes and proposals are stored, the cron's exact time and period, what the
log holds, how votes become a winner: the community decides).

- **The draft is the latest, current data:** `main` while the system is being built, a `draft`
  branch in production. It holds users' votes and proposed variants and the current period's
  statistics (a period is not necessarily a day). Today's letter
  files are development data.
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
  written only through `pnpm -s accounts:apply`, never by hand.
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
- **A variant is never deleted from a letter's file:** `issue` is the issue that proposed it,
  `hidden` takes it out of use and `hiddenIssue` is the issue that asked for it.
- **One decision per person per letter:** a vote for an existing variant, their own variant, or
  removing the letter where the letter allows it; a new one replaces the old, whatever its kind.
  The account file holds it (with the issue number for a proposal) and never reflects the issue's
  fate (accepted, rejected, deleted); whoever wants it follows the issue.
- Later, not decided: who hides a variant and when; whether a new letter's file keeps its
  issue number; how a letter without variants looks in `abetka.json`.

## Conventions and constraints

- **abetka knows nothing about the apps that use it** (a server, a website): never name them in
  code, schemas, skills or docs here. Scripts take plain arguments or JSON and print results.
- Adding the first variant for a letter = adding one file to `data/letters/` matching `letter.schema.json` (`pnpm -s letters:apply` does it), then running `pnpm alphabet:build`. Variants are 1–8 characters.
- Variant ids are kebab-case (`^[a-z0-9][a-z0-9-]*$`), e.g. `yi`, `latin-i-diaeresis`.
- The build fails on a file that is not named after its letter and on a repeated variant id. Mapping conflicts (e.g. the contested `Ґ`/`Г` → `G` question) are meant to be surfaced, not silently resolved.
- **Never put a branch name in a link or an address:** `main` goes away (Releases). Inside the
  repository use relative links; from outside use `HEAD`, which GitHub resolves to the default branch
  (`raw.githubusercontent.com/Movalution/abetka/HEAD/abetka.json`).
- **`README.md` is for people:** what the repository is for and how to work with it. Never describe
  its current state there (what exists, what is missing or not decided yet); that goes stale. Agents
  get only a link to their instructions.
- **The formatter skips `data/` and `abetka.json`** (`.oxfmtrc.json`): scripts write them, and a style of
  its own would fail CI on ordinary data changes.
- Git history is treated as the project's decision memory: changes to letters and variants should leave a clear, explainable trace.
- ESM throughout (`"type": "module"`); scripts run via `tsx` and use top-level `await`, with no
  `main()` wrapper.

## Git

- Never stage files yourself. Ask the user to review and stage, then commit what they staged.
- A commit that changes letters or variants explains what was decided and why.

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
