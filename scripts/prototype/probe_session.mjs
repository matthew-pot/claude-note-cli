// Prototype (b) of spec 8th ed. draft 10.0: how the panel talks to Claude Code.
//   1. one long-lived process, several user messages on stdin (stream-json in and out);
//   2. one process per turn, continued with --resume;
//   3. a fork from an earlier turn: --resume S --resume-session-at <uuid> --fork-session;
//   4. whether forking changes the original session's record (it must not).
// Runs the real `claude` in an empty environment against mock_echo.py. Prints a JSON report.
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLAUDE = process.env.CLAUDE_BIN ?? "/home/claude/tools/node_modules/.bin/claude";
const root = mkdtempSync(join(tmpdir(), "probe-session-"));
const home = join(root, "home");
const work = join(root, "work");
mkdirSync(join(home, ".claude"), { recursive: true });
mkdirSync(work);
const log = join(root, "messages.jsonl");
const port = await new Promise((r) => { const s = createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
const mock = spawn("python3", [join(HERE, "mock_echo.py"), String(port), log], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 700));
writeFileSync(join(home, ".claude", "settings.json"), JSON.stringify({ env: { ANTHROPIC_BASE_URL: `http://127.0.0.1:${port}`, ANTHROPIC_AUTH_TOKEN: "probe", ANTHROPIC_MODEL: "mock-model" } }));
writeFileSync(join(home, ".claude.json"), JSON.stringify({ hasCompletedOnboarding: true }));
const env = { PATH: `${dirname(process.execPath)}:/usr/bin:/bin`, HOME: home };
const BASE = ["--print", "--output-format", "stream-json", "--verbose", "--input-format", "stream-json", "--permission-mode=default"];

/** Starts claude; returns helpers to send a user message and wait for its result. */
function start(extra) {
  const child = spawn(CLAUDE, [...BASE, ...extra], { cwd: work, env, stdio: ["pipe", "pipe", "pipe"] });
  const events = [];
  let buf = "";
  const waiters = [];
  child.stdout.on("data", (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 1);
      try {
        const m = JSON.parse(line);
        events.push(m);
        if (m.type === "result") waiters.shift()?.(m);
      } catch { /* not JSON */ }
    }
  });
  let err = "";
  child.stderr.on("data", (d) => (err += d));
  const exited = new Promise((r) => child.on("exit", (code) => r(code)));
  return {
    events,
    send(text) {
      const done = new Promise((r) => waiters.push(r));
      child.stdin.write(JSON.stringify({ type: "user", message: { role: "user", content: text } }) + "\n");
      return Promise.race([done, new Promise((_, j) => setTimeout(() => j(new Error(`no result for ${text}: ${err.slice(-300)}`)), 60000))]);
    },
    async end() {
      child.stdin.end();
      return exited;
    },
  };
}

const requests = () => (existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((d) => d.method === "POST" && d.path.includes("/v1/messages") && !d.path.includes("count_tokens")) : []);
const lastUserTexts = () => requests().filter((r) => r.user_texts.length > 0).pop()?.user_texts ?? [];
const transcriptOf = (id) => {
  const dir = join(home, ".claude", "projects");
  for (const d of existsSync(dir) ? readdirSync(dir) : []) {
    const f = join(dir, d, `${id}.jsonl`);
    if (existsSync(f)) return f;
  }
  return null;
};
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex").slice(0, 16);
const report = {};

// 1. one process, two turns
{
  const t0 = Date.now();
  const p = start([]);
  const r1 = await p.send("first");
  const t1 = Date.now();
  const r2 = await p.send("second");
  const t2 = Date.now();
  await p.end();
  report.persistent = {
    sameSession: r1.session_id === r2.session_id,
    session: r1.session_id,
    firstTurnMs: t1 - t0,
    secondTurnMs: t2 - t1,
    secondRequestUserTexts: lastUserTexts(),
    results: [r1.result, r2.result],
  };
}

// 2. one process per turn, --resume
let S;
let firstAssistantUuid;
{
  const t0 = Date.now();
  let p = start([]);
  const r1 = await p.send("alpha");
  const firstEvents = [...p.events];
  await p.end();
  const t1 = Date.now();
  S = r1.session_id;
  firstAssistantUuid = firstEvents.filter((e) => e.type === "assistant").pop()?.uuid ?? null;
  p = start([`--resume=${S}`]);
  const r2 = await p.send("beta");
  await p.end();
  const t2 = Date.now();
  report.perTurn = {
    sameSession: r2.session_id === S,
    firstTurnMs: t1 - t0,
    secondTurnMs: t2 - t1,
    secondRequestUserTexts: lastUserTexts(),
    assistantUuidOfTurn1: firstAssistantUuid,
  };
}

// 3 and 4. fork after turn 1 of S (drop "beta"), and check S's record is unchanged
{
  const f = transcriptOf(S);
  const before = f ? sha(f) : null;
  const lines = f ? readFileSync(f, "utf8").trim().split("\n").length : 0;
  const p = start([`--resume=${S}`, `--resume-session-at=${firstAssistantUuid}`, "--fork-session"]);
  const r = await p.send("gamma");
  await p.end();
  report.fork = {
    newSession: r.session_id !== S,
    forkSession: r.session_id,
    requestUserTexts: lastUserTexts(),
    originalRecordUnchanged: f ? sha(f) === before : null,
    originalRecordLines: lines,
    forkRecordExists: transcriptOf(r.session_id) !== null,
  };
}

mock.kill();
console.log(JSON.stringify(report, null, 2));
