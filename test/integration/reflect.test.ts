/**
 * Prototype (c) of spec 8th ed. draft 10.0: a turn is written into the note after it ends, with
 * vault.process, on the note as it is then — so an edit the agent made to that same note during the
 * turn is kept, and so is the user's own text. Real `claude` (one long-lived process, stream-json),
 * a Messages stand-in that makes it Read and Edit the note, and the fake vault over a real folder.
 * Also: the marker's assistant ID is a working anchor for a fork after that turn.
 * Skipped when claude is missing.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, ChildProcess, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, relative } from "node:path";
import { createServer } from "node:net";
import { makeApp, TFile } from "../fakes/obsidian";
import { insertTurn, nextTurnNumber, parseTurns, renderTurn, turnState, type ActivityLine } from "../../src/note/turns";

const CLAUDE = process.env.CLAUDE_BIN ?? (process.env.PATH ?? "").split(delimiter).map((d) => join(d, "claude")).find((p) => existsSync(p)) ?? "claude";
const skip = !existsSync(CLAUDE) ? "claude missing" : false;
const FIXTURES = join(process.cwd(), "test", "integration", "fixtures");

let root = "", vault = "", home = "", log = "";
let mock: ChildProcess | null = null;
let env: NodeJS.ProcessEnv = {};
let app: any;

before(async () => {
  if (skip) return;
  root = realpathSync(mkdtempSync(join(tmpdir(), "reflect-")));
  vault = join(root, "vault");
  home = join(root, "home");
  log = join(root, "messages.jsonl");
  for (const d of [vault, join(vault, ".obsidian"), join(home, ".claude")]) mkdirSync(d, { recursive: true });
  const port: number = await new Promise((r) => { const s = createServer().listen(0, "127.0.0.1", () => { const p = (s.address() as any).port; s.close(() => r(p)); }); });
  mock = spawn("python3", [join(FIXTURES, "mock_tools.py"), String(port), log], { stdio: "ignore" });
  for (let i = 0; i < 50; i++) {
    if (spawnSync("python3", ["-c", `import socket;s=socket.socket();s.connect(("127.0.0.1",${port}))`]).status === 0) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  writeFileSync(join(home, ".claude", "settings.json"), JSON.stringify({ env: { ANTHROPIC_BASE_URL: `http://127.0.0.1:${port}`, ANTHROPIC_AUTH_TOKEN: "t", ANTHROPIC_MODEL: "mock-model" } }));
  writeFileSync(join(home, ".claude.json"), JSON.stringify({ hasCompletedOnboarding: true }));
  // an empty environment: this machine's own CLAUDE_* variables would send Claude Code elsewhere
  env = { PATH: [dirname(process.execPath), dirname(CLAUDE), "/usr/bin", "/bin"].join(delimiter), HOME: home };
  app = makeApp(vault);
});

after(() => {
  mock?.kill();
  if (root) rmSync(root, { recursive: true, force: true });
});

interface TurnResult {
  session: string;
  userId: string;
  assistantId: string;
  reply: string;
  activity: ActivityLine[];
  filesChanged: string[];
}

/** One Claude Code process for the conversation, as the panel would hold it. */
function conversation(extra: string[] = []) {
  const child = spawn(CLAUDE, ["--print", "--output-format", "stream-json", "--verbose", "--input-format", "stream-json", "--replay-user-messages", "--permission-mode=acceptEdits", ...extra], { cwd: vault, env, stdio: ["pipe", "pipe", "pipe"] });
  let buf = "";
  let current: any[] = [];
  let waiter: ((r: TurnResult) => void) | null = null;
  let err = "";
  child.stderr!.on("data", (d) => (err += d));
  child.stdout!.on("data", (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 1);
      let m: any;
      try { m = JSON.parse(line); } catch { continue; }
      current.push(m);
      if (m.type !== "result") continue;
      const events = current;
      current = [];
      const activity: ActivityLine[] = [];
      const changed: string[] = [];
      for (const e of events) {
        if (e.type !== "assistant") continue;
        for (const b of e.message?.content ?? []) {
          if (b.type !== "tool_use") continue;
          const p = typeof b.input?.file_path === "string" ? relative(vault, b.input.file_path) : "";
          const edits = b.name === "Edit" || b.name === "Write" || b.name === "MultiEdit";
          // spec 8th ed. draft 5.4: a file only read is code (no graph edge); a note the agent changed is a link
          activity.push({ tool: b.name, summary: p ? (edits && p.endsWith(".md") ? `[[${p.replace(/\.md$/, "")}]]` : `\`${p}\``) : "" });
          if (edits && p) changed.push(p);
        }
      }
      const userEv = events.find((e) => e.type === "user" && typeof e.message?.content === "string");
      const lastAssistant = events.filter((e) => e.type === "assistant").pop();
      waiter?.({ session: m.session_id, userId: userEv?.uuid ?? "", assistantId: lastAssistant?.uuid ?? "", reply: String(m.result ?? ""), activity, filesChanged: changed });
      waiter = null;
    }
  });
  return {
    send(text: string): Promise<TurnResult> {
      const p = new Promise<TurnResult>((r) => (waiter = r));
      child.stdin!.write(JSON.stringify({ type: "user", message: { role: "user", content: text } }) + "\n");
      return Promise.race([p, new Promise<TurnResult>((_, j) => setTimeout(() => j(new Error(`no result: ${err.slice(-400)}`)), 60000))]);
    },
    end(): Promise<void> {
      child.stdin!.end();
      return new Promise((r) => child.on("exit", () => r()));
    },
  };
}

/** What the panel does after each turn with reflection on: one vault.process on the note as it is now. */
async function reflect(file: TFile, prompt: string, r: TurnResult): Promise<void> {
  await app.vault.process(file, (text: string) =>
    insertTurn(text, r.session, renderTurn({ mode: "claude", session: r.session, n: nextTurnNumber(text, r.session), userId: r.userId, assistantId: r.assistantId, filesChanged: r.filesChanged.length }, { prompt, activity: r.activity, reply: r.reply })),
  );
}

test("the agent edits the note during a turn; the turn written afterwards keeps that edit and the user's text", { skip }, async () => {
  const notePath = join(vault, "Meeting.md");
  writeFileSync(notePath, "# Meeting\n\nStatus: draft\n\nMy own notes.\n");
  const file = app.vault.getAbstractFileByPath("Meeting.md") as TFile;
  const c = conversation();
  try {
    const prompt1 = `EDIT:${notePath}|Status: draft|Status: final`;
    const r1 = await c.send(prompt1);
    // the agent's edit is on disk before the plugin writes anything
    assert.match(readFileSync(notePath, "utf8"), /Status: final/);
    await reflect(file, prompt1, r1);
    let text = readFileSync(notePath, "utf8");
    assert.match(text, /^# Meeting\n\nStatus: final\n\nMy own notes\.\n\n%% notecli:turn c=claude /);
    let turns = parseTurns(text);
    assert.equal(turns.length, 1);
    assert.equal(turnState(turns[0]), "intact");
    assert.deepEqual(turns[0].content.activity.map((a) => a.tool), ["Read", "Edit"]);
    // read only → code; changed note → link (spec 8th ed. draft 5.4)
    assert.deepEqual(turns[0].content.activity.map((a) => a.summary), ["`Meeting.md`", "[[Meeting]]"]);
    assert.equal(turns[0].marker.filesChanged, 1);
    assert.ok(turns[0].marker.assistantId.length > 10 && turns[0].marker.userId.length > 10, JSON.stringify(turns[0].marker));
    // the user writes below the turn; the next turn goes right after the conversation's last turn,
    // so the user's later text stays below it
    writeFileSync(notePath, text + "\nWritten by me.\n");
    const r2 = await c.send("and now?");
    assert.equal(r2.session, r1.session);
    await reflect(file, "and now?", r2);
    text = readFileSync(notePath, "utf8");
    turns = parseTurns(text);
    assert.deepEqual(turns.map((t) => t.marker.n), [1, 2]);
    assert.equal(turns[1].content.reply, "REPLY:and now?");
    assert.match(text, /REPLY:and now\?\n%% \/notecli:turn %%\n\nWritten by me\.\n$/);
  } finally {
    await c.end();
  }
});

test("the marker's assistant ID is a working anchor: a fork there continues from that turn only", { skip }, async () => {
  const notePath = join(vault, "Fork.md");
  writeFileSync(notePath, "Plain note.\n");
  const file = app.vault.getAbstractFileByPath("Fork.md") as TFile;
  const c = conversation();
  let session = "";
  try {
    const r1 = await c.send("one");
    session = r1.session;
    await reflect(file, "one", r1);
    await reflect(file, "two", await c.send("two"));
  } finally {
    await c.end();
  }
  const t1 = parseTurns(readFileSync(notePath, "utf8"))[0];
  const f = conversation([`--resume=${session}`, `--resume-session-at=${t1.marker.assistantId}`, "--fork-session"]);
  try {
    const r = await f.send("branch");
    assert.notEqual(r.session, session);
    const reqs = readFileSync(log, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((d) => d.method === "POST" && d.path.includes("/v1/messages"));
    const last = reqs[reqs.length - 1];
    assert.equal(r.reply, "REPLY:branch");
    // the fork's request carries turn 1 and the new prompt, not turn 2
    assert.deepEqual(last.user_texts.filter((x: unknown) => typeof x === "string"), ["one", "branch"]);
  } finally {
    await f.end();
  }
});
