/**
 * EngineBase: what each mode's engine extends instead of Obsidian's Plugin (spec 7th ed. 3.2, 3.3).
 *
 * Both engines were written as whole plugins (Claude Note CLI 0.6.2 and Codex Note CLI 0.4.2). Here
 * they keep their code and call the Plugin methods they always called; EngineBase forwards each one
 * to the one real plugin and adds what living side by side needs:
 *   - loadData / saveData read and write the engine's own section of data.json (host/data.ts);
 *   - addCommand gives Codex's commands their own IDs and names (host/modes.ts);
 *   - addStatusBarItem returns an item the host shows only while the active note is in this mode;
 *   - addSettingTab hands the tab to the host, which shows it as one section of the plugin's tab;
 *   - registerEditorSuggest answers only in notes of this mode.
 * registerEvent, registerDomEvent, registerInterval and register are Component's own: they are
 * undone when the engine is unloaded, which happens when the plugin is unloaded.
 */
import { App, Command, Component, EditorSuggest, editorInfoField, MarkdownPostProcessor, MarkdownView, Plugin, PluginManifest, PluginSettingTab, TFile, ViewCreator } from "obsidian";
import type { Extension } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { cmOf } from "../ui/internals";
import type { ModeId } from "./modes";
import { GATED_EVENTS } from "./keys";

/** What the host offers an engine. Implemented by the plugin (main.ts) and by the tests' fake host. */
export interface EngineHost {
  readonly plugin: Plugin;
  loadSection(mode: ModeId): unknown;
  saveSection(mode: ModeId, value: unknown): Promise<void>;
  /** True when `file` (null: no note) is in `mode`, i.e. this engine should answer for it. */
  owns(mode: ModeId, file: TFile | null): boolean;
  statusItem(mode: ModeId): HTMLElement;
  settingTab(mode: ModeId, tab: PluginSettingTab): void;
  commandId(mode: ModeId, id: string): string;
  commandName(mode: ModeId, name: string): string;
  /** The mode a key event belongs to (host/keys.ts); null when it belongs to the host's own views. */
  keyOwner(event: Event): ModeId | null;
}

let constructing: { host: EngineHost; mode: ModeId } | null = null;

/**
 * Creates an engine. The engines' classes have no constructor of their own (they take Plugin's
 * `(app, manifest)`), so the host and mode are handed over here rather than as arguments.
 */
export function constructEngine<T extends EngineBase>(host: EngineHost, mode: ModeId, make: () => T): T {
  if (constructing) throw new Error("constructEngine: an engine is already being constructed");
  constructing = { host, mode };
  try {
    const e = make();
    if (e.mode !== mode) throw new Error(`constructEngine: made a ${e.mode} engine, expected ${mode}`);
    return e;
  } finally {
    constructing = null;
  }
}

export class EngineBase extends Component {
  readonly app: App;
  readonly manifest: PluginManifest;
  readonly host: EngineHost;
  readonly mode: ModeId;

  constructor(app: App, manifest: PluginManifest) {
    super();
    if (!constructing) throw new Error("EngineBase: construct engines with constructEngine()");
    this.app = app;
    this.manifest = manifest;
    this.host = constructing.host;
    this.mode = constructing.mode;
  }

  /** As Obsidian's Plugin declares it: the engines' onload is async. */
  // eslint-disable-next-line obsidianmd/no-misused-promises -- as Plugin.onload; main.ts's startEngine awaits it and reports a rejection
  onload(): Promise<void> | void {}

  /** The real plugin, for APIs that need a Plugin (e.g. PluginSettingTab's constructor). */
  get hostPlugin(): Plugin {
    return this.host.plugin;
  }

  /**
   * True when `view` shows a Markdown note of this mode. Editor extensions are registered for every
   * editor, so each mode's handlers use this to stay out of the other mode's notes, of Canvas cards
   * and of editors that show no note.
   */
  ownsView(view: EditorView | null | undefined): boolean {
    if (!view?.state) return false;
    const info = view.state.field(editorInfoField, false);
    if (info && "file" in info) return info.file instanceof TFile && info.file.extension === "md" ? this.host.owns(this.mode, info.file) : false;
    const mv = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (mv?.file && cmOf(mv.editor) === view) return this.host.owns(this.mode, mv.file);
    return false;
  }

  loadData(): Promise<unknown> {
    return Promise.resolve(this.host.loadSection(this.mode));
  }

  saveData(data: unknown): Promise<void> {
    return this.host.saveSection(this.mode, data);
  }

  addCommand(command: Command): Command {
    return this.host.plugin.addCommand({ ...command, id: this.host.commandId(this.mode, command.id), name: this.host.commandName(this.mode, command.name) });
  }

  addStatusBarItem(): HTMLElement {
    return this.host.statusItem(this.mode);
  }

  addSettingTab(tab: PluginSettingTab): void {
    this.host.settingTab(this.mode, tab);
  }

  registerView(type: string, creator: ViewCreator): void {
    this.host.plugin.registerView(type, creator);
  }

  registerEditorExtension(extension: Extension): void {
    this.host.plugin.registerEditorExtension(extension);
  }

  registerMarkdownPostProcessor(processor: MarkdownPostProcessor, sortOrder?: number): MarkdownPostProcessor {
    return this.host.plugin.registerMarkdownPostProcessor(processor, sortOrder);
  }

  /**
   * Window- and document-wide key listeners hear only the keys of this mode's notes and screens
   * (host/keys.ts). Other listeners, and listeners on elements, are registered as they are.
   */
  registerDomEvent<K extends keyof WindowEventMap>(el: Window, type: K, callback: (this: HTMLElement, ev: WindowEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  registerDomEvent<K extends keyof DocumentEventMap>(el: Document, type: K, callback: (this: HTMLElement, ev: DocumentEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  registerDomEvent<K extends keyof HTMLElementEventMap>(el: HTMLElement, type: K, callback: (this: HTMLElement, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  registerDomEvent(el: Window | Document | HTMLElement, type: string, callback: (this: HTMLElement, ev: Event) => unknown, options?: boolean | AddEventListenerOptions): void {
    const cb = isWide(el) && GATED_EVENTS.has(type) ? gateKeys(callback, (ev) => this.host.keyOwner(ev) === this.mode) : callback;
    // Component's overloads differ only in the element's type; the call is the same for all three
    (Component.prototype.registerDomEvent as (this: Component, el: unknown, type: string, cb: unknown, o?: boolean | AddEventListenerOptions) => void).call(this, el, type, cb, options);
  }

  registerEditorSuggest(suggest: EditorSuggest<unknown>): void {
    gateSuggest(suggest, (file) => this.host.owns(this.mode, file));
    this.host.plugin.registerEditorSuggest(suggest);
  }
}

/** Makes an EditorSuggest stay silent in notes for which `owns` is false, and where there is no note. Exported for the tests. */
export function gateSuggest(suggest: EditorSuggest<unknown>, owns: (file: TFile | null) => boolean): void {
  const original = suggest.onTrigger.bind(suggest);
  suggest.onTrigger = (cursor, editor, file) => (file && owns(file) ? original(cursor, editor, file) : null);
}

/** window or document, of any window (Obsidian's pop-out windows have their own). */
function isWide(el: unknown): boolean {
  if (!el || typeof el !== "object") return false;
  const o = el as { window?: unknown; defaultView?: unknown; nodeType?: number };
  // a Window refers to itself as .window; a Document is node type 9
  return o.window === el || o.nodeType === 9;
}

/** Wraps a listener so it runs only when `mine(event)`. Exported for the tests. */
export function gateKeys(callback: (this: HTMLElement, ev: Event) => unknown, mine: (ev: Event) => boolean): (this: HTMLElement, ev: Event) => unknown {
  return function (this: HTMLElement, ev: Event) {
    if (!mine(ev)) return undefined;
    return callback.call(this, ev);
  };
}
