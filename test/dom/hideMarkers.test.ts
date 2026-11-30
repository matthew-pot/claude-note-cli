// Prototype (d) of spec 8th ed. draft 10.0: in Live Preview, the turn markers are hidden unless the
// cursor is on them; in Source mode they show. Real CodeMirror 6 on jsdom.
import "./_jsdom";
import { test } from "node:test";
import assert from "node:assert/strict";
import { EditorState, StateEffect, StateField } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { hideMarkersExtension, isMarkerLine } from "../../src/note/hideMarkers";
import { renderTurn } from "../../src/note/turns";

const turn = renderTurn({ mode: "claude", session: "s-1", n: 1, userId: "u", assistantId: "a", filesChanged: 0 }, { prompt: "Q", activity: [], reply: "The answer." });
const doc = ["# Note", "", "Mine.", "", ...turn, "", "After."].join("\n");

// a stand-in for Obsidian's editorLivePreviewField
const setLive = StateEffect.define<boolean>();
const live = StateField.define<boolean>({ create: () => true, update: (v, tr) => tr.effects.reduce((x, e) => (e.is(setLive) ? e.value : x), v) });

function make(cursorAt = 0) {
  const parent = document.createElement("div");
  document.body.appendChild(parent);
  return new EditorView({ parent, state: EditorState.create({ doc, selection: { anchor: cursorAt }, extensions: [live, hideMarkersExtension({ enabled: (s) => s.field(live) })] }) });
}
const shown = (v: EditorView) => v.contentDOM.textContent ?? "";

test("marker lines are recognised; ordinary comments are not", () => {
  assert.ok(isMarkerLine(turn[0]) && isMarkerLine(turn[turn.length - 1]));
  assert.ok(!isMarkerLine("%% my own comment %%"));
  assert.ok(!isMarkerLine("text %% notecli:turn c=claude s=x n=1 %%"));
});

test("Live Preview: both markers are hidden, the prompt callout, the reply and the user's text are shown", () => {
  const v = make(0);
  const t = shown(v);
  assert.doesNotMatch(t, /notecli:turn/);
  assert.match(t, /The answer\./);
  assert.match(t, /Mine\./);
  assert.match(t, /After\./);
  v.destroy();
});

test("the marker under the cursor shows (so it can be edited); moving away hides it again", () => {
  const v = make(0);
  const markerPos = doc.indexOf("%% notecli:turn");
  v.dispatch({ selection: { anchor: markerPos + 3 } });
  assert.match(shown(v), /%% notecli:turn c=claude s=s-1 n=1/);
  assert.doesNotMatch(shown(v), /\/notecli:turn/, "only the touched marker shows");
  v.dispatch({ selection: { anchor: 0 } });
  assert.doesNotMatch(shown(v), /notecli:turn/);
  v.destroy();
});

test("Source mode shows the markers; a selection across a turn shows both", () => {
  const v = make(0);
  v.dispatch({ effects: setLive.of(false) });
  assert.match(shown(v), /notecli:turn[\s\S]*\/notecli:turn/);
  v.dispatch({ effects: setLive.of(true) });
  v.dispatch({ selection: { anchor: 0, head: doc.length } });
  assert.match(shown(v), /%% notecli:turn[\s\S]*%% \/notecli:turn %%/);
  v.destroy();
});
