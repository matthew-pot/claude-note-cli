/**
 * The 0.6.1 fixes carried into the Codex mode (spec 7th ed. 13.1): opening the screen is exclusive with
 * itself and with a note run; a note run waits for the screen's turns to be written in; stopping the
 * plugin hangs screens up (SIGHUP, then SIGKILL after 3 s), even when nobody reads the screen any more.
 * The harness is screen.test.ts's (real codex, mock Responses API, headless terminals).
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { createServer } from "node:net";
import { Terminal } from "@xterm/headless";
import { makeApp, modalAnswers, modalLog, notices, TFile } from "../fakes/obsidian";
import { TermSession, TermEnd } from "../../src/modes/codex/term/session";

const CODEX = process.env.CODEX_BIN ?? (process.env.PATH ?? "").split(delimiter).map((d) => join(d, "codex")).find((p) => existsSync(p)) ?? "codex";
const FIXTURES = join(process.cwd(), "test", "integration", "fixtures");
const skip = !existsSync(CODEX) ? "codex missing" : spawnSync("python3", ["-c", "import pty"]).status !== 0 ? "python3 with pty missing" : false;

const pad = (n: number) => String(n).padStart(2, "0");
(globalThis as any).document = { createElement: () => ({}), body: {}, activeElement: null, querySelector: () => null };
(globalThis as any).createEl = () => ({});
(globalThis as any).window = { setTimeout, clearTimeout, setInterval, clearInterval, moment: () => { const d = new Date(); const m: any = { locale: () => m, format: (f: string) => f.replace("YYYY", String(d.getFullYear())).replace("MM", pad(d.getMonth() + 1)).replace("DD", pad(d.getDate())).replace("HH", pad(d.getHours())).replace("mm", pad(d.getMinutes())).replace("ss", pad(d.getSeconds())) }; return m; } };

/** TermHost without a DOM: sessions drawn into headless terminals. */
class Headless {
  readonly screens = new Map<string, { session: TermSession; term: Terminal; ended: TermEnd | null }>();
  /** When false, ending does not report back (a crash of Obsidian, for the catch-up test). */
  report = true;
  async open(o: any): Promise<boolean> {
    const term = new Terminal({ rows: 40, cols: 140, allowProposedApi: true });
    const entry: any = { term, ended: null };
    const session = new TermSession(
      (chunk) => term.write(chunk),
      (e) => {
        entry.ended = e;
        if (this.report) o.onEnd(session.screenTail(), e, o.key);
      },
    );
    entry.session = session;
    this.screens.set(o.key, entry);
    session.start({ ...o.start, rows: 40, cols: 140 });
    if (o.typeWhenReady) void session.ready().then((ok) => ok && session.typeLine(o.typeWhenReady));
    return true;
  }
  isOpen(key: string) { return !!this.screens.get(key)?.session.running; }
  reveal() {}
  typeInto(key: string, text: string) { const s = this.screens.get(key)?.session; if (!s?.running) return false; s.typeLine(text); return true; }
  rename() {}
  async closeAll() { await Promise.all([...this.screens.values()].map((x) => x.session.running && x.session.close())); }
  /** The visible screen and the scrollback as text. */
  text(key: string): string {
    const t = this.screens.get(key)!.term;
    const b = t.buffer.active;
    const out: string[] = [];
    for (let i = 0; i < b.length; i++) out.push(b.getLine(i)?.translateToString(true) ?? "");
    return out.join("\n");
  }
  async waitFor(key: string, re: RegExp, ms = 30000): Promise<boolean> {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (this.screens.has(key) && re.test(this.text(key))) return true;
      await new Promise((r) => setTimeout(r, 100));
    }
    return false;
  }
  async type(key: string, text: string): Promise<void> {
    const s = this.screens.get(key)!.session;
    s.write(text);
    await new Promise((r) => setTimeout(r, 250));
    s.write("\r");
  }
}

let mock: ChildProcess | null = null;
let root = "", vault = "", home = "", codexHome = "", mockLog = "";
let app: any, controller: any, conf: any, host: Headless;

async function freePort(): Promise<number> {
  return new Promise((res) => { const s = createServer().listen(0, "127.0.0.1", () => { const p = (s.address() as any).port; s.close(() => res(p)); }); });
}

before(async () => {
  if (skip) return;
  root = realpathSync(mkdtempSync(join(tmpdir(), "cxrace-")));
  vault = join(root, "vault"); home = join(root, "home"); codexHome = join(home, ".codex"); mockLog = join(root, "mock.jsonl");
  for (const d of [vault, join(vault, "Private"), join(vault, ".obsidian"), codexHome]) mkdirSync(d, { recursive: true });
  writeFileSync(join(vault, "Private", "s.md"), "SECRET-FOLDER\n");
  writeFileSync(join(vault, "ref.md"), "REFERENCE-BODY\n");
  const port = await freePort();
  writeFileSync(join(codexHome, "config.toml"), `model = "gpt-5.5-codex"\nmodel_provider = "mock"\n[model_providers.mock]\nname = "Mock"\nbase_url = "http://127.0.0.1:${port}/v1"\nwire_api = "responses"\nenv_key = "MOCK_KEY"\n`);
  mock = spawn("python3", [join(FIXTURES, "mock_responses.py"), String(port)], { stdio: "ignore", env: { ...process.env, MOCK_LOG: mockLog } });
  for (let i = 0; i < 50; i++) { if (spawnSync("python3", ["-c", `import socket;s=socket.socket();s.connect(("127.0.0.1",${port}))`]).status === 0) break; await new Promise((r) => setTimeout(r, 100)); }
  process.env.HOME = home;
  const C = await import("../../src/modes/codex/run/controller");
  const { resolveLaunch } = await import("../../src/modes/codex/run/proc");
  app = makeApp(vault);
  conf = { ...C.DEFAULTS, blockedFolders: "Private" };
  const detected = { launch: resolveLaunch(CODEX), env: { ...process.env, HOME: home, CODEX_HOME: codexHome, MOCK_KEY: "k" }, version: "0.172.0" };
  controller = new C.Controller(app, () => conf, async () => detected, () => void 0, () => void 0, "0.4.0");
  host = new Headless();
  controller.term = host;
  // the folder is trusted, so no dialog asks
  app.saveLocalStorage("codex-note-cli-trusted", [vault]);
});

after(async () => {
  await host?.closeAll();
  mock?.kill();
  // no background server may be left behind (spec 13.4)
  if (root) {
    const left = spawnSync("sh", ["-c", `ps -eo args | grep -F "${root}" | grep -v grep | grep app-server || true`]).stdout.toString().trim();
    rmSync(root, { recursive: true, force: true });
    assert.equal(left, "", "a Codex process outlived the screen");
  }
});

const read = (name: string) => readFileSync(join(vault, name), "utf8");
const fileOf = (name: string): TFile => app.vault.getAbstractFileByPath(name);
const markers = (text: string) => [...text.matchAll(/cxcli:turn=(\d+) state=(\w+) tid=(\S+) hash=(\S+)/g)].map((m) => ({ turn: Number(m[1]), state: m[2], tid: m[3] }));
const threadOf = (text: string) => /^cxnote-thread: "?([^"\s]+)"?$/m.exec(text)?.[1] ?? null;
const requests = () => (existsSync(mockLog) ? readFileSync(mockLog, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l).req) : []);
const userTexts = (req: any) => (req.input ?? []).filter((i: any) => i.type === "message" && i.role === "user").flatMap((i: any) => i.content.map((c: any) => c.text ?? ""));

async function runInput(name: string, input: string): Promise<void> {
  const p = join(vault, name);
  if (!existsSync(p)) writeFileSync(p, `---\ncxnote: session\n---\n\n\`\`\`cxcli\n${input}\n\`\`\`\n`);
  else {
    const lines = read(name).split("\n");
    let open = -1;
    for (let i = lines.length - 1; i >= 0; i--) if (lines[i] === "```cxcli") { open = i; break; }
    const close = lines.indexOf("```", open + 1);
    writeFileSync(p, [...lines.slice(0, open + 1), ...input.split("\n"), ...lines.slice(close)].join("\n"));
  }
  controller.authored.set(name, input);
  await controller.runFile(fileOf(name));
}

/** Close the screen like the tab does, then wait for the note to have been updated. */
async function closeScreen(key: string, path: string): Promise<void> {
  await host.screens.get(key)!.session.close();
  const end = Date.now() + 20000;
  while (controller.attached.has(path) || controller.pendingSyncs()[path]) {
    if (Date.now() > end) throw new Error("not written back");
    await new Promise((r) => setTimeout(r, 100));
  }
}

function plain(argv: string[], onData: (s: string) => void = () => void 0): TermSession {
  const s = new TermSession((c) => onData(Buffer.from(c).toString("latin1")));
  s.start({ python: "python3", argv, cwd: tmpdir(), env: process.env, rows: 24, cols: 80 });
  return s;
}

test("opening the screen twice at once gives one screen; a note run during the preparation is refused", { skip }, async () => {
  await runInput("r1.md", "hello first");
  const file = fileOf("r1.md");
  let opens = 0;
  const realOpen = host.open.bind(host);
  host.open = async (o: any) => (opens++, realOpen(o));
  try {
    notices.length = 0;
    const a = controller.openInteractive(file, { flags: [], prompt: "" });
    const b = controller.openInteractive(file, { flags: [], prompt: "" });
    // while the first is being prepared, the note does not run
    assert.ok(controller.isBusy("r1.md"));
    await controller.runFile(fileOf("r1.md"));
    assert.match(notices.join("\n"), /already running|open in the interactive screen/i);
    assert.deepEqual(await Promise.all([a, b]), [null, null]);
    assert.equal(opens, 1, "one screen");
    const key = "note:r1.md";
    assert.ok(await host.waitFor(key, /›/), host.text(key));
    // opening again once it is open just shows it (no second screen)
    assert.equal(await controller.openInteractive(file, { flags: [], prompt: "" }), null);
    assert.equal(opens, 1);
    await closeScreen(key, "r1.md");
  } finally {
    host.open = realOpen;
  }
  assert.equal(controller.opening.size, 0);
});

test("a note run started while the screen's turns are being written in waits for them; no turn is written twice", { skip }, async () => {
  await runInput("r2.md", "hello second");
  const file = fileOf("r2.md");
  assert.equal(await controller.openInteractive(file, { flags: [], prompt: "" }), null);
  const key = "note:r2.md";
  assert.ok(await host.waitFor(key, /›/), host.text(key));
  await host.type(key, "from the screen");
  assert.ok(await host.waitFor(key, /Hello from mock/), host.text(key));
  // the screen ends; while its turn is being written in, the note's next input is run
  const text = read("r2.md").replace(/```cxcli\n[^`]*```\n?$/, "```cxcli\nafter the screen\n```\n");
  writeFileSync(join(vault, "r2.md"), text);
  controller.authored.set("r2.md", "after the screen");
  await host.screens.get(key)!.session.close();
  const end = Date.now() + 20000;
  while (!controller.syncing.has("r2.md") && controller.attached.has("r2.md") && Date.now() < end) await new Promise((r) => setTimeout(r, 20));
  const wasSyncing = controller.syncing.has("r2.md");
  await controller.runFile(fileOf("r2.md"));
  const after = read("r2.md");
  const ms = markers(after);
  assert.deepEqual(ms.map((m) => m.turn), [1, 2, 3], after);
  assert.equal(new Set(ms.map((m) => m.tid)).size, 3, "each turn once");
  assert.equal((after.match(/from the screen/g) ?? []).length, 1, after);
  assert.equal(controller.syncing.size, 0);
  // (whether the run actually overlapped the write-in depends on timing; report it)
  console.log(`  write-in was ${wasSyncing ? "" : "not "}in progress when the run started`);
});

test("hanging up: SIGHUP first, SIGKILL three seconds later for a program that ignores it, also when nobody reads the screen", { skip }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "hup-"));
  try {
    // a program that saves its work on SIGHUP and leaves
    const flag = join(dir, "saved");
    let s = plain(["python3", "-c", `import signal,sys,time\ndef h(*a):\n    open(${JSON.stringify(flag)},"w").write("saved")\n    sys.exit(0)\nsignal.signal(signal.SIGHUP,h)\nprint("READY",flush=True)\ntime.sleep(60)`]);
    await s.ready(300, 5000);
    let t0 = Date.now();
    s.hangUp();
    let e = await s.waitEnd(6000);
    assert.ok(e, "ended");
    assert.ok(Date.now() - t0 < 2500, "left at once on SIGHUP");
    assert.equal(readFileSync(flag, "utf8"), "saved");
    // a program that ignores SIGHUP is killed after the grace period
    s = plain(["python3", "-c", `import signal,time\nsignal.signal(signal.SIGHUP,signal.SIG_IGN)\nprint("READY",flush=True)\ntime.sleep(60)`]);
    await s.ready(300, 5000);
    t0 = Date.now();
    s.hangUp();
    e = await s.waitEnd(8000);
    const took = Date.now() - t0;
    assert.ok(e, "ended");
    assert.ok(took >= 2800 && took < 6000, `ended after ${took} ms`);
    // nobody reads the screen any more (Obsidian has quit): the helper still finishes the hang-up
    const pidFile = join(dir, "pid");
    s = plain(["python3", "-c", `import os,signal,time\nsignal.signal(signal.SIGHUP,signal.SIG_IGN)\nopen(${JSON.stringify(pidFile)},"w").write(str(os.getpid()))\nwhile True:\n    print("x"*200,flush=True)\n    time.sleep(0.01)`]);
    const end = Date.now() + 5000;
    while (!existsSync(pidFile) && Date.now() < end) await new Promise((r) => setTimeout(r, 50));
    const pid = Number(readFileSync(pidFile, "utf8"));
    (s as any).proc.stdout.destroy();
    s.hangUp();
    let alive = true;
    for (let i = 0; i < 80 && alive; i++) {
      await new Promise((r) => setTimeout(r, 100));
      try {
        process.kill(pid, 0);
      } catch {
        alive = false;
      }
    }
    assert.equal(alive, false, "the program was ended although its output was no longer read");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("stopping the plugin hangs screens up instead of waiting for them", { skip }, async () => {
  const calls: string[] = [];
  const fakeHost: any = { closeAll: async () => void calls.push("closeAll"), hangUpAll: () => void calls.push("hangUpAll") };
  const saved = controller.term;
  controller.term = fakeHost;
  try {
    controller.abortAll();
    assert.deepEqual(calls, ["hangUpAll"]);
    // a host without hangUpAll is closed as before
    calls.length = 0;
    delete fakeHost.hangUpAll;
    controller.abortAll();
    assert.deepEqual(calls, ["closeAll"]);
  } finally {
    controller.term = saved;
  }
});
