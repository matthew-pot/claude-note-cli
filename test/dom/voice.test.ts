/**
 * Voice input end to end without a microphone: a stand-in MediaRecorder hands over pieces, the
 * controller sends each one to a stand-in transcription server (fixtures/mock_stt.py, which parses the
 * multipart body with Python's own parser), and the text lands in the chat panel's real input.
 */
import "./_jsdom";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { VoiceInput, type VoiceProblem, type VoiceState } from "../../src/voice/controller";
import type { MediaApi, MediaRecorderLike } from "../../src/voice/recorder";
import { VOICE_DEFAULTS, type HttpRequest, type VoiceSettings } from "../../src/voice/transcribe";
import { ChatPanelView } from "../../src/panel/view";
import { PANEL_DEFAULTS } from "../../src/host/data";
import { makeApp } from "../fakes/obsidian";

const FIXTURES = join(process.cwd(), "test", "integration", "fixtures");
let root = "", log = "", port = 0;
let server: ChildProcess | null = null;
(globalThis as any).createEl = (tag: string) => document.createElement(tag);
(globalThis as any).createDiv = () => document.createElement("div");

before(async () => {
  root = mkdtempSync(join(tmpdir(), "voice-"));
  log = join(root, "log.jsonl");
  writeFileSync(log, "");
  port = await new Promise((r) => { const s = createServer().listen(0, "127.0.0.1", () => { const p = (s.address() as any).port; s.close(() => r(p)); }); });
  server = spawn("python3", [join(FIXTURES, "mock_stt.py"), String(port), log, "sk-good"], { stdio: "ignore" });
  for (let i = 0; i < 50; i++) {
    if (spawnSync("python3", ["-c", `import socket;s=socket.socket();s.connect(("127.0.0.1",${port}))`]).status === 0) break;
    await new Promise((r) => setTimeout(r, 100));
  }
});
after(() => {
  server?.kill();
  rmSync(root, { recursive: true, force: true });
});

/** Node's fetch in place of Obsidian's requestUrl. */
const request: HttpRequest = async (r) => {
  const res = await fetch(r.url, { method: r.method, headers: { ...r.headers, "Content-Type": r.contentType }, body: Buffer.from(r.body) });
  return { status: res.status, text: await res.text() };
};

/** A microphone and MediaRecorder stand-in: each piece is a few bytes of "audio". */
function fakeMedia(opts: { deny?: boolean } = {}) {
  const log: string[] = [];
  let stopped = 0;
  const track = { stop: () => void stopped++, addEventListener: () => void 0 };
  const media: MediaApi = {
    getUserMedia: async () => {
      if (opts.deny) throw Object.assign(new Error("Permission denied"), { name: "NotAllowedError" });
      return { getTracks: () => [track], getAudioTracks: () => [track] } as unknown as MediaStream;
    },
    isTypeSupported: (m) => m === "audio/webm;codecs=opus",
    create: (_s, o) => {
      const r: MediaRecorderLike = {
        mimeType: o.mimeType ?? "",
        state: "inactive",
        ondataavailable: null,
        onstop: null,
        onerror: null,
        start() {
          r.state = "recording";
          log.push(`start ${o.mimeType} ${o.audioBitsPerSecond}`);
        },
        stop() {
          r.state = "inactive";
          setTimeout(() => {
            r.ondataavailable?.({ data: new Blob([new Uint8Array([1, 2, 3, 4])], { type: "audio/webm" }) });
            r.onstop?.();
          }, 5);
        },
      };
      return r;
    },
  };
  return { media, log, tracksStopped: () => stopped };
}

function voice(settings: Partial<VoiceSettings>, media: MediaApi, key: string | null, pieceMs = 60) {
  const states: VoiceState[] = [];
  const problems: VoiceProblem[] = [];
  const v = new VoiceInput({
    settings: () => ({ ...VOICE_DEFAULTS, provider: "custom", baseUrl: `http://127.0.0.1:${port}/v1`, ...settings }),
    apiKey: () => key,
    obsidianLang: () => "ja",
    request,
    media: () => media,
    onState: (s) => states.push(s),
    onProblem: (p) => problems.push(p),
    pieceMs,
  });
  return { v, states, problems };
}

const entries = () => readFileSync(log, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));

test("a dictation in three pieces: each is a complete file, transcribed in order, joined without spaces for Japanese", async () => {
  const fm = fakeMedia();
  const { v, states } = voice({ vocabulary: "Obsidian" }, fm.media, "sk-good");
  const got: string[] = [];
  await v.start({ kind: "panel", insert: (t) => got.push(t) });
  assert.equal(v.current, "recording");
  await new Promise((r) => setTimeout(r, 150));
  await v.stop();
  assert.ok(got.length === 1 && /^piece1piece2piece3/.test(got[0]), got.join("|"));
  assert.deepEqual(states.slice(0, 2), ["starting", "recording"]);
  assert.deepEqual(states.slice(-2), ["transcribing", "idle"]);
  assert.ok(fm.log.every((l) => l === "start audio/webm;codecs=opus 32000"), fm.log.join());
  assert.equal(fm.tracksStopped(), 1);
  const e = entries();
  assert.ok(e.length >= 3);
  assert.deepEqual(e[0].fields, { model: "whisper-1", response_format: "json", language: "ja", prompt: "Obsidian" });
  assert.equal(e[0].file.type, "audio/webm");
  assert.equal(e[0].auth, "Bearer sk-good");
});

test("a wrong key: the service's message reaches the user, nothing is inserted", async () => {
  const fm = fakeMedia();
  const { v, problems } = voice({}, fm.media, "sk-bad", 10_000);
  const got: string[] = [];
  await v.start({ kind: "note", insert: (t) => got.push(t) });
  await v.stop();
  assert.deepEqual(got, []);
  assert.equal(problems[0].kind, "service");
  assert.match((problems[0] as { detail: string }).detail, /HTTP 401: Incorrect API key provided/);
});

test("off, a missing key, a denied microphone and cancel: no request is sent", async () => {
  const before = entries().length;
  const off = voice({ provider: "off" }, fakeMedia().media, null);
  await off.v.start({ kind: "panel", insert: () => assert.fail("inserted") });
  assert.deepEqual(off.problems, [{ kind: "off" }]);
  const nokey = voice({ provider: "openai" }, fakeMedia().media, null);
  await nokey.v.start({ kind: "panel", insert: () => assert.fail("inserted") });
  assert.deepEqual(nokey.problems, [{ kind: "no-key" }]);
  const denied = voice({}, fakeMedia({ deny: true }).media, "sk-good");
  await denied.v.start({ kind: "panel", insert: () => assert.fail("inserted") });
  assert.equal(denied.problems[0].kind, "mic");
  assert.equal((denied.problems[0] as { mic: string }).mic, "denied");
  assert.equal(denied.v.current, "idle");
  const cancelled = voice({}, fakeMedia().media, "sk-good", 10_000);
  await cancelled.v.start({ kind: "panel", insert: () => assert.fail("inserted") });
  await cancelled.v.cancel();
  assert.equal(cancelled.v.current, "idle");
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(entries().length, before);
});

test("the time limit stops the recording by itself and the text still arrives", async () => {
  const fm = fakeMedia();
  const { v, problems } = voice({ maxMinutes: 1 }, fm.media, "sk-good", 10_000);
  (v as any).d.settings = () => ({ ...VOICE_DEFAULTS, provider: "custom", baseUrl: `http://127.0.0.1:${port}/v1`, maxMinutes: 1 });
  const got: string[] = [];
  // a minute is too long for a test: shorten the limit on the recorder that start() makes
  const origStart = v.start.bind(v);
  await origStart({ kind: "panel", insert: (t) => got.push(t) });
  const rec = (v as any).rec;
  rec.o.maxMs = 0;
  clearTimeout(rec.pieceTimer);
  (rec as any).autoStop("max");
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(v.current, "idle");
  assert.deepEqual(got, ["piece1"]);
  assert.equal(problems[0].kind, "max-reached");
});

test("the chat panel's microphone button: dictation goes into the input; Esc cancels a recording", async () => {
  const vault = join(root, "vault");
  mkdirSync(vault, { recursive: true });
  const app = makeApp(vault);
  const fm = fakeMedia();
  let view: ChatPanelView;
  const { v } = voice({}, fm.media, "sk-good", 10_000);
  view = new ChatPanelView({ app } as any, {
    claudeEngine: () => null,
    settings: () => ({ ...PANEL_DEFAULTS }),
    setStatus: () => void 0,
    toggleVoice: (pv) => void (v.current === "recording" ? v.stop() : v.start({ kind: "panel", insert: (t) => pv.insertText(t) })),
    cancelVoice: () => void v.cancel(),
    voiceBusy: () => v.current !== "idle",
  });
  const el = document.createElement("div");
  document.body.append(el);
  (view as any).contentEl = el;
  (view as any).app = app;
  await view.onOpen();
  const mic = el.querySelector(".notecli-panel-mic") as HTMLButtonElement;
  assert.ok(mic, "the microphone button is next to the input");
  mic.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(v.current, "recording");
  view.showVoice("recording", true, 3000);
  assert.ok(mic.classList.contains("is-recording"));
  assert.match(el.querySelector(".notecli-panel-mic-status")!.textContent!, /3/);
  mic.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await new Promise((r) => setTimeout(r, 300));
  assert.equal((view as any).input.state.doc.toString(), "piece1");
  // Esc while recording throws the recording away
  mic.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await new Promise((r) => setTimeout(r, 30));
  (view as any).input.contentDOM.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(v.current, "idle");
  assert.equal((view as any).input.state.doc.toString(), "piece1");
  await view.onClose();
});
