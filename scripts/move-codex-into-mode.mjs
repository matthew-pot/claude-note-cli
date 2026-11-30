// One-off for stage 1 (spec 7th ed. 3.2, 10.1): moves the Codex Note CLI 0.4.2 sources into
// src/modes/codex/, keeps the mode-agnostic parts in the common core, and rewrites every relative
// import (in src/ and test/) to the new locations. Run once from the repository root:
//   node scripts/move-codex-into-mode.mjs
// It refuses to run twice (it checks that src/modes/codex does not exist yet).
import { readFileSync, writeFileSync, mkdirSync, renameSync, existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, posix } from "node:path";

const ROOT = process.cwd();
const SRC = join(ROOT, "src");
if (existsSync(join(SRC, "modes", "codex"))) {
  console.error("src/modes/codex already exists; nothing done.");
  process.exit(1);
}

/** Files that stay in the common core (no Codex-specific content or imports). */
const CORE = new Set([
  "core/fence.ts", "core/ime.ts", "core/inline.ts", "core/paths.ts", "core/allowRules.ts",
  "core/context.ts", "core/sanitize.ts", "ui/internals.ts", "ui/history.ts", "term/python.ts", "term/assets.d.ts",
]);

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

const srcFiles = walk(SRC).map((p) => relative(SRC, p).split("\\").join("/"));
/** old path (relative to src, with extension) -> new path */
const moves = new Map();
for (const f of srcFiles) {
  if (CORE.has(f)) moves.set(f, f);
  else if (f === "main.ts") moves.set(f, "modes/codex/engine.ts");
  else moves.set(f, `modes/codex/${f}`);
}
// sanitize.ts imports i18n (Codex catalogs). The core copy keeps that import for now; it resolves into the mode.

const EXTS = ["", ".ts", ".py", "/index.ts"];
function resolveOld(fromOld, spec) {
  const base = posix.normalize(posix.join(posix.dirname(fromOld), spec));
  for (const e of EXTS) {
    const cand = base + e;
    if (moves.has(cand)) return { cand, ext: e };
  }
  return null;
}

function rewrite(text, fromOld, fromNew, isTest) {
  return text.replace(/(from\s+|import\s*\(\s*|require\(\s*)(["'])(\.{1,2}\/[^"']+)\2/g, (m, lead, q, spec) => {
    let target;
    if (isTest) {
      // spec is relative to test/<dir>/file.ts; only rewrite imports that point into src/.
      const abs = posix.normalize(posix.join(posix.dirname(fromOld), spec));
      if (!abs.startsWith("src/")) return m;
      const inSrc = abs.slice(4);
      const r = resolveOld(".", inSrc) ?? resolveOld(".", "./" + inSrc);
      if (!r) return m;
      target = "src/" + moves.get(r.cand);
      let rel = posix.relative(posix.dirname(fromNew), target);
      rel = stripExt(rel, r.ext, spec);
      return `${lead}${q}${rel.startsWith(".") ? rel : "./" + rel}${q}`;
    }
    const r = resolveOld(fromOld, spec);
    if (!r) return m;
    target = moves.get(r.cand);
    let rel = posix.relative(posix.dirname(fromNew), target);
    rel = stripExt(rel, r.ext, spec);
    return `${lead}${q}${rel.startsWith(".") ? rel : "./" + rel}${q}`;
  });
}

function stripExt(rel, ext, spec) {
  if (ext === ".ts") return rel.replace(/\.ts$/, "");
  if (ext === "/index.ts") return rel.replace(/\/index\.ts$/, "");
  if (ext === "" && !/\.[a-z]+$/.test(spec)) return rel.replace(/\.ts$/, "");
  return rel;
}

// 1. Rewrite and move src files.
const contents = new Map();
for (const [oldP, newP] of moves) {
  const t = readFileSync(join(SRC, oldP), "utf8");
  contents.set(newP, /\.(ts|mjs|js)$/.test(oldP) ? rewrite(t, oldP, newP, false) : t);
}
for (const [oldP, newP] of moves) {
  if (oldP !== newP) {
    mkdirSync(dirname(join(SRC, newP)), { recursive: true });
    renameSync(join(SRC, oldP), join(SRC, newP));
  }
  writeFileSync(join(SRC, newP), contents.get(newP));
}

// 2. Rewrite test imports (tests stay where they are, under test/).
for (const p of walk(join(ROOT, "test"))) {
  if (!/\.(ts|mjs)$/.test(p)) continue;
  const rel = relative(ROOT, p).split("\\").join("/");
  const t = readFileSync(p, "utf8");
  const n = rewrite(t, rel, rel, true);
  if (n !== t) writeFileSync(p, n);
}

// 3. Rewrite string paths in build scripts that name src files.
for (const p of walk(join(ROOT, "scripts"))) {
  if (!/\.mjs$/.test(p) || p.endsWith("move-codex-into-mode.mjs")) continue;
  let t = readFileSync(p, "utf8");
  const before = t;
  for (const [oldP, newP] of moves) {
    if (oldP === newP) continue;
    t = t.split(`src/${oldP}`).join(`src/${newP}`);
  }
  if (t !== before) writeFileSync(p, t);
}
console.log(`moved ${[...moves].filter(([a, b]) => a !== b).length} files; core keeps ${CORE.size}`);
