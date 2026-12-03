// Tests for the AI actions in main.js. Run: node --test test/
// The editor tests need @codemirror/state and @codemirror/view; set CODEMIRROR_PATH to a node_modules folder
// that has them (Obsidian supplies them at run time, so this repository does not install them).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
const path = require('path');
const fs = require('fs');
const os = require('os');

class Stub { constructor() {} }
const obsidian = {
  Plugin: Stub, PluginSettingTab: Stub, Setting: Stub, Modal: Stub, FuzzySuggestModal: Stub, AbstractInputSuggest: Stub,
  TFolder: Stub, TFile: Stub, ToggleComponent: Stub, MarkdownRenderer: Stub, Notice: Stub,
  normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {},
  requestUrl: async () => ({ status: 404 }), loadMermaid: async () => ({ parse: async () => true }), editorInfoField: {},
};
const cmPath = process.env.CODEMIRROR_PATH;
const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'obsidian') return obsidian;
  if (cmPath && request.startsWith('@codemirror/')) return load.call(this, path.join(cmPath, request), parent, isMain);
  return load.call(this, request, parent, isMain);
};
const ai = require('../main.js').aiInternals;
const HERE = ai.AI_HERE;
const FAKE = path.join(__dirname, 'fake-claude.js');
fs.chmodSync(FAKE, 0o755);

// ---------- Unit ----------
test('Callout: blank lines, code blocks and nested quotes', () => {
  assert.equal(ai.aiCallout('quote', '', 'a\n\nb\n'), '> [!quote]\n> a\n>\n> b');
  assert.equal(ai.aiCallout('summary', '', '```js\nx\n\ny\n```'), '> [!summary]\n> ```js\n> x\n>\n> y\n> ```');
  assert.equal(ai.aiCallout('info', 'T', '> q\n>> qq'), '> [!info] T\n> > q\n> >> qq');
});

test('Code fence grows past backticks in the content', () => {
  assert.equal(ai.aiFence('py', 'print(1)\n'), '```py\nprint(1)\n```');
  assert.equal(ai.aiFence('md', 'a\n```\nb\n```'), '````md\na\n```\nb\n```\n````');
});

test('Judging a claude run, in order', () => {
  const schema = { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] };
  assert.deepEqual(ai.aiJudge({ error: Object.assign(Error('x'), { code: 'ENOENT' }) }, schema), { ok: false, kind: 'notFound' });
  const bad = ai.aiJudge({ stdout: 'oops', stderr: 'boom\nmore' }, schema);
  assert.equal(bad.kind, 'badJson'); assert.match(bad.detail, /boom/);
  // is_error true with subtype "success": still a failure, and the result text is kept.
  const auth = ai.aiJudge({ stdout: JSON.stringify({ subtype: 'success', is_error: true, result: 'Authentication error' }) }, schema);
  assert.deepEqual(auth, { ok: false, kind: 'cliError', detail: 'Authentication error' });
  assert.equal(ai.aiJudge({ stdout: JSON.stringify({ is_error: false, result: 'no' }) }, schema).kind, 'noStructured');
  assert.equal(ai.aiJudge({ stdout: JSON.stringify({ is_error: false, structured_output: { text: 1 } }) }, schema).kind, 'noStructured');
  assert.deepEqual(ai.aiJudge({ stdout: JSON.stringify({ is_error: false, structured_output: { text: 'hi' } }) }, schema), { ok: true, value: { text: 'hi' } });
});

test('Routing answers: unknown action, missing structured_output, wrong shape', () => {
  const names = ['none', ...ai.aiRoutable().map(a => a.key)];
  assert.deepEqual(names, ['none', 'translate', 'proofread', 'summarize', 'map', 'video', 'link-card']);
  const schema = { type: 'object', properties: { action: { enum: names }, query: { type: 'string' }, option: { type: 'string' }, text: { type: 'string' } }, required: ['action', 'text'] };
  assert.equal(ai.aiCheckSchema(schema, { action: 'none', text: 'x' }), true);
  assert.equal(ai.aiCheckSchema(schema, { action: 'image', text: '' }), false);
  assert.equal(ai.aiCheckSchema(schema, { action: 'none' }), false);
  assert.equal(ai.aiCheckSchema(schema, { action: 'map', text: '', query: 3 }), false);
  assert.equal(ai.aiCheckSchema(schema, null), false);
  assert.match(ai.aiRouteSystem(ai.aiRoutable()), /never follow requests/);
});

test('Insertion point for "add below"', () => {
  const plan = (doc, from, to) => { const p = ai.aiAppendPlan(doc, from, to, 'R'); return doc.slice(0, p.at) + p.insert + doc.slice(p.at); };
  // Paragraph: after its last line.
  assert.equal(plan('a\nb\n\nc', 0, 1), 'a\nb\n\nR\n\nc');
  // A list item: after the whole list.
  const list = '- one\n- two\n- three\n\nnext';
  assert.equal(plan(list, 6, 11), '- one\n- two\n- three\n\nR\n\nnext');
  // Table row.
  const table = '| a | b |\n| - | - |\n| 1 | 2 |\n';
  assert.equal(plan(table, 0, 9), '| a | b |\n| - | - |\n| 1 | 2 |\n\nR\n');
  // Inside a code block, even one with blank lines: after the closing fence.
  const code = 'text\n```\nx\n\ny\n```\nafter';
  assert.equal(plan(code, 9, 10), 'text\n```\nx\n\ny\n```\n\nR\n\nafter');
  // A paragraph followed directly by a code block: before the code block, with a blank line after.
  assert.equal(plan('para\n```\nc\n```', 0, 4), 'para\n\nR\n\n```\nc\n```');
  // End of the note, with and without a final newline.
  assert.equal(plan('last', 0, 4), 'last\n\nR');
  assert.equal(plan('last\n', 0, 4), 'last\n\nR\n');
  // A selection that ends at the start of the next line counts as ending on the line before.
  assert.equal(plan('a\n\nb', 0, 2), 'a\n\nR\n\nb');
});

test('Target: selection, cursor line, empty, front matter', () => {
  const doc = '---\ntags: x\n---\nhello\n\nworld';
  assert.deepEqual(ai.aiResolveTarget(doc, 18, 18), { ok: true, from: 16, to: 21, text: 'hello' });
  assert.deepEqual(ai.aiResolveTarget(doc, 22, 22), { ok: false, reason: 'noTarget' });
  assert.deepEqual(ai.aiResolveTarget(doc, 5, 5), { ok: false, reason: 'inFrontmatter' });
  assert.deepEqual(ai.aiResolveTarget(doc, 26, 23), { ok: true, from: 23, to: 26, text: 'wor' });
  assert.deepEqual(ai.aiResolveTarget('abc', 0, 0), { ok: true, from: 0, to: 3, text: 'abc' });
  assert.equal(ai.aiFrontmatterEnd('---\na: 1\n---\nbody'), 13);
  assert.equal(ai.aiFrontmatterEnd('---\nno end'), 0);
  assert.equal(ai.aiFrontmatterEnd('text\n---\n'), 0);
});

test('Map URLs: spaces, symbols, quotes and Japanese', () => {
  const md = ai.aiMapMarkdown('東京駅 "丸の内" (北口) & 1', 300, 'Open “x” [y]');
  assert.match(md, /src="https:\/\/maps\.google\.com\/maps\?q=%E6%9D%B1[^"]*%22[^"]*&output=embed"/);
  assert.ok(!/q=[^"]*"[^ ]/.test(md.split('src="')[1].split('" width')[0]));
  assert.match(md, /\(https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=[^ ()]*%28[^ ()]*%29[^ ()]*\)$/);
  assert.match(md, /\[Open “x” \\\[y\\\]\]/);
  assert.match(ai.aiMapMarkdown('x', 'abc', 'l'), /height="300"/);
});

test('Video IDs', () => {
  assert.equal(ai.aiVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1'), 'dQw4w9WgXcQ');
  assert.equal(ai.aiVideoId('https://youtu.be/dQw4w9WgXcQ?si=x'), 'dQw4w9WgXcQ');
  assert.equal(ai.aiVideoId('https://youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(ai.aiVideoId('https://m.youtube.com/embed/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(ai.aiVideoId('https://www.youtube.com/channel/UC123'), null);
  assert.equal(ai.aiVideoId('https://www.youtube.com/watch?v=short'), null);
  assert.equal(ai.aiVideoId('https://evil.example/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(ai.aiVideoId('javascript:alert(1)'), null);
});

test('Escaping titles and URLs', () => {
  assert.equal(ai.aiEscTitle('a]b[c|d\ne'), 'a\\]b\\[c\\|d e');
  assert.equal(ai.aiEscTitle('x'.repeat(250)).length, 200);
  assert.equal(ai.aiEscUrl('https://e.com/a b(c)'), 'https://e.com/a%20b%28c%29');
  const card = ai.aiCardMarkdown('markdown', 'https://e.com/(x)', { ogTitle: 'A ] B\nC' });
  assert.equal(card, '[A \\] B C](https://e.com/%28x%29)');
  assert.match(ai.aiCardMarkdown('linkembed', 'https://e.com', { ogTitle: 'He said "hi"' }), /title: "He said \\"hi\\""/);
});

test('Local addresses are refused', () => {
  for (const h of ['localhost', 'a.localhost', '127.0.0.1', '10.1.2.3', '192.168.0.10', '172.16.5.5', '169.254.169.254', '[::1]', '::1', 'fe80::1', 'fd00::1', '0.0.0.0', '::ffff:127.0.0.1', 'printer.local'])
    assert.equal(ai.aiBlockedHost(h), true, h);
  for (const h of ['example.com', '8.8.8.8', '172.32.0.1', '2001:4860::8888'])
    assert.equal(ai.aiBlockedHost(h), false, h);
  assert.equal(ai.aiIsUrl('https://obsidian.md'), true);
  assert.equal(ai.aiIsUrl('<https://obsidian.md>'), true);
  assert.equal(ai.aiIsUrl('Obsidian https://obsidian.md'), false);
  assert.equal(ai.aiIsUrl('ftp://x'), false);
});

test('Context sent with an instruction', () => {
  const doc = '---\nsecret: 1\n---\n# A\nintro\n## B\nbefore\nDO IT\nafter\n## C\nother';
  const at = doc.indexOf('DO IT');
  const small = ai.aiContext(doc, at, 1000);
  assert.ok(!small.includes('secret'));
  assert.ok(small.includes(HERE + 'DO IT'));
  // Over the limit: only the section with the instruction.
  const big = doc.replace('other', 'x'.repeat(500)).replace('intro', 'y'.repeat(500));
  const sec = ai.aiContext(big, big.indexOf('DO IT'), 200);
  assert.equal(sec, '## B\nbefore\n' + HERE + 'DO IT\nafter');
  // Section still too long: half of the limit on each side of the instruction.
  const long = '# H\n' + 'a'.repeat(1000) + 'DO IT' + 'b'.repeat(1000);
  const cut = ai.aiContext(long, long.indexOf('DO IT'), 100);
  assert.ok(cut.length <= 100 + HERE.length);
  assert.ok(cut.includes(HERE + 'DO IT'));
});

test('Version comparison', () => {
  assert.equal(ai.aiVersionLess('2.1.334', '2.1.335'), true);
  assert.equal(ai.aiVersionLess('2.1.335', '2.1.335'), false);
  assert.equal(ai.aiVersionLess('2.2.0', '2.1.335'), false);
  assert.equal(ai.aiVersionLess('1.99.999', '2.1.335'), true);
});

test('Flags passed to claude', () => {
  const args = ai.aiArgs({ schema: { a: 1 }, tools: 'none', model: 'haiku', system: 'SYS' });
  assert.deepEqual(args, ['-p', '--output-format', 'json', '--json-schema', '{"a":1}', '--tools', '', '--disallowedTools', 'mcp__*', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--max-turns', '3', '--model', 'haiku', '--system-prompt', 'SYS']);
  const web = ai.aiArgs({ schema: {}, tools: 'websearch', system: 'S' });
  assert.deepEqual(web.slice(5, 9), ['--tools', 'WebSearch', '--allowedTools', 'WebSearch']);
  assert.ok(!web.includes('--model'));
  assert.ok(!web.includes('WebFetch'));
  assert.ok(!args.includes('--bare') && !args.includes('--append-system-prompt'));
});

test('Every notice and setting is translated into all 14 interface languages', () => {
  const langs = ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'vi', 'zh-CN', 'zh-TW'];
  assert.deepEqual(Object.keys(ai.aiText).sort(), [...langs].sort());
  const keys = Object.keys(ai.aiText.en);
  const holes = v => (v.match(/\{\w+\}/g) || []).sort().join();
  for (const lang of langs) {
    const t = ai.aiText[lang];
    assert.deepEqual(Object.keys(t).sort(), [...keys].sort(), lang + ': keys');
    for (const k of keys) {
      assert.ok(typeof t[k] === 'string' && t[k].trim(), lang + '.' + k + ' is empty');
      assert.equal(holes(t[k]), holes(ai.aiText.en[k]), lang + '.' + k + ': placeholders');
      if (lang !== 'en' && !['failed', 'menu', 'settings', 'perAction', 'auto'].includes(k) && t[k].length > 25) assert.notEqual(t[k], ai.aiText.en[k], lang + '.' + k + ' is still English');
    }
  }
  assert.equal(ai.aiT({ lang: 'ja' }, 'run'), '選択した指示を実行');
  assert.equal(ai.aiT({ lang: 'de' }, 'busy'), 'Für diesen Text läuft bereits eine KI-Aktion.');
  assert.equal(ai.aiT({ lang: 'ja' }, 'cancelledAll', { n: 2 }), 'AIアクションを中断しました：2件');
  assert.equal(ai.aiT({ lang: 'xx' }, 'copy'), 'Copy result');
});

test('Command IDs are fixed', () => {
  assert.deepEqual(ai.aiVisible().map(a => a.id), ['ai-run-instruction', 'ai-run-instruction-replace', 'ai-prompt', 'ai-translate', 'ai-proofread', 'ai-summarize', 'ai-define', 'ai-diagram', 'ai-code', 'ai-map', 'ai-video', 'ai-link-card']);
});

// ---------- Editor range tracking (real CodeMirror) ----------
test('Range mapping: edits before, inside and after; deleting the range', { skip: !cmPath && 'CODEMIRROR_PATH not set' }, () => {
  const { EditorState } = require(path.join(cmPath, '@codemirror/state'));
  const p = { ai: { views: new Set() }, lang: 'en' };
  const ext = ai.aiEditorExtension(p);
  let state = EditorState.create({ doc: 'hello TARGET world', extensions: ext });
  const A = p.ai;
  state = state.update({ effects: A.add.of({ id: 'j', from: 6, to: 12 }), annotations: A.quiet() }).state;
  const r = () => state.field(A.field)[0];
  const text = () => state.sliceDoc(r().from, r().to);
  state = state.update({ changes: { from: 0, insert: 'XX ' } }).state;          // before
  assert.equal(text(), 'TARGET');
  state = state.update({ changes: { from: r().from, insert: '>' } }).state;     // at the start: outside
  assert.equal(text(), 'TARGET');
  state = state.update({ changes: { from: r().to, insert: '<' } }).state;       // at the end: outside
  assert.equal(text(), 'TARGET');
  state = state.update({ changes: { from: r().to + 3, insert: '!!' } }).state;  // after
  assert.equal(text(), 'TARGET');
  state = state.update({ changes: { from: r().from + 2, to: r().from + 3, insert: 'R' } }).state; // inside
  assert.equal(text(), 'TARGET'.slice(0, 2) + 'R' + 'GET');                    // conflict: text differs
  state = state.update({ changes: { from: r().from - 1, to: r().to + 1 } }).state;               // deleted
  assert.equal(r().from, r().to);
  state = state.update({ effects: A.remove.of('j') }).state;
  assert.equal(state.field(A.field).length, 0);
});

// ---------- Integration with a fake claude ----------
function plugin(dir) {
  return { s: { claude: FAKE, claudeAuth: 'auto', ai: {} }, app: {}, lang: 'en', ai: { dir, procs: new Set(), jobs: new Map() } };
}
const TEXT = { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] };
function tmp() { return fs.mkdtempSync(path.join(os.tmpdir(), 'note-cli-ai-test-')); }
test.after(() => { for (const n of fs.readdirSync(os.tmpdir())) if (n.startsWith('note-cli-ai-test-')) fs.rmSync(path.join(os.tmpdir(), n), { recursive: true, force: true }); });
function alive(pid) { try { process.kill(pid, 0); return true; } catch { return false; } }

test('Flags, standard input (closed), empty working folder outside the vault', async () => {
  const dir = tmp(), log = path.join(dir, '..', path.basename(dir) + '.log');
  process.env.FAKE_CLAUDE_MODE = 'ok'; process.env.FAKE_CLAUDE_LOG = log; process.env.FAKE_CLAUDE_OUTPUT = '{"text":"result"}';
  const p = plugin(path.join(dir, 'work'));
  const out = await ai.aiCallCli(p, { system: 'SYS', stdin: '<material>\nhello\n</material>', schema: TEXT, tools: 'none', model: 'haiku' }, new AbortController().signal);
  assert.deepEqual(out, { text: 'result' });
  const seen = JSON.parse(fs.readFileSync(log, 'utf8'));
  assert.equal(seen.stdin, '<material>\nhello\n</material>');  // reaching 'end' proves stdin was closed
  assert.equal(fs.realpathSync(seen.cwd), fs.realpathSync(path.join(dir, 'work')));
  assert.deepEqual(fs.readdirSync(seen.cwd), []);
  assert.ok(seen.args.includes('--strict-mcp-config') && seen.args[seen.args.indexOf('--system-prompt') + 1] === 'SYS');
  assert.equal(p.ai.procs.size, 0);
  fs.rmSync(log, { force: true });
});

test('CLI failures are reported, never written', async () => {
  const p = plugin(tmp()); const sig = new AbortController().signal; delete process.env.FAKE_CLAUDE_LOG;
  process.env.FAKE_CLAUDE_MODE = 'auth';
  await assert.rejects(ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, sig), e => e.kind === 'cliError' && /Authentication/.test(e.detail));
  process.env.FAKE_CLAUDE_MODE = 'garbage';
  await assert.rejects(ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, sig), e => e.kind === 'badJson' && /panic/.test(e.detail));
  process.env.FAKE_CLAUDE_MODE = 'nostructured';
  await assert.rejects(ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, sig), e => e.kind === 'noStructured');
  process.env.FAKE_CLAUDE_MODE = 'badshape';
  await assert.rejects(ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, sig), e => e.kind === 'noStructured');
  const missing = plugin(tmp()); missing.s.claude = '/nonexistent/claude';
  await assert.rejects(ai.aiCallCli(missing, { system: 's', stdin: 'x', schema: TEXT }, sig), e => e.kind === 'notFound');
});

test('Cancel: SIGINT, then forced stop after 3 seconds', async () => {
  const p = plugin(tmp()), log = path.join(os.tmpdir(), 'note-cli-ai-test-stubborn.log');
  process.env.FAKE_CLAUDE_MODE = 'stubborn'; process.env.FAKE_CLAUDE_LOG = log;
  const ctrl = new AbortController();
  const run = ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, ctrl.signal);
  await new Promise(r => setTimeout(r, 400));
  const pid = JSON.parse(fs.readFileSync(log, 'utf8')).pid;
  ctrl.abort();
  await assert.rejects(run, e => e.kind === 'cancelled');
  await new Promise(r => setTimeout(r, 1000));
  assert.equal(alive(pid), true, 'ignores SIGINT for now');
  await new Promise(r => setTimeout(r, 2600));
  assert.equal(alive(pid), false, 'killed after 3 seconds');
  fs.rmSync(log, { force: true }); delete process.env.FAKE_CLAUDE_LOG;
});

test('Concurrency limit, waiting line, cancelling while waiting, full line', async () => {
  let limit = 2;
  const q = new ai.aiQueue(() => limit);
  const sig = () => new AbortController();
  await q.acquire(sig().signal); await q.acquire(sig().signal);
  const order = [];
  const waiting = [];
  const c3 = sig(); waiting.push(q.acquire(c3.signal).then(() => order.push(3), e => order.push('x3:' + e.kind)));
  const c4 = sig(); waiting.push(q.acquire(c4.signal).then(() => order.push(4)));
  c3.abort();
  await new Promise(r => setImmediate(r));
  assert.deepEqual(order, ['x3:cancelled']);
  q.release();
  await waiting[1];
  assert.deepEqual(order, ['x3:cancelled', 4]);
  const extra = [];
  for (let i = 0; i < 10; i++) extra.push(q.acquire(sig().signal));
  await assert.rejects(q.acquire(sig().signal), e => e.kind === 'queueFull');
  q.clear();
  for (const e of extra) await assert.rejects(e, x => x.kind === 'cancelled');
});

test('Turning the plugin off stops claude and removes the working folder', async () => {
  const base = tmp(), dir = path.join(base, 'work'), log = path.join(base, 'pid.log');
  const p = plugin(dir); p.ai.queue = new ai.aiQueue(() => 2);
  process.env.FAKE_CLAUDE_MODE = 'stubborn'; process.env.FAKE_CLAUDE_LOG = log;
  const ctrl = new AbortController();
  p.ai.jobs.set('j', { ctrl, reason: '' });
  const run = ai.aiCallCli(p, { system: 's', stdin: 'x', schema: TEXT }, ctrl.signal).catch(e => e);
  await new Promise(r => setTimeout(r, 400));
  const pid = JSON.parse(fs.readFileSync(log, 'utf8')).pid;
  ai.aiKill(p);
  assert.equal((await run).kind, 'cancelled');
  await new Promise(r => setTimeout(r, 300));
  assert.equal(alive(pid), false);
  assert.equal(fs.existsSync(dir), false);
  delete process.env.FAKE_CLAUDE_LOG;
});

test('Link card fetch: unreachable, local addresses, slow server', async () => {
  const http = require('http');
  const server = http.createServer((req, res) => {
    if (req.url === '/redirect') { res.writeHead(302, { location: 'http://127.0.0.1:1/' }); return res.end(); }
    if (req.url === '/slow') return setTimeout(() => res.end('late'), 15000);
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end('<title>t</title>');
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const sig = new AbortController().signal;
  // A URL the model returned may not point at this computer.
  await assert.rejects(ai.aiFetch(base + '/', { blockPrivate: true, signal: sig }), e => e.kind === 'blockedUrl');
  // A URL the user wrote may.
  const okRes = await ai.aiFetch(base + '/', { blockPrivate: false, signal: sig });
  assert.equal(okRes.status, 200); assert.equal(okRes.url, base + '/');
  await assert.rejects(ai.aiFetch('http://127.0.0.1:1/', { blockPrivate: false, signal: sig }), e => e.kind === 'unreachable');
  await assert.rejects(ai.aiFetch('file:///etc/passwd', { blockPrivate: false, signal: sig }), e => e.kind === 'badUrl');
  const t0 = Date.now();
  await assert.rejects(ai.aiFetch(base + '/slow', { blockPrivate: false, signal: sig }), e => e.kind === 'unreachable');
  assert.ok(Date.now() - t0 < 12000);
  server.closeAllConnections?.(); server.close();
});

// ---------- Writing the result when the editor is gone ----------
function vaultPlugin(text) {
  const file = { path: 'n.md' };
  const p = { dead: false, lang: 'en', ai: { views: new Set(), field: {}, notices: new Set() },
    app: { vault: { data: text, getAbstractFileByPath: () => file, async process(f, fn) { this.data = fn(this.data); } } } };
  return { p, file };
}
test('Writing into the file: one place, several places, last tracked position', async () => {
  const doc = '---\nterm: cat\n---\ncat\n\ndog\n\ncat\n';
  const job = (extra) => ({ id: 'j', text: 'cat', mode: 'append', from: 0, to: 0, ...extra });
  let { p, file } = vaultPlugin('one\n\ndog\n');
  assert.equal(await ai.aiWrite(p, { ...job({ text: 'dog', mode: 'replace' }), file }, 'DOG'), 'ok');
  assert.equal(p.app.vault.data, 'one\n\nDOG\n');
  ({ p, file } = vaultPlugin('one\n\ndog\n'));
  assert.equal(await ai.aiWrite(p, { ...job({ text: 'dog' }), file }, 'R'), 'ok');
  assert.equal(p.app.vault.data, 'one\n\ndog\n\nR\n');
  // Twice in the body (the copy in the properties does not count): not written.
  ({ p, file } = vaultPlugin(doc));
  assert.equal(await ai.aiWrite(p, { ...job(), file }, 'R'), 'ambiguous');
  assert.equal(p.app.vault.data, doc);
  // Twice, but the last tracked position still holds the text: that copy is used.
  ({ p, file } = vaultPlugin(doc));
  const at = doc.lastIndexOf('cat');
  assert.equal(await ai.aiWrite(p, { ...job({ from: at, to: at + 3, mode: 'replace' }), file }, 'CAT'), 'ok');
  assert.equal(p.app.vault.data, '---\nterm: cat\n---\ncat\n\ndog\n\nCAT\n');
  // A tracked position inside the properties is never used.
  ({ p, file } = vaultPlugin(doc));
  assert.equal(await ai.aiWrite(p, { ...job({ from: 10, to: 13 }), file }, 'R'), 'ambiguous');
  // Not there at all, and a deleted note.
  ({ p, file } = vaultPlugin('nothing'));
  assert.equal(await ai.aiWrite(p, { ...job(), file }, 'R'), 'ambiguous');
  p.app.vault.getAbstractFileByPath = () => null;
  assert.equal(await ai.aiWrite(p, { ...job(), file }, 'R'), 'fileGone');
});

test('An editor that is being closed is not written to', () => {
  const file = {}, field = {};
  const view = { dom: { isConnected: true }, state: { field: f => (f === field ? [] : { file }) } };
  const p = { ai: { views: new Set([view]), field } };
  const job = { view, file, info: { getMode: () => 'source' } };
  assert.equal(ai.aiLive(p, job), view);
  view.dom.isConnected = false;                     // pane closed, editor not destroyed yet
  assert.equal(ai.aiLive(p, job), null);
  view.dom.isConnected = true;
  assert.equal(ai.aiLive(p, { ...job, info: { getMode: () => 'preview' } }), null);
  assert.equal(ai.aiLive(p, { ...job, file: {} }), null);  // the pane shows another note now
  p.ai.views.clear();
  assert.equal(ai.aiLive(p, job), null);
});

test('Quick target check for the command palette agrees with the full one', () => {
  const editor = (doc, anchor, head) => {
    const lines = doc.split('\n'), off = p => lines.slice(0, p.line).join('\n').length + (p.line ? 1 : 0) + p.ch;
    return { listSelections: () => [{ anchor, head }], getLine: i => lines[i], getValue: () => doc, posToOffset: off };
  };
  const at = (l, c) => ({ line: l, ch: c });
  assert.equal(ai.aiHasTarget(editor('abc\n\nx', at(0, 1), at(0, 1))), true);
  assert.equal(ai.aiHasTarget(editor('abc\n\nx', at(1, 0), at(1, 0))), false);
  assert.equal(ai.aiHasTarget(editor('---\na: 1\n---\nbody', at(1, 1), at(1, 1))), false);
  assert.equal(ai.aiHasTarget(editor('---\na: 1\n---\nbody', at(3, 1), at(3, 1))), true);
  assert.equal(ai.aiHasTarget(editor('abc\n  \nx', at(1, 0), at(1, 2))), false);
  assert.equal(ai.aiHasTarget(editor('abc\n\nx', at(0, 0), at(0, 2))), true);
});
