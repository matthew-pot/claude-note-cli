/**
 * data.json of the one plugin (spec 7th ed. 2, 8): each mode's settings in its own section.
 *
 *   { "schema": 7, "common": { "newNoteMode": "claude" }, "claude": {…0.6.2 settings…}, "codex": {…} }
 *
 * 0.6.2 stored its settings at the top level. They become the "claude" section unchanged, so the
 * Claude Code mode reads exactly what it read before (its own "version" field and migrations
 * included). The file is rewritten in the new form at the first save, not at load.
 */
import { isModeId, type ModeId } from "./modes";
import { readVoice, VOICE_DEFAULTS, type VoiceSettings } from "../voice/transcribe";

export const DATA_SCHEMA = 7;

/** The chat panel (spec 8th ed. draft 3–5). Kept in "common": 0.6.2 never reads it. */
export interface PanelSettings {
  /** The reflect switch's state in a new chat. */
  reflectByDefault: boolean;
  /** Tell Claude Code about replies edited in the note (5.6.2). */
  tellEditedReplies: boolean;
  /** When Claude Code edits the chat written into a note (5.6.5). */
  turnEdits: "ask" | "deny" | "allow";
  /** Characters of the note's chat sent again when Claude Code's record is gone (5.6.4). */
  rebuildLimit: number;
  sendKey: "enter" | "mod-enter";
  /** The input bar's model ("" : Claude Code's own default) and effort ("" : the model's default). */
  model: string;
  effort: string;
  /** The input bar is minimized (the status bar icon brings it back). */
  barHidden: boolean;
}

export const PANEL_DEFAULTS: Readonly<PanelSettings> = Object.freeze({ reflectByDefault: true, tellEditedReplies: true, turnEdits: "ask", rebuildLimit: 20000, sendKey: "enter", model: "", effort: "", barHidden: false });

export interface CommonSettings {
  /** Spec 4.1 rule 4 and 8: the mode of a note that has no mode yet. */
  newNoteMode: ModeId;
  panel: PanelSettings;
  /** Voice input (no API key here: the key stays in Obsidian's secret storage). */
  voice: VoiceSettings;
}

export const COMMON_DEFAULTS: Readonly<CommonSettings> = Object.freeze({ newNoteMode: "claude", panel: PANEL_DEFAULTS, voice: VOICE_DEFAULTS });

export interface HostData {
  schema: number;
  common: CommonSettings;
  claude: unknown;
  codex: unknown;
}

export type MigrationKind = "empty" | "current" | "from-0.6" | "edited-by-0.6" | "newer" | "invalid";

/** JSON with object keys sorted, for comparing two settings objects regardless of key order. */
export function stableJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stableJson).join(",")}]`;
  if (typeof v === "object" && v !== null) {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${stableJson(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(v) ?? "null";
}

export interface Migrated {
  data: HostData;
  kind: MigrationKind;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function readPanel(v: unknown): PanelSettings {
  const p = isRecord(v) ? v : {};
  const d = PANEL_DEFAULTS;
  const limit = typeof p.rebuildLimit === "number" && Number.isFinite(p.rebuildLimit) ? Math.min(200000, Math.max(0, Math.round(p.rebuildLimit))) : d.rebuildLimit;
  return {
    reflectByDefault: typeof p.reflectByDefault === "boolean" ? p.reflectByDefault : d.reflectByDefault,
    tellEditedReplies: typeof p.tellEditedReplies === "boolean" ? p.tellEditedReplies : d.tellEditedReplies,
    turnEdits: p.turnEdits === "ask" || p.turnEdits === "deny" || p.turnEdits === "allow" ? p.turnEdits : d.turnEdits,
    rebuildLimit: limit,
    sendKey: p.sendKey === "enter" || p.sendKey === "mod-enter" ? p.sendKey : d.sendKey,
    model: typeof p.model === "string" ? p.model.trim().slice(0, 100) : d.model,
    effort: typeof p.effort === "string" && /^[a-z]{0,10}$/.test(p.effort) ? p.effort : d.effort,
    barHidden: typeof p.barHidden === "boolean" ? p.barHidden : d.barHidden,
  };
}

function readCommon(v: unknown): CommonSettings {
  const c = isRecord(v) ? v : {};
  return { newNoteMode: isModeId(c.newNoteMode) ? c.newNoteMode : COMMON_DEFAULTS.newNoteMode, panel: readPanel(c.panel), voice: readVoice(c.voice) };
}

/** Never throws; whatever was stored is kept somewhere rather than dropped. */
export function migrateData(raw: unknown): Migrated {
  if (raw === null || raw === undefined) {
    return { data: { schema: DATA_SCHEMA, common: { ...COMMON_DEFAULTS }, claude: null, codex: null }, kind: "empty" };
  }
  if (!isRecord(raw)) {
    return { data: { schema: DATA_SCHEMA, common: { ...COMMON_DEFAULTS }, claude: null, codex: null }, kind: "invalid" };
  }
  const schema = raw.schema;
  if (typeof schema === "number" && schema >= DATA_SCHEMA) {
    // The top level is 0.7's copy of the Claude Code section. If it differs from the section, 0.6.2
    // ran in between (it reads and saves the top level only), and its settings are the newer ones.
    const top: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(raw)) if (!RESERVED.has(k)) top[k] = v;
    const section = isRecord(raw.claude) ? raw.claude : null;
    const sectionTop: Record<string, unknown> = {};
    if (section) for (const [k, v] of Object.entries(section)) if (!RESERVED.has(k)) sectionTop[k] = v;
    const editedBy06 = Object.keys(top).length > 0 && stableJson(top) !== stableJson(sectionTop);
    return {
      data: { schema, common: readCommon(raw.common), claude: editedBy06 ? top : (raw.claude ?? null), codex: raw.codex ?? null },
      kind: editedBy06 ? "edited-by-0.6" : schema === DATA_SCHEMA ? "current" : "newer",
    };
  }
  // 0.6.2 and earlier: the whole object is the Claude Code mode's settings.
  return { data: { schema: DATA_SCHEMA, common: { ...COMMON_DEFAULTS }, claude: raw, codex: null }, kind: "from-0.6" };
}

/** Keys of the file's own structure; a mirrored Claude Code setting never takes one of these names. */
const RESERVED = new Set(["schema", "common", "claude", "codex"]);

/**
 * What is written to data.json. The Claude Code section is also copied to the top level, as 0.6.2
 * stored it, so going back to 0.6.2 keeps the Claude Code settings (0.6.2 reads the top level and
 * ignores the other keys). 0.7 reads only the sections; the top-level copy is never read back.
 */
export function toFile(data: HostData): Record<string, unknown> {
  const mirror: Record<string, unknown> = {};
  if (isRecord(data.claude)) {
    for (const [k, v] of Object.entries(data.claude)) if (!RESERVED.has(k)) mirror[k] = v;
  }
  return { ...mirror, schema: data.schema, common: data.common, claude: data.claude, codex: data.codex };
}

/** A deep copy, so an engine that mutates what it loaded cannot change the stored object behind the store's back. */
export function cloneJson<T>(v: T): T {
  return v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T);
}

/**
 * Holds data.json in memory and writes it one save at a time. Two engines saving at the same moment
 * each change their own section; the writes are chained, so the later one carries both changes.
 */
export class DataStore {
  private chain: Promise<void> = Promise.resolve();
  private failed: unknown = null;

  /** `write` receives the file's content (toFile of the current data). */
  constructor(private data: HostData, private readonly write: (file: Record<string, unknown>) => Promise<void>) {}

  get common(): Readonly<CommonSettings> {
    return this.data.common;
  }

  section(mode: ModeId): unknown {
    return cloneJson(this.data[mode]);
  }

  setSection(mode: ModeId, value: unknown): Promise<void> {
    this.data = { ...this.data, [mode]: cloneJson(value) ?? null };
    return this.flush();
  }

  setPanel(patch: Partial<PanelSettings>): Promise<void> {
    return this.setCommon({ panel: readPanel({ ...this.data.common.panel, ...patch }) });
  }

  setVoice(patch: Partial<VoiceSettings>): Promise<void> {
    return this.setCommon({ voice: readVoice({ ...this.data.common.voice, ...patch }) });
  }

  setCommon(patch: Partial<CommonSettings>): Promise<void> {
    this.data = { ...this.data, common: readCommon({ ...this.data.common, ...patch }) };
    return this.flush();
  }

  /** The last write error, if any (cleared by the next successful write). */
  get lastError(): unknown {
    return this.failed;
  }

  snapshot(): HostData {
    return cloneJson(this.data);
  }

  private flush(): Promise<void> {
    const next = this.chain.then(async () => {
      try {
        await this.write(toFile(cloneJson(this.data)));
        this.failed = null;
      } catch (e) {
        this.failed = e;
        throw e;
      }
    });
    // keep the chain alive after a failure, but let this caller see it
    this.chain = next.catch(() => undefined);
    return next;
  }
}
