/**
 * The whole plugin (src/main.ts) with both engines, against a real folder as the vault
 * (test/fakes/obsidian.ts), the real `claude` and `codex`, and stand-ins for their APIs:
 * Messages (fixtures/mock_messages.py) and Responses (fixtures/mock_responses.py).
 * Skipped when either program is missing.
 *
 * The environment is emptied first: this machine's own CLAUDE_* / ANTHROPIC_* variables would
 * otherwise send Claude Code elsewhere (stage 0 found that a host-managed provider overrides
 * settings.json).
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { createServer } from "node:net";
import { makeApp, notices, TFile, Plugin as FakePlugin, settingLog } from "../fakes/obsidian";

const onPath = (name: string) => (process.env.PATH ?? "").split(delimiter).map((d) => join(d, name)).find((p) => existsSync(p));
const CLAUDE = process.env.CLAUDE_BIN ?? onPath("claude") ?? "claude";
const CODEX = process.env.CODEX_BIN ?? onPath("codex") ?? "codex";
const FIXTURES = join(process.cwd(), "test", "integration", "fixtures");
const skip = !existsSync(CLAUDE) || !existsSync(CODEX) ? "claude or codex missing" : false;

// --- DOM stand-ins (as in controller.test.ts) ---
function stub(): any {
  const f: any = function () {};
  return new Proxy(f, {
    get: (_t, k) => (k === Symbol.iterator ? function* () {} : k === Symbol.toPrimitive ? () => "" : k === "then" ? undefined : k === "length" ? 0 : stub()),
    set: () => true,
    apply: () => stub(),
    construct: () => stub(),
  });
}
const pad = (n: number) => String(n).padStart(2, "0");
Object.defineProperty(globalThis, "navigator", { value: { clipboard: { writeText: async () => void 0 }, platform: "Linux", userAgent: "Mozilla/5.0 (X11; Linux x86_64) Obsidian/1.11.4", language: "en" }, configurable: true });
(globalThis as any).document = { createElement: () => stub(), body: stub(), activeElement: null, querySelector: () => null, addEventListener: () => void 0, removeEventListener: () => void 0 };
(globalThis as any).createEl = () => stub();
(globalThis as any).createDiv = () => stub();
(globalThis as any).createSpan = () => stub();
(globalThis as any).activeDocument = (globalThis as any).document;
(globalThis as any).window = {
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  addEventListener: () => void 0,
  removeEventListener: () => void 0,
  moment: () => {
    const d = new Date();
    const m: any = {
      locale: () => m,
      format: (fmt: string) =>
        fmt.replace("YYYY", String(d.getFullYear())).replace("MM", pad(d.getMonth() + 1)).replace("DD", pad(d.getDate())).replace("HH", pad(d.getHours())).replace("mm", pad(d.getMinutes())).replace("ss", pad(d.getSeconds())),
    };
    return m;
  },
};
(globalThis as any).activeWindow = (globalThis as any).window;

const MANIFEST = { id: "note-cli", name: "Claude Note CLI", version: "0.7.0", minAppVersion: "1.11.4", author: "Matthew", description: "", isDesktopOnly: true };

let root = "", vault = "", home = "";
let mocks: ChildProcess[] = [];
let messagesLog = "", responsesLog = "";
const recorded: Array<{ mode: string; suggest: any }> = [];

async function freePort(): Promise<number> {
  return new Promise((res) => {
    const s = createServer().listen(0, "127.0.0.1", () => {
      const p = (s.address() as any).port;
      s.close(() => res(p));
    });
  });
}
async function waitPort(port: number) {
  for (let i = 0; i < 60; i++) {
    if (spawnSync("python3", ["-c", `import socket;s=socket.socket();s.connect(("127.0.0.1",${port}))`]).status === 0) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`port ${port} did not open`);
}

/** The fake app with working workspace / metadata events and an active file the tests can set. */
function makeHostApp(base: string, enabledPlugins: string[] = []) {
  const app = makeApp(base);
  const handlers = new Map<string, Array<(...a: unknown[]) => void>>();
  const on = (name: string, fn: (...a: unknown[]) => void) => {
    (handlers.get(name) ?? handlers.set(name, []).get(name)!).push(fn);
    return { off: () => handlers.set(name, (handlers.get(name) ?? []).filter((f) => f !== fn)) };
  };
  let active: TFile | null = null;
  app.workspace = {
    ...app.workspace,
    on,
    onLayoutReady: (fn: () => void) => fn(),
    getActiveFile: () => active,
    getLeavesOfType: () => [],
    detachLeavesOfType: () => void 0,
    activeLeaf: null,
  };
  app.metadataCache.on = on;
  app.vault.on = on;
  app.plugins = { enabledPlugins: new Set(enabledPlugins) };
  return {
    app,
    setActive(f: TFile | null) {
      active = f;
      for (const fn of handlers.get("active-leaf-change") ?? []) fn(null);
    },
  };
}

async function loadPlugin(data: unknown, enabledPlugins: string[] = []) {
  const { default: NoteCliPlugin } = await import("../../src/main");
  const h = makeHostApp(vault, enabledPlugins);
  const plugin: any = new (NoteCliPlugin as any)(h.app, MANIFEST);
  (plugin as FakePlugin).data = data;
  plugin.load();
  // onload is async: wait for the engines to have started
  for (let i = 0; i < 100 && plugin.engines.size + (plugin as any).off.size < 2; i++) await new Promise((r) => setTimeout(r, 50));
  await new Promise((r) => setTimeout(r, 200));
  return { plugin, ...h };
}

before(async () => {
  if (skip) return;
  // an empty environment except what the programs need
  const keep = { PATH: [dirname(process.execPath), dirname(CLAUDE), dirname(CODEX), "/usr/local/bin", "/usr/bin", "/bin"].join(delimiter) };
  for (const k of Object.keys(process.env)) delete process.env[k];
  Object.assign(process.env, keep);
  root = realpathSync(mkdtempSync(join(tmpdir(), "nchost-")));
  vault = join(root, "vault");
  home = join(root, "home");
  for (const d of [vault, join(vault, ".obsidian"), join(home, ".claude"), join(home, ".codex"), join(home, ".cache")]) mkdirSync(d, { recursive: true });
  process.env.HOME = home;
  process.env.SHELL = "/bin/sh";
  process.env.XDG_CACHE_HOME = join(home, ".cache");
  messagesLog = join(root, "messages.jsonl");
  responsesLog = join(root, "responses.jsonl");
  const mp = await freePort();
  const rp = await freePort();
  mocks.push(spawn("python3", [join(FIXTURES, "mock_messages.py"), String(mp), messagesLog, "HOST-CLAUDE-REPLY"], { stdio: "ignore" }));
  mocks.push(spawn("python3", [join(FIXTURES, "mock_responses.py"), String(rp)], { stdio: "ignore", env: { ...process.env, MOCK_LOG: responsesLog } }));
  await waitPort(mp);
  await waitPort(rp);
  writeFileSync(join(home, ".claude", "settings.json"), JSON.stringify({ env: { ANTHROPIC_BASE_URL: `http://127.0.0.1:${mp}`, ANTHROPIC_AUTH_TOKEN: "host-test", ANTHROPIC_MODEL: "mock-model" } }));
  writeFileSync(join(home, ".claude.json"), JSON.stringify({ hasCompletedOnboarding: true }));
  writeFileSync(join(home, ".codex", "config.toml"), `model = "gpt-5.5-codex"\nmodel_provider = "mock"\n[model_providers.mock]\nname = "Mock"\nbase_url = "http://127.0.0.1:${rp}/v1"\nwire_api = "responses"\nenv_key = "MOCK_KEY"\n`);
  process.env.MOCK_KEY = "k";
  process.env.CODEX_HOME = join(home, ".codex");
  // record which engine registered each suggestion
  const { EngineBase } = await import("../../src/host/engine");
  const orig = EngineBase.prototype.registerEditorSuggest;
  EngineBase.prototype.registerEditorSuggest = function (this: any, s: any) {
    recorded.push({ mode: this.mode, suggest: s });
    return orig.call(this, s);
  };
});

after(() => {
  for (const m of mocks) m.kill();
  if (root) rmSync(root, { recursive: true, force: true });
});

const fileOf = (app: any, name: string): TFile => app.vault.getAbstractFileByPath(name);
const read = (name: string) => readFileSync(join(vault, name), "utf8");

test("both engines start inside the one plugin, without clashing registrations", { skip }, async () => {
  const { plugin } = await loadPlugin({ settingsVersion: 3, claudePath: CLAUDE, trigger: "/cc" });
  try {
    assert.deepEqual([...plugin.engines.keys()].sort(), ["claude", "codex"]);
    assert.equal(plugin.off.size, 0, [...plugin.off.values()].join("; "));
    const ids: string[] = plugin.commands.map((c: any) => c.id);
    // the Claude Code mode keeps 0.6.2's IDs (hotkeys keep working)
    for (const id of ["new-session-note", "ask", "focus-input", "run-input", "extract-output", "open-screen", "shortcut-help", "abort"]) assert.ok(ids.includes(`note-cli:${id}`), id);
    // Codex's are prefixed and named
    const codex = plugin.commands.filter((c: any) => c.id.startsWith("note-cli:codex-"));
    assert.equal(codex.length, 11);
    assert.ok(codex.every((c: any) => c.name.startsWith("Codex: ")));
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual([...plugin.views.keys()].sort(), ["note-cli-codex-terminal", "note-cli-terminal"]);
    // one settings tab, with both modes' settings drawn into it
    assert.equal(plugin.settingTabs.length, 1);
    settingLog.length = 0;
    plugin.settingTabs[0].display();
    const headings = settingLog.filter((s) => s.heading).map((s) => s.name);
    assert.deepEqual(headings.slice(0, 1), ["Common"]);
    assert.ok(headings.includes("Claude Code") && headings.includes("Codex"), headings.join(","));
    assert.ok(settingLog.length > 20, "both engines drew their settings");
    // 0.6.2's three status items and 0.4.2's two
    assert.equal(plugin.statusItems.length, 5);
  } finally {
    plugin.unload();
  }
});

test("0.6.2's data.json is read as the Claude Code section; saving writes sections and the 0.6.2 mirror", { skip }, async () => {
  const old = { settingsVersion: 3, claudePath: CLAUDE, trigger: "/zz", blockedFolders: "Private" };
  const { plugin } = await loadPlugin(old);
  try {
    assert.equal(plugin.dataMigration, "from-0.6");
    const claude = plugin.engines.get("claude");
    const codex = plugin.engines.get("codex");
    assert.equal(claude.conf.trigger, "/zz");
    assert.equal(claude.conf.blockedFolders, "Private");
    // Codex starts from its own defaults, not from the Claude Code settings
    assert.notEqual(codex.conf.trigger, "/zz");
    claude.conf.trigger = "/yy";
    await claude.saveSettings();
    codex.conf.trigger = "/cx";
    await codex.saveSettings();
    const file = plugin.data;
    assert.equal(file.schema, 7);
    assert.equal(file.claude.trigger, "/yy");
    assert.equal(file.codex.trigger, "/cx");
    assert.equal(file.trigger, "/yy", "0.6.2 reads the top level");
    assert.equal(file.common.newNoteMode, "claude");
    // loading what was saved gives the same settings back
    const again = await loadPlugin(file);
    try {
      assert.equal(again.plugin.dataMigration, "current");
      assert.equal(again.plugin.engines.get("claude").conf.trigger, "/yy");
      assert.equal(again.plugin.engines.get("codex").conf.trigger, "/cx");
    } finally {
      again.plugin.unload();
    }
  } finally {
    plugin.unload();
  }
});

test("status bar items and suggestions follow the active note's mode", { skip }, async () => {
  writeFileSync(join(vault, "cl.md"), "---\nnotecli: session\n---\n\n```ncli\n\n```\n");
  writeFileSync(join(vault, "cx.md"), "---\ncxnote: session\n---\n\n```cxcli\n\n```\n");
  writeFileSync(join(vault, "plain.md"), "just a note\n");
  recorded.length = 0;
  const { plugin, app, setActive } = await loadPlugin({ settingsVersion: 3, claudePath: CLAUDE });
  try {
    const items = plugin.statusItems as any[];
    const visible = () => items.map((el) => !el.hasClass("notecli-status-hidden"));
    const claudeItems = items.filter((el) => el.hasClass("notecli-status-claude"));
    const codexItems = items.filter((el) => el.hasClass("notecli-status-codex"));
    assert.equal(claudeItems.length, 3);
    assert.equal(codexItems.length, 2);
    setActive(fileOf(app, "cx.md"));
    assert.ok(claudeItems.every((el) => el.hasClass("notecli-status-hidden")));
    assert.ok(codexItems.every((el) => !el.hasClass("notecli-status-hidden")));
    setActive(fileOf(app, "cl.md"));
    assert.ok(claudeItems.every((el) => !el.hasClass("notecli-status-hidden")));
    assert.ok(codexItems.every((el) => el.hasClass("notecli-status-hidden")));
    // an ordinary note follows "mode for new notes"
    setActive(fileOf(app, "plain.md"));
    assert.ok(claudeItems.every((el) => !el.hasClass("notecli-status-hidden")));
    await (plugin as any).store.setCommon({ newNoteMode: "codex" });
    (plugin as any).refreshStatus();
    assert.ok(codexItems.every((el) => !el.hasClass("notecli-status-hidden")), String(visible()));
    // suggestions: each engine's stay silent in the other mode's notes
    const byMode = (m: string) => recorded.filter((r) => r.mode === m).map((r) => r.suggest);
    assert.ok(byMode("claude").length >= 4 && byMode("codex").length >= 3);
    const cursor = { line: 5, ch: 0 };
    const editor: any = { getLine: () => "", getValue: () => "", lineCount: () => 8, getCursor: () => cursor };
    for (const s of byMode("claude")) assert.equal(s.onTrigger(cursor, editor, fileOf(app, "cx.md")), null);
    for (const s of byMode("codex")) assert.equal(s.onTrigger(cursor, editor, fileOf(app, "cl.md")), null);
    // in an ordinary note, only the mode for new notes (now Codex) answers the trigger
    for (const s of byMode("claude")) assert.equal(s.onTrigger(cursor, editor, fileOf(app, "plain.md")), null);
  } finally {
    plugin.unload();
  }
});

test("with Codex Note CLI enabled in the vault, the Codex mode stays off and says why", { skip }, async () => {
  notices.length = 0;
  const { plugin } = await loadPlugin({ settingsVersion: 3, claudePath: CLAUDE }, ["codex-note-cli"]);
  try {
    assert.deepEqual([...plugin.engines.keys()], ["claude"]);
    assert.match(plugin.off.get("codex"), /Codex Note CLI is enabled/);
    assert.ok(notices.some((n) => /Codex Note CLI is enabled/.test(n)));
    assert.ok(!plugin.commands.some((c: any) => c.id.startsWith("note-cli:codex-")));
    settingLog.length = 0;
    plugin.settingTabs[0].display();
    assert.ok(settingLog.some((s) => s.heading && s.name === "Codex"));
  } finally {
    plugin.unload();
  }
});

test("a Claude Code note runs through the host: the real claude answers from the Messages stand-in", { skip }, async () => {
  writeFileSync(join(vault, "run-cl.md"), "---\nnotecli: session\n---\n\n```ncli\nsay hello\n```\n");
  const { plugin, app } = await loadPlugin({ settingsVersion: 3, claudePath: CLAUDE, loadMcp: false });
  try {
    const claude = plugin.engines.get("claude");
    await claude.controller.runFile(fileOf(app, "run-cl.md"));
    for (let i = 0; i < 300 && claude.controller.isBusy("run-cl.md"); i++) await new Promise((r) => setTimeout(r, 100));
    const text = read("run-cl.md");
    assert.match(text, /HOST-CLAUDE-REPLY/, text);
    assert.match(text, /notecli-session:/);
    const sent = readFileSync(messagesLog, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((d) => d.method === "POST" && d.path.includes("/v1/messages"));
    assert.ok(sent.length >= 1);
    assert.ok(sent.every((d) => d.auth === "Bearer host-test"));
  } finally {
    plugin.unload();
  }
});

test("a Codex note runs through the host: the real codex answers from the Responses stand-in", { skip }, async () => {
  writeFileSync(join(vault, "run-cx.md"), "---\ncxnote: session\n---\n\n```cxcli\nsay hello\n```\n");
  const { plugin, app } = await loadPlugin({ schema: 7, common: { newNoteMode: "claude" }, claude: { settingsVersion: 3, claudePath: CLAUDE }, codex: { codexPath: CODEX } });
  try {
    const codex = plugin.engines.get("codex");
    await codex.controller.runFile(fileOf(app, "run-cx.md"));
    for (let i = 0; i < 300 && codex.controller.isBusy?.("run-cx.md"); i++) await new Promise((r) => setTimeout(r, 100));
    const text = read("run-cx.md");
    assert.match(text, /Hello from mock/, text);
    assert.match(text, /cxnote-thread:/);
  } finally {
    plugin.unload();
  }
});

test("a mode whose engine fails to start is switched off and unloaded; the other mode keeps working", { skip }, async () => {
  const { default: CodexEngine } = await import("../../src/modes/codex/engine");
  const proto = CodexEngine.prototype as any;
  const original = proto.onload;
  proto.onload = async function (this: any) {
    // register something first, then fail, as a half-started engine would
    this.register(() => (this.cleanedUp = true));
    (globalThis as any).__failedEngine = this;
    throw new Error("simulated start failure");
  };
  notices.length = 0;
  let plugin: any;
  try {
    ({ plugin } = await loadPlugin({ settingsVersion: 3, claudePath: CLAUDE }));
    assert.deepEqual([...plugin.engines.keys()], ["claude"]);
    assert.match(plugin.off.get("codex"), /simulated start failure/);
    assert.ok(notices.some((n) => /the codex mode could not start: simulated start failure/.test(n)));
    assert.ok(plugin.isModeOn("claude") && !plugin.isModeOn("codex"));
    assert.equal((globalThis as any).__failedEngine.cleanedUp, true, "what it registered was undone");
  } finally {
    proto.onload = original;
    plugin?.unload();
  }
});
