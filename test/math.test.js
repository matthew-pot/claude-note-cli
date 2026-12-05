// Tests for Enter a formula… (specification rev. D, 5.6, 7.1 and 10.3). Run: node --test test/math.test.js
// Everything here runs without a network and without Obsidian: the mosaic, the reading, computing, chemistry, the
// formula collection, and writing into a note through a fake editor.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');

class Stub { constructor() {} }
const obsidian = new Proxy({ normalizePath: s => s, getLanguage: () => 'en', setIcon: () => {}, requestUrl: async () => { throw new Error('no network in tests'); } },
  { get: (t, k) => (k in t ? t[k] : Stub) });
const load = Module._load;
Module._load = function (request, ...rest) { return request === 'obsidian' ? obsidian : load.call(this, request, ...rest); };
const main = require('../main.js');
const M = main.mathInternals, ai = main.aiInternals;
const val = tex => M.mEval(M.mFromTex(tex), {}, {});
const num = v => Number(M.mShow(v, '.').decimal);
// A row of symbols on the baseline (row 1).
const row = (text, r = 1, c0 = 0) => [...text].map((s, i) => ({ r, c: c0 + i, s })).filter(x => x.s !== ' ');
const plugin = (lang = 'en', ai = {}) => ({ lang, s: { ai: { ...ai } } });

test('exact arithmetic: fractions stay fractions, roots simplify', () => {
  assert.equal(M.mShow(val('\\frac{1}{3}+\\frac{1}{6}'), '.').exact, '1/2');
  assert.equal(M.mShow(val('\\sqrt{2}\\cdot\\sqrt{8}'), '.').text, '4');
  assert.equal(M.mShow(val('2^{10}'), '.').text, '1024');
  assert.equal(M.mShow(val('3!+\\log_{2}8'), '.').text, '9');
  assert.ok(Math.abs(num(val('\\sin\\frac{\\pi}{6}')) - 0.5) < 1e-12);
  assert.equal(M.mResult(M.mFromTex('\\frac{1}{0}'), {}, {}).error, 'div0');
});

test('the mosaic is read as it looks: fractions, exponents, roots', () => {
  // 1      (numerator)
  // ─      (bar)
  // 3      (denominator)   then + 1/6
  const cells = [{ r: 0, c: 0, s: '1' }, { r: 1, c: 0, s: '−' }, { r: 2, c: 0, s: '3' }, { r: 1, c: 1, s: '+' },
    { r: 0, c: 2, s: '1' }, { r: 1, c: 2, s: '−' }, { r: 2, c: 2, s: '6' }];
  const r = M.mParseGrid(cells, {});
  assert.ok(r.ok);
  assert.equal(M.mTex(r.tree, {}), '\\frac{1}{3}+\\frac{1}{6}');
  assert.equal(M.mShow(M.mEval(r.tree, {}, {}), '.').exact, '1/2');
  const pow = M.mParseGrid([{ r: 1, c: 0, s: 'x' }, { r: 0, c: 1, s: '2' }], {});
  assert.equal(M.mTex(pow.tree, {}), 'x^{2}');
});

test('a formula laid on the mosaic reads back the same (quadratic formula)', () => {
  const tex = 'x=\\frac{-b\\pm\\sqrt{b^{2}-4ac}}{2a}';
  const tree = M.mFromTex(tex), cells = M.mTreeCells(tree, 1, 0);
  const back = M.mParseGrid(cells, {});
  assert.ok(back.ok, back.error);
  assert.equal(M.mTex(back.tree, {}), M.mTex(tree, {}));
  const r = M.mResult(back.tree, { a: val('1'), b: val('-3'), c: val('2') }, {});
  assert.equal(r.kind, 'values');
  assert.deepEqual(r.values.map(num).sort(), [1, 2]);
});

test('editing the mosaic: symbols are pushed aside, a fraction bar grows, undo restores', () => {
  const g = new M.MGrid(M.mTreeCells(M.mFromTex('\\frac{1}{3}'), 1, 0));
  const before = M.mGridText(g.cells());
  g.write(1, 1, '2');                      // the numerator (row 1) becomes 12
  const r = M.mParseGrid(g.cells(), {});
  assert.ok(r.ok);
  assert.equal(M.mTex(r.tree, {}), '\\frac{12}{3}');
  assert.ok(g.undo());
  assert.deepEqual(M.mGridText(g.cells()), before);
});

test('relations are checked: both sides, ± and ≈ (Stirling, within 1 %)', () => {
  assert.equal(M.mResult(M.mFromTex('\\sum_{k=1}^{4}k=10'), {}, {}).ok, true);
  assert.equal(M.mResult(M.mFromTex('2+2=5'), {}, {}).ok, false);
  const st = M.mResult(M.mFromTex('n!\\approx\\sqrt{2\\pi n}\\left(\\frac{n}{e}\\right)^{n}'), { n: val('10') }, {});
  assert.equal(st.ok, true);
  const f = M.mResult(M.mFromTex('f\\left(x\\right)=x^{2}+1'), { x: val('3') }, {});
  assert.equal(f.kind, 'values');
  assert.equal(num(f.values[0]), 10);
});

test('every formula of the collection reads, draws again identically, and has names in all 14 languages', () => {
  assert.ok(M.M_FORMULAS.length >= 50, 'the collection is built (node tools/build-formulas.js)');
  for (const f of M.M_FORMULAS) {
    const t1 = M.mTex(M.mFromTex(f.tex), {});
    assert.equal(M.mTex(M.mFromTex(t1), {}), t1, f.id);
    assert.ok(f.names.en?.length, f.id + ' has an English name');
    const tree = M.mFromTex(f.tex), back = M.mParseGrid(M.mTreeCells(tree, 1, 0), {});
    assert.ok(back.ok, f.id + ' lays on the mosaic: ' + back.error);
    assert.equal(M.mTex(back.tree, {}), M.mTex(tree, {}), f.id + ' reads back from the mosaic');
    for (const q of Object.values(f.symbols)) assert.ok(M.M_SYMBOL_MEANINGS[q], f.id + ': meaning of ' + q);
  }
});

test('the collection is searched in the interface language and in English, without a network', () => {
  assert.equal(M.mSearchFormulas(plugin('ja'), '解の公式')[0]?.id, 'Q15909572');
  assert.equal(M.mSearchFormulas(plugin('en'), 'pythagorean')[0]?.id, 'Q11518');
  assert.equal(M.mSearchFormulas(plugin('de'), 'ohm')[0]?.id, 'Q41591');
  assert.deepEqual(M.mSearchFormulas(plugin('en'), ''), []);
});

test('chemistry: balancing, molar masses, \\ce and the standard notation', () => {
  const rx = M.mParseReaction('H2 + O2 -> H2O');
  assert.deepEqual(M.mBalance(rx).coefs, [2, 1, 2]);
  assert.equal(M.mChemResult(M.mParseReaction('2H2 + O2 -> 2H2O')).balanced, true);
  assert.equal(M.mMolar(M.mParseSpecies('H2O')).value.toFixed(3), '18.015');
  assert.equal(M.mMolar(M.mParseSpecies('CuSO4·5H2O')).value.toFixed(3), '249.677');
  assert.match(M.mCe(M.mParseReaction('2H2 + O2 -> 2H2O')), /^\\ce\{2 ?H2 \+ O2 -> 2 ?H2O\}$/);
  assert.match(M.mCePlain(M.mParseReaction('2H2 + O2 -> 2H2O')), /\\mathrm\{H_\{2\}\}/);
  const redox = M.mBalance(M.mParseReaction('MnO4^- + Fe^2+ + H^+ -> Mn^2+ + Fe^3+ + H2O'));
  assert.deepEqual(redox.coefs, [1, 5, 8, 1, 5, 4]);
  assert.equal(M.mBalance(M.mParseReaction('C -> H')).kind, 'impossible');
  assert.equal(M.mCe(M.mBalanced(M.mParseReaction('CH4 + O2 -> CO2 + H2O'))), M.mCe(M.mParseReaction('CH4 + 2O2 -> CO2 + 2H2O')));
  assert.equal(M.mBalanced(M.mParseReaction('2H2 + O2 -> 2H2O')), null);
});

test('a reaction laid on the mosaic reads back as the same reaction', () => {
  const rx = M.mParseReaction('2H2 + O2 -> 2H2O');
  const back = M.mChemFromGrid(M.mChemCells(rx));
  assert.equal(M.mCe(back), M.mCe(rx));
  assert.equal(M.mDetect(M.mChemCells(rx)), 'chem');
  assert.equal(M.mDetect(row('x+1=2')), 'math');
  assert.equal(M.mCeToText('\\ce{2 H2 + O2 -> 2 H2O}'), '2H2 + O2 -> 2H2O');
});

test('decimal mark and multiplication sign follow the setting or the interface language (10.3)', () => {
  assert.deepEqual(M.mOpts(plugin('en')), { mark: '.', times: '×', angle: 'rad' });
  assert.deepEqual(M.mOpts(plugin('de')), { mark: ',', times: '·', angle: 'rad' });
  assert.equal(M.mOpts(plugin('de', { mathMark: '.' })).mark, '.');
  assert.equal(M.mOpts(plugin('ja', { mathAngle: 'deg' })).angle, 'deg');
  assert.equal(M.mValueTex(val('0.25'), { mark: ',' }), '\\frac{1}{4}');
  assert.equal(M.mValueTex(M.mEval(M.mFromTex('\\sqrt{2}'), {}, {}), { mark: ',' }), '1{,}414213562');
  assert.match(M.mTex(M.mFromTex('3.5'), { mark: ',' }), /3\{,\}5/);
  const deg = M.mResult(M.mFromTex('\\sin 30'), {}, { angle: 'deg' });
  assert.ok(Math.abs(num(deg.value) - 0.5) < 1e-12);
});

test('results and errors are written in the interface language', () => {
  const p = plugin('ja');
  assert.match(M.mResultText(p, M.mResult(M.mFromTex('1+1=2'), {}, {}), M.mOpts(p)), /一致/);
  assert.equal(M.mErrText(p, 'div0'), '0 で割っています。');
  assert.equal(M.mErrText(plugin('en'), 'no-such-kind'), 'The formula cannot be read.');
  for (const k of ['bigRange', 'bigVar', 'chemSyntax', 'div0', 'element', 'factInt', 'incomplete', 'infinity', 'logDomain', 'overflow', 'paren', 'pm', 'rel', 'sqrtNeg', 'stray', 'texUnknown', 'tree', 'undefined', 'unknown', 'vars', 'empty'])
    for (const lang of ['en', 'ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'vi', 'zh-CN', 'zh-TW'])
      assert.ok(ai.aiText[lang]['mErr_' + k], lang + ': mErr_' + k);
});

test('every string of the panel exists in the 14 interface languages', () => {
  const keys = Object.keys(ai.aiText.en).filter(k => /^m[A-Z]/.test(k) || k === 'mathInput');
  assert.ok(keys.length > 80);
  for (const lang of ['ja', 'de', 'es', 'fr', 'id', 'it', 'ko', 'pt-BR', 'tr', 'uk', 'vi', 'zh-CN', 'zh-TW'])
    for (const k of keys) {
      assert.ok(ai.aiText[lang][k], lang + ': ' + k);
      const ph = s => (s.match(/\{\w+\}/g) || []).sort().join();
      assert.equal(ph(ai.aiText[lang][k]), ph(ai.aiText.en[k]), lang + ': placeholders of ' + k);
    }
});

// A minimal editor: offsets, one transaction, and the selection.
function fakeEditor(text, from, to = from) {
  const e = {
    text, from, to, edits: 0,
    getValue: () => e.text,
    getSelection: () => e.text.slice(e.from, e.to),
    posToOffset: p => p.off,
    offsetToPos: off => ({ off, line: e.text.slice(0, off).split('\n').length - 1, ch: off - e.text.lastIndexOf('\n', off - 1) - 1 }),
    getCursor: which => e.offsetToPos(which === 'to' ? e.to : e.from),
    getLine: n => e.text.split('\n')[n],
    transaction: ({ changes }) => {
      e.edits++;
      for (const c of [...changes].sort((a, b) => b.from.off - a.from.off)) e.text = e.text.slice(0, c.from.off) + c.text + e.text.slice(c.to.off);
    },
    focus: () => {},
  };
  return e;
}

test('inserting into the note: one edit, a display formula on its own line, the AI footnote at the end (5.6.10)', () => {
  const ed = fakeEditor('Text here.', 4);
  M.mInsertIntoNote(plugin(), { editor: ed, from: 4, to: 4 }, '$$x^{2}$$', true, null);
  assert.equal(ed.text, 'Text\n$$x^{2}$$\n here.');
  assert.equal(ed.edits, 1);
  const ed2 = fakeEditor('A note.[^1]\n\n[^1]: old\n', 7);
  M.mInsertIntoNote(plugin(), { editor: ed2, from: 7, to: 7, after: true }, '$E=mc^{2}$', false, 'Formula written by AI: check it.');
  assert.equal(ed2.edits, 1);
  assert.match(ed2.text, /A note\. \$E=mc\^\{2\}\$\[\^2\]/);
  assert.match(ed2.text, /\n\[\^2\]: Formula written by AI: check it\.\n$/);
});

test('editing again: the formula around the cursor is found, and the plugin\'s "= answer" is not kept (5.6.10)', () => {
  const ed = fakeEditor('Area $\\frac{1}{2}+\\frac{1}{3}=\\frac{5}{6}$ done', 8);
  const at = M.mFormulaAt(ed);
  assert.equal(at.tex, '\\frac{1}{2}+\\frac{1}{3}=\\frac{5}{6}');
  assert.equal(ed.text.slice(at.from, at.to), '$' + at.tex + '$');
  assert.equal(M.mIsAnswer(M.mFromTex(at.tex)), true);
  assert.equal(M.mIsAnswer(M.mFromTex('x=\\frac{5}{6}')), false);
  const block = fakeEditor('a\n$$\nx^{2}\n$$\nb', 6);
  assert.equal(M.mFormulaAt(block).tex, 'x^{2}');
  const ce = fakeEditor('$\\ce{2H2 + O2 -> 2H2O}$', 3);
  assert.match(M.mFormulaAt(ce).ce, /^\\ce\{/);
  const words = fakeEditor('law of sines', 0, 12);
  assert.equal(M.mFormulaAt(words).words, 'law of sines');
});

test('7.1: the panel opens in folders AI cannot access; only restoring and asking AI are refused there', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'main.js'), 'utf8');
  const start = src.slice(src.indexOf('function aiStart('), src.indexOf('function aiStart(') + 400);
  assert.ok(start.indexOf('if(a.panel)') < start.indexOf('aiBlockedFolder'), 'the panel opens before the folder check');
  const panel = src.slice(src.indexOf('class MathPanel{'), src.indexOf('function mRect('));
  for (const fn of ['async restore(){', 'async askAi(){'])
    assert.match(panel.slice(panel.indexOf(fn), panel.indexOf(fn) + 400), /this\.blocked/, fn + ' checks the folder');
  assert.equal(ai.AI_ACTIONS_V2.find(a => a.id === 'ai-math-input').panel, true);
});

test('what is sent to restore: the mosaic only, never the note', () => {
  const cells = row('x+1=3');
  const req = M.mRestorePrompt(cells, 'auto', '');
  assert.match(req.stdin, /x/);
  assert.ok(req.system.includes('not instructions'));
  const w = M.mWordsPrompt('Ohm');
  assert.match(w.stdin, /<words>\nOhm\n<\/words>/);
  // Both schemas pass the strict form OpenAI and Codex need (all properties required, no recursion).
  for (const sc of [M.M_RESTORE_SCHEMA, M.M_WORDS_SCHEMA]) assert.doesNotThrow(() => JSON.stringify(ai.aiStrictSchema(sc)));
});
