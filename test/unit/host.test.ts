// The host (spec 7th ed. 3.2, 4.1, 8): deciding a note's mode, data.json's sections, command IDs,
// gated suggestions, the host's strings, and the Claude Code engine being the published 0.6.2 code.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, mkdtempSync, rmSync, mkdirSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { decideMode, commandIdFor, commandNameFor, isModeId } from "../../src/host/modes";
import { VOICE_DEFAULTS } from "../../src/voice/transcribe";
import { DataStore, migrateData, toFile, stableJson, DATA_SCHEMA, PANEL_DEFAULTS, readPanel } from "../../src/host/data";
import { gateSuggest } from "../../src/host/engine";
import { hostCatalogProblems, setHostLang, ht } from "../../src/host/i18n";

test("decideMode: the four rules of spec 4.1, in order", () => {
  // 1. notecli-backend wins over everything else
  assert.deepEqual(decideMode({ "notecli-backend": "codex", "notecli-session": "abc" }, "claude"), { mode: "codex", source: "backend" });
  assert.deepEqual(decideMode({ "notecli-backend": " Claude ", "cxnote-thread": "t" }, "codex"), { mode: "claude", source: "backend" });
  // 2. cxnote / cxnote-* → codex (a Codex Note CLI note)
  assert.equal(decideMode({ cxnote: "session" }, "claude").mode, "codex");
  assert.equal(decideMode({ "cxnote-thread": "019a" }, "claude").source, "codex-properties");
  // 3. notecli / notecli-* → claude (a 0.6.2 note), including before a session exists
  assert.equal(decideMode({ "notecli-session": "s" }, "codex").mode, "claude");
  assert.equal(decideMode({ notecli: "session", "notecli-cwd": "/x" }, "codex").mode, "claude");
  // cxnote is checked before notecli
  assert.equal(decideMode({ notecli: "session", "cxnote-thread": "t" }, "claude").mode, "codex");
  // 4. otherwise the setting
  assert.deepEqual(decideMode({}, "codex"), { mode: "codex", source: "default" });
  assert.deepEqual(decideMode(null, "claude"), { mode: "claude", source: "default" });
  assert.deepEqual(decideMode(undefined, "codex"), { mode: "codex", source: "default" });
});

test("decideMode: notecli-provider alone is not a mode marker; a bad notecli-backend is ignored and reported", () => {
  assert.deepEqual(decideMode({ "notecli-provider": "openrouter" }, "codex"), { mode: "codex", source: "default" });
  assert.deepEqual(decideMode({ "notecli-backend": "gemini" }, "claude"), { mode: "claude", source: "default", invalidBackend: "gemini" });
  assert.deepEqual(decideMode({ "notecli-backend": "gemini", "cxnote-thread": "t" }, "claude"), { mode: "codex", source: "codex-properties", invalidBackend: "gemini" });
  assert.deepEqual(decideMode({ "notecli-backend": "" }, "codex"), { mode: "codex", source: "default", invalidBackend: "" });
  // keys that only look alike are not markers
  assert.equal(decideMode({ notecliX: "1", cxnotes: "1", "my-notecli": "1" }, "claude").source, "default");
  assert.equal(isModeId("claude") && isModeId("codex") && !isModeId("Claude") && !isModeId(null), true);
});

test("command IDs: the Claude Code mode keeps 0.6.2's IDs; Codex's are prefixed and named", () => {
  assert.equal(commandIdFor("claude", "new-session-note"), "new-session-note");
  assert.equal(commandIdFor("codex", "new-session-note"), "codex-new-session-note");
  assert.equal(commandNameFor("claude", "New session note"), "New session note");
  assert.equal(commandNameFor("codex", "New session note"), "Codex: New session note");
  const claudeIds = ["new-session-note", "run-input", "abort"];
  const codexIds = claudeIds.map((x) => commandIdFor("codex", x));
  assert.equal(new Set([...claudeIds, ...codexIds]).size, 6);
});

test("data.json: 0.6.2's top-level settings become the Claude Code section unchanged", () => {
  const old = { settingsVersion: 3, trigger: "/zz", claudePath: "/opt/claude", blockedFolders: "Private" };
  const m = migrateData(old);
  assert.equal(m.kind, "from-0.6");
  assert.deepEqual(m.data.claude, old);
  assert.equal(m.data.codex, null);
  assert.equal(m.data.schema, DATA_SCHEMA);
  assert.deepEqual(m.data.common, { newNoteMode: "claude", panel: { ...PANEL_DEFAULTS }, voice: { ...VOICE_DEFAULTS } });
});

test("data.json: empty, invalid, current and newer files", () => {
  assert.equal(migrateData(null).kind, "empty");
  assert.equal(migrateData(undefined).kind, "empty");
  assert.equal(migrateData("text").kind, "invalid");
  assert.equal(migrateData([1, 2]).kind, "invalid");
  const cur = { schema: 7, common: { newNoteMode: "codex" }, claude: { trigger: "/a" }, codex: { trigger: "/b" }, trigger: "/a" };
  const m = migrateData(cur);
  assert.equal(m.kind, "current");
  assert.deepEqual(m.data.claude, { trigger: "/a" });
  assert.deepEqual(m.data.codex, { trigger: "/b" });
  assert.equal(m.data.common.newNoteMode, "codex");
  // a bad common value falls back to the default rather than failing
  assert.equal(migrateData({ schema: 7, common: { newNoteMode: "gemini" }, claude: null, codex: null }).data.common.newNoteMode, "claude");
  const newer = migrateData({ schema: 9, common: {}, claude: null, codex: { x: 1 } });
  assert.equal(newer.kind, "newer");
  assert.equal(newer.data.schema, 9);
});

test("data.json: the Claude Code section is mirrored at the top level, so 0.6.2 still reads its settings", () => {
  const file = toFile({ schema: 7, common: { newNoteMode: "claude", panel: { ...PANEL_DEFAULTS }, voice: { ...VOICE_DEFAULTS } }, claude: { trigger: "/zz", schema: "x", codex: "y" }, codex: { trigger: "/cx" } });
  assert.equal(file.trigger, "/zz");
  // reserved names are never overwritten by a mirrored key
  assert.equal(file.schema, 7);
  assert.deepEqual(file.codex, { trigger: "/cx" });
  // reading it back gives the same sections (the mirror is not read)
  const back = migrateData(JSON.parse(JSON.stringify(file)));
  assert.equal(back.kind, "current");
  assert.deepEqual(back.data.claude, { trigger: "/zz", schema: "x", codex: "y" });
});

test("data.json: settings changed by 0.6.2 in between (top level differs from the section) are taken", () => {
  const written = toFile({ schema: 7, common: { newNoteMode: "codex", panel: { ...PANEL_DEFAULTS }, voice: { ...VOICE_DEFAULTS } }, claude: { trigger: "/a", model: "" }, codex: { k: 1 } });
  // 0.6.2 loads the whole object, merges its defaults, changes a setting and saves everything back
  const after06 = { ...written, trigger: "/changed", toolsOpen: true };
  const m = migrateData(after06);
  assert.equal(m.kind, "edited-by-0.6");
  assert.deepEqual(m.data.claude, { trigger: "/changed", model: "", toolsOpen: true });
  assert.deepEqual(m.data.codex, { k: 1 });
  assert.equal(m.data.common.newNoteMode, "codex");
  assert.equal(stableJson({ b: 1, a: [{ d: 2, c: 3 }] }), stableJson({ a: [{ c: 3, d: 2 }], b: 1 }));
});

test("DataStore: two sections saved at the same moment both reach the file; a failed write is reported and the next one still runs", async () => {
  const writes: Array<Record<string, unknown>> = [];
  let fail = false;
  const store = new DataStore(migrateData(null).data, async (f) => {
    await new Promise((r) => setTimeout(r, 5));
    if (fail) throw new Error("disk full");
    writes.push(f);
  });
  await Promise.all([store.setSection("claude", { trigger: "/c" }), store.setSection("codex", { trigger: "/x" })]);
  const last = writes[writes.length - 1];
  assert.deepEqual(last.claude, { trigger: "/c" });
  assert.deepEqual(last.codex, { trigger: "/x" });
  assert.equal(last.trigger, "/c");
  // what an engine loads is a copy
  const loaded = store.section("claude") as { trigger: string };
  loaded.trigger = "mutated";
  assert.deepEqual(store.section("claude"), { trigger: "/c" });
  fail = true;
  await assert.rejects(store.setCommon({ newNoteMode: "codex" }), /disk full/);
  assert.match(String(store.lastError), /disk full/);
  fail = false;
  await store.setSection("codex", { trigger: "/y" });
  assert.equal(store.lastError, null);
  assert.deepEqual((writes[writes.length - 1].common as { newNoteMode: string }).newNoteMode, "codex");
});

test("gateSuggest: a mode's suggestions answer only in notes of that mode", () => {
  const calls: unknown[] = [];
  const s: any = { onTrigger: (cursor: unknown, _e: unknown, file: unknown) => (calls.push(file), { start: cursor, end: cursor, query: "" }) };
  const mine = { path: "a.md" };
  const theirs = { path: "b.md" };
  gateSuggest(s, (f) => f === mine);
  assert.notEqual(s.onTrigger(1, null, mine), null);
  assert.equal(s.onTrigger(1, null, theirs), null);
  assert.deepEqual(calls, [mine]);
});

test("host strings: 14 catalogues, each complete with the same placeholders; regions fall back as the modes' do", () => {
  assert.deepEqual(hostCatalogProblems(), []);
  assert.equal(setHostLang("ja"), "ja");
  assert.equal(ht("setNewNoteMode"), "新しいノートのモード");
  assert.equal(setHostLang("en-GB"), "en");
  assert.equal(setHostLang("zh-TW"), "zh-Hant");
  assert.equal(setHostLang("pt"), "en");
  assert.equal(ht("engineFailed", { mode: "codex", error: "boom" }), "Claude Note CLI: the codex mode could not start: boom");
  setHostLang("en");
});

test("the Claude Code engine is the published 0.6.2 code: regenerating it gives the committed file, and only the lines its listed edits replace differ", () => {
  const vendor = readFileSync("vendor/claude-note-cli-0.6.2/main.js");
  assert.equal(createHash("sha256").update(vendor).digest("hex"), "7185800aae5218772cd523ffa0f0adf74cbd946b29ccf5c2f8892822641ffbc7");
  const dir = mkdtempSync(join(tmpdir(), "engine-"));
  try {
    mkdirSync(join(dir, "src", "modes", "claude"), { recursive: true });
    copyFileSync("scripts/extract-claude-0.6.2.mjs", join(dir, "extract.mjs"));
    const r = spawnSync(process.execPath, [join(dir, "extract.mjs"), join(process.cwd(), "vendor/claude-note-cli-0.6.2/main.js")], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    const regenerated = readFileSync(join(dir, "src", "modes", "claude", "engine062.cjs"), "utf8");
    const committed = readFileSync("src/modes/claude/engine062.cjs", "utf8");
    assert.equal(regenerated, committed, "src/modes/claude/engine062.cjs is not what the script makes from 0.6.2");
    // every 0.6.2 plugin source line (outside xterm.js) is in the engine, except the lines the script's edits replace
    const orig = vendor.toString("utf8").split("\n");
    const xs = orig.findIndex((l) => l === "// node_modules/@xterm/xterm/lib/xterm.js");
    const xe = orig.findIndex((l) => l === "// src/ui/terminalView.js");
    const kept = [...orig.slice(1, xs), ...orig.slice(xe)];
    const eng = new Set(committed.split("\n"));
    const missing = [...new Set(kept.filter((l) => !eng.has(l)).map((l) => l.trim()))];
    assert.deepEqual(missing, [
      "import_xterm = __toESM(require_xterm(), 1);",
      "import_addon_fit = __toESM(require_addon_fit(), 1);",
      "function runKeyExtension(h4) {",
      "return handleRunKey(\"editor\", event, view, h4);",
      "root.append(msg);",
      "root.append(footer);",
      "function triggerEnterExtension(suggest, getTrigger, launch) {",
      "keydown: (event, view) => handleTriggerEnter(event, view, suggest, getTrigger, launch)",
      "if (this.starting.size >= limit) {",
      "var NoteCliPlugin = class extends import_obsidian9.Plugin {",
      "for (const callout of Array.from(callouts)) {",
      "if (panel && blocks.some((b3) => b3.marker?.state === \"running\")) {",
      "} else if (blocks.some((b3) => isOutputTampered(sectionLines, b3))) {",
      "if (!view) return;",
      "this.registerEditorExtension(runKeyExtension(keys));",
      "this.registerEditorExtension(triggerEnterExtension(triggerSuggest, () => this.conf.trigger, launchFromView));",
      "if (!u2.docChanged) return;",
      "const cm = view?.editor?.cm;",
      "if (view?.file && cm === u2.view) this.controller.noteUserEdit(view.file.path, u2.state.doc.toString());",
      "super(app, plugin);",
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("keys belong to where they are pressed: a screen tab, a note's tab, or else the active note", async () => {
  const { keyOwner, SCREEN_VIEW_MODES } = await import("../../src/host/keys");
  assert.equal(keyOwner({ leafType: "note-cli-codex-terminal", leafNoteMode: null }, "claude"), "codex");
  assert.equal(keyOwner({ leafType: "note-cli-terminal", leafNoteMode: null }, "codex"), "claude");
  assert.equal(keyOwner({ leafType: "markdown", leafNoteMode: "codex" }, "claude"), "codex");
  assert.equal(keyOwner({ leafType: "markdown", leafNoteMode: null }, "claude"), "claude");
  assert.equal(keyOwner({ leafType: null, leafNoteMode: null }, "codex"), "codex");
  assert.equal(keyOwner({ leafType: "graph", leafNoteMode: null }, "codex"), "codex");
  assert.deepEqual(Object.values(SCREEN_VIEW_MODES).sort(), ["claude", "codex"]);
});

test("EngineBase: window- and document-wide key listeners hear only their mode's keys; others are left alone", async () => {
  const { EngineBase, constructEngine } = await import("../../src/host/engine");
  let owner: "claude" | "codex" = "codex";
  const host: any = { plugin: {}, keyOwner: () => owner };
  const engine = constructEngine(host, "claude", () => new (EngineBase as any)({}, { id: "note-cli" }));
  const listeners: Array<{ type: string; fn: (ev: unknown) => unknown }> = [];
  const win: any = { addEventListener: (type: string, fn: any) => listeners.push({ type, fn }), removeEventListener: () => void 0 };
  win.window = win;
  const doc: any = { nodeType: 9, addEventListener: (type: string, fn: any) => listeners.push({ type, fn }), removeEventListener: () => void 0 };
  const el: any = { addEventListener: (type: string, fn: any) => listeners.push({ type, fn }), removeEventListener: () => void 0 };
  const heard: string[] = [];
  engine.registerDomEvent(win, "keydown", () => void heard.push("win-keydown"));
  engine.registerDomEvent(doc, "keyup", () => void heard.push("doc-keyup"));
  engine.registerDomEvent(win, "click", () => void heard.push("win-click"));
  engine.registerDomEvent(el, "keydown", () => void heard.push("el-keydown"));
  for (const l of listeners) l.fn({ type: l.type });
  // a Codex key: the Claude Code engine's wide key listeners stay silent; clicks and element listeners run
  assert.deepEqual(heard, ["win-click", "el-keydown"]);
  heard.length = 0;
  owner = "claude";
  for (const l of listeners) l.fn({ type: l.type });
  assert.deepEqual(heard, ["win-keydown", "doc-keyup", "win-click", "el-keydown"]);
});
