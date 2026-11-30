/**
 * Claude Note CLI — an Obsidian note as a Claude Code session or a Codex thread.
 * Copyright (c) 2026 Matthew. MIT License.
 *
 * The plugin is a host for one engine per mode (spec 7th ed. 3.2, 3.3):
 *   - Claude Code: Claude Note CLI 0.6.2's engine (src/modes/claude),
 *   - Codex: Codex Note CLI 0.4.2's engine (src/modes/codex).
 * This file decides which engine answers for which note, keeps their settings in one data.json and
 * one settings tab, and shows only the active mode's status bar items. Stage 1–2 add no features:
 * each mode does what its plugin did.
 */
import { MarkdownView, Menu, Notice, Plugin, PluginSettingTab, TFile, editorLivePreviewField, getLanguage, requestUrl, type Editor, type WorkspaceLeaf } from "obsidian";
import { DataStore, migrateData, type MigrationKind } from "./host/data";
import { EngineBase, constructEngine, type EngineHost } from "./host/engine";
import { setHostLang, ht } from "./host/i18n";
import { MODE_IDS, commandIdFor, commandNameFor, decideMode, type ModeId } from "./host/modes";
import { keyOwner } from "./host/keys";
import { HostSettingTab, MODE_NAMES } from "./host/settings";
import { ClaudeEngineCtor } from "./modes/claude";
import CodexEngine from "./modes/codex/engine";
import { ChatPanelView, PANEL_ICON, PANEL_VIEW } from "./panel/view";
import { pt, setPanelLang } from "./panel/i18n";
import { hideMarkersExtension } from "./note/hideMarkers";
import type { ClaudeEngine } from "./modes/claude";
import { VoiceInput, type VoiceProblem, type VoiceState, type VoiceTarget } from "./voice/controller";
import { browserMedia } from "./voice/recorder";
import { formatDuration, setVoiceLang, vt, type VoiceKey } from "./voice/i18n";

/** Lucide's terminal prompt, as for a new session (the ribbon icon and its menu). */
export const RIBBON_ICON = "terminal";

/** The standalone Codex plugin; running both would run the same cxcli notes twice. */
export const CODEX_STANDALONE_ID = "codex-note-cli";

interface StatusEntry {
  mode: ModeId;
  el: HTMLElement;
}

export default class NoteCliPlugin extends Plugin {
  private store!: DataStore;
  readonly engines = new Map<ModeId, EngineBase>();
  private readonly tabs = new Map<ModeId, PluginSettingTab>();
  private readonly off = new Map<ModeId, string>();
  private readonly statusEntries: StatusEntry[] = [];
  private panelStatus: HTMLElement | null = null;
  private voiceStatus: HTMLElement | null = null;
  private lang = "en";
  voice: VoiceInput | null = null;
  /** The panel the current dictation is for (null: the note, or none). */
  private voicePanel: ChatPanelView | null = null;
  /** How data.json was read at load (for the tests and for diagnosis). */
  dataMigration: MigrationKind = "empty";

  async onload(): Promise<void> {
    let lang = "en";
    try {
      lang = getLanguage();
    } catch {
      /* older Obsidian */
    }
    setHostLang(lang);
    setPanelLang(lang);
    setVoiceLang(lang);
    this.lang = lang;
    const migrated = migrateData(await this.loadData());
    this.dataMigration = migrated.kind;
    this.store = new DataStore(migrated.data, (file) => this.saveData(file));
    this.addSettingTab(
      new HostSettingTab(this.app, this, {
        newNoteMode: () => this.store.common.newNoteMode,
        setNewNoteMode: async (mode) => {
          await this.store.setCommon({ newNoteMode: mode });
          this.refreshStatus();
        },
        modeTab: (mode) => this.tabs.get(mode) ?? null,
        modeOff: (mode) => this.off.get(mode) ?? null,
        panel: () => this.store.common.panel,
        setPanel: (patch) => this.store.setPanel(patch),
        voice: () => this.store.common.voice,
        setVoice: (patch) => this.store.setVoice(patch),
      }),
    );

    const host = this.engineHost();
    // The Claude Code mode first: in 0.6.2 its status bar items were the plugin's only ones.
    await this.startEngine("claude", () => constructEngine(host, "claude", () => new ClaudeEngineCtor(this.app, this.manifest)));
    if (this.standaloneCodexEnabled()) {
      this.off.set("codex", ht("codexStandalone"));
      new Notice(ht("codexStandalone"), 15000);
    } else {
      await this.startEngine("codex", () => constructEngine(host, "codex", () => new CodexEngine(this.app, this.manifest)));
    }

    this.addNewNoteIcon();
    this.addChatPanel();
    this.addVoiceInput();

    const refresh = () => this.refreshStatus();
    this.registerEvent(this.app.workspace.on("active-leaf-change", refresh));
    this.registerEvent(this.app.workspace.on("file-open", refresh));
    this.registerEvent(
      this.app.metadataCache.on("changed", (file) => {
        if (file.path === this.app.workspace.getActiveFile()?.path) refresh();
      }),
    );
    this.app.workspace.onLayoutReady(refresh);
    refresh();
  }

  onunload(): void {
    // The engines are children of this plugin: Obsidian unloads them (and runs their onunload) with it.
  }

  /**
   * The ribbon icon: a new session note in the mode for new notes; right-click to choose the mode.
   * (Each mode's "New session note" command is still there for hotkeys.)
   */
  private addNewNoteIcon(): void {
    const icon = this.addRibbonIcon(RIBBON_ICON, ht("ribbonNewNote"), () => void this.newSessionNote(this.store.common.newNoteMode));
    this.registerDomEvent(icon, "contextmenu", (ev: MouseEvent) => {
      ev.preventDefault();
      const menu = new Menu();
      for (const mode of MODE_IDS) {
        if (!this.isModeOn(mode)) continue;
        menu.addItem((item) => item.setTitle(ht("menuNewNoteIn", { mode: MODE_NAMES[mode] })).setIcon(RIBBON_ICON).onClick(() => void this.newSessionNote(mode)));
      }
      menu.showAtMouseEvent(ev);
    });
  }

  /**
   * The chat panel (spec 8th ed. draft 3): its view, its commands and ribbon icon, the status bar
   * line for the reflect switch, and the editor extension that hides the chat's marker lines in
   * Live Preview (they stay visible in Source mode).
   */
  private addChatPanel(): void {
    this.panelStatus = this.addStatusBarItem();
    this.panelStatus.addClass("notecli-status", "notecli-status-panel", "notecli-status-hidden");
    this.registerView(
      PANEL_VIEW,
      (leaf: WorkspaceLeaf) =>
        new ChatPanelView(leaf, {
          claudeEngine: () => (this.isModeOn("claude") ? ((this.engines.get("claude") as unknown as ClaudeEngine | undefined) ?? null) : null),
          settings: () => this.store.common.panel,
          toggleVoice: (view) => void this.toggleVoiceFor(view),
          cancelVoice: () => void this.voice?.cancel(),
          voiceBusy: () => this.voice !== null && this.voice.current !== "idle",
          setStatus: (text) => {
            const el = this.panelStatus;
            if (!el) return;
            el.setText(text ?? "");
            el.toggleClass("notecli-status-hidden", text === null);
          },
        }),
    );
    this.addRibbonIcon(PANEL_ICON, pt("cmdOpenPanel"), () => void this.openPanel());
    this.addCommand({ id: "open-chat-panel", name: pt("cmdOpenPanel"), callback: () => void this.openPanel() });
    this.addCommand({
      id: "send-selection-to-chat-panel",
      name: pt("cmdSendSelection"),
      editorCallback: (editor) => {
        const sel = editor.getSelection();
        void this.openPanel().then((v) => v?.insertText(sel));
      },
    });
    this.registerEditorExtension(
      hideMarkersExtension({
        enabled: (state) => {
          try {
            return state.field(editorLivePreviewField as never, false) === true;
          } catch {
            return false;
          }
        },
      }),
    );
  }

  /**
   * Voice input (src/voice): into the chat panel's input, or into the note at the cursor. One
   * recording at a time; the same command or button stops it, Esc (in the panel) or the cancel
   * command throws it away. Nothing is recorded or sent while the service is "Off".
   */
  private addVoiceInput(): void {
    this.voiceStatus = this.addStatusBarItem();
    this.voiceStatus.addClass("notecli-status", "notecli-status-voice", "notecli-status-hidden");
    let elapsed = 0;
    const voice = new VoiceInput({
      settings: () => this.store.common.voice,
      apiKey: () => {
        const name = this.store.common.voice.secretName.trim();
        if (!name) return null;
        try {
          return this.app.secretStorage?.getSecret(name) ?? null;
        } catch {
          return null;
        }
      },
      obsidianLang: () => this.lang,
      request: async (r) => {
        const res = await requestUrl({ url: r.url, method: r.method, contentType: r.contentType, body: r.body, headers: r.headers, throw: false });
        return { status: res.status, text: res.text };
      },
      media: () => browserMedia(),
      onTick: (ms) => {
        elapsed = ms;
        this.showVoice(voice.current, ms);
      },
      onState: (st) => {
        if (st === "starting" || st === "idle") elapsed = 0;
        this.showVoice(st, elapsed);
        if (st === "idle") this.voicePanel = null;
      },
      onProblem: (p) => this.voiceProblem(p),
    });
    this.voice = voice;
    this.register(() => void voice.cancel());
    this.addCommand({ id: "voice-input-panel", name: vt("cmdVoicePanel"), icon: "mic", callback: () => void this.toggleVoiceFor(null) });
    this.addCommand({
      id: "voice-input-note",
      name: vt("cmdVoiceNote"),
      icon: "mic",
      callback: () => void this.toggleVoiceIntoNote(),
    });
    this.addCommand({ id: "voice-input-cancel", name: vt("cmdVoiceCancel"), callback: () => void voice.cancel() });
  }

  /** Dictation into a panel (the given one, or the open one, which is opened if needed). */
  private async toggleVoiceFor(view: ChatPanelView | null): Promise<void> {
    const voice = this.voice;
    if (!voice) return;
    if (voice.current === "recording") return voice.stop();
    if (voice.current !== "idle") return;
    const panel = view ?? (await this.openPanel());
    if (!panel) return;
    this.voicePanel = panel;
    const target: VoiceTarget = {
      kind: "panel",
      insert: (text) => {
        panel.insertText(text);
        if (this.store.common.voice.sendAfter) panel.sendInput();
      },
    };
    await voice.start(target);
    if (voice.current === "idle") this.voicePanel = null;
  }

  /** Dictation into the active note, at the cursor as it was when the recording started. */
  private async toggleVoiceIntoNote(): Promise<void> {
    const voice = this.voice;
    if (!voice) return;
    if (voice.current === "recording") return voice.stop();
    if (voice.current !== "idle") return;
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    const editor: Editor | null = view?.editor ?? null;
    if (!view || !editor) {
      new Notice(vt("voiceNoEditor"));
      return;
    }
    const file = view.file;
    const at = editor.getCursor("to");
    const target: VoiceTarget = {
      kind: "note",
      insert: (text) => {
        // the same note still open in that view: insert where the cursor was; otherwise where it is now
        const still = view.file === file ? view.editor : null;
        if (still) {
          const line = Math.min(at.line, still.lastLine());
          const pos = { line, ch: Math.min(at.ch, still.getLine(line).length) };
          still.replaceRange(text, pos);
          still.setCursor({ line: pos.line, ch: pos.ch + text.length });
        } else {
          this.app.workspace.getActiveViewOfType(MarkdownView)?.editor.replaceSelection(text);
        }
      },
    };
    await voice.start(target);
  }

  private showVoice(st: VoiceState, elapsedMs: number): void {
    const el = this.voiceStatus;
    const kind = this.voice?.targetKind ?? null;
    if (el) {
      const text = st === "recording" ? vt("micRecording", { time: formatDuration(elapsedMs) }) : st === "transcribing" ? vt("micTranscribing") : "";
      el.setText(text);
      el.toggleClass("notecli-status-hidden", text === "");
      el.toggleClass("is-recording", st === "recording");
    }
    for (const leaf of this.app.workspace.getLeavesOfType?.(PANEL_VIEW) ?? []) {
      const v = leaf.view;
      if (v instanceof ChatPanelView) v.showVoice(st, kind === "panel" && v === this.voicePanel, elapsedMs);
    }
  }

  private voiceProblem(p: VoiceProblem): void {
    const keyOf: Record<string, VoiceKey> = { off: "voiceOff", "no-url": "voiceNoUrl", "no-key": "voiceNoKey", "max-reached": "voiceMax", "nothing-heard": "voiceNothing" };
    let msg: string;
    if (p.kind === "mic") msg = p.mic === "denied" ? vt("micDenied") : p.mic === "no-device" ? vt("micNoDevice") : p.mic === "unsupported" ? vt("micUnsupported") : vt("micOther", { msg: p.detail });
    else if (p.kind === "service") msg = vt(p.partial ? "voiceFailedPartial" : "voiceFailed", { msg: p.detail });
    else msg = vt(keyOf[p.kind]);
    new Notice(msg, p.kind === "service" || p.kind === "mic" ? 10000 : 6000);
  }

  /** Shows the chat panel (in the bottom of the right sidebar's split, or where it was), bound to the active note. */
  async openPanel(): Promise<ChatPanelView | null> {
    const ws = this.app.workspace;
    let leaf = ws.getLeavesOfType(PANEL_VIEW)[0] ?? null;
    if (!leaf) {
      leaf = ws.getLeaf("split", "horizontal");
      await leaf.setViewState({ type: PANEL_VIEW, active: true });
    }
    await ws.revealLeaf(leaf);
    const view = leaf.view instanceof ChatPanelView ? leaf.view : null;
    const active = ws.getActiveFile();
    if (view && active && active.extension === "md" && !view.hasNote()) await view.bindNote(active.path);
    view?.focusInput();
    return view;
  }

  /** A new session note in `mode`, or in the other mode when that one is off. */
  async newSessionNote(mode: ModeId): Promise<void> {
    const order: ModeId[] = [mode, ...MODE_IDS.filter((m) => m !== mode)];
    const use = order.find((m) => this.isModeOn(m));
    if (!use) {
      new Notice(ht("modeOff", { reason: this.off.get(mode) ?? "" }), 10000);
      return;
    }
    const engine = this.engines.get(use) as unknown as { newSessionNote?: () => Promise<void> | void };
    try {
      await engine.newSessionNote?.();
    } catch (e) {
      new Notice(ht("engineFailed", { mode: use, error: e instanceof Error ? e.message : String(e) }), 10000);
    }
  }

  /** The mode a key event belongs to: where it was pressed (host/keys.ts). */
  keyOwnerOf(event: Event): ModeId | null {
    const active = this.modeOf(this.app.workspace.getActiveFile());
    const target = event.target as { closest?: (sel: string) => Element | null } | null;
    const leafEl = typeof target?.closest === "function" ? target.closest(".workspace-leaf-content") : null;
    if (!leafEl) return keyOwner({ leafType: null, leafNoteMode: null }, active);
    const leafType = leafEl.getAttribute("data-type");
    let leafNoteMode: ModeId | null = null;
    if (leafType === "markdown") {
      this.app.workspace.iterateAllLeaves((leaf) => {
        if (leafNoteMode === null && leaf.view instanceof MarkdownView && leaf.view.containerEl.contains(leafEl) && leaf.view.file) leafNoteMode = this.modeOf(leaf.view.file);
      });
    }
    return keyOwner({ leafType, leafNoteMode }, active);
  }

  /** The mode of a note (spec 4.1); null: no note. */
  modeOf(file: TFile | null): ModeId {
    const fallback = this.store?.common.newNoteMode ?? "claude";
    if (!file) return fallback;
    const fm = this.app.metadataCache.getFileCache(file)?.frontmatter ?? null;
    return decideMode(fm, fallback).mode;
  }

  /** True when the mode's engine is running. */
  isModeOn(mode: ModeId): boolean {
    return this.engines.has(mode) && !this.off.has(mode);
  }

  private engineHost(): EngineHost {
    return {
      plugin: this,
      loadSection: (mode) => this.store.section(mode),
      saveSection: (mode, value) => this.store.setSection(mode, value),
      owns: (mode, file) => this.modeOf(file) === mode,
      statusItem: (mode) => {
        const el = this.addStatusBarItem();
        el.addClass("notecli-status", `notecli-status-${mode}`);
        this.statusEntries.push({ mode, el });
        this.showStatus({ mode, el });
        return el;
      },
      settingTab: (mode, tab) => {
        this.tabs.set(mode, tab);
      },
      commandId: commandIdFor,
      commandName: commandNameFor,
      keyOwner: (event) => this.keyOwnerOf(event),
    };
  }

  private async startEngine(mode: ModeId, make: () => EngineBase): Promise<void> {
    let engine: EngineBase;
    try {
      engine = make();
    } catch (e) {
      this.engineFailed(mode, e);
      return;
    }
    // Component.load() does not wait for an async onload; wrap it so a failure is caught and shown.
    let started: Promise<void> = Promise.resolve();
    const original = (engine as unknown as { onload: () => unknown }).onload.bind(engine);
    (engine as unknown as { onload: () => void }).onload = () => {
      started = Promise.resolve().then(() => original() as Promise<void> | void);
    };
    this.engines.set(mode, engine);
    this.addChild(engine);
    try {
      await started;
    } catch (e) {
      this.engineFailed(mode, e);
      // undo what it registered before failing (events, DOM handlers, timers) and drop it
      this.engines.delete(mode);
      try {
        this.removeChild(engine);
      } catch (e2) {
        console.error(`[note-cli] the ${mode} mode could not be unloaded after failing`, e2);
      }
    }
  }

  private engineFailed(mode: ModeId, e: unknown): void {
    const msg = e instanceof Error ? e.message : String(e);
    console.error(`[note-cli] the ${mode} mode could not start`, e);
    this.off.set(mode, msg);
    new Notice(ht("engineFailed", { mode, error: msg }), 15000);
  }

  private standaloneCodexEnabled(): boolean {
    const plugins = (this.app as unknown as { plugins?: { enabledPlugins?: Set<string> } }).plugins;
    try {
      return plugins?.enabledPlugins?.has(CODEX_STANDALONE_ID) === true;
    } catch {
      return false;
    }
  }

  private refreshStatus(): void {
    for (const s of this.statusEntries) this.showStatus(s);
  }

  private showStatus(s: StatusEntry): void {
    const active = this.app.workspace?.getActiveFile?.() ?? null;
    s.el.toggleClass("notecli-status-hidden", this.modeOf(active) !== s.mode);
  }
}

export { MODE_IDS };
