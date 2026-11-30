/**
 * The chat panel's pure parts (no DOM, no CodeMirror): Claude Code's command line, the system
 * prompt naming the bound note, and approval cards for Claude Code's permission requests.
 */
import { join } from "node:path";
import type { PermissionAnswer, PermissionRequest } from "./claudeSession";
import type { Card, CardAnswer } from "../modes/codex/ui/panel";

/** Why the system prompt names the note: "this note" in a prompt means the bound note (4.2). */
export function systemPromptFor(vaultRoot: string, notePath: string | null): string {
  const lines = [`The user is working in an Obsidian vault at ${vaultRoot} and talks to you from the input bar of the "Claude Note CLI" plugin, shown over the note they have open.`];
  if (notePath) {
    lines.push(`The note bound to this chat is ${join(vaultRoot, notePath)}. When the user says "this note" or "the note", they mean that file.`);
    lines.push("The plugin writes this chat into that note (the user's prompt, then your reply as ordinary Markdown) between lines like `%% notecli:turn … %%` and `%% /notecli:turn %%`. Your reply is all the user sees of your answer, so write it for a reader of the note. Do not change those parts of the note unless the user asks you to.");
  }
  lines.push("Obsidian notes are Markdown; links between notes are written [[Note name]].");
  return lines.join("\n");
}

/** The command and its arguments for Claude Code's path (a .js entry point runs with node). */
export function commandFor(path: string): { command: string; prefix: string[] } {
  return /\.(?:c|m)?js$/i.test(path) ? { command: "node", prefix: [path] } : { command: path, prefix: [] };
}

/** An approval card for a tool Claude Code wants to use (the Codex card, spec 7th ed. 7.1). */
export function cardFor(r: PermissionRequest, rel: (p: string) => string | null): Card {
  const rows: Array<[string, string]> = [];
  const input = r.input;
  const str = (k: string): string | null => (typeof input[k] === "string" ? (input[k]) : null);
  for (const k of ["file_path", "notebook_path", "path"]) {
    const v = str(k);
    if (v) rows.push([k, rel(v) ?? v]);
  }
  for (const k of ["command", "pattern", "url", "query"]) {
    const v = str(k);
    if (v) rows.push([k, v.length > 300 ? `${v.slice(0, 300)}…` : v]);
  }
  let body: string | null = null;
  const oldS = str("old_string");
  const newS = str("new_string");
  const content = str("content");
  if (oldS !== null || newS !== null) body = `- ${(oldS ?? "").split("\n").join("\n- ")}\n+ ${(newS ?? "").split("\n").join("\n+ ")}`;
  else if (content !== null) body = content.length > 2000 ? `${content.slice(0, 2000)}…` : content;
  else if (rows.length === 0) body = JSON.stringify(input, null, 2).slice(0, 2000);
  const always = alwaysRulesFor(r);
  return {
    kind: "approval",
    title: r.title ?? r.toolName,
    rows,
    body,
    reason: r.decisionReason ?? null,
    warning: r.blockedPath ? (rel(r.blockedPath) ?? r.blockedPath) : null,
    note: r.description ?? null,
    sub: false,
    alwaysRules: always.length > 0 ? always.map(ruleText) : null,
    alwaysNote: always.length > 0 ? always.map(ruleText).join(", ") : null,
    defaultToNo: false,
  };
}

/**
 * What "always allow operations of this kind" would keep: Claude Code's own suggestions for the
 * request. When it gives none, a rule for the tool itself for this session, except for shell
 * commands (a rule for all of Bash would be too wide to offer in one click).
 */
export function alwaysRulesFor(r: PermissionRequest): unknown[] {
  if (r.suggestions && r.suggestions.length > 0) return r.suggestions;
  if (!r.toolName || /^(Bash|BashOutput|KillShell|PowerShell)$/.test(r.toolName)) return [];
  return [{ type: "addRules", rules: [{ toolName: r.toolName }], behavior: "allow", destination: "session" }];
}

/** A permission update in one line, as Claude Code writes rules: Edit, Bash(npm run test:*), … */
export function ruleText(u: unknown): string {
  const o = (u ?? {}) as { type?: unknown; rules?: unknown; mode?: unknown; directories?: unknown };
  if (Array.isArray(o.rules)) {
    return (o.rules as Array<{ toolName?: unknown; ruleContent?: unknown }>)
      .map((x) => `${typeof x.toolName === "string" ? x.toolName : "?"}${typeof x.ruleContent === "string" && x.ruleContent ? `(${x.ruleContent})` : ""}`)
      .join(", ");
  }
  if (typeof o.mode === "string") return `mode: ${o.mode}`;
  if (Array.isArray(o.directories)) return (o.directories as unknown[]).map(String).join(", ");
  return typeof o.type === "string" ? o.type : "?";
}

/** The card's answer as Claude Code takes it. */
export function answerFor(a: CardAnswer, input: Record<string, unknown>, r?: PermissionRequest): PermissionAnswer {
  if (a.kind === "allowAlways" && r) {
    const rules = alwaysRulesFor(r);
    if (rules.length > 0) return { behavior: "allow", updatedInput: input, updatedPermissions: rules };
  }
  if (a.kind === "allow" || a.kind === "allowAlways") return { behavior: "allow", updatedInput: input };
  return { behavior: "deny", message: a.kind === "deny" && a.message ? a.message : "The user declined this in the Obsidian chat panel." };
}

