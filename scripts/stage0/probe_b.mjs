// Stage 0 (b): does a provider passed with "-c" reach the model in app-server and in the interactive TUI?
// The user's config.toml points at port A; the plugin's "-c" points at port B. Which one is called?
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";

const CODEX = process.env.CODEX_BIN ?? "/home/claude/tools/node_modules/.bin/codex";
const MOCK = new URL("./mock_responses_auth.py", import.meta.url).pathname;
const root = mkdtempSync(join(tmpdir(), "probe-b-"));
const logA = join(root, "a.jsonl"), logB = join(root, "b.jsonl");
const mocks = [
  spawn("python3", [MOCK, "18201"], { stdio: "ignore", env: { ...process.env, MOCK_LOG: logA } }),
  spawn("python3", [MOCK, "18202"], { stdio: "ignore", env: { ...process.env, MOCK_LOG: logB } }),
];
await new Promise((r) => setTimeout(r, 800));
const home = join(root, "codexhome");
mkdirSync(home);
mkdirSync(join(root, "w"));
writeFileSync(join(home, "config.toml"),
  `model = "user-model"\nmodel_provider = "userprov"\n[model_providers.userprov]\nname = "User"\nbase_url = "http://127.0.0.1:18201/v1"\nwire_api = "responses"\nenv_key = "USER_KEY"\n`);

// What the plugin would pass (spec 6.4): a provider of its own, selected with model_provider.
const providerArgs = [
  "-c", `model_providers.notecli={ name = "notecli", base_url = "http://127.0.0.1:18202/v1", wire_api = "responses", env_key = "NOTECLI_PROVIDER_KEY", supports_websockets = false }`,
  "-c", `model_provider="notecli"`,
  "-c", `model="provider-model"`,
];
const cleanEnv = { PATH: `${dirname(process.execPath)}:/usr/bin:/bin`, HOME: root, CODEX_HOME: home, USER_KEY: "key-user", NOTECLI_PROVIDER_KEY: "key-provider", TERM: "xterm-256color" };

function hits(file) {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((d) => d.path.includes("responses")).map((d) => d.req.model + "/" + d.auth);
}

async function appServer(extra) {
  const child = spawn(CODEX, [...extra, "app-server"], { cwd: join(root, "w"), env: cleanEnv, stdio: ["pipe", "pipe", "pipe"] });
  let buf = "", id = 1;
  const waiters = new Map();
  let done;
  const finished = new Promise((r) => (done = r));
  child.stdout.on("data", (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1);
      let m; try { m = JSON.parse(line); } catch { continue; }
      if (m.id != null && waiters.has(m.id)) { waiters.get(m.id)(m); waiters.delete(m.id); }
      else if (m.id != null && m.method) child.stdin.write(JSON.stringify({ id: m.id, result: { decision: "decline" } }) + "\n");
      else if (m.method === "turn/completed") done("completed");
    }
  });
  let err = ""; child.stderr.on("data", (d) => (err += d));
  const call = (method, params) => new Promise((r) => { const n = id++; waiters.set(n, r); child.stdin.write(JSON.stringify({ id: n, method, params }) + "\n"); });
  const init = await call("initialize", { clientInfo: { name: "probe", title: "probe", version: "0" } });
  if (init.error) return `initialize error ${JSON.stringify(init.error)}`;
  child.stdin.write(JSON.stringify({ method: "initialized" }) + "\n");
  const th = await call("thread/start", { cwd: join(root, "w") });
  if (th.error) return `thread/start error ${JSON.stringify(th.error)}`;
  const threadId = th.result.thread.id;
  const t = await call("turn/start", { threadId, input: [{ type: "text", text: "hello", text_elements: [] }] });
  if (t.error) return `turn/start error ${JSON.stringify(t.error)}`;
  const r = await Promise.race([finished, new Promise((r) => setTimeout(() => r("timeout"), 30000))]);
  child.kill("SIGKILL");
  return `${r} model=${th.result.model ?? "?"} provider=${th.result.modelProvider ?? "?"}${err ? " stderr:" + err.slice(-200).replace(/\n/g, " ") : ""}`;
}

const results = [];
let before = [hits(logA).length, hits(logB).length];
function delta(label, note) {
  const a = hits(logA), b = hits(logB);
  results.push(`${label.padEnd(44)} | user-port: ${a.slice(before[0]).join(",") || "-"} | plugin-port: ${b.slice(before[1]).join(",") || "-"} | ${note}`);
  before = [a.length, b.length];
}
delta("app-server, no -c", await appServer([]));
delta("app-server, -c provider", await appServer(providerArgs));

// Interactive TUI (what the terminal tab runs): codex --no-daemon -c ... "prompt"
for (const [label, extra] of [["TUI --no-daemon, -c provider", providerArgs]]) {
  const r = spawnSync("python3", [new URL("./pty_probe.py", import.meta.url).pathname, "25", "4:\\r|8:\\r|12:\\r", "--", CODEX, "--no-daemon", ...extra, "say hi"], { cwd: join(root, "w"), env: cleanEnv, encoding: "utf8" });
  delta(label, (r.stdout ?? "").replace(/\s+/g, " ").slice(-160));
}
for (const m of mocks) m.kill();
console.log(results.join("\n"));
