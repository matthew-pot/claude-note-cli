/**
 * The panel's link to Claude Code (spec 8th ed. draft 2.4): one long-lived `claude` per
 * conversation, stream-json in and out, the same control protocol as Claude Note CLI 0.6.2
 * (initialize with a PreToolUse hook, can_use_tool for approvals, interrupt).
 *
 *   const s = new ClaudeSession(spec, handlers); s.start({ resume, forkAt });
 *   const turn = await s.send("prompt");   // resolves at the turn's result
 *   s.interrupt(); s.close();
 *
 * A turn's events are collected into a TurnResult (prompt, activity lines, reply, message IDs,
 * files changed), which is what the note receives (src/note/turns.ts).
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { StringDecoder } from "node:string_decoder";
import type { ActivityLine } from "../note/turns";

export type PermissionMode = "default" | "acceptEdits" | "plan";

export interface LaunchSpec {
  command: string;
  /** Arguments before Claude Code's own (e.g. a Node script path when `command` is node). */
  prefix: string[];
  cwd: string;
  env: NodeJS.ProcessEnv;
  model?: string;
  permissionMode: PermissionMode;
  /** Rules passed as --disallowedTools (spec 7th ed. 7.1). */
  disallowedTools: string[];
  /** Appended to Claude Code's system prompt (the note the user has open, spec 8th ed. draft 4.2). */
  appendSystemPrompt: string;
  /** Extra arguments (e.g. --settings for a provider; stage 5). */
  extraArgs?: string[];
}

export interface StartOptions {
  /** Continue this session. */
  resume?: string | null;
  /** With resume: continue from this assistant message, as a new session (spec 8th ed. draft 5.6.3). */
  forkAt?: string | null;
  /** With resume and no forkAt: a new session ID from the same history. */
  fork?: boolean;
}

export type PermissionAnswer =
  | { behavior: "allow"; updatedInput: Record<string, unknown>; /** Rules to keep ("always allow"): the request's suggestions, sent back. */ updatedPermissions?: unknown[] }
  | { behavior: "deny"; message: string; interrupt?: boolean };

export interface PermissionRequest {
  toolName: string;
  input: Record<string, unknown>;
  title?: string;
  description?: string;
  blockedPath?: string;
  decisionReason?: string;
  /** What Claude Code offers to remember if the user says "always" (its permission_suggestions). */
  suggestions?: unknown[];
  signal: AbortSignal;
}

export type HookDecision = { decision: "allow" } | { decision: "deny" | "ask"; reason: string };

export interface SessionHandlers {
  /** Every message Claude Code prints (for the panel's live view). */
  onMessage?: (m: Record<string, unknown>) => void;
  /** Claude Code's answer to "initialize": its models (with their effort levels), commands and account. */
  onInit?: (info: Record<string, unknown>) => void;
  /** A tool needs the user's approval. */
  onPermission: (r: PermissionRequest) => Promise<PermissionAnswer>;
  /** Before every tool use: deny, ask (an approval card follows), or let it go on. */
  onPreToolUse: (toolName: string, input: Record<string, unknown>) => HookDecision;
  /** The process ended (code, the end of what it printed on stderr). */
  onExit?: (code: number | null, stderrTail: string) => void;
}

export interface TurnResult {
  session: string;
  userId: string;
  assistantId: string;
  reply: string;
  isError: boolean;
  /** The result's error text, when isError. */
  errorText: string;
  activity: ActivityLine[];
  /** Paths (as the tools gave them) of files the agent edited or wrote. */
  filesChanged: string[];
  costUsd: number | null;
}

/** A protocol field as text ("" when it is missing or not a string or number). */
function strOf(v: unknown): string {
  return typeof v === "string" ? v : typeof v === "number" ? String(v) : "";
}

const EDIT_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
const STDERR_TAIL = 4096;

/** The arguments for one `claude` process (exported for the tests). */
export function claudeArgs(spec: LaunchSpec, o: StartOptions): string[] {
  const a = ["--print", "--output-format", "stream-json", "--verbose", "--input-format", "stream-json", "--replay-user-messages", "--permission-prompt-tool=stdio", `--permission-mode=${spec.permissionMode}`];
  if (spec.model) a.push(`--model=${spec.model}`);
  if (spec.disallowedTools.length > 0) a.push(`--disallowedTools=${spec.disallowedTools.join(",")}`);
  if (o.resume) {
    a.push(`--resume=${o.resume}`);
    if (o.forkAt) a.push(`--resume-session-at=${o.forkAt}`, "--fork-session");
    else if (o.fork) a.push("--fork-session");
  }
  return [...a, ...(spec.extraArgs ?? [])];
}

/** One line of activity for a tool call (spec 8th ed. draft 5.4): read-only paths as code, changed notes as links. */
export function activityLine(toolName: string, input: Record<string, unknown>, rel: (p: string) => string | null): ActivityLine {
  const pick = (k: string) => (typeof input[k] === "string" ? (input[k]) : "");
  const p = pick("file_path") || pick("notebook_path") || pick("path");
  const shown = p ? rel(p) ?? p : "";
  if (shown && EDIT_TOOLS.has(toolName) && shown.endsWith(".md")) return { tool: toolName, summary: `[[${shown.replace(/\.md$/, "")}]]` };
  if (shown) return { tool: toolName, summary: `\`${shown}\`` };
  const cmd = pick("command") || pick("pattern") || pick("query") || pick("url") || pick("description");
  const one = cmd.replace(/\s+/g, " ").trim();
  return { tool: toolName, summary: one ? `\`${[...one].length > 80 ? [...one].slice(0, 79).join("") + "…" : one}\`` : "" };
}

/**
 * After the process exits, how long to wait for its pipes to close ("close") before ending anyway: a
 * process Claude Code started may keep stdout open, and "close" would then never come.
 */
const EXIT_DRAIN_MS = 1500;

export class ClaudeSession {
  private child: ChildProcessWithoutNullStreams | null = null;
  private buf = "";
  private readonly decoder = new StringDecoder("utf8");
  private stderrTail = "";
  private seq = 0;
  private readonly pending = new Map<string, { resolve: (v: Record<string, unknown>) => void; reject: (e: Error) => void }>();
  private readonly cancels = new Map<string, AbortController>();
  private turn: { events: Record<string, unknown>[]; resolve: (r: TurnResult) => void; reject: (e: Error) => void } | null = null;
  private exited = false;
  private exitTimer: ReturnType<typeof setTimeout> | null = null;
  /** The session ID Claude Code reported last (changes on a fork). */
  session: string | null = null;

  constructor(private readonly spec: LaunchSpec, private readonly h: SessionHandlers, private readonly rel: (p: string) => string | null = () => null) {}

  get running(): boolean {
    return this.child !== null && !this.exited;
  }

  get busy(): boolean {
    return this.turn !== null;
  }

  start(o: StartOptions = {}): void {
    if (this.child) throw new Error("ClaudeSession: already started");
    const child = spawn(this.spec.command, [...this.spec.prefix, ...claudeArgs(this.spec, o)], { cwd: this.spec.cwd, env: this.spec.env, stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    this.child = child;
    child.stdout.on("data", (d: Buffer) => this.onStdout(d));
    child.stderr.on("data", (d: Buffer) => {
      this.stderrTail = (this.stderrTail + d.toString("utf8")).slice(-STDERR_TAIL);
    });
    child.stdin.on("error", () => void 0);
    child.on("error", (e) => this.finish(null, e.message));
    // "close" comes after the last of stdout, so a result written just before exiting is read
    child.on("exit", (code) => {
      this.exitTimer = setTimeout(() => this.ended(code), EXIT_DRAIN_MS);
    });
    child.on("close", (code) => this.ended(code));
    // the PreToolUse hook is how the plugin's protections run inside Claude Code (as in 0.6.2)
    void this.request({
      subtype: "initialize",
      hooks: { PreToolUse: [{ hookCallbackIds: ["hook_pre"] }] },
      appendSystemPrompt: this.spec.appendSystemPrompt || undefined,
    })
      .then((info) => this.h.onInit?.(info))
      .catch(() => void 0);
  }

  /** Sends one prompt; resolves when Claude Code reports the turn's result. */
  send(text: string): Promise<TurnResult> {
    if (!this.child || this.exited) return Promise.reject(new Error("Claude Code is not running"));
    if (this.turn) return Promise.reject(new Error("a turn is already running"));
    return new Promise<TurnResult>((resolve, reject) => {
      this.turn = { events: [], resolve, reject };
      this.write({ type: "user", message: { role: "user", content: text } });
    });
  }

  /** Stops the running turn (Esc). Claude Code ends it with a result. */
  async interrupt(): Promise<void> {
    if (!this.turn) return;
    await this.request({ subtype: "interrupt" }).catch(() => void 0);
  }

  /** Ends the process: closes stdin, then kills it if it does not leave. */
  close(graceMs = 3000): Promise<void> {
    const child = this.child;
    if (!child || this.exited) return Promise.resolve();
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        try {
          child.kill("SIGKILL");
        } catch {
          /* gone */
        }
      }, graceMs);
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      child.once("close", done);
      child.once("exit", () => setTimeout(done, EXIT_DRAIN_MS));
      try {
        child.stdin.end();
      } catch {
        child.kill("SIGTERM");
      }
    });
  }

  private write(msg: unknown): boolean {
    if (!this.child || this.exited) return false;
    const line = JSON.stringify(msg).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029") + "\n";
    try {
      this.child.stdin.write(line);
      return true;
    } catch {
      return false;
    }
  }

  private request(body: Record<string, unknown>): Promise<Record<string, unknown>> {
    const id = `req_${++this.seq}_${Date.now().toString(36)}`;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      if (!this.write({ type: "control_request", request_id: id, request: body })) {
        this.pending.delete(id);
        reject(new Error("could not write to Claude Code"));
      }
    });
  }

  private ended(code: number | null): void {
    if (this.exitTimer) clearTimeout(this.exitTimer);
    this.exitTimer = null;
    if (this.exited) return;
    // the last line may have no newline, and a character may be split across chunks
    this.buf += this.decoder.end();
    if (this.buf.trim()) this.buf += "\n";
    this.drain();
    this.finish(code, "");
  }

  private onStdout(d: Buffer): void {
    if (this.exited) return;
    this.buf += this.decoder.write(d);
    this.drain();
  }

  private drain(): void {
    let i: number;
    while ((i = this.buf.indexOf("\n")) >= 0) {
      const line = this.buf.slice(0, i).trim();
      this.buf = this.buf.slice(i + 1);
      if (!line) continue;
      let m: Record<string, unknown>;
      try {
        m = JSON.parse(line) as Record<string, unknown>;
      } catch {
        continue;
      }
      this.onMessage(m);
    }
  }

  private onMessage(m: Record<string, unknown>): void {
    switch (m.type) {
      case "control_response": {
        const r = (m.response ?? {}) as { request_id?: string; subtype?: string; response?: Record<string, unknown>; error?: string };
        const p = r.request_id ? this.pending.get(r.request_id) : undefined;
        if (!p || !r.request_id) return;
        this.pending.delete(r.request_id);
        if (r.subtype === "success") p.resolve(r.response ?? {});
        else p.reject(new Error(r.error ?? "control request failed"));
        return;
      }
      case "control_request":
        void this.answer(m);
        return;
      case "control_cancel_request": {
        const id = strOf(m.request_id);
        this.cancels.get(id)?.abort();
        this.cancels.delete(id);
        return;
      }
      case "keep_alive":
        return;
      default:
        break;
    }
    if (typeof m.session_id === "string") this.session = m.session_id;
    this.h.onMessage?.(m);
    if (!this.turn) return;
    this.turn.events.push(m);
    if (m.type === "result") {
      const t = this.turn;
      this.turn = null;
      t.resolve(this.collect(t.events, m));
    }
  }

  private async answer(m: Record<string, unknown>): Promise<void> {
    const id = strOf(m.request_id);
    const req = (m.request ?? {}) as Record<string, unknown>;
    const ctl = new AbortController();
    this.cancels.set(id, ctl);
    let response: Record<string, unknown>;
    try {
      let result: Record<string, unknown>;
      if (req.subtype === "can_use_tool") {
        const input = (req.input ?? {}) as Record<string, unknown>;
        const a = await this.h.onPermission({
          toolName: strOf(req.tool_name),
          input,
          title: typeof req.title === "string" ? req.title : undefined,
          description: typeof req.description === "string" ? req.description : undefined,
          blockedPath: typeof req.blocked_path === "string" ? req.blocked_path : undefined,
          decisionReason: typeof req.decision_reason === "string" ? req.decision_reason : undefined,
          suggestions: Array.isArray(req.permission_suggestions) ? (req.permission_suggestions as unknown[]) : undefined,
          signal: ctl.signal,
        });
        result = { ...a, toolUseID: req.tool_use_id };
      } else if (req.subtype === "hook_callback") {
        const input = (req.input ?? {}) as { tool_name?: string; tool_input?: Record<string, unknown> };
        const d = this.h.onPreToolUse(String(input.tool_name ?? ""), input.tool_input ?? {});
        result = d.decision === "allow" ? {} : { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: d.decision, permissionDecisionReason: d.reason } };
      } else if (req.subtype === "elicitation") {
        result = { action: "decline" };
      } else {
        throw new Error(`unsupported control request: ${String(req.subtype)}`);
      }
      response = { type: "control_response", response: { subtype: "success", request_id: id, response: result } };
    } catch (e) {
      response = { type: "control_response", response: { subtype: "error", request_id: id, error: e instanceof Error ? e.message : String(e) } };
    } finally {
      this.cancels.delete(id);
    }
    if (!ctl.signal.aborted) this.write(response);
  }

  private collect(events: readonly Record<string, unknown>[], result: Record<string, unknown>): TurnResult {
    const activity: ActivityLine[] = [];
    const changed: string[] = [];
    let userId = "";
    let assistantId = "";
    for (const e of events) {
      const msg = (e.message ?? {}) as { content?: unknown };
      if (e.type === "user" && !userId && typeof e.uuid === "string" && (typeof msg.content === "string" || (Array.isArray(msg.content) && msg.content.some((c: { type?: string }) => c?.type === "text")))) userId = e.uuid;
      if (e.type !== "assistant") continue;
      if (typeof e.uuid === "string") assistantId = e.uuid;
      for (const b of Array.isArray(msg.content) ? (msg.content as Array<{ type?: string; name?: string; input?: Record<string, unknown> }>) : []) {
        if (b.type !== "tool_use" || !b.name) continue;
        const input = b.input ?? {};
        activity.push(activityLine(b.name, input, this.rel));
        const p = typeof input.file_path === "string" ? input.file_path : typeof input.notebook_path === "string" ? input.notebook_path : "";
        if (EDIT_TOOLS.has(b.name) && p && !changed.includes(p)) changed.push(p);
      }
    }
    const isError = result.is_error === true;
    const errors = Array.isArray(result.errors) ? (result.errors as unknown[]).map((x) => String(x)).join("; ") : "";
    return {
      session: typeof result.session_id === "string" ? result.session_id : this.session ?? "",
      userId,
      assistantId,
      reply: typeof result.result === "string" ? result.result : "",
      isError,
      errorText: isError ? (typeof result.result === "string" && result.result ? result.result : errors) : "",
      activity,
      filesChanged: changed,
      costUsd: typeof result.total_cost_usd === "number" ? result.total_cost_usd : null,
    };
  }

  private finish(code: number | null, error: string): void {
    if (this.exited) return;
    this.exited = true;
    const tail = (this.stderrTail + (error ? `\n${error}` : "")).trim();
    for (const p of this.pending.values()) p.reject(new Error("Claude Code ended"));
    this.pending.clear();
    if (this.turn) {
      const t = this.turn;
      this.turn = null;
      t.reject(new SessionEndedError(code, tail));
    }
    this.h.onExit?.(code, tail);
  }
}

/** The process ended while a turn was running (or before it could start). */
export class SessionEndedError extends Error {
  constructor(readonly code: number | null, readonly stderrTail: string) {
    super(`Claude Code ended (code ${code ?? "?"})${stderrTail ? `: ${stderrTail.slice(-300)}` : ""}`);
    this.name = "SessionEndedError";
  }
}

/** Claude Code could not find the session to resume (its record was deleted, spec 8th ed. draft 5.6.4). */
export function isMissingSession(r: { isError: boolean; errorText: string } | null, stderrTail = ""): boolean {
  const text = `${r?.errorText ?? ""}\n${stderrTail}`;
  return /No conversation found|session .* (?:was )?not found|could not find (?:the )?session/i.test(text);
}
