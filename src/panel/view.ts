/**
 * The chat panel (spec 8th ed. draft 3–5), stage 1: the Claude Code mode.
 *
 *   header      the mode · the bound note (click: bind the active note / no note) · the reflect switch
 *               (write this chat into the note or not) · permission mode · Stop · ⋯ (new conversation)
 *   transcript  your messages, Claude Code's activity (folded) and replies, notices, approval cards
 *               (the Codex layout: reason under the buttons' row), the fork question
 *   input       the plugin's own CodeMirror box with completion: / commands, @ files, [[ notes
 *
 * The panel works with any note, not only session notes: the chat goes into whichever note is bound,
 * after what is already there, as ordinary text (src/note/turns.ts). Esc or Stop interrupts a turn.
 */
import { readFileSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";
import { ItemView, MarkdownRenderer, Menu, Notice, TFile, setIcon, type WorkspaceLeaf } from "obsidian";
import type { EditorView } from "@codemirror/view";
import { ClaudeSession, activityLine, type LaunchSpec, type PermissionAnswer, type PermissionMode, type PermissionRequest, type TurnResult } from "./claudeSession";
import { Conversation, type ConversationDeps, type ForkChoice, type ForkQuestion } from "./conversation";
import { createPanelInput, suggestField } from "./inputEditor";
import type { Candidate, TriggerKind } from "./complete";
import { decidePreToolUse, parseFolderList, type ProtectionContext } from "./protection";
import { activityTitle, formatStamp, pt, type PanelKey } from "./i18n";
import { renderCard } from "../modes/codex/ui/panel";
import { answerFor, cardFor, commandFor, systemPromptFor } from "./launch";
import type { PanelSettings } from "../host/data";
import type { ClaudeEngine } from "../modes/claude";
import type { VoiceState } from "../voice/controller";
import { formatDuration, vt } from "../voice/i18n";

export const PANEL_VIEW = "note-cli-panel";
export const PANEL_ICON = "message-square";

/** What the panel needs from the plugin. */
export interface PanelHost {
  /** The Claude Code mode's engine (for Claude Code's path, its environment and its settings), or null when the mode is off. */
  claudeEngine(): ClaudeEngine | null;
  settings(): PanelSettings;
  /** The status bar line, or null to hide it. */
  setStatus(text: string | null): void;
  /** Voice input into this panel's input: start, or stop when it is recording. */
  toggleVoice?(view: ChatPanelView): void;
  cancelVoice?(): void;
  /** Recording or transcribing for this panel. */
  voiceBusy?(): boolean;
}

/** What the 0.6.2 engine offers that the panel uses (its own names, not typed in its bundle). */
interface EngineParts {
  detectCached?: () => Promise<{ path: string; env: NodeJS.ProcessEnv; version?: string } | null>;
  controller?: {
    buildChildEnv?: (base: NodeJS.ProcessEnv) => NodeJS.ProcessEnv;
    commandsFor?: (file: TFile) => Promise<Array<{ name: string; description?: string; argumentHint?: string; aliases?: string[] }>>;
  };
  conf: Record<string, unknown>;
}

const PERM_MODES: Array<[PermissionMode, PanelKey]> = [
  ["default", "permDefault"],
  ["acceptEdits", "permAcceptEdits"],
  ["plan", "permPlan"],
];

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
  b.addEventListener("mousedown", (e) => e.preventDefault());
  b.addEventListener("click", (e) => {
    e.preventDefault();
    onClick();
  });
  return b;
}

export class ChatPanelView extends ItemView {
  private conversation: Conversation | null = null;
  private notePath: string | null = null;
  private reflect = true;
  private permissionMode: PermissionMode = "default";
  private input: EditorView | null = null;
  private slash: Candidate[] = [];
  private live: { root: HTMLElement; activity: HTMLElement; list: HTMLElement; counts: Record<string, number> } | null = null;
  private els!: { root: HTMLElement; chip: HTMLButtonElement; reflectBtn: HTMLButtonElement; perm: HTMLSelectElement; stop: HTMLButtonElement; transcript: HTMLElement; cards: HTMLElement; inputHost: HTMLElement; mic: HTMLButtonElement; micStatus: HTMLElement };

  constructor(leaf: WorkspaceLeaf, private readonly host: PanelHost) {
    super(leaf);
    this.reflect = host.settings().reflectByDefault;
  }

  getViewType(): string {
    return PANEL_VIEW;
  }

  getDisplayText(): string {
    return this.notePath ? pt("viewTitleNote", { note: this.noteName(this.notePath) }) : pt("viewTitle");
  }

  getIcon(): string {
    return PANEL_ICON;
  }

   
  async onOpen(): Promise<void> {
    this.build();
    this.newConversation();
    this.refreshHeader();
  }

  async onClose(): Promise<void> {
    this.host.setStatus(null);
    this.input?.destroy();
    this.input = null;
    await this.conversation?.close();
  }

  /** Binds a note (or none) and continues its latest Claude Code chat, if it has one. */
  async bindNote(path: string | null): Promise<void> {
    if (path === this.notePath && this.conversation) return;
    if (this.conversation?.busy) {
      new Notice(pt("busy"));
      return;
    }
    await this.conversation?.close();
    this.notePath = path;
    this.newConversation();
    if (path) {
      const text = await this.readNote(path);
      if (text !== null && this.conversation) this.conversation.session = Conversation.lastSessionIn(text);
      void this.loadSlashCommands(path);
    }
    this.refreshHeader();
  }

  hasNote(): boolean {
    return this.notePath !== null;
  }

  /** Puts text into the input (the "send selection" command). */
  insertText(text: string): void {
    const v = this.input;
    if (!v) return;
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

  /** Voice input's state, as the plugin tells it (for this panel or another place). */
  showVoice(state: VoiceState, mine: boolean, elapsedMs = 0): void {
    if (!this.els) return;
    const { mic, micStatus, root } = this.els;
    const recording = mine && state === "recording";
    const working = mine && (state === "transcribing" || state === "starting");
    mic.classList.toggle("is-recording", recording);
    mic.classList.toggle("is-working", working);
    mic.disabled = !mine && state !== "idle";
    const label = recording ? vt("micStop") : vt("micStart");
    mic.setAttribute("aria-label", label);
    mic.title = recording ? `${label}\n${vt("micHint")}` : label;
    mic.setAttribute("aria-pressed", recording ? "true" : "false");
    micStatus.textContent = recording ? vt("micRecording", { time: formatDuration(elapsedMs) }) : working ? vt("micTranscribing") : "";
    root.classList.toggle("is-dictating", recording || working);
  }

  // ---- building ----

  private build(): void {
    const root = this.contentEl;
    root.replaceChildren();
    root.classList.add("notecli-panel");
    const head = div("notecli-panel-head");
    head.append(div("notecli-panel-mode", "Claude Code"));
    const chip = button("notecli-panel-chip", "", () => this.noteMenu(chip));
    const reflectBtn = button("clickable-icon notecli-panel-reflect", "", () => this.toggleReflect());
    const perm = createEl("select");
    perm.className = "dropdown notecli-panel-perm";
    perm.title = pt("permLabel");
    perm.setAttribute("aria-label", pt("permLabel"));
    for (const [v, k] of PERM_MODES) {
      const o = createEl("option");
      o.value = v;
      o.textContent = pt(k);
      perm.append(o);
    }
    perm.value = this.permissionMode;
    perm.addEventListener("change", () => void this.setPermissionMode(perm.value as PermissionMode));
    const stop = button("notecli-panel-stop", pt("stop"), () => void this.conversation?.interrupt());
    const more = button("clickable-icon notecli-panel-more", "", () => this.moreMenu(more));
    more.setAttribute("aria-label", pt("menuMore"));
    this.drawIcon(more, "more-horizontal");
    head.append(chip, reflectBtn, perm, stop, more);
    const transcript = div("notecli-panel-transcript");
    const cards = div("notecli-panel-cards");
    const inputHost = div("notecli-panel-input");
    const inputRow = div("notecli-panel-input-row");
    const micStatus = div("notecli-panel-mic-status");
    micStatus.setAttribute("aria-live", "polite");
    const mic = button("clickable-icon notecli-panel-mic", "", () => this.host.toggleVoice?.(this));
    this.drawIcon(mic, "mic");
    mic.setAttribute("aria-label", vt("micStart"));
    mic.title = vt("micStart");
    inputRow.append(inputHost, mic);
    root.append(head, transcript, cards, micStatus, inputRow);
    this.els = { root, chip, reflectBtn, perm, stop, transcript, cards, inputHost, mic, micStatus };
    const sendKey = this.host.settings().sendKey;
    this.input = createPanelInput(inputHost, { candidates: (k, q) => this.candidates(k, q), onSubmit: (t) => this.submit(t), sendKey });
    this.input.contentDOM.setAttribute("aria-label", pt(sendKey === "enter" ? "placeholderEnter" : "placeholderMod"));
    this.input.contentDOM.dataset.placeholder = pt(sendKey === "enter" ? "placeholderEnter" : "placeholderMod");
    // Esc interrupts a running turn, unless it closes the suggestion list (capture: before CodeMirror)
    root.addEventListener(
      "keydown",
      (ev: KeyboardEvent) => {
        if (ev.key !== "Escape") return;
        if (this.host.voiceBusy?.()) {
          ev.preventDefault();
          ev.stopPropagation();
          this.host.cancelVoice?.();
          return;
        }
        if (!this.conversation?.busy) return;
        const open = this.input?.state.field(suggestField, false);
        if (open && open.trigger && open.items.length > 0) return;
        ev.preventDefault();
        void this.conversation.interrupt();
      },
      true,
    );
  }

  private drawIcon(el: HTMLElement, name: string): void {
    try {
      setIcon(el, name);
    } catch {
      /* no icon in the tests */
    }
  }

  private refreshHeader(): void {
    if (!this.els) return;
    const { chip, reflectBtn, stop, root } = this.els;
    chip.textContent = this.notePath ? pt("noteChip", { note: this.noteName(this.notePath) }) : pt("noteNone");
    chip.title = this.notePath ?? "";
    const on = this.reflect && this.notePath !== null;
    reflectBtn.replaceChildren();
    this.drawIcon(reflectBtn, on ? "notebook-pen" : "notebook");
    reflectBtn.classList.toggle("is-active", on);
    reflectBtn.setAttribute("aria-pressed", on ? "true" : "false");
    reflectBtn.setAttribute("aria-label", `${pt(on ? "reflectOn" : "reflectOff")} — ${pt("reflectTip")}`);
    reflectBtn.title = `${pt(on ? "reflectOn" : "reflectOff")}\n${pt("reflectTip")}`;
    const busy = this.conversation?.busy === true;
    stop.disabled = !busy;
    root.classList.toggle("is-busy", busy);
    this.host.setStatus(this.notePath ? `${on ? "✎" : "○"} ${pt(on ? "reflectOn" : "reflectOff")}` : null);
    (this.leaf as unknown as { updateHeader?: () => void }).updateHeader?.();
  }

  private noteName(path: string): string {
    const base = path.split("/").pop() ?? path;
    return base.replace(/\.md$/i, "");
  }

  private noteMenu(anchor: HTMLElement): void {
    const menu = new Menu();
    const active = this.app.workspace.getActiveFile();
    if (active && active.extension === "md") menu.addItem((i) => i.setTitle(`${pt("noteMenuActive")}: ${active.basename}`).setIcon("file-text").onClick(() => void this.bindNote(active.path)));
    menu.addItem((i) => i.setTitle(pt("noteMenuNone")).setIcon("x").onClick(() => void this.bindNote(null)));
    const r = anchor.getBoundingClientRect();
    menu.showAtPosition({ x: r.left, y: r.bottom });
  }

  private moreMenu(anchor: HTMLElement): void {
    const menu = new Menu();
    menu.addItem((i) => i.setTitle(pt("menuNew")).setIcon("plus").onClick(() => void this.startOver()));
    const r = anchor.getBoundingClientRect();
    menu.showAtPosition({ x: r.left, y: r.bottom });
  }

  private toggleReflect(): void {
    if (!this.notePath) {
      new Notice(pt("reflectNeedsNote"));
      return;
    }
    this.reflect = !this.reflect;
    if (this.conversation) this.conversation.reflect = this.reflect;
    this.refreshHeader();
  }

  private async setPermissionMode(m: PermissionMode): Promise<void> {
    this.permissionMode = m;
    // the running process keeps its mode; the next prompt resumes the same session with the new one
    if (this.conversation && !this.conversation.busy) await this.conversation.close();
  }

  private async startOver(): Promise<void> {
    if (this.conversation?.busy) await this.conversation.interrupt();
    await this.conversation?.close();
    this.newConversation();
    this.els.transcript.replaceChildren();
    this.els.cards.replaceChildren();
    this.refreshHeader();
  }

  // ---- the conversation ----

  private newConversation(): void {
    this.conversation = new Conversation(this.deps(), { notePath: this.notePath, reflect: this.reflect });
  }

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
      makeSession: (spec, h) => new ClaudeSession(spec, h, (p) => this.rel(p)),
      askPermission: (r) => this.askPermission(r),
      preToolUse: (n, i) => decidePreToolUse(this.protection(), n, i),
      askFork: (q) => this.askFork(q),
      labels: () => ({ prompt: pt("promptLabel"), activity: activityTitle, fold: pt("foldLabel") }),
      settings: () => this.host.settings(),
      events: {
        onSending: (prompt) => this.showSending(prompt),
        onMessage: (m) => this.showMessage(m),
        onTurn: (r) => this.showTurn(r),
        onNotice: (kind, detail) => this.showNotice(kind, detail),
      },
    };
  }

  private submit(text: string): boolean {
    const c = this.conversation;
    if (!c) return false;
    if (c.busy) {
      new Notice(pt("busy"));
      return false;
    }
    const t = text.trim();
    if (t === "") return false;
    if (t === "/clear") {
      void this.startOver();
      return true;
    }
    void this.run(c, text);
    return true;
  }

  private async run(c: Conversation, text: string): Promise<void> {
    const sending = c.send(text);
    this.refreshHeader();
    try {
      const r = await sending;
      if (r === null) this.input?.dispatch({ changes: { from: 0, insert: text } });
    } catch (e) {
      this.finishLive();
      this.line("notecli-panel-error", pt("turnFailed", { msg: e instanceof Error ? e.message : String(e) }));
    } finally {
      this.els.cards.replaceChildren();
      this.refreshHeader();
    }
  }

  private async launchSpec(): Promise<LaunchSpec> {
    const engine = this.host.claudeEngine() as unknown as EngineParts | null;
    const found = engine?.detectCached ? await engine.detectCached() : null;
    if (!engine || !found?.path) throw new Error(pt("noClaude"));
    const env = engine.controller?.buildChildEnv ? engine.controller.buildChildEnv(found.env) : { ...found.env };
    const vaultRoot = this.vaultRoot();
    const model = typeof engine.conf.model === "string" && engine.conf.model.trim() ? engine.conf.model.trim() : undefined;
    return { ...commandFor(found.path), cwd: this.cwd(), env, model, permissionMode: this.permissionMode, disallowedTools: [], appendSystemPrompt: systemPromptFor(vaultRoot, this.notePath) };
  }

  /** The note's notecli-cwd, the Claude Code mode's default folder, or the vault. */
  private cwd(): string {
    const vaultRoot = this.vaultRoot();
    const engine = this.host.claudeEngine() as unknown as EngineParts | null;
    const f = this.notePath ? this.app.vault.getAbstractFileByPath(this.notePath) : null;
    const fm = f instanceof TFile ? (this.app.metadataCache.getFileCache(f)?.frontmatter) : undefined;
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
      const card = renderCard(cardFor(r, (p) => this.rel(p)), (a) => finish(answerFor(a, r.input)));
      card.classList.add("notecli-panel-card");
      this.els.cards.append(card);
      card.scrollIntoView?.({ block: "nearest" });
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
    });
  }

  // ---- the transcript ----

  private line(cls: string, text: string): HTMLElement {
    const e = div(`notecli-panel-line ${cls}`, text);
    this.els.transcript.append(e);
    this.scrollDown();
    return e;
  }

  private scrollDown(): void {
    const t = this.els.transcript;
    t.scrollTop = t.scrollHeight;
  }

  private showSending(prompt: string): void {
    this.finishLive();
    const msg = div("notecli-panel-msg notecli-panel-user");
    const meta = div("notecli-panel-meta", `${pt("you")} · ${formatStamp(new Date(), false)}`);
    const body = div("notecli-panel-text", prompt);
    msg.append(meta, body);
    this.els.transcript.append(msg);
    const root = div("notecli-panel-msg notecli-panel-agent is-working");
    const details = createEl("details");
    details.className = "notecli-panel-activity";
    const summary = createEl("summary");
    summary.textContent = pt("working");
    const list = div("notecli-panel-activity-list");
    details.append(summary, list);
    root.append(div("notecli-panel-meta", pt("agent")), details);
    this.els.transcript.append(root);
    this.live = { root, activity: summary, list, counts: {} };
    this.scrollDown();
  }

  private showMessage(m: Record<string, unknown>): void {
    const live = this.live;
    if (!live || m.type !== "assistant") return;
    const content = (m.message as { content?: unknown } | undefined)?.content;
    if (!Array.isArray(content)) return;
    for (const b of content as Array<Record<string, unknown>>) {
      if (b.type !== "tool_use" || typeof b.name !== "string") continue;
      const a = activityLine(b.name, (b.input ?? {}) as Record<string, unknown>, (p) => this.rel(p));
      live.counts[a.tool] = (live.counts[a.tool] ?? 0) + 1;
      live.list.append(div("notecli-panel-activity-item", `${a.tool}: ${a.summary}`));
      live.activity.textContent = `${pt("working")} ${activityTitle(live.counts)}`;
    }
    this.scrollDown();
  }

  private finishLive(): void {
    const live = this.live;
    if (!live) return;
    live.root.classList.remove("is-working");
    live.activity.textContent = activityTitle(live.counts);
    if (Object.keys(live.counts).length === 0) live.activity.parentElement?.remove();
    this.live = null;
  }

  private showTurn(r: TurnResult): void {
    const live = this.live;
    this.finishLive();
    const root = live?.root ?? div("notecli-panel-msg notecli-panel-agent");
    if (!live) this.els.transcript.append(root);
    const meta = root.querySelector(".notecli-panel-meta");
    if (meta) meta.textContent = `${pt("agent")} · ${formatStamp(new Date(), false)}`;
    const body = div("notecli-panel-text markdown-rendered");
    root.append(body);
    if (r.isError) {
      body.classList.add("notecli-panel-error");
      body.textContent = pt("turnFailed", { msg: r.errorText || r.reply });
    } else {
      void MarkdownRenderer.render(this.app, r.reply, body, this.notePath ?? "", this);
    }
    this.scrollDown();
  }

  private showNotice(kind: "told-edits" | "forked" | "rebuilt" | "note-gone" | "reflect-failed", detail?: string): void {
    const key: Record<typeof kind, PanelKey> = { "told-edits": "noticeToldEdits", forked: "noticeForked", rebuilt: "noticeRebuilt", "note-gone": "noticeNoteGone", "reflect-failed": "noticeReflectFailed" };
    this.line("notecli-panel-notice", pt(key[kind], { turns: detail ?? "", n: detail ?? "", msg: detail ?? "" }));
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
