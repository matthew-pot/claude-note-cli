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
import { App, Command, Component, EditorSuggest, MarkdownPostProcessor, Plugin, PluginManifest, PluginSettingTab, TFile, ViewCreator } from "obsidian";
import type { Extension } from "@codemirror/state";
import type { ModeId } from "./modes";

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

  registerEditorSuggest(suggest: EditorSuggest<unknown>): void {
    gateSuggest(suggest, (file) => this.host.owns(this.mode, file));
    this.host.plugin.registerEditorSuggest(suggest);
  }
}

/** Makes an EditorSuggest stay silent in notes for which `owns` is false. Exported for the tests. */
export function gateSuggest(suggest: EditorSuggest<unknown>, owns: (file: TFile | null) => boolean): void {
  const original = suggest.onTrigger.bind(suggest);
  suggest.onTrigger = (cursor, editor, file) => (owns(file) ? original(cursor, editor, file) : null);
}
