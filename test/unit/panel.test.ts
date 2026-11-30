/** The chat panel's strings (14 languages, UK dates with English (GB)), its settings and its pure helpers. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { activityTitle, formatStamp, panelCatalogProblems, panelLocale, pt, setPanelLang } from "../../src/panel/i18n";
import { PANEL_DEFAULTS, readPanel } from "../../src/host/data";
import { keyOwner } from "../../src/host/keys";
import { answerFor, cardFor, commandFor, systemPromptFor } from "../../src/panel/launch";

test("panel strings: 14 catalogues, every key, the same placeholders", () => {
  assert.deepEqual(panelCatalogProblems(), []);
});

test("panel strings: Obsidian's language picks the catalogue; others fall back to English", () => {
  const want: Array<[string, string]> = [["de", "Neues Gespräch"], ["es", "Nueva conversación"], ["fr", "Nouvelle conversation"], ["id", "Percakapan baru"], ["it", "Nuova conversazione"], ["ja", "新しい会話"], ["ko", "새 대화"], ["pt-BR", "Nova conversa"], ["tr", "Yeni konuşma"], ["uk", "Нова розмова"], ["vi", "Cuộc trò chuyện mới"], ["zh", "新对话"], ["zh-TW", "新對話"], ["en", "New conversation"], ["en-GB", "New conversation"], ["nl", "New conversation"]];
  for (const [lang, text] of want) {
    setPanelLang(lang);
    assert.equal(pt("menuNew"), text, lang);
  }
  setPanelLang("en");
});

test("dates: English (GB) is written the UK way; English (US) and the others their own way", () => {
  const d = new Date(2026, 10, 30, 14, 5);
  setPanelLang("en-GB");
  assert.equal(panelLocale(), "en-GB");
  assert.equal(formatStamp(d), "30/11/2026, 14:05");
  setPanelLang("en");
  assert.equal(panelLocale(), "en-US");
  assert.equal(formatStamp(d), "11/30/2026, 02:05 PM");
  setPanelLang("ja");
  assert.equal(formatStamp(d), "2026/11/30 14:05");
  setPanelLang("de");
  assert.equal(formatStamp(d), "30.11.2026, 14:05");
  setPanelLang("en");
});

test("activity title: tool names become the language's words, counted together", () => {
  setPanelLang("ja");
  assert.equal(activityTitle({ Read: 2, Edit: 1, MultiEdit: 1 }), "作業の記録（読む 2、編集 2）");
  assert.equal(activityTitle({}), "作業の記録");
  setPanelLang("en");
  assert.equal(activityTitle({ Bash: 1, Mystery: 3 }), "Activity (ran 1, other 3)");
});

test("panel settings: defaults, and bad stored values fall back", () => {
  assert.deepEqual(readPanel(undefined), { ...PANEL_DEFAULTS });
  assert.deepEqual(readPanel({ reflectByDefault: false, turnEdits: "deny", rebuildLimit: 5e6, sendKey: "x", tellEditedReplies: "yes" }), { ...PANEL_DEFAULTS, reflectByDefault: false, turnEdits: "deny", rebuildLimit: 200000 });
});

test("keys pressed in the chat panel belong to no engine", () => {
  assert.equal(keyOwner({ leafType: "note-cli-panel", leafNoteMode: null }, "claude"), null);
  assert.equal(keyOwner({ leafType: "note-cli-panel", leafNoteMode: null }, "codex"), null);
});

test("launch helpers: a .js entry point runs with node; the system prompt names the bound note", () => {
  assert.deepEqual(commandFor("/usr/lib/node_modules/@anthropic-ai/claude-code/cli.js"), { command: "node", prefix: ["/usr/lib/node_modules/@anthropic-ai/claude-code/cli.js"] });
  assert.deepEqual(commandFor("/usr/local/bin/claude"), { command: "/usr/local/bin/claude", prefix: [] });
  const sp = systemPromptFor("/v", "Notes/Plan.md");
  assert.match(sp, /\/v\/Notes\/Plan\.md/);
  assert.match(sp, /notecli:turn/);
  assert.doesNotMatch(systemPromptFor("/v", null), /notecli:turn/);
});

test("approval card: paths in the vault are shown relative, an edit as - / + lines; answers map to Claude Code's", () => {
  const signal = new AbortController().signal;
  const c = cardFor({ toolName: "Edit", input: { file_path: "/v/a.md", old_string: "x", new_string: "y" }, decisionReason: "asks", signal }, (p) => (p.startsWith("/v/") ? p.slice(3) : null));
  assert.equal(c.kind, "approval");
  if (c.kind !== "approval") return;
  assert.deepEqual(c.rows, [["file_path", "a.md"]]);
  assert.equal(c.body, "- x\n+ y");
  assert.equal(c.reason, "asks");
  assert.deepEqual(answerFor({ kind: "allow" }, { a: 1 }), { behavior: "allow", updatedInput: { a: 1 } });
  assert.equal(answerFor({ kind: "deny", message: "" }, {}).behavior, "deny");
});
