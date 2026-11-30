/** Voice input: the transcription request (multipart, fields, keys, errors), settings and strings. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { endpointFor, errorText, extensionFor, joinPieces, languageHint, multipart, readVoice, transcribe, VOICE_DEFAULTS, VoiceError, type HttpRequest, type VoiceSettings } from "../../src/voice/transcribe";
import { formatDuration, setVoiceLang, voiceCatalogProblems, vt } from "../../src/voice/i18n";
import { micErrorKind, pickMime } from "../../src/voice/recorder";

const S = (o: Partial<VoiceSettings> = {}): VoiceSettings => ({ ...VOICE_DEFAULTS, ...o });

/** Splits a multipart body back into its parts (name → text, and the file). */
function parse(body: ArrayBuffer, contentType: string) {
  const boundary = /boundary=(.+)$/.exec(contentType)![1];
  const raw = Buffer.from(body).toString("latin1");
  const parts = raw.split(`--${boundary}`).slice(1, -1);
  const fields: Record<string, string> = {};
  let file: { name: string; type: string; data: Buffer } | null = null;
  for (const p of parts) {
    const [head, ...rest] = p.replace(/^\r\n/, "").split("\r\n\r\n");
    const data = rest.join("\r\n\r\n").replace(/\r\n$/, "");
    const name = /name="([^"]+)"/.exec(head)![1];
    const fn = /filename="([^"]+)"/.exec(head);
    if (fn) file = { name: fn[1], type: /Content-Type: (.+)/.exec(head)![1].trim(), data: Buffer.from(data, "latin1") };
    else fields[name] = Buffer.from(data, "latin1").toString("utf8");
  }
  return { fields, file };
}

test("endpoints: off sends nothing; presets; a server of one's own needs an address", () => {
  assert.throws(() => endpointFor(S()), (e: unknown) => e instanceof VoiceError && e.kind === "off");
  assert.deepEqual(endpointFor(S({ provider: "openai" })), { url: "https://api.openai.com/v1/audio/transcriptions", model: "gpt-transcribe", needsKey: true });
  assert.deepEqual(endpointFor(S({ provider: "groq", model: "whisper-large-v3" })), { url: "https://api.groq.com/openai/v1/audio/transcriptions", model: "whisper-large-v3", needsKey: true });
  assert.throws(() => endpointFor(S({ provider: "custom", baseUrl: "" })), (e: unknown) => e instanceof VoiceError && e.kind === "no-url");
  assert.equal(endpointFor(S({ provider: "custom", baseUrl: "http://127.0.0.1:8000/v1/" })).url, "http://127.0.0.1:8000/v1/audio/transcriptions");
  assert.equal(endpointFor(S({ provider: "custom", baseUrl: "http://h:9/v1/audio/transcriptions" })).url, "http://h:9/v1/audio/transcriptions");
  assert.equal(endpointFor(S({ provider: "custom", baseUrl: "http://h:9" })).needsKey, false);
});

test("the request: model, language from Obsidian, the vocabulary as prompt, the audio as a file; the key as a bearer header", async () => {
  const seen: Parameters<HttpRequest>[0][] = [];
  const request: HttpRequest = async (r) => (seen.push(r), { status: 200, text: JSON.stringify({ text: " こんにちは。 " }) });
  const audio = new Uint8Array([0, 1, 2, 255, 13, 10, 45, 45]);
  const text = await transcribe(S({ provider: "openai", vocabulary: "Obsidian, Claude Code" }), { audio, mime: "audio/webm;codecs=opus", index: 0 }, { request, apiKey: "sk-test", obsidianLang: "ja" });
  assert.equal(text, "こんにちは。");
  const r = seen[0];
  assert.equal(r.url, "https://api.openai.com/v1/audio/transcriptions");
  assert.equal(r.headers.Authorization, "Bearer sk-test");
  const { fields, file } = parse(r.body, r.contentType);
  assert.deepEqual(fields, { model: "gpt-transcribe", response_format: "json", "languages[]": "ja", prompt: "Obsidian, Claude Code" });
  assert.equal(file!.name, "voice-1.webm");
  assert.equal(file!.type, "audio/webm");
  assert.deepEqual([...file!.data], [...audio]);
});

test("no key for a service that needs one: nothing is sent; a local server goes without a header", async () => {
  let sent = 0;
  const request: HttpRequest = async () => (sent++, { status: 200, text: "{\"text\":\"ok\"}" });
  await assert.rejects(transcribe(S({ provider: "groq" }), { audio: new Uint8Array(1), mime: "audio/webm", index: 0 }, { request, apiKey: null, obsidianLang: "en" }), (e: unknown) => e instanceof VoiceError && e.kind === "no-key");
  assert.equal(sent, 0);
  let headers: Record<string, string> = {};
  await transcribe(S({ provider: "custom", baseUrl: "http://127.0.0.1:1/v1", language: "auto" }), { audio: new Uint8Array(1), mime: "audio/mp4", index: 2 }, { request: async (r) => ((headers = r.headers), { status: 200, text: "plain words" }), apiKey: null, obsidianLang: "en" });
  assert.equal(headers.Authorization, undefined);
});

test("errors: the service's message, the status, a network failure; a reply without text", async () => {
  const input = { audio: new Uint8Array(1), mime: "audio/webm", index: 0 };
  const deps = (request: HttpRequest) => ({ request, apiKey: "k", obsidianLang: "en" });
  await assert.rejects(transcribe(S({ provider: "openai" }), input, deps(async () => ({ status: 401, text: JSON.stringify({ error: { message: "Incorrect API key provided" } }) }))), /HTTP 401: Incorrect API key provided/);
  await assert.rejects(transcribe(S({ provider: "openai" }), input, deps(async () => { throw new Error("ECONNREFUSED"); })), (e: unknown) => e instanceof VoiceError && e.kind === "network");
  await assert.rejects(transcribe(S({ provider: "openai" }), input, deps(async () => ({ status: 200, text: "{\"x\":1}" }))), (e: unknown) => e instanceof VoiceError && e.kind === "bad-response");
  assert.equal(errorText(500, "x".repeat(400)).length, "HTTP 500: ".length + 301);
});

test("helpers: language codes, extensions, joining pieces, MIME choice, microphone errors", () => {
  assert.equal(languageHint(S(), "zh-TW"), "zh");
  assert.equal(languageHint(S(), "pt-BR"), "pt");
  assert.equal(languageHint(S({ language: "auto" }), "ja"), null);
  assert.equal(extensionFor("audio/mp4"), "m4a");
  assert.equal(extensionFor("audio/ogg;codecs=opus"), "ogg");
  assert.equal(joinPieces(["今日は", "晴れです。"], "ja"), "今日は晴れです。");
  assert.equal(joinPieces(["Hello", "", "world"], "en-GB"), "Hello world");
  assert.equal(pickMime({ isTypeSupported: (m) => m === "audio/mp4" }), "audio/mp4");
  assert.equal(pickMime({ isTypeSupported: () => false }), "");
  assert.equal(micErrorKind({ name: "NotAllowedError" }), "denied");
  assert.equal(micErrorKind({ name: "NotFoundError" }), "no-device");
  assert.equal(micErrorKind(new Error("x")), "other");
});

test("multipart: quotes in names cannot break the header", () => {
  const { body, contentType } = multipart({ 'a"b': "1" }, { name: 'x"\r\n.webm', type: "audio/webm", data: new Uint8Array([1]) }, "B");
  const txt = Buffer.from(body).toString("latin1");
  assert.match(txt, /name="a_b"/);
  assert.match(txt, /filename="x___\.webm"/);
  assert.equal(contentType, "multipart/form-data; boundary=B");
});

test("voice settings: defaults (off), bad values fall back; the key itself is never a setting", () => {
  assert.deepEqual(readVoice(undefined), { ...VOICE_DEFAULTS });
  assert.equal(VOICE_DEFAULTS.provider, "off");
  const r = readVoice({ provider: "groq", maxMinutes: 999, language: "xx", sendAfter: "yes", apiKey: "sk-leak" });
  assert.equal(r.provider, "groq");
  assert.equal(r.maxMinutes, 180);
  assert.equal(r.language, "obsidian");
  assert.equal(r.sendAfter, false);
  assert.equal((r as unknown as Record<string, unknown>).apiKey, undefined);
});

test("voice strings: 14 catalogues, every key; durations", () => {
  assert.deepEqual(voiceCatalogProblems(), []);
  setVoiceLang("ja");
  assert.equal(vt("micRecording", { time: formatDuration(65000) }), "● 録音中 1:05");
  setVoiceLang("zh-TW");
  assert.equal(vt("micStart"), "語音輸入");
  setVoiceLang("en");
  assert.equal(formatDuration(3723000), "1:02:03");
});
