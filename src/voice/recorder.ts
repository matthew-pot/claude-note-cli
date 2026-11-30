/**
 * Microphone recording for voice input: getUserMedia + MediaRecorder, cut into pieces of a few
 * minutes so that each piece stays far below the services' upload limits (25 MB at OpenAI, 20 MB
 * for a whole inline request elsewhere) and can be transcribed while the user goes on speaking.
 * At 32 kbit/s Opus a five-minute piece is about 1.2 MB.
 *
 * The recording format is the first one the platform's MediaRecorder supports (Chromium/Electron:
 * WebM/Opus; WebKit: MP4/AAC). Every piece is a complete file of its own (a new MediaRecorder on the
 * same stream), so a service can read it without the first piece's header.
 */

export const MIME_CANDIDATES: readonly string[] = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", "audio/webm", "audio/mpeg"];

/** What the recorder needs from the platform (a seam for the tests). */
export interface MediaApi {
  getUserMedia(c: MediaStreamConstraints): Promise<MediaStream>;
  isTypeSupported(mime: string): boolean;
  create(stream: MediaStream, o: MediaRecorderOptions): MediaRecorderLike;
}

export interface MediaRecorderLike {
  readonly mimeType: string;
  state: string;
  ondataavailable: ((e: { data: Blob }) => void) | null;
  onstop: (() => void) | null;
  onerror: ((e: unknown) => void) | null;
  start(timeslice?: number): void;
  stop(): void;
}

export function browserMedia(): MediaApi | null {
  const md = typeof navigator !== "undefined" ? navigator.mediaDevices : undefined;
  const MR = (window as { MediaRecorder?: typeof MediaRecorder }).MediaRecorder;
  if (!md?.getUserMedia || !MR) return null;
  return {
    getUserMedia: (c) => md.getUserMedia(c),
    isTypeSupported: (m) => (typeof MR.isTypeSupported === "function" ? MR.isTypeSupported(m) : false),
    create: (s, o) => new MR(s, o) as unknown as MediaRecorderLike,
  };
}

export function pickMime(api: Pick<MediaApi, "isTypeSupported">): string {
  return MIME_CANDIDATES.find((m) => api.isTypeSupported(m)) ?? "";
}

export interface RecorderOptions {
  media: MediaApi;
  /** Length of one piece. */
  pieceMs: number;
  /** The recording stops by itself after this long. */
  maxMs: number;
  /** A finished piece, in order (index from 0). */
  onPiece: (audio: Blob, mime: string, index: number) => void;
  /** Called about every second with the time recorded so far. */
  onTick?: (ms: number) => void;
  /** The recording stopped by itself (maxMs reached) or the microphone went away. */
  onAutoStop?: (why: "max" | "ended") => void;
  now?: () => number;
}

export type MicError = "denied" | "no-device" | "unsupported" | "other";

export class MicUnavailable extends Error {
  constructor(readonly kind: MicError, message: string) {
    super(message);
    this.name = "MicUnavailable";
  }
}

export function micErrorKind(e: unknown): MicError {
  const name = (e as { name?: unknown } | null)?.name;
  if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") return "denied";
  if (name === "NotFoundError" || name === "DevicesNotFoundError" || name === "OverconstrainedError") return "no-device";
  return "other";
}

export class Recorder {
  private stream: MediaStream | null = null;
  private rec: MediaRecorderLike | null = null;
  private mime = "";
  private index = 0;
  private startedAt = 0;
  private pieceTimer: number | null = null;
  private tickTimer: number | null = null;
  private stopping: Promise<void> | null = null;
  private cancelled = false;
  private readonly now: () => number;

  constructor(private readonly o: RecorderOptions) {
    this.now = o.now ?? (() => Date.now());
  }

  get recording(): boolean {
    return this.stream !== null && this.stopping === null;
  }

  get mimeType(): string {
    return this.mime;
  }

  elapsed(): number {
    return this.startedAt ? this.now() - this.startedAt : 0;
  }

  async start(): Promise<void> {
    if (this.stream) throw new Error("already recording");
    let stream: MediaStream;
    try {
      stream = await this.o.media.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
    } catch (e) {
      throw new MicUnavailable(micErrorKind(e), e instanceof Error ? e.message : String(e));
    }
    // cancelled or stopped while the microphone was being opened: let it go at once
    if (this.cancelled || this.stopping) {
      for (const t of stream.getTracks?.() ?? []) t.stop();
      return;
    }
    this.stream = stream;
    this.mime = pickMime(this.o.media);
    this.startedAt = this.now();
    for (const t of stream.getAudioTracks?.() ?? []) t.addEventListener?.("ended", () => this.autoStop("ended"));
    this.startPiece();
    this.tickTimer = window.setInterval(() => this.o.onTick?.(this.elapsed()), 1000);
  }

  /** Stops; resolves when the last piece has been handed over. */
  stop(): Promise<void> {
    if (this.stopping) return this.stopping;
    // a piece being cut (between two pieces) is finished first, so every piece is handed over before this resolves
    this.stopping = this.finishing.then(() => this.finishPiece()).then(() => this.release());
    return this.stopping;
  }

  /** Stops and drops what was recorded but not yet handed over. */
  async cancel(): Promise<void> {
    this.cancelled = true;
    await this.stop();
  }

  private autoStop(why: "max" | "ended"): void {
    if (this.stopping || !this.stream) return;
    void this.stop().then(() => this.o.onAutoStop?.(why));
  }

  private startPiece(): void {
    const stream = this.stream;
    if (!stream) return;
    const rec = this.o.media.create(stream, { mimeType: this.mime || undefined, audioBitsPerSecond: 32000 });
    if (!this.mime) this.mime = rec.mimeType || "audio/webm";
    const chunks: Blob[] = [];
    const index = this.index++;
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      if (!this.cancelled && chunks.length > 0) this.o.onPiece(new Blob(chunks, { type: this.mime }), this.mime, index);
      this.pieceDone?.();
    };
    rec.onerror = () => this.autoStop("ended");
    rec.start();
    this.rec = rec;
    const left = this.o.maxMs - this.elapsed();
    if (left <= this.o.pieceMs) {
      this.pieceTimer = window.setTimeout(() => this.autoStop("max"), Math.max(0, left));
    } else {
      this.pieceTimer = window.setTimeout(() => {
        this.finishing = this.finishPiece().then(() => {
          if (!this.stopping) this.startPiece();
        });
      }, this.o.pieceMs);
    }
  }

  private pieceDone: (() => void) | null = null;
  private finishing: Promise<void> = Promise.resolve();

  /** Stops the current piece and waits for its data. */
  private finishPiece(): Promise<void> {
    if (this.pieceTimer) window.clearTimeout(this.pieceTimer);
    this.pieceTimer = null;
    const rec = this.rec;
    this.rec = null;
    if (!rec || rec.state === "inactive") return Promise.resolve();
    return new Promise((resolve) => {
      this.pieceDone = () => {
        this.pieceDone = null;
        resolve();
      };
      try {
        rec.stop();
      } catch {
        this.pieceDone();
      }
    });
  }

  private release(): void {
    if (this.tickTimer) window.clearInterval(this.tickTimer);
    this.tickTimer = null;
    for (const t of this.stream?.getTracks?.() ?? []) t.stop();
    this.stream = null;
  }
}
