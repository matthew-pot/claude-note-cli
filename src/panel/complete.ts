/**
 * Completion in the panel's input (spec 8th ed. draft 6; prototype (a) of 10.0): which trigger the
 * cursor is in, and the candidates for it. The candidates come from the mode (its "/" commands with
 * their descriptions, the vault's notes, the working folder's files); this module only decides where
 * a completion starts and ends, and orders what matches.
 */

export type TriggerKind = "slash" | "at" | "link" | "cli";

/** First sentence of a description, at most `max` characters: the list shows one short line per item. */
export function shortDetail(text: string, max = 60): string {
  const s0 = text.replace(/\s+/g, " ").trim();
  const m = /^(.+?[.!?。！？])(?:\s|$)/.exec(s0);
  const s = m ? m[1] : s0;
  return [...s].length > max ? [...s].slice(0, max - 1).join("") + "…" : s;
}

export interface Trigger {
  kind: TriggerKind;
  /** Offset where the replaced text starts (the trigger character included). */
  from: number;
  /** Offset where it ends (the cursor). */
  to: number;
  /** What was typed after the trigger. */
  query: string;
}

export interface Candidate {
  /** Shown in the list. */
  label: string;
  /** Put in place of from..to. */
  insert: string;
  /** One line of explanation (the command's description in the interface language). */
  detail?: string;
}

/**
 * The trigger at `cursor`, or null:
 *   "/name"  — only at the very start of the input (a "/" command), as in both CLIs;
 *   "@path"  — at the start or after whitespace;
 *   "[[note" — anywhere, until "]]" or a line break.
 */
export function findTrigger(text: string, cursor: number): Trigger | null {
  if (cursor < 0 || cursor > text.length) return null;
  const before = text.slice(0, cursor);
  const link = /\[\[([^\]\n]*)$/.exec(before);
  if (link) return { kind: "link", from: cursor - link[0].length, to: cursor, query: link[1] };
  const slash = /^\s*\/(\S*)$/.exec(before);
  if (slash) return { kind: "slash", from: before.lastIndexOf("/"), to: cursor, query: slash[1] };
  const at = /(^|\s)@(\S*)$/.exec(before);
  if (at) return { kind: "at", from: cursor - at[2].length - 1, to: cursor, query: at[2] };
  return null;
}

/** Prefix matches first, then other matches (case-insensitive); the order within each group is kept. */
export function rank(items: readonly Candidate[], query: string, limit = 50): Candidate[] {
  const q = query.toLowerCase();
  const key = (c: Candidate) => c.label.toLowerCase().replace(/^[/@]/, "");
  const prefix = items.filter((c) => key(c).startsWith(q));
  const inner = q === "" ? [] : items.filter((c) => !key(c).startsWith(q) && key(c).includes(q));
  return [...prefix, ...inner].slice(0, limit);
}

/** The text after accepting `c` for trigger `t`, and where the cursor goes. */
export function applyCandidate(text: string, t: Trigger, c: Candidate): { text: string; cursor: number } {
  const next = text.slice(0, t.from) + c.insert + text.slice(t.to);
  return { text: next, cursor: t.from + c.insert.length };
}
