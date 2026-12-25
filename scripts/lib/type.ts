/** `command` names what to do; the rest is up to that command. */
export type BatchItem = { command: string } & Record<string, unknown>

/** `file` is a repo-relative path. */
export type BatchResult = { ok: true; file: string } | { ok: false; error: string }

/** Returns the repo-relative path of the file it changed. */
export type Command = (rootDir: string, item: BatchItem) => Promise<string>

export type Commands = Record<string, Command>
