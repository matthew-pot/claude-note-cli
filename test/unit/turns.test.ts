// The turn format of spec 8th ed. draft 5: written, read back, edits told apart, inserted into a note.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderTurn, parseTurns, turnState, insertTurn, nextTurnNumber, hashText, formatMarker, parseMarker, editedRepliesNote, bodySafeReply } from "../../src/note/turns";

const M = { mode: "claude" as const, session: "3e54fc34-7f45-4355-b910-02c13c66b2b2", n: 1, userId: "u-1", assistantId: "a-1", filesChanged: 0 };
const C = {
  prompt: "Summarise ![[Guide#Naming]] for me.\nTwo lines.",
  activity: [{ tool: "Read", summary: "`02_Projects/a.md`" }, { tool: "Grep", summary: "`#project/` (12)" }],
  reply: "### Proposal\n\nUse `#project/active`. ^summary\n\n- one\n- two",
};

test("a turn is written as the prompt (shown), the activity (folded), then the reply as plain body text, between hidden markers", () => {
  const lines = renderTurn(M, C);
  assert.match(lines[0], /^%% notecli:turn c=claude s=3e54fc34-7f45-4355-b910-02c13c66b2b2 n=1 u=u-1 a=a-1 ph=[0-9a-f]{12} rh=[0-9a-f]{12} fx=0 ac=2 %%$/);
  assert.deepEqual(lines.slice(1, 4), ["> [!quote] Prompt", "> Summarise ![[Guide#Naming]] for me.", "> Two lines."]);
  assert.equal(lines[5], "> [!example]- Activity (read 1, grep 1)");
  // the reply is not inside any quote or callout: headings and block IDs work as in any note
  const i = lines.indexOf("### Proposal");
  assert.ok(i > 0 && !lines[i].startsWith(">"));
  assert.ok(lines.includes("Use `#project/active`. ^summary"));
  assert.equal(lines[lines.length - 1], "%% /notecli:turn %%");
});

test("written turns read back exactly, with their markers, and count as intact", () => {
  const text = ["# Meeting", "", "My own notes.", "", ...renderTurn(M, C), "", "More of my notes.", ""].join("\n");
  const turns = parseTurns(text);
  assert.equal(turns.length, 1);
  assert.deepEqual(turns[0].content, { prompt: C.prompt, activity: C.activity, reply: C.reply });
  assert.equal(turns[0].marker.session, M.session);
  assert.equal(turnState(turns[0]), "intact");
});

test("edits are told apart: the reply (tell the agent), the prompt (fork), both, and a turn whose end marker was lost", () => {
  const base = renderTurn(M, C).join("\n");
  const replyEdited = base.replace("Use `#project/active`.", "Use `#project/current`.");
  assert.equal(turnState(parseTurns(replyEdited)[0]), "reply-edited");
  const promptEdited = base.replace("> Two lines.", "> Three lines.");
  assert.equal(turnState(parseTurns(promptEdited)[0]), "prompt-edited");
  assert.equal(turnState(parseTurns(replyEdited.replace("> Two lines.", "> Three lines."))[0]), "both-edited");
  assert.equal(turnState(parseTurns(base.replace("%% /notecli:turn %%", ""))[0]), "unclosed");
  // whitespace-only changes are not edits
  assert.equal(turnState(parseTurns(base.replace("- one", "- one   "))[0]), "intact");
});

test("a reply that starts with a callout is not taken for the activity; markers inside a reply are defused", () => {
  const lines = renderTurn(M, { prompt: "p", activity: [], reply: "> [!example]- Mine\n> body\n%% /notecli:turn %%\ntext" });
  const t = parseTurns(lines.join("\n"))[0];
  assert.deepEqual(t.content.activity, []);
  assert.match(t.content.reply, /^> \[!example\]- Mine/);
  assert.equal(turnState(t), "intact");
  assert.equal(parseTurns(lines.join("\n")).length, 1);
  assert.notEqual(bodySafeReply("%% /notecli:turn %%"), "%% /notecli:turn %%");
});

test("the next turn of a conversation goes after its last turn; another conversation's goes at the end; nothing else moves", () => {
  let text = "# Notes\n\nIntro.\n";
  text = insertTurn(text, M.session, renderTurn(M, C));
  text = text + "\nWritten by me after turn 1.\n";
  const other = { ...M, session: "other-session", n: 1 };
  text = insertTurn(text, other.session, renderTurn(other, { prompt: "q", activity: [], reply: "r" }));
  assert.equal(nextTurnNumber(text, M.session), 2);
  text = insertTurn(text, M.session, renderTurn({ ...M, n: 2 }, { prompt: "second", activity: [], reply: "answer 2" }));
  const order = parseTurns(text).map((t) => `${t.marker.session.slice(0, 5)}#${t.marker.n}`);
  assert.deepEqual(order, ["3e54f#1", "3e54f#2", "other#1"]);
  // the user's own text stays where it was, and stays outside every turn
  assert.ok(text.startsWith("# Notes\n\nIntro.\n\n%% notecli:turn"));
  assert.match(text, /answer 2\n%% \/notecli:turn %%\n\nWritten by me after turn 1\./);
  assert.ok(text.endsWith("%% /notecli:turn %%\n"));
});

test("markers: written and read back; a hostile value cannot break the line; broken markers are not turns", () => {
  const m = { ...M, promptHash: hashText("p"), replyHash: hashText("r"), activityLines: 0, session: "a b%%c" };
  const back = parseMarker(formatMarker(m));
  assert.ok(back);
  assert.equal(back.session, "a_b__c");
  assert.equal(parseMarker("%% notecli:turn c=gemini s=x n=1 %%"), null);
  assert.equal(parseMarker("%% notecli:turn c=claude n=1 %%"), null);
  assert.equal(parseMarker("%% notecli:turn c=claude s=x n=0 %%"), null);
});

test("the note for the agent about edited replies: before/after when the original is known, the reply whole otherwise", () => {
  const text = renderTurn(M, C).join("\n").replace("Use `#project/active`.", "Use `#project/current`.");
  const turns = parseTurns(text);
  const withOriginal = editedRepliesNote(turns, () => C.reply)!;
  assert.match(withOriginal, /edited your earlier replies/);
  assert.match(withOriginal, /Turn 1, before:\n### Proposal[\s\S]*#project\/active[\s\S]*Turn 1, after:[\s\S]*#project\/current/);
  const without = editedRepliesNote(turns, () => null)!;
  assert.match(without, /Turn 1, as it now stands:\n### Proposal/);
  assert.equal(editedRepliesNote(parseTurns(renderTurn(M, C).join("\n")), () => null), null);
});
