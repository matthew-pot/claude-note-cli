/**
 * The modes (spec 7th ed. 3.2, 4.1) and how a note's mode is decided.
 *
 * Stage 1–2 decide the mode only to keep the two engines apart (which one answers a trigger,
 * whose status bar items show). Switching modes and rewriting cxnote- properties are stage 3.
 */

export type ModeId = "claude" | "codex";

export const MODE_IDS: readonly ModeId[] = ["claude", "codex"];

/** Property naming the note's mode (spec 4.1). */
export const FM_BACKEND = "notecli-backend";
/** Property naming the note's provider (spec 6.5, stage 4). Not a mode marker. */
export const FM_PROVIDER = "notecli-provider";

export type ModeSource = "backend" | "codex-properties" | "claude-properties" | "default";

export interface ModeDecision {
  mode: ModeId;
  source: ModeSource;
  /** Set when notecli-backend has a value that is not a mode; the value is ignored. */
  invalidBackend?: string;
}

export function isModeId(v: unknown): v is ModeId {
  return v === "claude" || v === "codex";
}

/**
 * Spec 4.1, top to bottom:
 * 1. notecli-backend, when it names a mode.
 * 2. Any cxnote / cxnote-* property: codex (a Codex Note CLI note).
 * 3. Any notecli / notecli-* property other than notecli-backend and notecli-provider: claude
 *    (a Claude Note CLI 0.6.2 note; the spec names notecli-session, but 0.6.2 also writes
 *    "notecli: session" and notecli-cwd before a session exists).
 * 4. The setting "mode for new notes".
 */
export function decideMode(frontmatter: Readonly<Record<string, unknown>> | null | undefined, fallback: ModeId): ModeDecision {
  const fm = frontmatter ?? {};
  const raw = fm[FM_BACKEND];
  let invalidBackend: string | undefined;
  if (raw !== undefined && raw !== null) {
    const v = typeof raw === "string" ? raw.trim().toLowerCase() : "";
    if (isModeId(v)) return { mode: v, source: "backend" };
    invalidBackend = typeof raw === "string" ? raw : JSON.stringify(raw);
  }
  const keys = Object.keys(fm);
  if (keys.some((k) => k === "cxnote" || k.startsWith("cxnote-"))) return withInvalid({ mode: "codex", source: "codex-properties" }, invalidBackend);
  if (keys.some((k) => (k === "notecli" || k.startsWith("notecli-")) && k !== FM_BACKEND && k !== FM_PROVIDER)) {
    return withInvalid({ mode: "claude", source: "claude-properties" }, invalidBackend);
  }
  return withInvalid({ mode: fallback, source: "default" }, invalidBackend);
}

function withInvalid(d: ModeDecision, invalidBackend: string | undefined): ModeDecision {
  return invalidBackend === undefined ? d : { ...d, invalidBackend };
}

/** Command IDs: the Claude Code mode keeps 0.6.2's IDs (so assigned hotkeys still work); Codex's get a prefix. */
export function commandIdFor(mode: ModeId, id: string): string {
  return mode === "claude" ? id : `${mode}-${id}`;
}

/** Command names: Obsidian already puts the plugin name in front; the Codex ones also say "Codex". */
export function commandNameFor(mode: ModeId, name: string): string {
  return mode === "claude" ? name : `Codex: ${name}`;
}
