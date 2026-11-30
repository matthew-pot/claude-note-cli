/**
 * Speech to text over the OpenAI-compatible transcription API (POST {base}/audio/transcriptions,
 * multipart/form-data). One client covers the cloud services and local servers that speak it:
 *   - OpenAI (gpt-transcribe; whisper-1 and the gpt-4o transcribe models shut down on 2027-02-26),
 *   - Groq (whisper-large-v3-turbo),
 *   - a server of the user's own: speaches (faster-whisper), LocalAI, vLLM, whisper.cpp's
 *     whisper-server started with --inference-path /v1/audio/transcriptions.
 * Nothing is sent until the user picks a service (spec 7th ed.: no request to a provider the user did
 * not set up). The API key is read from Obsidian's secret storage at the moment of the request and is
 * never written to data.json or a note.
 *
 * No DOM and no Obsidian here: the request function is passed in (requestUrl in the plugin).
 */

export type VoiceProvider = "off" | "openai" | "groq" | "custom";

export interface VoiceSettings {
  provider: VoiceProvider;
  /** For "custom": the API's base, e.g. http://127.0.0.1:8000/v1. */
  baseUrl: string;
  /** Empty: the service's default model. */
  model: string;
  /** The name of the API key in Obsidian's secret storage (empty: no key, e.g. a local server). */
  secretName: string;
  /** "obsidian": the language of Obsidian's interface; "auto": the service decides. */
  language: "obsidian" | "auto";
  /** Names and terms the service should expect (sent as the transcription prompt). */
  vocabulary: string;
  /** A recording stops by itself after this many minutes. */
  maxMinutes: number;
  /** In the chat panel: send the text at once instead of leaving it in the input. */
  sendAfter: boolean;
}

export const VOICE_DEFAULTS: Readonly<VoiceSettings> = Object.freeze({ provider: "off", baseUrl: "", model: "", secretName: "", language: "obsidian", vocabulary: "", maxMinutes: 30, sendAfter: false });

export interface Preset {
  baseUrl: string;
  model: string;
  /** The service refuses requests without a key. */
  needsKey: boolean;
}

export const PRESETS: Readonly<Record<Exclude<VoiceProvider, "off" | "custom">, Preset>> = Object.freeze({
  openai: { baseUrl: "https://api.openai.com/v1", model: "gpt-transcribe", needsKey: true },
  groq: { baseUrl: "https://api.groq.com/openai/v1", model: "whisper-large-v3-turbo", needsKey: true },
});

/** One request; the plugin passes Obsidian's requestUrl (not subject to CORS). */
export type HttpRequest = (r: { url: string; method: "POST"; contentType: string; body: ArrayBuffer; headers: Record<string, string> }) => Promise<{ status: number; text: string }>;

export interface Endpoint {
  url: string;
  model: string;
  needsKey: boolean;
}

export class VoiceError extends Error {
  constructor(
    readonly kind: "off" | "no-url" | "no-key" | "http" | "network" | "bad-response",
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "VoiceError";
  }
}

/** Where to send, or a VoiceError("off" / "no-url"). */
export function endpointFor(s: VoiceSettings): Endpoint {
  if (s.provider === "off") throw new VoiceError("off", "voice input is off");
  if (s.provider === "custom") {
    const base = s.baseUrl.trim().replace(/\/+$/, "");
    if (!/^https?:\/\/[^\s/]+/i.test(base)) throw new VoiceError("no-url", "no server address");
    const url = /\/audio\/transcriptions$/.test(base) ? base : `${base}/audio/transcriptions`;
    return { url, model: s.model.trim() || "whisper-1", needsKey: false };
  }
  const p = PRESETS[s.provider];
  return { url: `${p.baseUrl}/audio/transcriptions`, model: s.model.trim() || p.model, needsKey: p.needsKey };
}

/** ISO 639-1 for the service, from Obsidian's language ("zh-TW" → "zh", "pt-BR" → "pt"); null: let it detect. */
export function languageHint(s: VoiceSettings, obsidianLang: string): string | null {
  if (s.language === "auto") return null;
  const code = obsidianLang.toLowerCase().split(/[-_]/)[0];
  return /^[a-z]{2}$/.test(code) ? code : null;
}

/** The file extension the services recognise for a recorder's MIME type. */
export function extensionFor(mime: string): string {
  const m = mime.toLowerCase();
  if (m.includes("webm")) return "webm";
  if (m.includes("ogg")) return "ogg";
  if (m.includes("mp4") || m.includes("aac") || m.includes("m4a")) return "m4a";
  if (m.includes("mpeg") || m.includes("mp3")) return "mp3";
  if (m.includes("wav")) return "wav";
  return "webm";
}

/** A multipart/form-data body (fields, then the file), as bytes. */
export function multipart(fields: Record<string, string>, file: { name: string; type: string; data: Uint8Array }, boundary: string): { body: ArrayBuffer; contentType: string } {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const quote = (s: string) => s.replace(/["\r\n\\]/g, "_");
  for (const [k, v] of Object.entries(fields)) {
    parts.push(enc.encode(`--${boundary}\r\nContent-Disposition: form-data; name="${quote(k)}"\r\n\r\n${v}\r\n`));
  }
  parts.push(enc.encode(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${quote(file.name)}"\r\nContent-Type: ${file.type}\r\n\r\n`));
  parts.push(file.data);
  parts.push(enc.encode(`\r\n--${boundary}--\r\n`));
  const size = parts.reduce((a, p) => a + p.byteLength, 0);
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.byteLength;
  }
  return { body: out.buffer, contentType: `multipart/form-data; boundary=${boundary}` };
}

function randomBoundary(): string {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return `----NoteCliVoice${[...a].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/** The error text a service gave ({"error":{"message":…}} or plain), shortened. */
export function errorText(status: number, body: string): string {
  let msg = body.trim();
  try {
    const j = JSON.parse(body) as { error?: { message?: unknown } | string; detail?: unknown; message?: unknown };
    const e = typeof j.error === "string" ? j.error : j.error?.message ?? j.detail ?? j.message;
    if (typeof e === "string" && e) msg = e;
  } catch {
    /* not JSON */
  }
  if (msg.length > 300) msg = `${msg.slice(0, 300)}…`;
  return `HTTP ${status}${msg ? `: ${msg}` : ""}`;
}

export interface TranscribeInput {
  audio: Uint8Array;
  mime: string;
  /** For the file name only. */
  index: number;
}

/** Transcribes one recorded piece. `apiKey` comes from the secret storage (null when none is set). */
export async function transcribe(s: VoiceSettings, input: TranscribeInput, deps: { request: HttpRequest; apiKey: string | null; obsidianLang: string }): Promise<string> {
  const ep = endpointFor(s);
  if (ep.needsKey && !deps.apiKey) throw new VoiceError("no-key", "no API key");
  const fields: Record<string, string> = { model: ep.model, response_format: "json" };
  const lang = languageHint(s, deps.obsidianLang);
  // gpt-transcribe takes `languages` (a list) in place of `language`, and not both (OpenAI's guide)
  if (lang) fields[/^gpt-transcribe/i.test(ep.model) ? "languages[]" : "language"] = lang;
  const vocab = s.vocabulary.trim();
  if (vocab) fields.prompt = vocab.slice(0, 800);
  const mime = input.mime.split(";")[0] || "audio/webm";
  const { body, contentType } = multipart(fields, { name: `voice-${input.index + 1}.${extensionFor(mime)}`, type: mime, data: input.audio }, randomBoundary());
  const headers: Record<string, string> = { Accept: "application/json" };
  if (deps.apiKey) headers.Authorization = `Bearer ${deps.apiKey}`;
  let res: { status: number; text: string };
  try {
    res = await deps.request({ url: ep.url, method: "POST", contentType, body, headers });
  } catch (e) {
    throw new VoiceError("network", e instanceof Error ? e.message : String(e));
  }
  if (res.status >= 400) throw new VoiceError("http", errorText(res.status, res.text), res.status);
  let text: unknown;
  try {
    text = (JSON.parse(res.text) as { text?: unknown }).text;
  } catch {
    // a server set to plain text answers with the text itself
    text = res.text;
  }
  if (typeof text !== "string") throw new VoiceError("bad-response", "the answer has no text");
  return text.trim();
}

/** The pieces' texts as one: no space between pieces in Chinese and Japanese. */
export function joinPieces(texts: readonly string[], obsidianLang: string): string {
  const tight = /^(ja|zh)/i.test(obsidianLang);
  return texts.filter((t) => t !== "").join(tight ? "" : " ");
}

/** Settings as stored, with bad values replaced by the defaults. */
export function readVoice(v: unknown): VoiceSettings {
  const o = typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  const d = VOICE_DEFAULTS;
  const str = (k: keyof VoiceSettings, def: string) => (typeof o[k] === "string" ? (o[k]) : def);
  const provider = o.provider === "openai" || o.provider === "groq" || o.provider === "custom" || o.provider === "off" ? o.provider : d.provider;
  const max = typeof o.maxMinutes === "number" && Number.isFinite(o.maxMinutes) ? Math.min(180, Math.max(1, Math.round(o.maxMinutes))) : d.maxMinutes;
  return {
    provider,
    baseUrl: str("baseUrl", d.baseUrl),
    model: str("model", d.model),
    secretName: str("secretName", d.secretName),
    language: o.language === "auto" ? "auto" : "obsidian",
    vocabulary: str("vocabulary", d.vocabulary),
    maxMinutes: max,
    sendAfter: typeof o.sendAfter === "boolean" ? o.sendAfter : d.sendAfter,
  };
}
