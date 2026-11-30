/**
 * The chat panel's view (src/panel/view.ts) on jsdom with the real CodeMirror input, the real
 * `claude` and the tool stand-in (test/integration/fixtures/mock_tools.py), on a fake vault in a
 * real folder. Skipped when claude is missing.
 */
import "./_jsdom";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { createServer } from "node:net";
import { makeApp } from "../fakes/obsidian";
import { ChatPanelView } from "../../src/panel/view";
import { PANEL_DEFAULTS, type PanelSettings } from "../../src/host/data";
import { setPanelLang } from "../../src/panel/i18n";
import { parseTurns } from "../../src/note/turns";

const CLAUDE = process.env.CLAUDE_BIN ?? (process.env.PATH ?? "").split(delimiter).map((d) => join(d, "claude")).find((p) => existsSync(p)) ?? "claude";
const skip = !existsSync(CLAUDE) ? "claude missing" : false;
const FIXTURES = join(process.cwd(), "test", "integration", "fixtures");
let root = "", vault = "", home = "";
let mock: ChildProcess | null = null;
let env: NodeJS.ProcessEnv = {};
(globalThis as any).createEl = (tag: string) => document.createElement(tag);
(globalThis as any).createDiv = () => document.createElement("div");

before(async () => {
  if (skip) return;
  root = realpathSync(mkdtempSync(join(tmpdir(), "cpanel-")));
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
    if (Date.now() > end) throw new Error(`timed out: ${what}`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

function openView(settings: Partial<PanelSettings> = {}) {
  const app = makeApp(vault);
  const status: Array<string | null> = [];
  const engine = { conf: { model: "", blockedFolders: "Private", defaultCwd: "" }, detectCached: async () => ({ path: CLAUDE, env }), controller: { buildChildEnv: (e: NodeJS.ProcessEnv) => ({ ...e }) } };
  const view = new ChatPanelView({ app } as any, { claudeEngine: () => engine as any, settings: () => ({ ...PANEL_DEFAULTS, ...settings }), setStatus: (t) => status.push(t) });
  const contentEl = document.createElement("div");
  document.body.append(contentEl);
  (view as any).contentEl = contentEl;
  (view as any).app = app;
  return { view, contentEl, status, conv: () => (view as any).conversation as { busy: boolean; session: string | null } };
}

/** Types into the panel's input and presses Enter, as the user would. */
function type(contentEl: HTMLElement, view: ChatPanelView, text: string): void {
  const cm = (view as any).input;
  cm.dispatch({ changes: { from: 0, to: cm.state.doc.length, insert: text } });
  cm.contentDOM.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
}

test("a chat in the panel goes into an ordinary note after its text; an edit asks with the Codex card; the switch stops writing", { skip, timeout: 120000 }, async () => {
  setPanelLang("en-GB");
  writeFileSync(join(vault, "Plan.md"), "# Plan\n\nIntro.\n");
  const { view, contentEl, status, conv } = openView();
  await view.onOpen();
  await view.bindNote("Plan.md");
  assert.match(contentEl.querySelector(".notecli-panel-chip")!.textContent!, /Plan/);
  assert.equal(status[status.length - 1], "✎ Writing into the note");

  // 1. a turn: shown in the panel, written into the note after "Intro." as plain text
  type(contentEl, view, "hello");
  await until("first turn", () => !conv().busy && /REPLY:hello/.test(contentEl.textContent ?? ""));
  let note = readFileSync(join(vault, "Plan.md"), "utf8");
  assert.ok(note.startsWith("# Plan\n\nIntro.\n"), note);
  const turns = parseTurns(note);
  assert.equal(turns.length, 1);
  assert.equal(turns[0].content.reply.trim(), "REPLY:hello");
  assert.match(contentEl.querySelector(".notecli-panel-user .notecli-panel-meta")!.textContent!, /^You · \d\d:\d\d$/);

  // 2. Claude Code edits the note: an approval card in the panel; allowing it lets the edit through
  type(contentEl, view, `EDIT:${join(vault, "Plan.md")}|Intro.|Intro, edited.`);
  await until("approval card", () => contentEl.querySelector(".notecli-panel-cards .cxcli-card") !== null);
  const card = contentEl.querySelector(".notecli-panel-cards .cxcli-card")!;
  assert.match(card.textContent ?? "", /Plan\.md/);
  const allow = [...card.querySelectorAll("button")].find((b) => b.classList.contains("mod-cta"))!;
  allow.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await until("edit turn", () => !conv().busy && /EDITED/.test(contentEl.textContent ?? ""));
  note = readFileSync(join(vault, "Plan.md"), "utf8");
  assert.match(note, /Intro, edited\./);
  assert.equal(parseTurns(note).length, 2);
  assert.equal(contentEl.querySelector(".notecli-panel-cards")!.children.length, 0);

  // 3. the switch off: the turn is shown, not written
  (contentEl.querySelector(".notecli-panel-reflect") as HTMLButtonElement).dispatchEvent(new MouseEvent("click", { bubbles: true }));
  assert.equal(status[status.length - 1], "○ Not writing into the note");
  type(contentEl, view, "quiet");
  await until("quiet turn", () => !conv().busy && /REPLY:quiet/.test(contentEl.textContent ?? ""));
  assert.equal(parseTurns(readFileSync(join(vault, "Plan.md"), "utf8")).length, 2);

  // 4. the blocked folder is refused before any card
  writeFileSync(join(vault, "Private", "s.md"), "SECRET\n");
  type(contentEl, view, `EDIT:${join(vault, "Private", "s.md")}|SECRET|LEAKED`);
  await until("blocked turn", () => !conv().busy && /EDITED|REPLY|stopped/.test(contentEl.textContent?.split("LEAKED").pop() ?? ""), 60000);
  assert.equal(readFileSync(join(vault, "Private", "s.md"), "utf8"), "SECRET\n");

  // 5. opening the panel on the note again continues the same Claude Code session
  const session = conv().session;
  await view.onClose();
  const again = openView();
  await again.view.onOpen();
  await again.view.bindNote("Plan.md");
  assert.equal(again.conv().session, session);
  await again.view.onClose();
  setPanelLang("en");
});
