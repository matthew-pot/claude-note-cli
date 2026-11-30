/**
 * The panel's input box (spec 8th ed. draft 3, 6; prototype (a) of 10.0): a CodeMirror 6 editor
 * of the plugin's own, with its own suggestion list. Obsidian's EditorSuggest works only in note
 * editors, so the panel cannot use it; this list is drawn and driven by the panel itself.
 *
 * Keys while the list is open: ↑/↓ choose, Enter or Tab accept, Esc closes.
 * Keys while it is closed: Enter sends (Shift+Enter is a new line), unless the panel sets another key.
 */
import { EditorState, Prec, StateEffect, StateField, type Extension } from "@codemirror/state";
import { EditorView, keymap, ViewPlugin, type ViewUpdate } from "@codemirror/view";
import { applyCandidate, findTrigger, rank, shortDetail, type Candidate, type Trigger, type TriggerKind } from "./complete";

export interface InputOptions {
  /** Candidates for a trigger (before ranking). */
  candidates: (kind: TriggerKind, query: string) => readonly Candidate[];
  /**
   * Command-line completion ("--flag", "claude …", "codex …"): given the first line up to the cursor,
   * where the completed word starts and what can stand there (already filtered), or null.
   */
  cli?: (before: string) => { from: number; query: string; items: Candidate[] } | null;
  /** The text is sent; return false to keep it in the box (e.g. refused while a turn runs). */
  onSubmit: (text: string) => boolean;
  /** "enter": Enter sends, Shift+Enter breaks the line. "mod-enter": Mod+Enter sends, Enter breaks the line. */
  sendKey?: "enter" | "mod-enter";
}

export interface SuggestState {
  trigger: Trigger | null;
  items: Candidate[];
  selected: number;
  /** Closed with Esc at this trigger start: stays closed until the trigger changes. */
  dismissedAt: number | null;
}

const EMPTY: SuggestState = { trigger: null, items: [], selected: 0, dismissedAt: null };
const setSuggest = StateEffect.define<SuggestState>();

export const suggestField = StateField.define<SuggestState>({
  create: () => EMPTY,
  update(v, tr) {
    for (const e of tr.effects) if (e.is(setSuggest)) return e.value;
    return v;
  },
});

/** Recomputes the list after each change of text or cursor. */
function refresher(opts: InputOptions) {
  return ViewPlugin.fromClass(
    class {
      constructor(view: EditorView) {
        queueMicrotask(() => this.refresh(view));
      }
      update(u: ViewUpdate) {
        if (u.docChanged || u.selectionSet) queueMicrotask(() => this.refresh(u.view));
      }
      refresh(view: EditorView) {
        const st = view.state;
        const cur = st.field(suggestField);
        const head = st.selection.main.head;
        const text = st.doc.toString();
        // a command line on the first line comes first; its candidates are already filtered and ordered
        const cli = opts.cli && st.selection.main.empty && !text.slice(0, head).includes("\n") ? opts.cli(text.slice(0, head)) : null;
        if (cli && cli.items.length > 0 && cur.dismissedAt !== cli.from) {
          const same = cur.trigger?.kind === "cli" && cur.trigger.from === cli.from && cur.trigger.query === cli.query && cur.items.length === cli.items.length;
          if (!same) view.dispatch({ effects: setSuggest.of({ trigger: { kind: "cli", from: cli.from, to: head, query: cli.query }, items: cli.items, selected: 0, dismissedAt: null }) });
          return;
        }
        const t = st.selection.main.empty ? findTrigger(text, head) : null;
        if (!t || (cur.dismissedAt !== null && cur.dismissedAt === t.from)) {
          if (cur.trigger !== null || cur.items.length > 0) view.dispatch({ effects: setSuggest.of({ ...EMPTY, dismissedAt: t ? cur.dismissedAt : null }) });
          return;
        }
        const items = rank(opts.candidates(t.kind, t.query), t.query);
        const same = cur.trigger && cur.trigger.from === t.from && cur.trigger.query === t.query && cur.items.length === items.length;
        if (same) return;
        view.dispatch({ effects: setSuggest.of({ trigger: t, items, selected: 0, dismissedAt: null }) });
      }
    },
  );
}

/** Draws the list under the editor. */
const listView = ViewPlugin.fromClass(
  class {
    el: HTMLElement;
    constructor(view: EditorView) {
      this.el = view.dom.ownerDocument.createElement("div");
      this.el.className = "notecli-input-suggest";
      this.el.setAttribute("role", "listbox");
      view.dom.appendChild(this.el);
      this.draw(view);
    }
    update(u: ViewUpdate) {
      if (u.startState.field(suggestField) !== u.state.field(suggestField)) this.draw(u.view);
    }
    draw(view: EditorView) {
      const s = view.state.field(suggestField);
      this.el.replaceChildren();
      this.el.hidden = !s.trigger || s.items.length === 0;
      s.items.forEach((c, i) => {
        const row = view.dom.ownerDocument.createElement("div");
        row.className = "notecli-input-suggest-item" + (i === s.selected ? " is-selected" : "");
        row.setAttribute("role", "option");
        row.setAttribute("aria-selected", String(i === s.selected));
        const label = view.dom.ownerDocument.createElement("span");
        label.className = "notecli-input-suggest-label";
        label.textContent = c.label;
        row.appendChild(label);
        if (c.detail) {
          const d = view.dom.ownerDocument.createElement("span");
          d.className = "notecli-input-suggest-detail";
          d.textContent = shortDetail(c.detail);
          d.title = c.detail;
          row.appendChild(d);
        }
        row.addEventListener("mousedown", (ev) => {
          ev.preventDefault();
          accept(view, i);
        });
        this.el.appendChild(row);
      });
    }
    destroy() {
      this.el.remove();
    }
  },
);

function accept(view: EditorView, index?: number): boolean {
  if (view.composing) return false; // the IME has the key (Enter confirms the conversion)
  const s = view.state.field(suggestField);
  if (!s.trigger || s.items.length === 0) return false;
  const c = s.items[index ?? s.selected];
  const next = applyCandidate(view.state.doc.toString(), s.trigger, c);
  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: next.text },
    selection: { anchor: next.cursor },
    effects: setSuggest.of(EMPTY),
    userEvent: "input.complete",
  });
  return true;
}

function move(view: EditorView, by: number): boolean {
  if (view.composing) return false; // the IME has the key (Enter confirms the conversion)
  const s = view.state.field(suggestField);
  if (!s.trigger || s.items.length === 0) return false;
  const n = s.items.length;
  view.dispatch({ effects: setSuggest.of({ ...s, selected: (s.selected + by + n) % n }) });
  return true;
}

function dismiss(view: EditorView): boolean {
  if (view.composing) return false; // the IME has the key (Enter confirms the conversion)
  const s = view.state.field(suggestField);
  if (!s.trigger || s.items.length === 0) return false;
  view.dispatch({ effects: setSuggest.of({ ...EMPTY, dismissedAt: s.trigger.from }) });
  return true;
}

function newline(view: EditorView): boolean {
  if (view.composing) return false; // the IME has the key (Enter confirms the conversion)
  view.dispatch(view.state.replaceSelection("\n"));
  return true;
}

function submit(view: EditorView, opts: InputOptions): boolean {
  if (view.composing) return false; // the IME has the key (Enter confirms the conversion)
  const text = view.state.doc.toString();
  if (text.trim() === "") return true;
  if (opts.onSubmit(text)) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: "" }, effects: setSuggest.of(EMPTY) });
  return true;
}

export function panelInputExtensions(opts: InputOptions): Extension[] {
  const sendOnEnter = (opts.sendKey ?? "enter") === "enter";
  return [
    suggestField,
    refresher(opts),
    listView,
    Prec.highest(
      keymap.of([
        { key: "ArrowDown", run: (v) => move(v, 1) },
        { key: "ArrowUp", run: (v) => move(v, -1) },
        { key: "Tab", run: (v) => accept(v) },
        { key: "Escape", run: (v) => dismiss(v) },
        { key: "Enter", run: (v) => accept(v) || (sendOnEnter ? submit(v, opts) : newline(v)) },
        { key: "Shift-Enter", run: (v) => newline(v) },
        { key: "Mod-Enter", run: (v) => submit(v, opts) },
      ]),
    ),
    EditorView.lineWrapping,
  ];
}

/** A ready input box (the panel puts `view.dom` where it wants it). */
export function createPanelInput(parent: HTMLElement, opts: InputOptions, doc = ""): EditorView {
  return new EditorView({ parent, state: EditorState.create({ doc, extensions: panelInputExtensions(opts) }) });
}
