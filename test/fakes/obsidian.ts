// A small fake of the Obsidian API, enough for the plugin's run layer to work against a real folder.
import { promises as fsp, readdirSync, statSync, existsSync } from "node:fs";
import { join, basename, extname, dirname } from "node:path";

export const notices: string[] = [];
export class Notice {
  constructor(msg: string) {
    notices.push(String(msg));
  }
}
export const modalAnswers: Array<boolean | ((title: string) => boolean)> = [];
export const modalLog: string[] = [];
export class Modal {
  titleEl: any;
  contentEl: any;
  modalEl: any;
  private _title = "";
  constructor(public app: any) {
    const self = this;
    const elem = (): any => {
      const e: any = {
        children: [] as any[],
        text: "",
        empty() { e.children = []; },
        setText(s: string) { self._title = s; e.text = s; },
        createEl(_tag: string, o: any = {}) { const c = elem(); c.text = o.text ?? ""; e.children.push(c); c.addEventListener = (ev: string, fn: any) => { (c.handlers ||= {})[ev] = fn; }; c.focus = () => void 0; return c; },
        createDiv(o: any = {}) { return e.createEl("div", o); },
        append(...xs: any[]) { e.children.push(...xs); },
        addClass() {},
      };
      return e;
    };
    this.titleEl = elem();
    this.contentEl = elem();
    this.modalEl = elem();
  }
  open() {
    (this as any).onOpen?.();
    modalLog.push(this._title);
    const next = modalAnswers.length > 0 ? modalAnswers.shift()! : true;
    const yes = typeof next === "function" ? next(this._title) : next;
    // confirmModal: the "ok" button is the second button in the button row
    const row = this.contentEl.children.find((c: any) => c.children?.length >= 2 && c.children.some((b: any) => b.handlers?.click));
    const buttons = row ? row.children.filter((b: any) => b.handlers?.click) : [];
    // a confirmation dialog is answered at once; any other dialog (an approval card) stays open
    if (buttons.length < 2) return;
    setTimeout(() => {
      if (yes) buttons[1].handlers.click();
      else this.close();
    }, 0);
  }
  close() {
    (this as any).onClose?.();
  }
}
export class SuggestModal<T> extends Modal {
  setPlaceholder(_p: string) {}
  getSuggestions(_q: string): T[] { return []; }
}
export class FuzzySuggestModal<T> extends SuggestModal<T> {}
export class FileSystemAdapter {
  constructor(private base: string) {}
  getBasePath() {
    return this.base;
  }
}
export class TAbstractFile {
  path = "";
  name = "";
  parent: any = null;
}
export class TFile extends TAbstractFile {
  basename = "";
  extension = "";
  stat = { mtime: 0, ctime: 0, size: 0 };
}
export class TFolder extends TAbstractFile {}
export function getAllTags(cache: any): string[] {
  return cache?.tags ?? [];
}
/** Obsidian's moment; the tests set window.moment. */
export function moment(...args: unknown[]): unknown {
  return (globalThis as any).window.moment(...args);
}
export function getLanguage() {
  return "en";
}
export function normalizePath(p: string) {
  return p.replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/|\/$/g, "");
}
export const editorInfoField = {};
export const editorLivePreviewField = {};
export class MarkdownView {
  file: any = null;
  contentEl: any = null;
  editor: any = null;
}
export class MarkdownRenderChild {}
/** An element stand-in with the HTMLElement helpers Obsidian adds (enough for status items and settings). */
export function fakeEl(tag = "div"): any {
  const classes = new Set<string>();
  const e: any = {
    tag,
    text: "",
    children: [] as any[],
    attrs: {} as Record<string, string>,
    style: {} as Record<string, string>,
    handlers: {} as Record<string, Array<(ev: unknown) => void>>,
    classList: {
      add: (...c: string[]) => c.forEach((x) => classes.add(x)),
      remove: (...c: string[]) => c.forEach((x) => classes.delete(x)),
      contains: (c: string) => classes.has(c),
      toggle: (c: string, on?: boolean) => ((on ?? !classes.has(c)) ? classes.add(c) : classes.delete(c), classes.has(c)),
    },
    get className() {
      return [...classes].join(" ");
    },
    setText(t: string) { e.text = String(t); },
    getText() { return e.text; },
    addClass(...c: string[]) { c.forEach((x) => classes.add(x)); },
    removeClass(...c: string[]) { c.forEach((x) => classes.delete(x)); },
    toggleClass(c: string, on: boolean) { if (on) classes.add(c); else classes.delete(c); },
    hasClass(c: string) { return classes.has(c); },
    setAttr(k: string, v: string) { e.attrs[k] = String(v); },
    setAttribute(k: string, v: string) { e.attrs[k] = String(v); },
    getAttribute(k: string) { return e.attrs[k] ?? null; },
    empty() { e.children = []; e.text = ""; },
    createEl(t: string, o: any = {}) {
      const c = fakeEl(t);
      if (o.text !== undefined) c.text = String(o.text);
      if (o.cls) (Array.isArray(o.cls) ? o.cls : String(o.cls).split(" ")).forEach((x: string) => c.addClass(x));
      e.children.push(c);
      return c;
    },
    createDiv(o: any = {}) { return e.createEl("div", o); },
    createSpan(o: any = {}) { return e.createEl("span", o); },
    appendChild(c: any) { e.children.push(c); return c; },
    append(...xs: any[]) { e.children.push(...xs); },
    remove() {},
    addEventListener(type: string, fn: (ev: unknown) => void) { (e.handlers[type] ||= []).push(fn); },
    removeEventListener(type: string, fn: (ev: unknown) => void) { e.handlers[type] = (e.handlers[type] ?? []).filter((f: unknown) => f !== fn); },
    onClickEvent(fn: (ev: unknown) => void) { e.addEventListener("click", fn); },
    focus() {},
    allText(): string { return [e.text, ...e.children.map((c: any) => c.allText())].filter(Boolean).join("\n"); },
  };
  return e;
}

/** Obsidian's Component: load/unload, children, and the register* helpers undone at unload. */
export class Component {
  _loaded = false;
  private _children: Component[] = [];
  private _cleanups: Array<() => void> = [];
  load(): void {
    if (this._loaded) return;
    this._loaded = true;
    this.onload();
    for (const c of this._children) c.load();
  }
  onload(): void {}
  unload(): void {
    if (!this._loaded) return;
    this._loaded = false;
    for (const c of this._children.splice(0).reverse()) c.unload();
    for (const f of this._cleanups.splice(0).reverse()) f();
    this.onunload();
  }
  onunload(): void {}
  addChild<T extends Component>(c: T): T {
    this._children.push(c);
    if (this._loaded) c.load();
    return c;
  }
  removeChild<T extends Component>(c: T): T {
    this._children = this._children.filter((x) => x !== c);
    c.unload();
    return c;
  }
  register(fn: () => void): void {
    this._cleanups.push(fn);
  }
  registerEvent(ref: any): void {
    this.register(() => ref?.off?.());
  }
  registerDomEvent(el: any, type: string, fn: (ev: unknown) => void): void {
    el?.addEventListener?.(type, fn);
    this.register(() => el?.removeEventListener?.(type, fn));
  }
  registerInterval(id: number): number {
    this.register(() => clearInterval(id));
    return id;
  }
}

/** A Plugin that records what it registers, so the tests can look at it. */
export class Plugin extends Component {
  commands: any[] = [];
  settingTabs: any[] = [];
  statusItems: any[] = [];
  views = new Map<string, unknown>();
  editorExtensions: unknown[] = [];
  suggests: any[] = [];
  postProcessors: unknown[] = [];
  data: unknown = null;
  saved: unknown[] = [];
  constructor(public app: any, public manifest: any) {
    super();
  }
  addCommand(c: any) {
    const full = { ...c, id: `${this.manifest.id}:${c.id}` };
    if (this.commands.some((x) => x.id === full.id)) throw new Error(`duplicate command ${full.id}`);
    this.commands.push(full);
    return full;
  }
  addSettingTab(t: any) { this.settingTabs.push(t); }
  addStatusBarItem() { const el = fakeEl(); el.addClass("status-bar-item"); this.statusItems.push(el); return el; }
  registerView(type: string, fn: unknown) {
    if (this.views.has(type)) throw new Error(`view type ${type} is already registered`);
    this.views.set(type, fn);
  }
  registerEditorExtension(x: unknown) { this.editorExtensions.push(x); }
  registerEditorSuggest(s: unknown) { this.suggests.push(s); }
  registerMarkdownPostProcessor(p: unknown) { this.postProcessors.push(p); return p; }
  registerObsidianProtocolHandler() {}
  ribbons: Array<{ icon: string; title: string; cb: (ev: unknown) => unknown; el: any }> = [];
  addRibbonIcon(icon: string, title: string, cb: (ev: unknown) => unknown) {
    const el = fakeEl();
    this.ribbons.push({ icon, title, cb, el });
    return el;
  }
  async loadData() { return this.data === null ? null : JSON.parse(JSON.stringify(this.data)); }
  async saveData(d: unknown) { this.data = JSON.parse(JSON.stringify(d)); this.saved.push(this.data); }
}
export class PluginSettingTab {
  containerEl: any = fakeEl();
  icon = "";
  constructor(public app: any, public plugin: any) {}
  display(): void {}
  hide(): void { this.containerEl.empty(); }
}
/** The names given to Setting rows (setName / setHeading), in order, for the tests. */
export const settingLog: Array<{ name: string; heading: boolean }> = [];
const COMPONENT_ADDERS = new Set(["addText", "addTextArea", "addToggle", "addDropdown", "addButton", "addExtraButton", "addSlider", "addSearch", "addColorPicker", "addMomentFormat", "then"]);
function chainable(record?: { name: string; heading: boolean }): any {
  const target = function () {} as any;
  return new Proxy(target, {
    get(_t, key) {
      if (key === "then") return undefined;
      if (key === "settingEl" || key === "controlEl" || key === "nameEl" || key === "descEl" || key === "inputEl" || key === "selectEl" || key === "buttonEl" || key === "toggleEl") return fakeEl();
      return (...args: any[]) => {
        if (record && key === "setName") record.name = String(args[0]);
        if (record && key === "setHeading") record.heading = true;
        if (COMPONENT_ADDERS.has(String(key))) for (const a of args) if (typeof a === "function") a(chainable());
        return chainable(record);
      };
    },
  });
}
export class Setting {
  constructor(_el: unknown) {
    const record = { name: "", heading: false };
    settingLog.push(record);
    return chainable(record);
  }
}
/** Obsidian's Menu; the last one shown is kept for the tests. */
export class Menu {
  static last: Menu | null = null;
  items: Array<{ title: string; icon: string; onClick: () => void }> = [];
  addItem(fn: (item: any) => void) {
    const it: { title: string; icon: string; onClick: () => void } = { title: "", icon: "", onClick: () => undefined };
    const api: any = {
      setTitle: (t: string) => ((it.title = t), api),
      setIcon: (i: string) => ((it.icon = i), api),
      onClick: (f: () => void) => ((it.onClick = f), api),
      setChecked: (_c: boolean) => api,
    };
    fn(api);
    this.items.push(it);
    return this;
  }
  addSeparator() { return this; }
  showAtMouseEvent(_ev: unknown) { Menu.last = this; }
  showAtPosition(_p: unknown) { Menu.last = this; }
}
export class Scope {
  constructor(_parent?: unknown) {}
  register() { return {}; }
  unregister() {}
}
export const Platform = { isMacOS: false, isWin: false, isLinux: true, isDesktop: true, isDesktopApp: true, isMobile: false, isMobileApp: false };
export class ItemView extends Component {
  containerEl: any = fakeEl();
  contentEl: any = fakeEl();
  app: any;
  constructor(public leaf: any) {
    super();
    this.app = leaf?.app;
  }
}
export class EditorSuggest<T> {
  constructor(public app: any) {}
  context: any;
  limit = 0;
  scope: any = { register: () => ({}), unregister: () => void 0 };
  setInstructions(_i: unknown) {}
  close() {}
}
export const Keymap = { isModEvent: () => false };
export function prepareFuzzySearch() {
  return () => null;
}

/** A vault over a real folder; tags come from a "tags:" frontmatter line. */
export function makeApp(base: string) {
  const store = new Map<string, unknown>();
  const toFile = (rel: string): TFile => {
    const f = new TFile();
    f.path = rel;
    f.name = basename(rel);
    f.extension = extname(rel).slice(1);
    f.basename = basename(rel, extname(rel));
    return f;
  };
  const walk = (dir: string, out: string[]) => {
    for (const n of readdirSync(join(base, dir))) {
      if (n === ".obsidian" || n === ".git") continue;
      const rel = dir ? `${dir}/${n}` : n;
      const st = statSync(join(base, rel));
      if (st.isDirectory()) walk(rel, out);
      else out.push(rel);
    }
    return out;
  };
  const cacheOf = (f: TFile) => {
    if (f.extension !== "md") return null;
    let text = "";
    try {
      text = require("node:fs").readFileSync(join(base, f.path), "utf8");
    } catch {
      return null;
    }
    const fm: Record<string, string> = {};
    const m = /^---\n([\s\S]*?)\n---/.exec(text);
    if (m) for (const line of m[1].split("\n")) {
      const kv = /^([\w-]+):\s*(.*)$/.exec(line);
      if (kv) fm[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1");
    }
    const tags = (fm.tags ?? "").split(/[,\s]+/).filter(Boolean).map((x) => (x.startsWith("#") ? x : "#" + x));
    for (const tm of text.matchAll(/(^|\s)(#[\w/-]+)/g)) tags.push(tm[2]);
    return { frontmatter: fm, tags, headings: [], blocks: {} };
  };
  const app: any = {
    vault: {
      adapter: new FileSystemAdapter(base),
      configDir: ".obsidian",
      getMarkdownFiles: () => walk("", []).filter((p) => p.endsWith(".md")).map(toFile),
      getFiles: () => walk("", []).map(toFile),
      getAbstractFileByPath: (p: string) => (existsSync(join(base, p)) && statSync(join(base, p)).isFile() ? toFile(p) : null),
      read: (f: TFile) => fsp.readFile(join(base, f.path), "utf8"),
      cachedRead: (f: TFile) => fsp.readFile(join(base, f.path), "utf8"),
      process: async (f: TFile, fn: (s: string) => string) => {
        const p = join(base, f.path);
        const next = fn(await fsp.readFile(p, "utf8"));
        await fsp.writeFile(p, next, "utf8");
        return next;
      },
      create: async (p: string, body: string) => {
        await fsp.mkdir(dirname(join(base, p)), { recursive: true });
        await fsp.writeFile(join(base, p), body, "utf8");
        return toFile(p);
      },
      createFolder: (p: string) => fsp.mkdir(join(base, p), { recursive: true }),
      on: () => ({}),
    },
    metadataCache: {
      getFileCache: (f: TFile) => cacheOf(f),
      getFirstLinkpathDest: (target: string) => {
        const all = walk("", []);
        const hit = all.find((p) => p === target || p === `${target}.md` || basename(p) === target || basename(p) === `${target}.md`);
        return hit ? toFile(hit) : null;
      },
      fileToLinktext: (f: TFile) => f.basename,
      on: () => ({}),
    },
    workspace: { iterateAllLeaves: () => void 0, getActiveViewOfType: () => null, getActiveFile: () => null, getLeaf: () => ({ openFile: async () => void 0 }), on: () => ({}) },
    fileManager: { trashFile: async (f: TFile) => fsp.rm(join(base, f.path), { force: true }) },
    loadLocalStorage: (k: string) => store.get(k) ?? null,
    saveLocalStorage: (k: string, v: unknown) => store.set(k, v),
  };
  return app;
}
export function setIcon(el: any, name: string) {
  if (el && typeof el === "object") el.dataset ? (el.dataset.icon = name) : (el.icon = name);
}
export const rendered: string[] = [];
export const MarkdownRenderer = {
  render: async (_app: unknown, md: string, el: any) => {
    rendered.push(md);
    if (el && "textContent" in el) el.textContent = md;
  },
};
export class WorkspaceLeaf {}
export class SecretComponent {
  constructor(_app: unknown, _el: unknown) {}
  setValue(_v: string) { return this; }
  onChange(_f: unknown) { return this; }
}
export async function requestUrl(_r: unknown): Promise<never> {
  throw new Error("requestUrl is not available in the tests");
}
