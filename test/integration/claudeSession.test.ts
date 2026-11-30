/**
 * The panel's link to Claude Code (src/panel/claudeSession.ts) with the real `claude` and the tool
 * stand-in (fixtures/mock_tools.py), in an empty environment. Skipped when claude is missing.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, relative } from "node:path";
import { createServer } from "node:net";
import { ClaudeSession, isMissingSession, type LaunchSpec, type PermissionRequest, type SessionHandlers } from "../../src/panel/claudeSession";

const CLAUDE = process.env.CLAUDE_BIN ?? (process.env.PATH ?? "").split(delimiter).map((d) => join(d, "claude")).find((p) => existsSync(p)) ?? "claude";
const skip = !existsSync(CLAUDE) ? "claude missing" : false;
const FIXTURES = join(process.cwd(), "test", "integration", "fixtures");
let root = "", work = "", home = "";
let mock: ChildProcess | null = null;
let env: NodeJS.ProcessEnv = {};

before(async () => {
  if (skip) return;
  root = realpathSync(mkdtempSync(join(tmpdir(), "csess-")));
  work = join(root, "vault");
  home = join(root, "home");
  for (const d of [work, join(work, "Private"), join(home, ".claude")]) mkdirSync(d, { recursive: true });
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

function spec(over: Partial<LaunchSpec> = {}): LaunchSpec {
  return { command: CLAUDE, prefix: [], cwd: work, env, permissionMode: "default", disallowedTools: [], appendSystemPrompt: "The user has the note Meeting.md open.", ...over };
}
function handlers(over: Partial<SessionHandlers> = {}): SessionHandlers & { asked: PermissionRequest[] } {
  const asked: PermissionRequest[] = [];
  return { asked, onPermission: async (r: PermissionRequest) => (asked.push(r), { behavior: "allow", updatedInput: r.input }), onPreToolUse: () => ({ decision: "allow" }), ...over } as any;
}
const rel = (p: string) => (p.startsWith(work) ? relative(work, p) : null);

test("two turns in one process: one session, replies, the user and assistant message IDs", { skip }, async () => {
  const s = new ClaudeSession(spec(), handlers(), rel);
  s.start();
  try {
    const a = await s.send("hello");
    const b = await s.send("again");
    assert.equal(a.reply, "REPLY:hello");
    assert.equal(b.reply, "REPLY:again");
    assert.equal(a.session, b.session);
    assert.ok(a.userId && a.assistantId && b.assistantId && a.assistantId !== b.assistantId, JSON.stringify([a.userId, a.assistantId, b.assistantId]));
    assert.equal(a.isError, false);
  } finally {
    await s.close();
  }
});

test("an edit in the default mode asks for approval; 'deny' leaves the file as it was, 'allow' changes it", { skip }, async () => {
  const f = join(work, "Meeting.md");
  writeFileSync(f, "Status: draft\n");
  let answer: "allow" | "deny" = "deny";
  const h = handlers({ onPermission: async (r: PermissionRequest) => (h.asked.push(r), answer === "allow" ? { behavior: "allow", updatedInput: r.input } : { behavior: "deny", message: "The user denied this." }) });
  const s = new ClaudeSession(spec(), h, rel);
  s.start();
  try {
    const denied = await s.send(`EDIT:${f}|Status: draft|Status: final`);
    assert.equal(readFileSync(f, "utf8"), "Status: draft\n");
    assert.ok(h.asked.some((r) => r.toolName === "Edit"), h.asked.map((r) => r.toolName).join(","));
    assert.deepEqual(denied.filesChanged, [f], "the tool call is recorded even when it was denied");
    answer = "allow";
    const allowed = await s.send(`EDIT:${f}|Status: draft|Status: final`);
    assert.equal(readFileSync(f, "utf8"), "Status: final\n");
    assert.deepEqual(allowed.activity.map((x) => x.tool), ["Read", "Edit"]);
    assert.deepEqual(allowed.activity.map((x) => x.summary), ["`Meeting.md`", "[[Meeting]]"]);
  } finally {
    await s.close();
  }
});

test("the PreToolUse hook denies a protected path before any approval is asked", { skip }, async () => {
  const f = join(work, "Private", "secret.md");
  writeFileSync(f, "SECRET\n");
  const seen: string[] = [];
  const h = handlers({
    onPreToolUse: (name, input) => {
      seen.push(name);
      return String(input.file_path ?? "").includes("/Private/") ? { decision: "deny", reason: "This folder is blocked in Claude Note CLI." } : { decision: "allow" };
    },
  });
  const s = new ClaudeSession(spec({ permissionMode: "acceptEdits" }), h, rel);
  s.start();
  try {
    await s.send(`EDIT:${f}|SECRET|LEAKED`);
    assert.equal(readFileSync(f, "utf8"), "SECRET\n");
    assert.ok(seen.includes("Read"), seen.join(","));
    assert.equal(h.asked.length, 0);
  } finally {
    await s.close();
  }
});

test("interrupt ends a running turn quickly, and the conversation goes on", { skip }, async () => {
  const s = new ClaudeSession(spec(), handlers(), rel);
  s.start();
  try {
    const p = s.send("SLOW");
    await new Promise((r) => setTimeout(r, 1500));
    assert.ok(s.busy);
    const t0 = Date.now();
    await s.interrupt();
    const r = await p;
    assert.ok(Date.now() - t0 < 8000, `took ${Date.now() - t0} ms`);
    assert.equal(s.busy, false);
    const next = await s.send("after");
    assert.equal(next.reply, "REPLY:after");
    assert.equal(next.session, r.session);
  } finally {
    await s.close();
  }
});

test("a new process resumes the session; a fork at a turn's assistant ID is a new session", { skip }, async () => {
  let s = new ClaudeSession(spec(), handlers(), rel);
  s.start();
  const one = await s.send("one");
  await s.send("two");
  await s.close();
  s = new ClaudeSession(spec(), handlers(), rel);
  s.start({ resume: one.session });
  const three = await s.send("three");
  await s.close();
  assert.equal(three.session, one.session);
  s = new ClaudeSession(spec(), handlers(), rel);
  s.start({ resume: one.session, forkAt: one.assistantId });
  const branch = await s.send("branch");
  await s.close();
  assert.notEqual(branch.session, one.session);
  assert.equal(branch.reply, "REPLY:branch");
});

test("a session whose record was deleted is reported as missing", { skip }, async () => {
  let s = new ClaudeSession(spec(), handlers(), rel);
  s.start();
  const one = await s.send("to be lost");
  await s.close();
  const projects = join(home, ".claude", "projects");
  for (const d of readdirSync(projects)) {
    const f = join(projects, d, `${one.session}.jsonl`);
    if (existsSync(f)) rmSync(f);
  }
  let tail = "";
  s = new ClaudeSession(spec(), handlers({ onExit: (_c, t) => (tail = t) }), rel);
  s.start({ resume: one.session });
  let result: Awaited<ReturnType<ClaudeSession["send"]>> | null = null;
  try {
    result = await s.send("are you there?");
  } catch {
    /* the process may end instead of answering */
  }
  await s.close();
  assert.ok(isMissingSession(result, tail), `result: ${JSON.stringify(result)}; stderr: ${tail}`);
});
