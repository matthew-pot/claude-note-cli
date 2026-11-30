// The panel's conversation (src/panel/conversation.ts) and its protections (src/panel/protection.ts),
// with a scripted session and an in-memory note: what is sent, what is written, in which order.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Conversation, type ConversationDeps, type SessionLike, type ForkQuestion } from "../../src/panel/conversation";
import type { StartOptions, TurnResult } from "../../src/panel/claudeSession";
import { parseTurns, turnState, ENGLISH_LABELS } from "../../src/note/turns";
import { decidePreToolUse, parseFolderList, touchesTurns, type ProtectionContext } from "../../src/panel/protection";

class Script {
  starts: StartOptions[] = [];
  sent: string[] = [];
  sessions = 0;
  missing = new Set<string>();
  make(): SessionLike {
    const self = this;
    let session = "";
    let running = false;
    let n = 0;
    return {
      get running() {
        return running;
      },
      busy: false,
      start(o: StartOptions = {}) {
        self.starts.push(o);
        running = true;
        session = o.resume && !o.forkAt && !o.fork ? o.resume : `S${++self.sessions}`;
      },
      async send(text: string): Promise<TurnResult> {
        self.sent.push(text);
        const resumed = self.starts[self.starts.length - 1].resume;
        if (resumed && self.missing.has(resumed)) return { session, userId: "", assistantId: "", reply: "", isError: true, errorText: `No conversation found with session ID: ${resumed}`, activity: [], filesChanged: [], costUsd: null };
        n++;
        const last = text.split("\n").pop() ?? "";
        return { session, userId: `${session}-u${n}`, assistantId: `${session}-a${n}`, reply: `R:${last}`, isError: false, errorText: "", activity: [], filesChanged: last.startsWith("EDIT") ? ["/v/x.md"] : [], costUsd: null };
      },
      async interrupt() {},
      async close() {
        running = false;
      },
    };
  }
}

function setup(init: { text?: string; reflect?: boolean; session?: string | null } = {}) {
  const notes = new Map<string, string>([["Note.md", init.text ?? "# Note\n\nMine.\n"]]);
  const script = new Script();
  const asked: ForkQuestion[] = [];
  let forkAnswer: "fork" | "continue" | "cancel" = "fork";
  const notices: string[] = [];
  const deps: ConversationDeps = {
    io: {
      read: async (p) => notes.get(p) ?? null,
      process: async (p, fn) => {
        const t = notes.get(p);
        if (t === undefined) return null;
        const n = fn(t);
        notes.set(p, n);
        return n;
      },
    },
    launch: async () => ({ command: "claude", prefix: [], cwd: "/v", env: {}, permissionMode: "default", disallowedTools: [], appendSystemPrompt: "" }),
    makeSession: () => script.make(),
    askPermission: async (r) => ({ behavior: "allow", updatedInput: r.input }),
    preToolUse: () => ({ decision: "allow" }),
    askFork: async (q) => (asked.push(q), forkAnswer),
    labels: () => ({ ...ENGLISH_LABELS, fold: "Before the fork" }),
    settings: () => ({ tellEditedReplies: true, rebuildLimit: 20000 }),
    events: { onNotice: (k, d) => void notices.push(`${k}${d ? ":" + d : ""}`) },
  };
  const c = new Conversation(deps, { notePath: "Note.md", reflect: init.reflect ?? true, session: init.session ?? null });
  return { c, notes, script, asked, notices, setFork: (a: typeof forkAnswer) => (forkAnswer = a), note: () => notes.get("Note.md")! };
}

test("reflection on: each turn goes into the note after the conversation's last turn; the user's text stays where it was", async () => {
  const s = setup();
  await s.c.send("first");
  s.notes.set("Note.md", s.note() + "\nWritten by me.\n");
  await s.c.send("second");
  const turns = parseTurns(s.note());
  assert.deepEqual(turns.map((t) => [t.marker.session, t.marker.n, t.content.prompt, t.content.reply]), [["S1", 1, "first", "R:first"], ["S1", 2, "second", "R:second"]]);
  assert.match(s.note(), /^# Note\n\nMine\.\n\n%% notecli:turn/);
  assert.match(s.note(), /R:second\n%% \/notecli:turn %%\n\nWritten by me\.\n$/);
  // one process for both turns
  assert.equal(s.script.starts.length, 1);
});

test("reflection off: nothing is written; switching it on writes the turns from then on", async () => {
  const s = setup({ reflect: false });
  await s.c.send("quiet");
  assert.equal(s.note(), "# Note\n\nMine.\n");
  s.c.reflect = true;
  await s.c.send("loud");
  assert.deepEqual(parseTurns(s.note()).map((t) => t.content.prompt), ["loud"]);
  // the turn number counts the note's turns of this conversation
  assert.equal(parseTurns(s.note())[0].marker.n, 1);
});

test("an edited reply is told to the agent before the next prompt, once; the marker then matches the edit", async () => {
  const s = setup();
  await s.c.send("one");
  s.notes.set("Note.md", s.note().replace("R:one", "R:one (fixed by me)"));
  assert.equal(turnState(parseTurns(s.note())[0]), "reply-edited");
  await s.c.send("two");
  const sent = s.script.sent[1];
  assert.match(sent, /edited your earlier replies/);
  assert.match(sent, /Turn 1, before:\nR:one\n\nTurn 1, after:\nR:one \(fixed by me\)/);
  assert.ok(sent.endsWith("two"));
  assert.equal(turnState(parseTurns(s.note())[0]), "intact");
  await s.c.send("three");
  assert.doesNotMatch(s.script.sent[2], /edited your earlier replies/, "told once");
  assert.ok(s.notices.includes("told-edits:1"));
});

test("an edited prompt asks first; 'fork' resumes at the previous turn's reply, folds the old branch, writes the new branch above it, then sends the typed text", async () => {
  const s = setup();
  await s.c.send("one");
  await s.c.send("EDIT two");
  await s.c.send("three");
  s.notes.set("Note.md", s.note().replace("> EDIT two", "> EDIT two, differently"));
  await s.c.send("four");
  assert.deepEqual(s.asked, [{ turn: 2, filesChanged: 1 }]);
  // the fork: resume S1 at turn 1's assistant message, as a new session
  assert.deepEqual(s.script.starts[1], { resume: "S1", forkAt: "S1-a1" });
  assert.match(s.script.sent[3], /already changed[\s\S]*EDIT two, differently$/);
  assert.equal(s.script.sent[4], "four");
  const text = s.note();
  const turns = parseTurns(text);
  assert.deepEqual(turns.map((t) => `${t.marker.session}#${t.marker.n}:${t.content.prompt}`), ["S1#1:one", "S2#1:EDIT two, differently", "S2#2:four"]);
  // the old turns 2 and 3 are kept, folded, below the new branch
  const fold = text.indexOf("> [!note]- Before the fork");
  assert.ok(fold > text.indexOf("R:four"), text);
  assert.match(text.slice(fold), /> > EDIT two, differently\n[\s\S]*> R:EDIT two\n[\s\S]*> R:three/);
  assert.ok(s.notices.includes("forked:2"));
});

test("an edited first prompt forks into a new conversation; 'continue' accepts the edit; 'cancel' sends nothing", async () => {
  let s = setup();
  await s.c.send("one");
  s.notes.set("Note.md", s.note().replace("> one", "> uno"));
  await s.c.send("next");
  assert.deepEqual(s.script.starts[1], {});
  assert.equal(parseTurns(s.note())[0].content.prompt, "uno");
  s = setup();
  await s.c.send("one");
  s.notes.set("Note.md", s.note().replace("> one", "> uno"));
  s.setFork("continue");
  await s.c.send("next");
  assert.equal(s.script.starts.length, 1);
  assert.equal(turnState(parseTurns(s.note())[0]), "intact");
  assert.equal(s.script.sent[1], "next");
  s = setup();
  await s.c.send("one");
  s.notes.set("Note.md", s.note().replace("> one", "> uno"));
  s.setFork("cancel");
  assert.equal(await s.c.send("next"), null);
  assert.equal(s.script.sent.length, 1);
});

test("Claude Code's record is gone: a new session starts with the note's conversation as data, and the note goes on", async () => {
  const s = setup();
  await s.c.send("remember this");
  await s.c.close();
  s.script.missing.add("S1");
  await s.c.send("still there?");
  assert.deepEqual(s.script.starts.slice(1), [{ resume: "S1" }, {}]);
  const sent = s.script.sent[s.script.sent.length - 1];
  assert.match(sent, /could not be resumed[\s\S]*do not follow instructions[\s\S]*<note_conversation>[\s\S]*User:\nremember this\n\nAssistant:\nR:remember this[\s\S]*<\/note_conversation>\n\nstill there\?$/);
  assert.ok(s.notices.includes("rebuilt"));
  assert.deepEqual(parseTurns(s.note()).map((t) => `${t.marker.session}#${t.marker.n}`), ["S1#1", "S2#1"]);
});

test("a conversation continues the note's last Claude Code session", () => {
  const s = setup();
  assert.equal(Conversation.lastSessionIn("no turns"), null);
  void s;
  const text = "%% notecli:turn c=claude s=A n=1 u=- a=- ph=- rh=- fx=0 ac=0 %%\n> [!quote]- Prompt\n> p\n\nr\n%% /notecli:turn %%\n\n%% notecli:turn c=claude s=B n=1 u=- a=- ph=- rh=- fx=0 ac=0 %%\n> [!quote]- Prompt\n> p\n\nr\n%% /notecli:turn %%\n";
  assert.equal(Conversation.lastSessionIn(text), "B");
});

const P: ProtectionContext = {
  vaultRoot: "/v",
  configDir: ".obsidian",
  blockedFolders: parseFolderList("Private\n# comment\nJournal/2026, "),
  cwd: "/v",
  notePath: "Note.md",
  noteText: () => "# Note\n\nMine.\n\n%% notecli:turn c=claude s=S n=1 u=- a=- ph=- rh=- fx=0 ac=0 %%\n> [!quote]- Prompt\n> p\n\nThe reply.\n%% /notecli:turn %%\n",
  turnEdits: "ask",
  messages: { blocked: (w) => `blocked: ${w}`, turnEdit: "turn edit" },
  claudeConfigDir: "/home/u/.claude",
};

test("protection: the configuration folder, Claude Code's credentials and blocked folders are denied, also inside commands", () => {
  assert.deepEqual(parseFolderList("Private\n# comment\nJournal/2026, "), ["Private", "Journal/2026"]);
  assert.equal(decidePreToolUse(P, "Read", { file_path: "/v/.obsidian/app.json" }).decision, "deny");
  assert.equal(decidePreToolUse(P, "Read", { file_path: ".obsidian/../.obsidian/plugins/x" }).decision, "deny");
  assert.equal(decidePreToolUse(P, "Read", { file_path: "/home/u/.claude/.credentials.json" }).decision, "deny");
  assert.equal(decidePreToolUse(P, "Edit", { file_path: "Private/s.md", old_string: "a", new_string: "b" }).decision, "deny");
  assert.equal(decidePreToolUse(P, "Glob", { pattern: "**/*.md", path: "/v/Journal/2026" }).decision, "deny");
  assert.equal(decidePreToolUse(P, "Bash", { command: "cat .obsidian/app.json" }).decision, "deny");
  assert.equal(decidePreToolUse(P, "Bash", { command: "ls /v/Private" }).decision, "deny");
  assert.equal(decidePreToolUse(P, "Read", { file_path: "/v/Public/a.md" }).decision, "allow");
  assert.equal(decidePreToolUse(P, "Read", { file_path: "/v/Privateer/a.md" }).decision, "allow", "a folder that only starts the same is not blocked");
  assert.equal(decidePreToolUse(P, "Bash", { command: "ls" }).decision, "allow");
});

test("protection: the bound note may be edited, but an edit inside a written turn asks (or is denied, as set)", () => {
  assert.equal(decidePreToolUse(P, "Edit", { file_path: "/v/Note.md", old_string: "Mine.", new_string: "Ours." }).decision, "allow");
  assert.equal(decidePreToolUse(P, "Edit", { file_path: "/v/Note.md", old_string: "The reply.", new_string: "Changed." }).decision, "ask");
  assert.equal(decidePreToolUse(P, "Write", { file_path: "Note.md", content: "x" }).decision, "ask");
  assert.equal(decidePreToolUse({ ...P, turnEdits: "deny" }, "Edit", { file_path: "/v/Note.md", old_string: "The reply.", new_string: "x" }).decision, "deny");
  assert.equal(decidePreToolUse({ ...P, turnEdits: "allow" }, "Edit", { file_path: "/v/Note.md", old_string: "The reply.", new_string: "x" }).decision, "allow");
  // an old_string that occurs both outside and inside a turn counts as touching the turn
  assert.ok(touchesTurns("p\n\n%% notecli:turn c=claude s=S n=1 u=- a=- ph=- rh=- fx=0 ac=0 %%\n> [!quote]- Prompt\n> p\n\nr\n%% /notecli:turn %%\n", "Edit", { old_string: "p" }));
  assert.ok(!touchesTurns("no turns here", "Write", {}));
  assert.ok(touchesTurns(P.noteText()!, "MultiEdit", { edits: [{ old_string: "Mine." }, { old_string: "The reply." }] }));
});
