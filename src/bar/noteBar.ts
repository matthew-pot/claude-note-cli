/**
 * The input bar: the plugin's one place to type. It sits over the note that is open, and everything
 * that is said goes into that note — the prompt as written, the agent's activity folded, the reply
 * as ordinary text (src/note/turns.ts). There is no separate chat view: what the note shows is the
 * conversation.
 *
 * The bar follows the active note: each note continues its own latest Claude Code session. It can
 * be minimized; the status bar icon brings it back (main.ts).
 *
 * In the bar:
 *   - a prompt for Claude Code ("/" commands, "@" files, "[[" notes are completed);
 *   - "claude …" and "codex …": a command of the CLI, run once; what it prints goes into the note;
 *   - a first line of "--flags" above a prompt: those flags for Claude Code from this prompt on;
 *   - the model, the effort and the permission mode, from the menu at the right;
 *   - the microphone (voice input), Stop while a turn runs, and the approval cards above the input.
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";
import { Component, MarkdownView, Menu, Notice, TFile, setIcon, type App } from "obsidian";
import type { EditorView } from "@codemirror/view";
import { ClaudeSession, activityLine, type LaunchSpec, type PermissionAnswer, type PermissionMode, type PermissionRequest, type TurnResult } from "../panel/claudeSession";
import { Conversation, type ConversationDeps, type ForkChoice, type ForkQuestion } from "../panel/conversation";
import { createPanelInput, suggestField } from "../panel/inputEditor";
import type { Candidate, TriggerKind } from "../panel/complete";
import { decidePreToolUse, parseFolderList, type ProtectionContext } from "../panel/protection";
import { activityTitle, pt, type PanelKey } from "../panel/i18n";
import { renderCard } from "../modes/codex/ui/panel";
import { filterSuggestions, lineSuggestions } from "../modes/codex/ui/suggest";
import { splitArgs } from "../modes/codex/core/commands";
import { answerFor, cardFor, commandFor, systemPromptFor } from "../panel/launch";
import type { PanelSettings } from "../host/data";
import type { ClaudeEngine } from "../modes/claude";
import type { VoiceState } from "../voice/controller";
import { formatDuration, vt } from "../voice/i18n";
import { isImeKey } from "../core/ime";
import { bt } from "./i18n";

/** What the bar needs from the plugin. */
export interface BarHost {
  /** The Claude Code mode's engine (Claude Code's path, its environment, its settings, its tables), or null when the mode is off. */
  claudeEngine(): ClaudeEngine | null;
  /** How to start the Codex CLI, or null when it was not found or the mode is off. */
  codexLaunch(): { command: string; prefix: string[]; env: NodeJS.ProcessEnv } | null;
  settings(): PanelSettings;
  saveSettings(patch: Partial<PanelSettings>): void;
  /** Voice input into the bar: start, or stop when it is recording. */
  toggleVoice?(): void;
  cancelVoice?(): void;
  voiceBusy?(): boolean;
  /** The bar was shown or minimized (for the status bar icon). */
  onVisibility?(shown: boolean): void;
}

/** What the 0.6.2 engine offers that the bar uses (its own names, not typed in its bundle). */
interface EngineParts {
  detectCached?: () => Promise<{ path: string; env: NodeJS.ProcessEnv; version?: string } | null>;
  controller?: {
    buildChildEnv?: (base: NodeJS.ProcessEnv) => NodeJS.ProcessEnv;
    commandsFor?: (file: TFile) => Promise<Array<{ name: string; description?: string; argumentHint?: string; aliases?: string[] }>>;
  };
  conf: Record<string, unknown>;
}

/** A model as Claude Code lists it in its answer to "initialize". */
interface ModelInfo {
  value: string;
  displayName: string;
  efforts: string[];
}

const PERM_MODES: Array<[PermissionMode, PanelKey]> = [
  ["default", "permDefault"],
  ["acceptEdits", "permAcceptEdits"],
  ["plan", "permPlan"],
];

/** Until Claude Code has said which models it has: the aliases its --model takes. */
const FALLBACK_MODELS: ModelInfo[] = ["default", "fable", "opus", "sonnet", "haiku"].map((v) => ({ value: v, displayName: v === "default" ? "Default" : v[0].toUpperCase() + v.slice(1), efforts: ["low", "medium", "high", "xhigh", "max"] }));

/** A CLI command that runs longer than this is stopped (it is probably waiting for a terminal). */
const CLI_TIMEOUT_MS = 120_000;
const CLI_OUTPUT_MAX = 200_000;

function div(cls: string, text?: string): HTMLElement {
  const e = createDiv();
  e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function button(cls: string, label: string, onClick: () => void): HTMLButtonElement {
  const b = createEl("button");
  b.className = cls;
  b.textContent = label;
  // keep the caret in the input (and the editor's selection) when a button is clicked
  b.addEventListener("mousedown", (e) => e.preventDefault());
  b.addEventListener("click", (e) => {
    e.preventDefault();
    onClick();
  });
  return b;
}

/** What a first line of flags and the lines after it mean: the flags, and the prompt (may be empty). */
export function splitFlagsLine(text: string): { flags: string[]; prompt: string } | null {
  const nl = text.indexOf("\n");
  const first = (nl < 0 ? text : text.slice(0, nl)).trim();
  if (!first.startsWith("-")) return null;
  const flags = splitArgs(first);
  if (!flags || flags.length === 0) return null;
  return { flags, prompt: nl < 0 ? "" : text.slice(nl + 1).trim() };
}

export class NoteBar extends Component {
  private conversation: Conversation | null = null;
  private notePath: string | null = null;
  private permissionMode: PermissionMode = "default";
  private input: EditorView | null = null;
  private slash: Candidate[] = [];
  private models: ModelInfo[] = FALLBACK_MODELS;
  /** Flags given on a "--" line: passed to Claude Code until the conversation is started over. */
  private extraFlags: string[] = [];
  /** The running Claude Code was started with other settings (note path, model, flags): end it when the turn ends. */
  private staleLive = false;
  private counts: Record<string, number> = {};
  private cliRunning: { kill: () => void } | null = null;
  private els!: { root: HTMLElement; cards: HTMLElement; status: HTMLElement; inputHost: HTMLElement; model: HTMLButtonElement; mic: HTMLButtonElement; stop: HTMLButtonElement };

  constructor(private readonly app: App, private readonly host: BarHost) {
    super();
  }

  onload(): void {
    this.build();
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => void this.follow()));
    this.registerEvent(this.app.workspace.on("file-open", () => void this.follow()));
    this.registerEvent(this.app.workspace.on("layout-change", () => void this.follow()));
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        if (this.notePath !== oldPath || !(file instanceof TFile)) return;
        this.notePath = file.path;
        if (this.conversation) this.conversation.notePath = file.path;
        this.restartLive();
        void this.loadSlashCommands(file.path);
      }),
    );
    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        if (this.notePath !== file.path) return;
        void this.conversation?.close().catch(() => void 0);
        this.conversation = null;
        this.notePath = null;
        this.els.root.remove();
        void this.follow();
      }),
    );
    this.setShown(!this.host.settings().barHidden, false);
    void this.follow();
  }

  onunload(): void {
    this.cliRunning?.kill();
    this.input?.destroy();
    this.input = null;
    void this.conversation?.close().catch(() => void 0);
    this.els?.root.remove();
  }

  // ---- where the bar is ----

  get shown(): boolean {
    return !this.els.root.classList.contains("is-minimized");
  }

  get busy(): boolean {
    return this.conversation?.busy === true || this.cliRunning !== null;
  }

  /** Shows or minimizes the bar. */
  setShown(shown: boolean, save = true): void {
    this.els.root.classList.toggle("is-minimized", !shown);
    if (save && this.host.settings().barHidden === shown) this.host.saveSettings({ barHidden: !shown });
    this.host.onVisibility?.(shown);
    if (shown) {
      void this.follow();
      this.focusInput();
    }
  }

  toggle(): void {
    this.setShown(!this.shown);
  }

  /** Moves the bar to the active note and continues that note's conversation. Stays where it is while a turn runs. */
  private async follow(): Promise<void> {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    const file = view?.file;
    if (!view || !file || file.extension !== "md") return;
    const root = this.els.root;
    if (this.busy && this.notePath !== null && this.notePath !== file.path) return;
    if (root.parentElement !== view.contentEl) view.contentEl.appendChild(root);
    if (this.notePath !== file.path || !this.conversation) await this.bindNote(file.path);
  }

  private async bindNote(path: string): Promise<void> {
    await this.conversation?.close().catch(() => void 0);
    this.notePath = path;
    this.staleLive = false;
    const c = new Conversation(this.deps(), { notePath: path, reflect: true });
    this.conversation = c;
    this.setStatus("");
    this.els.cards.replaceChildren();
    const text = await this.readNote(path);
    if (this.conversation !== c) return; // another note was opened meanwhile
    if (text !== null) c.session = Conversation.lastSessionIn(text);
    void this.loadSlashCommands(path);
    this.refresh();
  }

  // ---- what others call ----

  insertText(text: string): void {
    const v = this.input;
    if (!v) return;
    if (!this.shown) this.setShown(true);
    const at = v.state.selection.main.head;
    v.dispatch({ changes: { from: at, insert: text }, selection: { anchor: at + text.length } });
    v.focus();
  }

  focusInput(): void {
    this.input?.focus();
  }

  /** Sends what is in the input, as Enter would (voice input with "send at once"). */
  sendInput(): void {
    const v = this.input;
    if (!v) return;
    const text = v.state.doc.toString();
    if (this.submit(text)) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: "" } });
  }

  /** Voice input's state, as the plugin tells it. `mine`: the dictation goes into the bar. */
  showVoice(state: VoiceState, mine: boolean, elapsedMs = 0): void {
    if (!this.els) return;
    const { mic, root } = this.els;
    const recording = mine && state === "recording";
    const working = mine && (state === "transcribing" || state === "starting");
    mic.classList.toggle("is-recording", recording);
    mic.classList.toggle("is-working", working);
    mic.disabled = !mine && state !== "idle";
    const label = recording ? vt("micStop") : vt("micStart");
    mic.setAttribute("aria-label", label);
    mic.title = recording ? `${label}\n${vt("micHint")}` : label;
    mic.setAttribute("aria-pressed", recording ? "true" : "false");
    root.classList.toggle("is-dictating", recording || working);
    if (recording) this.setStatus(vt("micRecording", { time: formatDuration(elapsedMs) }));
    else if (working) this.setStatus(vt("micTranscribing"));
    else if (mine || state === "idle") {
      if (!this.busy && this.els.status.dataset.kind === "voice") this.setStatus("");
    }
    if (recording || working) this.els.status.dataset.kind = "voice";
  }

  // ---- building ----

  private build(): void {
    const root = div("notecli-bar");
    const cards = div("notecli-bar-cards");
    const status = div("notecli-bar-status");
    status.setAttribute("aria-live", "polite");
    const row = div("notecli-bar-row");
    const inputHost = div("notecli-panel-input notecli-bar-input");
    const model = button("notecli-bar-model", "", () => this.modelMenu(model));
    const mic = button("clickable-icon notecli-bar-mic", "", () => this.host.toggleVoice?.());
    this.drawIcon(mic, "mic");
    mic.setAttribute("aria-label", vt("micStart"));
    mic.title = vt("micStart");
    const stop = button("notecli-bar-stop", pt("stop"), () => this.stopAll());
    const min = button("clickable-icon notecli-bar-min", "", () => this.setShown(false));
    this.drawIcon(min, "chevron-down");
    min.setAttribute("aria-label", bt("barMinimize"));
    min.title = bt("barMinimize");
    row.append(inputHost, stop, model, mic, min);
    root.append(cards, status, row);
    this.els = { root, cards, status, inputHost, model, mic, stop };
    const sendKey = this.host.settings().sendKey;
    this.input = createPanelInput(inputHost, { candidates: (k, q) => this.candidates(k, q), cli: (before) => this.cliCandidates(before), onSubmit: (t) => this.submit(t), sendKey });
    const hint = bt(sendKey === "enter" ? "barPlaceholderEnter" : "barPlaceholderMod");
    this.input.contentDOM.setAttribute("aria-label", hint);
    this.input.contentDOM.dataset.placeholder = hint;
    // Esc: leaves a card's text field, cancels a dictation, stops a running turn (capture: before CodeMirror);
    // with the suggestion list open it only closes the list
    root.addEventListener(
      "keydown",
      (ev: KeyboardEvent) => {
        if (ev.key !== "Escape" || isImeKey(ev)) return;
        const active = root.ownerDocument.activeElement;
        if (active && (active.instanceOf(HTMLInputElement) || active.instanceOf(HTMLTextAreaElement)) && active.closest(".cxcli-card")) {
          ev.preventDefault();
          ev.stopPropagation();
          active.blur();
          return;
        }
        if (this.host.voiceBusy?.()) {
          ev.preventDefault();
          ev.stopPropagation();
          this.host.cancelVoice?.();
          return;
        }
        if (!this.busy) return;
        const open = this.input?.state.field(suggestField, false);
        if (open && open.trigger && open.items.length > 0) return;
        ev.preventDefault();
        ev.stopPropagation();
        this.stopAll();
      },
      true,
    );
    this.refresh();
  }

  private drawIcon(el: HTMLElement, name: string): void {
    try {
      setIcon(el, name);
    } catch {
      /* no icon in the tests */
    }
  }

  private refresh(): void {
    if (!this.els) return;
    const s = this.host.settings();
    const m = this.models.find((x) => x.value === (s.model || "default"));
    const name = m ? m.displayName.replace(/\s*\(.*\)\s*$/, "") : s.model;
    this.els.model.textContent = s.effort ? `${name} · ${s.effort}` : name;
    this.els.model.title = bt("barModelTip");
    this.els.model.setAttribute("aria-label", bt("barModelTip"));
    this.els.root.classList.toggle("is-busy", this.busy);
  }

  private setStatus(text: string, kind: "" | "error" | "work" | "notice" = ""): void {
    const el = this.els.status;
    el.textContent = text;
    el.dataset.kind = kind;
    el.classList.toggle("is-error", kind === "error");
  }

  /** The model, the effort, the permission mode, and a new conversation. A change applies from the next prompt. */
  private modelMenu(anchor: HTMLElement): void {
    const s = this.host.settings();
    const menu = new Menu();
    const cur = s.model || "default";
    for (const m of this.models) {
      menu.addItem((i) =>
        i
          .setTitle(m.displayName)
          .setChecked(m.value === cur)
          .onClick(() => this.setModel(m.value === "default" ? "" : m.value)),
      );
    }
    if (s.model && !this.models.some((m) => m.value === s.model)) menu.addItem((i) => i.setTitle(s.model).setChecked(true));
    menu.addSeparator();
    const efforts = this.models.find((m) => m.value === cur)?.efforts ?? FALLBACK_MODELS[0].efforts;
    menu.addItem((i) => i.setTitle(bt("barEffortDefault")).setChecked(s.effort === "").onClick(() => this.setEffort("")));
    for (const e of efforts) menu.addItem((i) => i.setTitle(`${bt("barEffort")}: ${e}`).setChecked(s.effort === e).onClick(() => this.setEffort(e)));
    menu.addSeparator();
    for (const [mode, key] of PERM_MODES) menu.addItem((i) => i.setTitle(pt(key)).setChecked(this.permissionMode === mode).onClick(() => this.setPermissionMode(mode)));
    menu.addSeparator();
    menu.addItem((i) => i.setTitle(pt("menuNew")).setIcon("plus").onClick(() => void this.startOver()));
    const r = anchor.getBoundingClientRect();
    menu.showAtPosition({ x: r.left, y: r.top });
  }

  private setModel(model: string): void {
    const efforts = this.models.find((m) => m.value === (model || "default"))?.efforts;
    const effort = this.host.settings().effort;
    this.host.saveSettings({ model, effort: efforts && effort && !efforts.includes(effort) ? "" : effort });
    this.restartLive();
    this.refresh();
  }

  private setEffort(effort: string): void {
    this.host.saveSettings({ effort });
    this.restartLive();
    this.refresh();
  }

  private setPermissionMode(mode: PermissionMode): void {
    this.permissionMode = mode;
    this.restartLive();
    this.refresh();
  }

  /**
   * Claude Code takes the note's path, the model, the effort, the permission mode and the flags when
   * it starts. After one of them changed, end the process (now, or when the running turn ends); the
   * next prompt resumes the same session with the new values.
   */
  private restartLive(): void {
    const c = this.conversation;
    if (!c) return;
    if (c.busy) {
      this.staleLive = true;
      return;
    }
    this.staleLive = false;
    void c.close().catch(() => void 0);
  }

  private async startOver(): Promise<void> {
    if (this.busy) {
      new Notice(pt("busy"));
      return;
    }
    await this.conversation?.reset();
    this.extraFlags = [];
    this.setStatus(bt("barNewConversation"), "notice");
  }

  private stopAll(): void {
    this.cliRunning?.kill();
    void this.conversation?.interrupt();
  }

  // ---- the conversation ----

  private deps(): ConversationDeps {
    return {
      io: {
        read: (p) => this.readNote(p),
        process: async (p, fn) => {
          const f = this.app.vault.getAbstractFileByPath(p);
          if (!(f instanceof TFile)) return null;
          return this.app.vault.process(f, fn);
        },
      },
      launch: () => this.launchSpec(),
      makeSession: (spec, h) => new ClaudeSession(spec, { ...h, onInit: (info) => this.learnModels(info) }, (p) => this.rel(p)),
      askPermission: (r) => this.askPermission(r),
      preToolUse: (n, i) => decidePreToolUse(this.protection(), n, i),
      askFork: (q) => this.askFork(q),
      labels: () => ({ prompt: pt("promptLabel"), activity: activityTitle, fold: pt("foldLabel") }),
      settings: () => this.host.settings(),
      events: {
        onSending: () => {
          this.counts = {};
          this.setStatus(pt("working"), "work");
          this.refresh();
        },
        onMessage: (m) => this.showMessage(m),
        onTurn: (r, written) => this.showTurn(r, written),
        onNotice: (kind, detail) => this.showNotice(kind, detail),
      },
    };
  }

  private submit(text: string): boolean {
    const c = this.conversation;
    if (!c || !this.notePath) {
      new Notice(bt("barNoNote"));
      return false;
    }
    if (this.busy) {
      new Notice(pt("busy"));
      return false;
    }
    const t = text.trim();
    if (t === "") return false;
    if (t === "/clear") {
      void this.startOver();
      return true;
    }
    // "claude …" / "codex …": one command of the CLI, not a prompt
    const cli = /^(claude|codex)(?:\s+([\s\S]*))?$/.exec(t);
    if (cli && !t.includes("\n")) {
      void this.runCli(cli[1] as "claude" | "codex", cli[2] ?? "", t);
      return true;
    }
    const fl = splitFlagsLine(t);
    if (fl) {
      // flags alone: what Claude Code prints for them (--version, --help); above a prompt: for the session from now on
      if (fl.prompt === "") {
        void this.runCli("claude", t, t);
        return true;
      }
      this.extraFlags = fl.flags;
      void c.close().catch(() => void 0);
      void this.run(c, fl.prompt);
      return true;
    }
    void this.run(c, text);
    return true;
  }

  private async run(c: Conversation, text: string): Promise<void> {
    const sending = c.send(text);
    this.refresh();
    try {
      const r = await sending;
      // the fork question was cancelled: give the text back
      if (r === null) this.input?.dispatch({ changes: { from: 0, insert: text } });
    } catch (e) {
      const msg = pt("turnFailed", { msg: e instanceof Error ? e.message : String(e) });
      this.setStatus(msg, "error");
      new Notice(msg, 10000);
    } finally {
      this.els.cards.replaceChildren();
      if (this.staleLive && this.conversation === c) this.restartLive();
      this.refresh();
    }
  }

  /** Runs one command of the Claude Code or Codex CLI and writes what it printed into the note. */
  private async runCli(which: "claude" | "codex", argLine: string, shown: string): Promise<void> {
    const notePath = this.notePath;
    const args = splitArgs(argLine);
    if (!notePath) return;
    if (args === null) {
      this.setStatus(bt("barCliQuote"), "error");
      return;
    }
    let launch: { command: string; prefix: string[]; env: NodeJS.ProcessEnv } | null = null;
    try {
      if (which === "claude") {
        const spec = await this.launchSpec();
        launch = { command: spec.command, prefix: spec.prefix, env: spec.env };
      } else {
        launch = this.host.codexLaunch();
      }
    } catch (e) {
      this.setStatus(e instanceof Error ? e.message : String(e), "error");
      return;
    }
    if (!launch) {
      this.setStatus(bt("barNoCli", { name: which }), "error");
      return;
    }
    this.setStatus(`${pt("working")} ${shown}`, "work");
    let out = "";
    let code: number | null = null;
    let timedOut = false;
    await new Promise<void>((resolve) => {
      let done = false;
      const end = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        this.cliRunning = null;
        resolve();
      };
      const child = spawn(launch.command, [...launch.prefix, ...args], { cwd: this.cwd(), env: launch.env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
      const take = (d: Buffer) => {
        if (out.length < CLI_OUTPUT_MAX) out += d.toString("utf8");
      };
      child.stdout.on("data", take);
      child.stderr.on("data", take);
      child.on("error", (e) => {
        out += `\n${e.message}`;
        end();
      });
      child.on("close", (c) => {
        code = c;
        end();
      });
      const kill = () => {
        try {
          child.kill("SIGTERM");
        } catch {
          /* gone */
        }
        // a process that keeps the pipes open must not keep the bar busy
        setTimeout(end, 1500);
      };
      const timer = setTimeout(() => {
        timedOut = true;
        kill();
      }, CLI_TIMEOUT_MS);
      this.cliRunning = { kill };
      this.refresh();
    });
    // eslint-disable-next-line no-control-regex -- terminal colour codes are removed from what the CLI printed
    const text = out.replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, "").replace(/\r\n?/g, "\n").trimEnd().slice(0, CLI_OUTPUT_MAX);
    const fence = "`".repeat(Math.max(3, ...(text.match(/`+/g) ?? []).map((x) => x.length + 1)));
    const lines = ["", `> [!quote] ${bt("barCommandLabel")}`, `> ${shown}`, "", ...(text ? [`${fence}text`, text, fence] : [`*${bt("barCliNoOutput")}*`]), ""];
    const f = this.app.vault.getAbstractFileByPath(notePath);
    if (f instanceof TFile) await this.app.vault.process(f, (t) => `${t.replace(/\n*$/, "\n")}${lines.join("\n")}`);
    if (timedOut) this.setStatus(bt("barCliTimeout"), "error");
    else if (code !== 0 && code !== null) this.setStatus(bt("barCliExit", { code: String(code) }), "error");
    else this.setStatus("");
    this.refresh();
  }

  private async launchSpec(): Promise<LaunchSpec> {
    const engine = this.host.claudeEngine() as unknown as EngineParts | null;
    const found = engine?.detectCached ? await engine.detectCached() : null;
    if (!engine || !found?.path) throw new Error(pt("noClaude"));
    const env = engine.controller?.buildChildEnv ? engine.controller.buildChildEnv(found.env) : { ...found.env };
    const s = this.host.settings();
    const fromConf = typeof engine.conf.model === "string" && engine.conf.model.trim() ? engine.conf.model.trim() : undefined;
    const extraArgs = [...(s.effort ? [`--effort=${s.effort}`] : []), ...this.extraFlags];
    return { ...commandFor(found.path), cwd: this.cwd(), env, model: s.model || fromConf, permissionMode: this.permissionMode, disallowedTools: [], appendSystemPrompt: systemPromptFor(this.vaultRoot(), this.notePath), extraArgs };
  }

  /** Claude Code's own list of models and their effort levels (its answer to "initialize"). */
  private learnModels(info: Record<string, unknown>): void {
    const list = Array.isArray(info.models) ? (info.models as Array<Record<string, unknown>>) : [];
    const models = list
      .filter((m) => typeof m.value === "string" && m.value !== "")
      .map((m) => ({
        value: m.value as string,
        displayName: typeof m.displayName === "string" && m.displayName ? m.displayName : (m.value as string),
        efforts: Array.isArray(m.supportedEffortLevels) ? (m.supportedEffortLevels as unknown[]).filter((x): x is string => typeof x === "string") : [],
      }));
    if (models.length > 0) this.models = models;
    this.refresh();
  }

  /** The note's notecli-cwd, the Claude Code mode's default folder, or the vault. */
  private cwd(): string {
    const vaultRoot = this.vaultRoot();
    const engine = this.host.claudeEngine() as unknown as EngineParts | null;
    const f = this.notePath ? this.app.vault.getAbstractFileByPath(this.notePath) : null;
    const fm = f instanceof TFile ? this.app.metadataCache.getFileCache(f)?.frontmatter : undefined;
    const fromNote = typeof fm?.["notecli-cwd"] === "string" ? fm["notecli-cwd"].trim() : "";
    const fromConf = typeof engine?.conf.defaultCwd === "string" ? engine.conf.defaultCwd.trim() : "";
    return fromNote || fromConf || vaultRoot;
  }

  private vaultRoot(): string {
    const a = this.app.vault.adapter as unknown as { getBasePath?: () => string };
    return typeof a.getBasePath === "function" ? a.getBasePath() : "";
  }

  /** Vault-relative path for a path Claude Code gave (absolute or relative to its folder), or null outside the vault. */
  private rel(p: string): string | null {
    const root = this.vaultRoot();
    if (!root) return null;
    const abs = isAbsolute(p) ? p : join(this.cwd(), p);
    const r = relative(root, abs);
    return r === "" || r.startsWith("..") || isAbsolute(r) ? null : r.split("\\").join("/");
  }

  private async readNote(path: string): Promise<string | null> {
    const f = this.app.vault.getAbstractFileByPath(path);
    return f instanceof TFile ? this.app.vault.read(f) : null;
  }

  private protection(): ProtectionContext {
    const engine = this.host.claudeEngine() as unknown as EngineParts | null;
    const vaultRoot = this.vaultRoot();
    const notePath = this.notePath;
    return {
      vaultRoot,
      configDir: this.app.vault.configDir,
      blockedFolders: parseFolderList(typeof engine?.conf.blockedFolders === "string" ? engine.conf.blockedFolders : ""),
      cwd: this.cwd(),
      notePath,
      // read from the disk at the moment of the tool call: Claude Code may have changed the note in this turn
      noteText: () => {
        if (!notePath || !vaultRoot) return null;
        try {
          return readFileSync(join(vaultRoot, notePath), "utf8");
        } catch {
          return null;
        }
      },
      turnEdits: this.host.settings().turnEdits,
      messages: { blocked: (what) => pt("blocked", { what }), turnEdit: pt("turnEdit") },
    };
  }

  private askPermission(r: PermissionRequest): Promise<PermissionAnswer> {
    return new Promise((resolve) => {
      let done = false;
      const finish = (a: PermissionAnswer) => {
        if (done) return;
        done = true;
        card.remove();
        resolve(a);
      };
      const card = renderCard(cardFor(r, (p) => this.rel(p)), (a) => finish(answerFor(a, r.input, r)));
      card.classList.add("notecli-panel-card");
      this.els.cards.append(card);
      // an approval must not wait behind a minimized bar
      if (!this.shown) this.setShown(true, false);
      r.signal.addEventListener("abort", () => finish({ behavior: "deny", message: "cancelled" }), { once: true });
    });
  }

  private askFork(q: ForkQuestion): Promise<ForkChoice> {
    return new Promise((resolve) => {
      const bar = div("notecli-panel-fork");
      bar.append(div("notecli-panel-fork-q", pt("forkQuestion", { n: q.turn })));
      if (q.filesChanged > 0) bar.append(div("notecli-panel-fork-warn", pt("forkFiles", { n: q.filesChanged })));
      const row = div("notecli-panel-fork-buttons");
      const pick = (c: ForkChoice) => {
        bar.remove();
        resolve(c);
      };
      row.append(button("mod-cta", pt("forkBtn"), () => pick("fork")), button("", pt("continueBtn"), () => pick("continue")), button("", pt("cancelBtn"), () => pick("cancel")));
      bar.append(row);
      this.els.cards.append(bar);
      if (!this.shown) this.setShown(true, false);
    });
  }

  // ---- what the bar shows of a running turn (the note shows the rest) ----

  private showMessage(m: Record<string, unknown>): void {
    if (m.type !== "assistant") return;
    const content = (m.message as { content?: unknown } | undefined)?.content;
    if (!Array.isArray(content)) return;
    let last = "";
    for (const b of content as Array<Record<string, unknown>>) {
      if (b.type !== "tool_use" || typeof b.name !== "string") continue;
      const a = activityLine(b.name, (b.input ?? {}) as Record<string, unknown>, (p) => this.rel(p));
      this.counts[a.tool] = (this.counts[a.tool] ?? 0) + 1;
      last = `${a.tool} ${a.summary}`;
    }
    if (last) this.setStatus(`${pt("working")} ${activityTitle(this.counts)} · ${last}`, "work");
  }

  private showTurn(r: TurnResult, written: boolean): void {
    if (r.isError) {
      const msg = pt("turnFailed", { msg: r.errorText || r.reply });
      this.setStatus(msg, "error");
      new Notice(msg, 10000);
      return;
    }
    if (written) {
      this.setStatus("");
      return;
    }
    // the reply could not be written into the note: do not lose it
    this.setStatus(r.reply, "notice");
    new Notice(pt("noticeNoteGone"), 10000);
  }

  private showNotice(kind: "told-edits" | "forked" | "rebuilt" | "note-gone" | "reflect-failed", detail?: string): void {
    const key: Record<typeof kind, PanelKey> = { "told-edits": "noticeToldEdits", forked: "noticeForked", rebuilt: "noticeRebuilt", "note-gone": "noticeNoteGone", "reflect-failed": "noticeReflectFailed" };
    new Notice(pt(key[kind], { turns: detail ?? "", n: detail ?? "", msg: detail ?? "" }), 8000);
  }

  // ---- completion ----

  private candidates(kind: TriggerKind, query: string): readonly Candidate[] {
    if (kind === "slash") return [{ label: "/clear", insert: "/clear", detail: pt("slashClear") }, ...this.slash];
    const q = query.toLowerCase();
    const files = this.app.vault.getFiles();
    if (kind === "link") {
      return files
        .filter((f) => f.extension === "md" && (q === "" || f.path.toLowerCase().includes(q)))
        .slice(0, 200)
        .map((f) => ({ label: f.basename, insert: `[[${this.app.metadataCache.fileToLinktext(f, this.notePath ?? "")}]]`, detail: f.parent && f.parent.path !== "/" ? f.parent.path : undefined }));
    }
    return files
      .filter((f) => q === "" || f.path.toLowerCase().includes(q))
      .slice(0, 200)
      .map((f) => ({ label: f.path, insert: `@${f.path.includes(" ") ? `"${f.path}"` : f.path} ` }));
  }

  /** "--flag", "claude …" (the Claude Code mode's table) and "codex …" (the Codex mode's), with one line on each. */
  private cliCandidates(before: string): { from: number; query: string; items: Candidate[] } | null {
    // the two words themselves, while they are being typed
    const word = /^(c[a-z]*)$/.exec(before);
    if (word) {
      const items = [
        { label: "claude", insert: "claude ", detail: bt("barClaudeCli") },
        { label: "codex", insert: "codex ", detail: bt("barCodexCli") },
      ].filter((c) => c.label.startsWith(word[1]) && c.label !== word[1]);
      return items.length > 0 ? { from: 0, query: word[1], items } : null;
    }
    try {
      if (/^codex(\s|$)/.test(before)) {
        const r = lineSuggestions(before, true);
        if (!r) return null;
        const items = filterSuggestions(r.items, r.query)
          .slice(0, 120)
          .map((s) => ({ label: `${s.kind === "cmd" ? `codex ${s.name}` : s.name}${s.hint ? ` ${s.hint}` : ""}`.trim(), insert: s.insert ?? `${s.name}${s.after ?? ""}`, detail: s.description || undefined }));
        return { from: r.start, query: r.query, items };
      }
      if (/^(--?|claude(\s|$))/.test(before)) {
        const r = this.host.claudeEngine()?.cliComplete?.(before);
        if (!r) return null;
        return { from: r.from, query: r.query, items: r.items.map((i) => ({ label: `${i.label}${i.hint ? ` ${i.hint}` : ""}`, insert: i.insert, detail: i.desc || undefined })) };
      }
    } catch {
      /* no list is better than a broken input */
    }
    return null;
  }

  private async loadSlashCommands(path: string): Promise<void> {
    const engine = this.host.claudeEngine() as unknown as EngineParts | null;
    const f = this.app.vault.getAbstractFileByPath(path);
    if (!engine?.controller?.commandsFor || !(f instanceof TFile)) return;
    try {
      const cmds = await engine.controller.commandsFor(f);
      this.slash = cmds.filter((c) => c.name !== "clear").map((c) => ({ label: `/${c.name}`, insert: `/${c.name}${c.argumentHint ? " " : ""}`, detail: c.description }));
    } catch {
      /* the list stays as it was */
    }
  }
}
