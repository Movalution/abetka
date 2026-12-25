import type { MovalutionAccount } from '../../types/generated/account.schema.js'

export type Account = MovalutionAccount

/** Other fields are ignored. */
export interface ApplyItem {
  command: string
  args: string[]
}

/** `file` is a repo-relative path. */
export type ApplyResult = { ok: true; file: string } | { ok: false; error: string }

export type Command = (rootDir: string, args: string[]) => Promise<string>
