/**
 * Hides the turn markers (`%% notecli:turn … %%`, `%% /notecli:turn %%`) in Live Preview (spec 8th
 * ed. draft 5.1; prototype (d) of 10.0). Obsidian hides comments in Reading view but shows them,
 * dimmed, in Live Preview. A marker line is replaced by nothing, unless the cursor or a selection
 * touches it — then it shows, so it can be seen and edited. Source mode shows everything.
 *
 * Block replacements must come from a StateField (a ViewPlugin may not hide line breaks).
 */
import { EditorState, RangeSetBuilder, StateField, type Extension } from "@codemirror/state";
import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";
import { TURN_END_RE, TURN_START_RE } from "./turns";

export interface HideOptions {
  /** True when markers should be hidden in this editor (Live Preview, not Source mode). */
  enabled: (state: EditorState) => boolean;
}

const hidden = Decoration.replace({ block: true });

export function isMarkerLine(text: string): boolean {
  return TURN_START_RE.test(text) || TURN_END_RE.test(text);
}

function build(state: EditorState, opts: HideOptions): DecorationSet {
  const b = new RangeSetBuilder<Decoration>();
  if (!opts.enabled(state)) return b.finish();
  const touched = new Set<number>();
  for (const r of state.selection.ranges) {
    const first = state.doc.lineAt(r.from).number;
    const last = state.doc.lineAt(r.to).number;
    for (let n = first; n <= last; n++) touched.add(n);
  }
  for (let n = 1; n <= state.doc.lines; n++) {
    const line = state.doc.line(n);
    if (touched.has(n) || !isMarkerLine(line.text)) continue;
    b.add(line.from, line.to, hidden);
  }
  return b.finish();
}

export function hideMarkersExtension(opts: HideOptions): Extension {
  const field = StateField.define<DecorationSet>({
    create: (state) => build(state, opts),
    update(deco, tr) {
      // markers appear or disappear with the text, touching follows the selection, and switching
      // between Live Preview and Source mode shows or hides them all at once
      if (tr.docChanged || tr.selection || tr.reconfigured || opts.enabled(tr.state) !== opts.enabled(tr.startState)) return build(tr.state, opts);
      return deco;
    },
    provide: (f) => EditorView.decorations.from(f),
  });
  return field;
}
