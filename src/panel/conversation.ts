/**
 * One conversation of the panel (spec 8th ed. draft 4–5): the Claude Code session, the bound note,
 * reflection, and what happens before a prompt is sent when the user changed the note.
 *
 *   send(text):
 *     1. read the bound note; find this conversation's turns that the user edited (5.6.1);
 *        an edited prompt → ask: fork here / go on / cancel (5.6.3);
 *        edited replies → tell the agent before the prompt (5.6.2);
 *     2. start or resume Claude Code (2.4); if its record is gone, start anew with the note's
 *        conversation as data (5.6.4);
 *     3. send, wait for the turn's result;
 *     4. reflection on: write the turn into the note with one vault.process (4.4).
 * No UI here: the panel view gives the callbacks and draws what it is told.
 */
import { isMissingSession, SessionEndedError, type LaunchSpec, type PermissionAnswer, type PermissionRequest, type StartOptions, type TurnResult, type HookDecision } from "./claudeSession";
import { editedRepliesNote, foldTurns, insertTurn, insertTurnBeforeFold, nextTurnNumber, parseTurns, rehashTurn, renderTurn, transcriptFromNote, turnState, type ParsedTurn, type TurnLabels } from "../note/turns";

export interface NoteIO {
  /** The note's text, or null when it does not exist (any more). */
  read(path: string): Promise<string | null>;
  /** Rewrites the note in one step (Obsidian's vault.process). Returns null when the note is gone. */
  process(path: string, fn: (text: string) => string): Promise<string | null>;
}

/** What the session factory needs to build (a seam for the tests). */
export interface SessionLike {
  readonly running: boolean;
  readonly busy: boolean;
  start(o?: StartOptions): void;
  send(text: string): Promise<TurnResult>;
  interrupt(): Promise<void>;
  close(): Promise<void>;
}

export type ForkChoice = "fork" | "continue" | "cancel";

export interface ForkQuestion {
  turn: number;
  /** Files the agent changed in that turn and later ones (marker fx), 0 when none. */
  filesChanged: number;
}

export interface ConversationEvents {
  /** The panel shows the prompt as sent (with any note added before it hidden). */
  onSending?: (prompt: string) => void;
  onTurn?: (r: TurnResult, written: boolean) => void;
  /** Something worth a line in the panel (localised by the view from the kind). */
  onNotice?: (kind: "told-edits" | "forked" | "rebuilt" | "note-gone" | "reflect-failed", detail?: string) => void;
  onMessage?: (m: Record<string, unknown>) => void;
}

export interface ConversationDeps {
  io: NoteIO;
  launch: () => Promise<LaunchSpec>;
  makeSession: (spec: LaunchSpec, h: { onPermission: (r: PermissionRequest) => Promise<PermissionAnswer>; onPreToolUse: (n: string, i: Record<string, unknown>) => HookDecision; onMessage?: (m: Record<string, unknown>) => void }) => SessionLike;
  askPermission: (r: PermissionRequest) => Promise<PermissionAnswer>;
  preToolUse: (n: string, i: Record<string, unknown>) => HookDecision;
  askFork: (q: ForkQuestion) => Promise<ForkChoice>;
  labels: () => TurnLabels & { fold: string };
  settings: () => { tellEditedReplies: boolean; rebuildLimit: number };
  events?: ConversationEvents;
}

export class Conversation {
  /** The Claude Code session ID; null until the first turn of a new conversation. */
  session: string | null = null;
  /** Bound note (vault-relative), or null. */
  notePath: string | null;
  /** Write each turn into the note. */
  reflect: boolean;
  private live: SessionLike | null = null;
  /** The last process being ended; a new one waits for it. */
  private ending: Promise<void> | null = null;
  /** Replies as Claude Code gave them, by "session:n" (for telling edits, 5.6.2). */
  private readonly originals = new Map<string, string>();
  /** Set after a fork: the next written turn goes above the fold. */
  private pendingFold: { oldSession: string; fromN: number } | null = null;
  private sending = false;

  constructor(private readonly d: ConversationDeps, init: { notePath: string | null; reflect: boolean; session?: string | null }) {
    this.notePath = init.notePath;
    this.reflect = init.reflect;
    this.session = init.session ?? null;
  }

  get busy(): boolean {
    return this.sending;
  }

  /** The latest Claude Code session in the bound note (to continue it), or null. */
  static lastSessionIn(text: string): string | null {
    const t = parseTurns(text).filter((x) => x.marker.mode === "claude");
    return t.length > 0 ? t[t.length - 1].marker.session : null;
  }

  async send(text: string): Promise<TurnResult | null> {
    if (this.sending) throw new Error("a prompt is already being sent");
    this.sending = true;
    try {
      return await this.sendInner(text);
    } finally {
      this.sending = false;
    }
  }

  async interrupt(): Promise<void> {
    await this.live?.interrupt();
  }

  async close(): Promise<void> {
    const s = this.live;
    this.live = null;
    if (!s) return;
    const ending = s.close();
    this.ending = ending;
    await ending;
  }

  /** Starts a new conversation in the same panel (the next prompt begins a new session). */
  async reset(): Promise<void> {
    await this.close();
    this.session = null;
    this.pendingFold = null;
  }

  private async noteTurns(): Promise<{ text: string; turns: ParsedTurn[] } | null> {
    if (!this.notePath) return null;
    const text = await this.d.io.read(this.notePath);
    if (text === null) return null;
    return { text, turns: this.session ? parseTurns(text).filter((t) => t.marker.session === this.session) : [] };
  }

  private async sendInner(text: string): Promise<TurnResult | null> {
    let prefix = "";
    const tellAfter: number[] = [];
    const startOpts: StartOptions | null = null;
    const note = await this.noteTurns();
    if (note && this.session && note.turns.length > 0) {
      const promptEditedTurns = note.turns.filter((t) => turnState(t) === "prompt-edited" || turnState(t) === "both-edited");
      const promptEdited = promptEditedTurns[0];
      if (promptEdited) {
        const n = promptEdited.marker.n;
        const filesChanged = note.turns.filter((t) => t.marker.n >= n).reduce((a, t) => a + t.marker.filesChanged, 0);
        const choice = await this.d.askFork({ turn: n, filesChanged });
        if (choice === "cancel") return null;
        if (choice === "fork") {
          const prev = note.turns.filter((t) => t.marker.n < n).pop();
          const old = this.session;
          await this.close();
          if (this.notePath) await this.d.io.process(this.notePath, (t) => foldTurns(t, old, n, this.d.labels().fold));
          this.pendingFold = { oldSession: old, fromN: n };
          let forkPrefix = "";
          if (filesChanged > 0) forkPrefix = `[Note from the Obsidian plugin: in an earlier attempt from this point, ${filesChanged} file(s) were already changed. Check the files' current state before working on them.]\n\n`;
          const opts: StartOptions = prev && prev.marker.assistantId ? { resume: old, forkAt: prev.marker.assistantId } : {};
          if (!opts.resume) this.session = null;
          // the branch's first turn is the edited prompt itself; the text typed now follows as the next turn
          const forkPrompt = promptEdited.content.prompt;
          this.d.events?.onSending?.(forkPrompt);
          let first = await this.run(forkPrefix + forkPrompt, opts);
          if (first === "missing") {
            this.session = null;
            const ctx = transcriptFromNote(note.turns.filter((t) => t.marker.n < n), this.d.settings().rebuildLimit);
            first = await this.run((ctx ? ctx + "\n\n" : "") + forkPrefix + forkPrompt, {});
            if (first === "missing") throw new Error("Claude Code could not start a new session");
            this.d.events?.onNotice?.("rebuilt");
          }
          this.session = first.session || this.session;
          const wrote = !first.isError && this.reflect ? await this.write(forkPrompt, first) : false;
          this.d.events?.onTurn?.(first, wrote);
          this.d.events?.onNotice?.("forked", String(n));
          if (first.isError) return first;
        } else {
          // go on: every edited prompt is accepted as it stands (else the next send asks again for the next one)
          const cur = this.session ?? "";
          if (this.notePath) await this.d.io.process(this.notePath, (t) => promptEditedTurns.reduce((acc, x) => rehashTurn(acc, cur, x.marker.n, { prompt: true }), t));
        }
      }
      if (this.d.settings().tellEditedReplies) {
        const fresh = (await this.noteTurns())?.turns ?? [];
        const note2 = editedRepliesNote(fresh, (t) => this.originals.get(`${t.marker.session}:${t.marker.n}`) ?? null);
        if (note2) {
          prefix += note2 + "\n\n";
          for (const t of fresh) {
            const st = turnState(t);
            if (st === "reply-edited" || st === "both-edited") tellAfter.push(t.marker.n);
          }
          if (tellAfter.length > 0) this.d.events?.onNotice?.("told-edits", tellAfter.join(", "));
        }
      }
    }
    this.d.events?.onSending?.(text);
    let r = await this.run(prefix + text, startOpts);
    if (r === "missing") {
      // Claude Code's record is gone: a new session, with the note's conversation as data (5.6.4)
      const turns = note?.turns ?? [];
      const ctx = transcriptFromNote(turns, this.d.settings().rebuildLimit);
      this.session = null;
      r = await this.run((ctx ? ctx + "\n\n" : "") + prefix + text, {});
      if (r === "missing") throw new Error("Claude Code could not start a new session");
      this.d.events?.onNotice?.("rebuilt");
    }
    const result = r;
    const oldSession = this.session;
    this.session = result.session || this.session;
    let written = false;
    if (!result.isError && this.notePath && this.session) {
      if (tellAfter.length > 0 && oldSession === this.session) {
        await this.d.io.process(this.notePath, (t) => tellAfter.reduce((acc, n) => rehashTurn(acc, this.session ?? "", n, { reply: true }), t));
      }
      if (this.reflect) written = await this.write(text, result);
    }
    this.d.events?.onTurn?.(result, written);
    return result;
  }

  /** Starts (or resumes) Claude Code if needed and sends; "missing" when the session to resume is gone. */
  private async run(prompt: string, opts: StartOptions | null): Promise<TurnResult | "missing"> {
    if (opts !== null || !this.live || !this.live.running) {
      await this.live?.close();
      // a process being ended (the note was renamed) must be gone before the next one resumes the session
      await this.ending;
      const spec = await this.d.launch();
      this.live = this.d.makeSession(spec, { onPermission: (q) => this.d.askPermission(q), onPreToolUse: (n, i) => this.d.preToolUse(n, i), onMessage: (m) => this.d.events?.onMessage?.(m) });
      const o = opts ?? (this.session ? { resume: this.session } : {});
      this.live.start(o);
    }
    try {
      const r = await this.live.send(prompt);
      if (r.isError && isMissingSession(r)) {
        await this.close();
        return "missing";
      }
      return r;
    } catch (e) {
      if (e instanceof SessionEndedError && isMissingSession(null, e.stderrTail)) {
        this.live = null;
        return "missing";
      }
      this.live = null;
      throw e;
    }
  }

  private async write(prompt: string, r: TurnResult): Promise<boolean> {
    if (!this.notePath || !this.session) return false;
    const session = this.session;
    const fold = this.pendingFold;
    let n = 0;
    const out = await this.d.io.process(this.notePath, (text) => {
      n = nextTurnNumber(text, session);
      const lines = renderTurn({ mode: "claude", session, n, userId: r.userId, assistantId: r.assistantId, filesChanged: r.filesChanged.length }, { prompt, activity: r.activity, reply: r.reply }, this.d.labels());
      return fold ? insertTurnBeforeFold(text, fold.oldSession, fold.fromN, session, lines) : insertTurn(text, session, lines);
    });
    if (out === null) {
      this.d.events?.onNotice?.("note-gone");
      return false;
    }
    this.pendingFold = null;
    this.originals.set(`${session}:${n}`, r.reply);
    return true;
  }
}
