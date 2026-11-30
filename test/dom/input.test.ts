// Prototype (a) of spec 8th ed. draft 10.0: the panel's input box with its own suggestion list, on
// the real CodeMirror 6 (jsdom). What is checked here is the mechanism; Obsidian's own focus and
// hotkey handling around the panel can only be checked in Obsidian.
import "./_jsdom";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createPanelInput, suggestField } from "../../src/panel/inputEditor";
import { findTrigger } from "../../src/panel/complete";

const COMMANDS = [
  { label: "/clear", insert: "/clear ", detail: "Start a new conversation" },
  { label: "/compact", insert: "/compact ", detail: "Summarise the conversation" },
  { label: "/model", insert: "/model ", detail: "Choose the model" },
];
const FILES = [{ label: "@src/main.ts", insert: "@src/main.ts " }, { label: "@README.md", insert: "@README.md " }];
const NOTES = [{ label: "Meeting", insert: "[[Meeting]]" }, { label: "Guide", insert: "[[Guide]]" }];

function setup(sendKey?: "enter" | "mod-enter") {
  const parent = document.createElement("div");
  document.body.appendChild(parent);
  const sent: string[] = [];
  const view = createPanelInput(parent, { candidates: (k) => (k === "slash" ? COMMANDS : k === "at" ? FILES : NOTES), onSubmit: (t) => (sent.push(t), true), sendKey });
  const type = async (text: string) => {
    view.dispatch(view.state.replaceSelection(text));
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
  };
  const key = async (k: string, mods: { shiftKey?: boolean; ctrlKey?: boolean } = {}) => {
    view.contentDOM.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...mods }));
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
  };
  const list = () => view.dom.querySelector(".notecli-input-suggest") as HTMLElement;
  const rows = () => [...list().querySelectorAll(".notecli-input-suggest-label")].map((e) => e.textContent);
  return { view, sent, type, key, list, rows, parent };
}

test("triggers: '/' only at the start, '@' after a space, '[[' anywhere", () => {
  assert.deepEqual(findTrigger("/co", 3), { kind: "slash", from: 0, to: 3, query: "co" });
  assert.deepEqual(findTrigger("  /co", 5), { kind: "slash", from: 2, to: 5, query: "co" });
  assert.equal(findTrigger("see /co", 7), null);
  assert.deepEqual(findTrigger("read @src/m", 11), { kind: "at", from: 5, to: 11, query: "src/m" });
  assert.equal(findTrigger("mail@x", 6), null);
  assert.deepEqual(findTrigger("as in [[Mee", 11), { kind: "link", from: 6, to: 11, query: "Mee" });
  assert.equal(findTrigger("as in [[Meeting]] ", 18), null);
});

test("typing '/c' lists the matching commands with their descriptions; ↓ and Enter accept; Enter again sends", async () => {
  const s = setup();
  await s.type("/c");
  assert.equal(s.list().hidden, false);
  assert.deepEqual(s.rows(), ["/clear", "/compact"]);
  assert.match(s.list().textContent ?? "", /Start a new conversation/);
  await s.key("ArrowDown");
  assert.equal(s.view.state.field(suggestField).selected, 1);
  assert.equal(s.list().querySelector(".is-selected .notecli-input-suggest-label")?.textContent, "/compact");
  await s.key("Enter");
  assert.equal(s.view.state.doc.toString(), "/compact ");
  assert.equal(s.list().hidden, true);
  assert.deepEqual(s.sent, []);
  await s.type("now");
  await s.key("Enter");
  assert.deepEqual(s.sent, ["/compact now"]);
  assert.equal(s.view.state.doc.toString(), "");
  s.view.destroy();
});

test("'@' and '[[' complete files and notes in the middle of a prompt; Esc closes the list until the trigger changes", async () => {
  const s = setup();
  await s.type("summarise [[Mee");
  assert.deepEqual(s.rows(), ["Meeting"]);
  await s.key("Tab");
  assert.equal(s.view.state.doc.toString(), "summarise [[Meeting]]");
  await s.type(" with @");
  assert.deepEqual(s.rows(), ["@src/main.ts", "@README.md"]);
  await s.type("RE");
  assert.deepEqual(s.rows(), ["@README.md"]);
  await s.key("Escape");
  assert.equal(s.list().hidden, true);
  await s.type("A");
  assert.equal(s.list().hidden, true, "still closed: same trigger");
  await s.type(" @s");
  assert.deepEqual(s.rows(), ["@src/main.ts"], "a new trigger opens it again");
  s.view.destroy();
});

test("Shift+Enter breaks the line; with 'Mod+Enter sends', Enter breaks the line and Ctrl+Enter sends", async () => {
  let s = setup();
  await s.type("line one");
  await s.key("Enter", { shiftKey: true });
  await s.type("line two");
  assert.equal(s.view.state.doc.toString(), "line one\nline two");
  s.view.destroy();
  s = setup("mod-enter");
  await s.type("a");
  await s.key("Enter");
  await s.type("b");
  assert.deepEqual(s.sent, []);
  await s.key("Enter", { ctrlKey: true });
  assert.deepEqual(s.sent, ["a\nb"]);
  s.view.destroy();
});

test("clicking a row accepts it", async () => {
  const s = setup();
  await s.type("/mo");
  const row = s.list().querySelector(".notecli-input-suggest-item") as HTMLElement;
  row.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
  assert.equal(s.view.state.doc.toString(), "/model ");
  s.view.destroy();
});
