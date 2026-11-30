/**
 * Voice input: one recording at a time, for the chat panel's input or for the note at the cursor.
 *
 *   idle → (start) → recording → (stop, or the time limit) → transcribing → idle, text handed to the target
 *                          └──── (cancel, Esc) ────────────────────────────→ idle, nothing sent
 *
 * Each piece of the recording is sent as soon as it is cut, so a long dictation is mostly transcribed
 * by the time the user stops. Nothing goes to a service until the user has chosen one; an error in
 * one piece stops the whole dictation and keeps the pieces already transcribed.
 */
import { MicUnavailable, Recorder, type MediaApi } from "./recorder";
import { joinPieces, transcribe, VoiceError, endpointFor, type HttpRequest, type VoiceSettings } from "./transcribe";

export type VoiceState = "idle" | "starting" | "recording" | "transcribing";

export interface VoiceTarget {
  /** Where the text goes ("panel" or "note"; for the status line). */
  kind: "panel" | "note";
  /** Puts the text in; `send` asks the panel to send it at once (when the setting says so). */
  insert(text: string): void;
}

export interface VoiceDeps {
  settings(): VoiceSettings;
  /** The API key from the secret storage, or null. */
  apiKey(): string | null;
  obsidianLang(): string;
  request: HttpRequest;
  /** null: this platform cannot record. */
  media(): MediaApi | null;
  onState?: (s: VoiceState, target: VoiceTarget["kind"] | null) => void;
  onTick?: (ms: number) => void;
  /** Something to tell the user (the caller words it in the interface language). */
  onProblem?: (p: VoiceProblem) => void;
  /** Length of one recorded piece (default 5 minutes). */
  pieceMs?: number;
}

export type VoiceProblem =
  | { kind: "off" }
  | { kind: "no-url" }
  | { kind: "no-key" }
  | { kind: "mic"; mic: "denied" | "no-device" | "unsupported" | "other"; detail: string }
  | { kind: "service"; detail: string; partial: boolean }
  | { kind: "max-reached" }
  | { kind: "nothing-heard" };

export class VoiceInput {
  private state: VoiceState = "idle";
  private target: VoiceTarget | null = null;
  private rec: Recorder | null = null;
  private texts: string[] = [];
  private chain: Promise<void> = Promise.resolve();
  private failed: string | null = null;
  /** Each recording's number: what an older recording reports after a cancel is ignored. */
  private runId = 0;

  constructor(private readonly d: VoiceDeps) {}

  get current(): VoiceState {
    return this.state;
  }

  get targetKind(): VoiceTarget["kind"] | null {
    return this.target?.kind ?? null;
  }

  /** Checks the settings before the microphone is opened; null when ready. */
  readiness(): VoiceProblem | null {
    const s = this.d.settings();
    try {
      const ep = endpointFor(s);
      if (ep.needsKey && !this.d.apiKey()) return { kind: "no-key" };
    } catch (e) {
      if (e instanceof VoiceError && (e.kind === "off" || e.kind === "no-url")) return { kind: e.kind };
      throw e;
    }
    return null;
  }

  /** Starts recording for `target`, or stops if it is already recording (one key for both). */
  async toggle(target: VoiceTarget): Promise<void> {
    if (this.state === "recording") return this.stop();
    if (this.state !== "idle") return;
    await this.start(target);
  }

  async start(target: VoiceTarget): Promise<void> {
    if (this.state !== "idle") return;
    const problem = this.readiness();
    if (problem) {
      this.d.onProblem?.(problem);
      return;
    }
    const media = this.d.media();
    if (!media) {
      this.d.onProblem?.({ kind: "mic", mic: "unsupported", detail: "" });
      return;
    }
    const id = ++this.runId;
    this.target = target;
    this.texts = [];
    this.failed = null;
    this.chain = Promise.resolve();
    this.set("starting");
    const s = this.d.settings();
    const rec = new Recorder({
      media,
      pieceMs: this.d.pieceMs ?? 5 * 60 * 1000,
      maxMs: s.maxMinutes * 60 * 1000,
      onPiece: (blob, mime, index) => this.queue(id, blob, mime, index),
      onTick: (ms) => {
        if (this.runId === id) this.d.onTick?.(ms);
      },
      onAutoStop: (why) => {
        if (this.runId !== id) return;
        if (why === "max") this.d.onProblem?.({ kind: "max-reached" });
        void this.finish(id);
      },
    });
    this.rec = rec;
    try {
      await rec.start();
    } catch (e) {
      if (this.runId !== id) return;
      this.rec = null;
      this.target = null;
      this.set("idle");
      const mic = e instanceof MicUnavailable ? e.kind : "other";
      this.d.onProblem?.({ kind: "mic", mic, detail: e instanceof Error ? e.message : String(e) });
      return;
    }
    if (this.runId !== id) return; // cancelled while the microphone was being opened
    this.set("recording");
  }

  /** Stops and transcribes what was said. */
  async stop(): Promise<void> {
    if (this.state !== "recording" || !this.rec) return;
    await this.finish(this.runId);
  }

  /** Stops and throws the recording away. */
  async cancel(): Promise<void> {
    this.runId++;
    const rec = this.rec;
    this.rec = null;
    this.target = null;
    this.finishing = false;
    if (rec) await rec.cancel();
    if (this.state !== "idle") this.set("idle");
  }

  private queue(id: number, blob: Blob, mime: string, index: number): void {
    this.chain = this.chain.then(async () => {
      if (this.runId !== id || this.failed !== null) return;
      try {
        const audio = new Uint8Array(await blob.arrayBuffer());
        const text = await transcribe(this.d.settings(), { audio, mime, index }, { request: this.d.request, apiKey: this.d.apiKey(), obsidianLang: this.d.obsidianLang() });
        if (this.runId === id) this.texts[index] = text;
      } catch (e) {
        if (this.runId === id) this.failed = e instanceof Error ? e.message : String(e);
      }
    });
  }

  private finishing = false;

  private async finish(id: number): Promise<void> {
    if (this.finishing || !this.rec || this.runId !== id) return;
    this.finishing = true;
    const rec = this.rec;
    try {
      this.set("transcribing");
      await rec.stop();
      await this.chain;
      if (this.runId !== id) return; // cancelled while transcribing
      const target = this.target;
      const text = joinPieces(this.texts.filter((t) => typeof t === "string"), this.d.obsidianLang());
      if (this.failed !== null) this.d.onProblem?.({ kind: "service", detail: this.failed, partial: text !== "" });
      else if (text === "") this.d.onProblem?.({ kind: "nothing-heard" });
      if (target && text !== "") target.insert(text);
    } finally {
      if (this.runId === id) {
        this.rec = null;
        this.target = null;
        this.finishing = false;
        this.set("idle");
      }
    }
  }

  private set(s: VoiceState): void {
    this.state = s;
    this.d.onState?.(s, this.target?.kind ?? null);
  }
}
