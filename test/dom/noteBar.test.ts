/**
 * The input bar (src/bar/noteBar.ts) on jsdom with the real CodeMirror input, the real `claude` and
 * the tool stand-in (test/integration/fixtures/mock_tools.py), on a fake vault in a real folder.
 * Skipped when claude is missing.
 */
import "./_jsdom";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { createServer } from "node:net";
import { makeApp, MarkdownView, Menu } from "../fakes/obsidian";
import { NoteBar, splitFlagsLine } from "../../src/bar/noteBar";
import { PANEL_DEFAULTS, type PanelSettings } from "../../src/host/data";
import { setPanelLang } from "../../src/panel/i18n";
import { parseTurns } from "../../src/note/turns";
import { shortDetail } from "../../src/panel/complete";
import { suggestField } from "../../src/panel/inputEditor";

const CLAUDE = process.env.CLAUDE_BIN ?? (process.env.PATH ?? "").split(delimiter).map((d) => join(d, "claude")).find((p) => existsSync(p)) ?? "claude";
const skip = !existsSync(CLAUDE) ? "claude missing" : false;
const FIXTURES = join(process.cwd(), "test", "integration", "fixtures");
let root = "", vault = "", home = "";
let mock: ChildProcess | null = null;
let env: NodeJS.ProcessEnv = {};
(globalThis as any).createEl = (tag: string) => document.createElement(tag);
(globalThis as any).createDiv = () => document.createElement("div");
(HTMLElement.prototype as any).instanceOf = function (c: any) { return this instanceof c; };

before(async () => {
  if (skip) return;
  root = realpathSync(mkdtempSync(join(tmpdir(), "cbar-")));
  vault = join(root, "vault");
  home = join(root, "home");
  for (const d of [vault, join(vault, "Private"), join(home, ".claude")]) mkdirSync(d, { recursive: true });
  const port: number = await new Promise((r) => { const s = createServer().listen(0, "127.0.0.1", () => { const p = (s.address() as any).port; s.close(() => r(p)); }); });
  mock = spawn("python3", [join(FIXTURES, "mock_tools.py"), String(port), join(root, "log.jsonl")], { stdio: "ignore" });
  for (let i = 0; i < 50; i++) {
    if (spawnSync("python3", ["-c", `import socket;s=socket.socket();s.connect(("127.0.0.1",${port}))`]).status === 0) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  writeFileSync(join(home, ".claude", "settings.json"), JSON.stringify({ env: { ANTHROPIC_BASE_URL: `http://127.0.0.1:${port}`, ANTHROPIC_AUTH_TOKEN: "t", ANTHROPIC_MODEL: "mock-model" } }));
  writeFileSync(join(home, ".claude.json"), JSON.stringify({ hasCompletedOnboarding: true }));
  env = { PATH: [dirname(process.execPath), dirname(CLAUDE), "/usr/bin", "/bin"].join(delimiter), HOME: home };
});
after(() => {
  mock?.kill();
  if (root) rmSync(root, { recursive: true, force: true });
});

async function until(what: string, ok: () => boolean, ms = 60000): Promise<void> {
  const end = Date.now() + ms;
  while (!ok()) {
    if (Date.now() > end) throw new Error(`timed out: ${what} — ${document.querySelector(".notecli-bar-status")?.textContent ?? ""} — ${existsSync(join(vault, "Other.md")) ? readFileSync(join(vault, "Other.md"), "utf8").slice(-700) : ""}`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

/** A bar over a fake workspace whose active note can be switched. */
function openBar(initial: Partial<PanelSettings> = {}) {
  const app = makeApp(vault);
  let settings: PanelSettings = { ...PANEL_DEFAULTS, ...initial };
  const views = new Map<string, MarkdownView>();
  let active: MarkdownView | null = null;
  const handlers: Record<string, Array<() => void>> = {};
  app.workspace.getActiveViewOfType = () => active;
  app.workspace.on = (name: string, fn: () => void) => ((handlers[name] ??= []).push(fn), {});
  const show = (path: string) => {
    let v = views.get(path);
    if (!v) {
      v = new MarkdownView();
      v.file = app.vault.getAbstractFileByPath(path);
      v.contentEl = document.createElement("div");
      document.body.append(v.contentEl);
      views.set(path, v);
    }
    active = v;
    for (const fn of handlers["active-leaf-change"] ?? []) fn();
    return v.contentEl as HTMLElement;
  };
  const visible: boolean[] = [];
  const engine = {
    conf: { model: "", blockedFolders: "Private", defaultCwd: "" },
    detectCached: async () => ({ path: CLAUDE, env }),
    controller: { buildChildEnv: (e: NodeJS.ProcessEnv) => ({ ...e }), commandsFor: async () => [{ name: "review", description: "Review the changes on the current branch. This sentence is long and must not be shown in the list, because the list shows one short line per command." }] },
    cliComplete: (before: string) => (before.startsWith("--mo") ? { from: 0, query: before, items: [{ label: "--model", insert: "--model ", hint: "<model>", desc: "Set the model for this session." }] } : null),
  };
  const bar = new NoteBar(app, {
    claudeEngine: () => engine as any,
    codexLaunch: () => null,
    settings: () => settings,
    saveSettings: (p) => void (settings = { ...settings, ...p }),
    onVisibility: (s) => void visible.push(s),
  });
  const b = bar as any;
  return { bar, app, show, visible, settings: () => settings, input: () => b.input, root: () => b.els.root as HTMLElement, busy: () => bar.busy, conv: () => b.conversation as { session: string | null } };
}

function type(cm: any, text: string, send = true): void {
  cm.dispatch({ changes: { from: 0, to: cm.state.doc.length, insert: text }, selection: { anchor: text.length } });
  if (send) cm.contentDOM.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
}

test("flags line and short descriptions", () => {
  assert.deepEqual(splitFlagsLine("--model opus\nfix it"), { flags: ["--model", "opus"], prompt: "fix it" });
  assert.deepEqual(splitFlagsLine("--version"), { flags: ["--version"], prompt: "" });
  assert.equal(splitFlagsLine("hello --x"), null);
  assert.equal(shortDetail("Review the changes. More text follows here."), "Review the changes.");
  assert.ok([...shortDetail("x".repeat(200))].length <= 60);
});

test("the bar: the conversation goes into the open note, prompt shown; always-allow; it follows the active note; CLI commands; completion", { skip, timeout: 180000 }, async () => {
  setPanelLang("en");
  writeFileSync(join(vault, "Plan.md"), "# Plan\n\nIntro.\n");
  writeFileSync(join(vault, "Other.md"), "# Other\n\nAn existing note.\n");
  const t = openBar();
  const el = t.show("Plan.md");
  t.bar.load();
  await until("bound", () => t.conv() !== null && el.contains(t.root()));
  assert.ok(el.querySelector(".notecli-bar-mic"), "the microphone is in the bar");
  assert.ok(el.querySelector(".notecli-bar-model"), "the model menu is in the bar");

  // 1. a turn is written into the note: the prompt in an open callout, the reply as plain text
  type(t.input(), "hello");
  await until("first turn", () => !t.busy() && /REPLY:hello/.test(readFileSync(join(vault, "Plan.md"), "utf8")));
  let note = readFileSync(join(vault, "Plan.md"), "utf8");
  assert.ok(note.startsWith("# Plan\n\nIntro.\n"), note);
  assert.match(note, /^> \[!quote\] Prompt\n> hello$/m, "the prompt is shown, not folded");
  assert.equal(parseTurns(note).length, 1);
  assert.equal(parseTurns(note)[0].content.reply.trim(), "REPLY:hello");

  // 2. an edit asks with a card that offers "always"; with it checked, the next edit of the kind does not ask
  type(t.input(), `EDIT:${join(vault, "Plan.md")}|Intro.|Intro, edited.`);
  await until("approval card", () => el.querySelector(".notecli-bar-cards .cxcli-card") !== null);
  const card = el.querySelector(".notecli-bar-cards .cxcli-card")!;
  const always = card.querySelector(".cxcli-card-always-box") as HTMLInputElement | null;
  assert.ok(always, "the card offers to always allow operations of this kind");
  always.checked = true;
  [...card.querySelectorAll("button")].find((b) => b.classList.contains("mod-cta"))!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await until("edit turn", () => !t.busy() && /Intro, edited\./.test(readFileSync(join(vault, "Plan.md"), "utf8")));
  type(t.input(), `EDIT:${join(vault, "Plan.md")}|Intro, edited.|Intro, twice.`);
  await until("second edit, no card", () => !t.busy() && /Intro, twice\./.test(readFileSync(join(vault, "Plan.md"), "utf8")));
  assert.equal(el.querySelector(".notecli-bar-cards")!.children.length, 0);
  assert.equal(parseTurns(readFileSync(join(vault, "Plan.md"), "utf8")).length, 3);

  // 3. another, existing note becomes active: the bar moves there and writes there
  const el2 = t.show("Other.md");
  await until("moved", () => el2.contains(t.root()) && t.conv() !== null && (t.bar as any).notePath === "Other.md");
  type(t.input(), "second note");
  await until("turn in the other note", () => !t.busy() && /REPLY:second note/.test(readFileSync(join(vault, "Other.md"), "utf8")));
  assert.ok(readFileSync(join(vault, "Other.md"), "utf8").startsWith("# Other\n\nAn existing note.\n"));
  assert.equal(parseTurns(readFileSync(join(vault, "Plan.md"), "utf8")).length, 3);

  // 4. "claude …" runs the CLI once and writes what it printed
  type(t.input(), "claude --version");
  await until("cli", () => !t.busy() && /Claude Code/.test(readFileSync(join(vault, "Other.md"), "utf8")));
  assert.match(readFileSync(join(vault, "Other.md"), "utf8"), /> \[!quote\] Command\n> claude --version\n\n```text\n[\d.]+ \(Claude Code\)\n```/);

  // 5. completion: flags, the two CLIs, codex's commands, and one short line for a "/" command
  const items = async (text: string) => {
    type(t.input(), text, false);
    await new Promise((r) => setTimeout(r, 20));
    return t.input().state.field(suggestField).items as Array<{ label: string; insert: string; detail?: string }>;
  };
  assert.deepEqual((await items("--mo")).map((i) => i.label), ["--model <model>"]);
  assert.deepEqual((await items("c")).map((i) => i.label), ["claude", "codex"]);
  const codex = await items("codex ex");
  assert.ok(codex.some((i) => /^codex exec/.test(i.label) && i.detail), JSON.stringify(codex.slice(0, 3)));
  await items("/rev");
  const shown = el2.querySelector(".notecli-input-suggest-detail")!.textContent!;
  assert.equal(shown, "Review the changes on the current branch.");
  await items("");

  // 6. the model and effort menu: saved, and used from the next prompt
  (el2.querySelector(".notecli-bar-model") as HTMLButtonElement).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  const menu = Menu.last!;
  assert.ok(menu.items.some((i) => /sonnet/i.test(i.title)) && menu.items.some((i) => /high/.test(i.title)), menu.items.map((i) => i.title).join("|"));
  menu.items.find((i) => /: high$/.test(i.title))!.onClick();
  assert.equal(t.settings().effort, "high");
  assert.match(el2.querySelector(".notecli-bar-model")!.textContent!, /high/);
  type(t.input(), "with effort");
  await until("turn with effort", () => !t.busy() && /REPLY:with effort/.test(readFileSync(join(vault, "Other.md"), "utf8")));

  // 7. minimize and bring back
  (el2.querySelector(".notecli-bar-min") as HTMLButtonElement).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  assert.ok(t.root().classList.contains("is-minimized"));
  assert.equal(t.settings().barHidden, true);
  t.bar.toggle();
  assert.ok(!t.root().classList.contains("is-minimized"));
  assert.equal(t.visible[t.visible.length - 1], true);

  // 8. back on the first note: its own session is continued
  const s1 = parseTurns(readFileSync(join(vault, "Plan.md"), "utf8"))[0].marker.session;
  t.show("Plan.md");
  await until("back", () => (t.bar as any).notePath === "Plan.md" && t.conv()?.session === s1);
  t.bar.unload();
});
