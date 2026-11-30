/**
 * What the panel lets Claude Code's tools touch (spec 8th ed. draft 7; 7th ed. 7.1), decided in the
 * PreToolUse hook before any approval is asked:
 *   - the vault's configuration folder (.obsidian or whatever Obsidian uses), Claude Code's
 *     credential files and the blocked folders: denied, for file tools and for shell commands that
 *     name them;
 *   - the bound note: the agent may edit it (spec 8th ed. draft 7.1), except the turns written into
 *     it — an edit that touches one asks (or is denied, or goes ahead, as the setting says).
 * Paths are compared after resolving "." and "..", case-sensitively (as on Linux; macOS's default
 * case-insensitive file system is a known gap, see the development log).
 */
import { isAbsolute, join, normalize, relative, resolve, sep } from "node:path";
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

function inside(child: string, parent: string): boolean {
  const r = relative(parent, child);
  return r === "" || (!r.startsWith("..") && !isAbsolute(r));
}

/** The folder list of the setting: one per line or comma-separated, vault-relative. */
export function parseFolderList(s: string): string[] {
  return s
    .split(/[\n,]/)
    .map((x) => x.trim().replace(/^\/+|\/+$/g, ""))
    .filter((x) => x !== "" && !x.startsWith("#"));
}

export function protectedRoots(c: ProtectionContext): Array<{ path: string; what: string }> {
  const claudeDir = c.claudeConfigDir ?? join(homedir(), ".claude");
  return [
    { path: join(c.vaultRoot, c.configDir), what: c.configDir },
    { path: join(claudeDir, ".credentials.json"), what: ".claude/.credentials.json" },
    ...c.blockedFolders.map((f) => ({ path: join(c.vaultRoot, f), what: f })),
  ].map((x) => ({ ...x, path: normalize(x.path) }));
}

export function decidePreToolUse(c: ProtectionContext, toolName: string, input: Record<string, unknown>): HookDecision {
  const roots = protectedRoots(c);
  // file tools
  for (const k of FILE_KEYS) {
    const v = input[k];
    if (typeof v !== "string" || v === "") continue;
    const abs = resolve(c.cwd, v);
    const hit = roots.find((r) => inside(abs, r.path));
    if (hit) return { decision: "deny", reason: c.messages.blocked(hit.what) };
  }
  // shell commands and search patterns that name a protected place
  for (const k of ["command", "pattern", "glob"]) {
    const v = input[k];
    if (typeof v !== "string" || v === "") continue;
    for (const r of roots) {
      const relToVault = relative(c.vaultRoot, r.path);
      const names = [r.path, relToVault && !relToVault.startsWith("..") ? relToVault : ""].filter((x) => x.length > 1);
      if (names.some((n) => v.includes(n) || v.includes(n.split(sep).join("/")))) return { decision: "deny", reason: c.messages.blocked(r.what) };
    }
  }
  // the bound note's written turns
  if (c.notePath && EDIT_TOOLS.has(toolName) && c.turnEdits !== "allow") {
    const p = typeof input.file_path === "string" ? resolve(c.cwd, input.file_path) : "";
    if (p && normalize(p) === normalize(join(c.vaultRoot, c.notePath))) {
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
