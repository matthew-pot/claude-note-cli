/**
 * What the panel lets Claude Code's tools touch (spec 8th ed. draft 7; 7th ed. 7.1), decided in the
 * PreToolUse hook before any approval is asked:
 *   - the vault's configuration folder (.obsidian or whatever Obsidian uses), Claude Code's
 *     credential files and the blocked folders: denied, for file tools and for shell commands that
 *     name them;
 *   - the bound note: the agent may edit it (spec 8th ed. draft 7.1), except the turns written into
 *     it — an edit that touches one asks (or is denied, or goes ahead, as the setting says).
 * Paths are compared both as written (after "~", "." and "..") and with symbolic links resolved, so a
 * link into a protected folder, or a vault reached through a link, does not get around the check. On
 * macOS and Windows, whose file systems usually ignore case, the comparison ignores case too.
 */
import { realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, normalize, relative, resolve, sep } from "node:path";
import { homedir } from "node:os";
import { parseTurns } from "../note/turns";
import type { HookDecision } from "./claudeSession";

export type TurnEditPolicy = "ask" | "deny" | "allow";

export interface ProtectionContext {
  /** Absolute path of the vault. */
  vaultRoot: string;
  /** The vault's configuration folder name (Vault#configDir, usually ".obsidian"). */
  configDir: string;
  /** Vault-relative folders whose files the agent may not touch. */
  blockedFolders: string[];
  /** Claude Code's working folder (relative tool paths are resolved against it). */
  cwd: string;
  /** Vault-relative path of the bound note, or null. */
  notePath: string | null;
  /** The bound note's current text (read by the caller just before the turn). */
  noteText: () => string | null;
  turnEdits: TurnEditPolicy;
  /** Messages in the interface language. */
  messages: { blocked: (what: string) => string; turnEdit: string };
  /** Claude Code's configuration folder (CLAUDE_CONFIG_DIR or ~/.claude). */
  claudeConfigDir?: string;
}

const FILE_KEYS = ["file_path", "notebook_path", "path"];
const EDIT_TOOLS = new Set(["Edit", "MultiEdit", "Write", "NotebookEdit"]);

const CASE_INSENSITIVE_FS = process.platform === "win32" || process.platform === "darwin";

function normCase(p: string): string {
  return CASE_INSENSITIVE_FS ? p.toLowerCase() : p;
}

function expandTilde(p: string): string {
  if (p === "~") return homedir();
  if (p.startsWith("~/") || p.startsWith("~\\")) return join(homedir(), p.slice(2));
  return p;
}

/** The path as written, made absolute: "~", "." and ".." resolved, links not followed. */
function resolveLexical(cwd: string, raw: string): string {
  return normalize(resolve(cwd, expandTilde(raw)));
}

/**
 * The path with symbolic links resolved. For a path that does not exist yet (a file about to be
 * written), the deepest existing folder above it is resolved and the rest is appended.
 */
function resolveReal(cwd: string, raw: string): string {
  const abs = resolveLexical(cwd, raw);
  let head = abs;
  const tail: string[] = [];
  for (;;) {
    try {
      return join(realpathSync(head), ...tail);
    } catch {
      /* not there yet: go up */
    }
    const up = dirname(head);
    if (up === head) return abs;
    tail.unshift(basename(head));
    head = up;
  }
}

function inside(child: string, parent: string): boolean {
  const r = relative(normCase(parent), normCase(child));
  return r === "" || (!r.startsWith("..") && !isAbsolute(r));
}

/** The folder list of the setting: one per line or comma-separated, vault-relative. */
export function parseFolderList(s: string): string[] {
  return s
    .split(/[\n,]/)
    .map((x) => x.trim().replace(/^\/+|\/+$/g, ""))
    .filter((x) => x !== "" && !x.startsWith("#"));
}

/** `raw`: the place as configured; `path`: the same with links resolved. */
export function protectedRoots(c: ProtectionContext): Array<{ path: string; raw: string; what: string }> {
  const claudeDir = c.claudeConfigDir ?? join(homedir(), ".claude");
  return [
    { path: join(c.vaultRoot, c.configDir), what: c.configDir },
    { path: join(claudeDir, ".credentials.json"), what: ".claude/.credentials.json" },
    ...c.blockedFolders.map((f) => ({ path: join(c.vaultRoot, f), what: f })),
  ].map((x) => ({ ...x, raw: normalize(x.path), path: resolveReal(c.vaultRoot || ".", x.path) }));
}

export function decidePreToolUse(c: ProtectionContext, toolName: string, input: Record<string, unknown>): HookDecision {
  const roots = protectedRoots(c);
  // file tools
  for (const k of FILE_KEYS) {
    const v = input[k];
    if (typeof v !== "string" || v === "") continue;
    const real = resolveReal(c.cwd, v);
    const lex = resolveLexical(c.cwd, v);
    const hit = roots.find((r) => inside(real, r.path) || inside(lex, r.raw));
    if (hit) return { decision: "deny", reason: c.messages.blocked(hit.what) };
  }
  // shell commands and search patterns that name a protected place
  for (const k of ["command", "pattern", "glob"]) {
    const v = input[k];
    if (typeof v !== "string" || v === "") continue;
    const hay = normCase(v);
    for (const r of roots) {
      const relToVault = relative(c.vaultRoot, r.raw);
      const names = [...new Set([r.raw, r.path, relToVault && !relToVault.startsWith("..") ? relToVault : ""])].filter((x) => x.length > 1).map(normCase);
      if (names.some((n) => hay.includes(n) || hay.includes(n.split(sep).join("/")))) return { decision: "deny", reason: c.messages.blocked(r.what) };
    }
  }
  // the bound note's written turns
  if (c.notePath && EDIT_TOOLS.has(toolName) && c.turnEdits !== "allow") {
    const given = typeof input.file_path === "string" ? input.file_path : "";
    const note = join(c.vaultRoot, c.notePath);
    const same = given !== "" && (normCase(resolveReal(c.cwd, given)) === normCase(resolveReal(c.vaultRoot || ".", note)) || normCase(resolveLexical(c.cwd, given)) === normCase(normalize(note)));
    if (same) {
      const text = c.noteText();
      if (text !== null && touchesTurns(text, toolName, input)) return { decision: c.turnEdits, reason: c.messages.turnEdit };
    }
  }
  return { decision: "allow" };
}

/** True when the edit would change text inside a written turn (or rewrite a note that has turns). */
export function touchesTurns(text: string, toolName: string, input: Record<string, unknown>): boolean {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const turns = parseTurns(lines.join("\n"));
  if (turns.length === 0) return false;
  if (toolName === "Write" || toolName === "NotebookEdit") return true;
  const olds: string[] = [];
  if (typeof input.old_string === "string") olds.push(input.old_string);
  if (Array.isArray(input.edits)) for (const e of input.edits as Array<{ old_string?: unknown }>) if (typeof e?.old_string === "string") olds.push(e.old_string);
  // offsets of each turn's lines in the note
  const starts: number[] = [];
  let off = 0;
  for (const l of lines) {
    starts.push(off);
    off += l.length + 1;
  }
  const ranges = turns.map((t) => [starts[t.startLine], t.endLine >= 0 ? starts[t.endLine] + lines[t.endLine].length : off] as const);
  const doc = lines.join("\n");
  for (const o of olds) {
    if (o === "") return true;
    let i = doc.indexOf(o);
    if (i < 0) continue;
    while (i >= 0) {
      const j = i + o.length;
      if (ranges.some(([a, b]) => i < b && j > a)) return true;
      i = doc.indexOf(o, i + 1);
    }
  }
  return false;
}
