// Builds the Claude Code mode's engine (src/modes/claude/engine062.cjs) from the published
// Claude Note CLI 0.6.2 main.js (spec 7th ed. 10.1 stage 2, as carried out in 0.7.0-dev).
//
//   node scripts/extract-claude-0.6.2.mjs [path/to/0.6.2/main.js]
//
// The default input is vendor/claude-note-cli-0.6.2/main.js. The input must have the SHA-256 below;
// the script refuses any other file, so the engine is always the published 0.6.2 code.
//
// Only these changes are made, and each is checked to happen exactly once:
//   1. The two bundled copies of xterm.js and its fit add-on are removed. The engine requires the
//      packages instead, so main.js carries one xterm.js for both modes (the same 6.0.0 / 0.11.0).
//   2. The plugin class extends the host's EngineBase instead of Obsidian's Plugin, so the Claude
//      Code mode runs inside the one plugin (src/host/engine.ts) and stores its settings under
//      data.json's "claude" key.
//   3. The license banner is replaced by a "generated" header.
//   4. In the approval card, the deny-reason field moves from above the buttons to below them, so
//      the buttons sit right under the request, where the Codex mode has them (the field stays).
//   5. Fixes listed under 5 below: the editor extensions and window keys answer only in this mode's
//      notes, edits are noted for the editor's own note, one output block per callout, the run limit,
//      and the settings tab's plugin.
// Everything else (about 18,000 lines) is byte-for-byte the 0.6.2 code.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname } from "node:path";

const INPUT = process.argv[2] ?? "vendor/claude-note-cli-0.6.2/main.js";
const OUTPUT = "src/modes/claude/engine062.cjs";
const SHA256 = "7185800aae5218772cd523ffa0f0adf74cbd946b29ccf5c2f8892822641ffbc7";

const raw = readFileSync(INPUT);
const sha = createHash("sha256").update(raw).digest("hex");
if (sha !== SHA256) {
  console.error(`${INPUT}: SHA-256 is ${sha}, expected ${SHA256} (Claude Note CLI 0.6.2 main.js)`);
  process.exit(1);
}
let text = raw.toString("utf8");

function once(label, from, to) {
  const n = text.split(from).length - 1;
  if (n !== 1) throw new Error(`${label}: expected exactly one match, found ${n}`);
  text = text.replace(from, to);
}

// 1. Remove the bundled xterm.js and addon-fit (both are CommonJS wrappers, adjacent in the bundle).
const START = "// node_modules/@xterm/xterm/lib/xterm.js\n";
const END = "// src/ui/terminalView.js\n";
const a = text.indexOf(START);
const b = text.indexOf(END);
if (a < 0 || b < 0 || b < a) throw new Error("xterm.js section not found");
const removed = text.slice(a, b);
if (!removed.includes("var require_xterm = __commonJS(") || !removed.includes("var require_addon_fit = __commonJS(")) {
  throw new Error("the section between xterm.js and terminalView.js is not what was expected");
}
if ((removed.match(/^\/\/ src\//gm) ?? []).length !== 0) throw new Error("the removed section contains plugin sources");
text = text.slice(0, a) + "// xterm.js 6.0.0 and @xterm/addon-fit 0.11.0: required from the packages (see the header).\n\n" + text.slice(b);
once("xterm require", "import_xterm = __toESM(require_xterm(), 1);", 'import_xterm = __toESM(require("@xterm/xterm"), 1);');
once("addon-fit require", "import_addon_fit = __toESM(require_addon_fit(), 1);", 'import_addon_fit = __toESM(require("@xterm/addon-fit"), 1);');

// 2. The plugin class extends the host's EngineBase.
once("plugin base class", "var NoteCliPlugin = class extends import_obsidian9.Plugin {", 'var NoteCliPlugin = class extends require("../../host/engine").EngineBase {');

// 4. Approval card: the buttons first, then the optional deny reason (as in the Codex mode's card).
once("card: reason field above the footer", "    root.append(msg);\n    const footer = el(\"div\", \"ncli-card-footer\");", "    const footer = el(\"div\", \"ncli-card-footer\");");
once("card: footer then reason field", "    footer.append(left, buttons);\n    root.append(footer);\n", "    footer.append(left, buttons);\n    root.append(footer, msg);\n");

// 5. Fixes for running beside the Codex mode and for the 0.8 review (each is one exact replacement).
//    a. The editor extensions and window keys answer only in notes of this mode (EngineBase#ownsView):
//       they are registered for every editor, so without this both modes reacted in every note.
once("run key: owns", "function runKeyExtension(h4) {\n  return import_state.Prec.highest(\n    import_view.EditorView.domEventHandlers({\n      keydown(event, view) {\n        return handleRunKey(\"editor\", event, view, h4);", "function runKeyExtension(h4, owns = () => true) {\n  return import_state.Prec.highest(\n    import_view.EditorView.domEventHandlers({\n      keydown(event, view) {\n        return owns(view) && handleRunKey(\"editor\", event, view, h4);");
once("trigger enter: owns", "function triggerEnterExtension(suggest, getTrigger, launch) {\n  return import_state.Prec.highest(\n    import_view3.EditorView.domEventHandlers({\n      keydown: (event, view) => handleTriggerEnter(event, view, suggest, getTrigger, launch)", "function triggerEnterExtension(suggest, getTrigger, launch, owns = () => true) {\n  return import_state.Prec.highest(\n    import_view3.EditorView.domEventHandlers({\n      keydown: (event, view) => owns(view) && handleTriggerEnter(event, view, suggest, getTrigger, launch)");
once("launchFromView: owns", "    const launchFromView = (view, rest) => {\n      const mv", "    const owns = (view) => this.ownsView(view);\n    const launchFromView = (view, rest) => {\n      if (!owns(view)) return;\n      const mv");
once("window keys: owns", "        const view = this.focusedCmView();\n        if (!view) return;\n        if (handleRunKey(\"window\"", "        const view = this.focusedCmView();\n        if (!view || !owns(view)) return;\n        if (handleRunKey(\"window\"");
once("run key extension: owns", "this.registerEditorExtension(runKeyExtension(keys));", "this.registerEditorExtension(runKeyExtension(keys, owns));");
once("trigger enter extension: owns", "this.registerEditorExtension(triggerEnterExtension(triggerSuggest, () => this.conf.trigger, launchFromView));", "this.registerEditorExtension(triggerEnterExtension(triggerSuggest, () => this.conf.trigger, launchFromView, owns));");
once("compose refresh: owns", "        (view) => {\n          const mv = this.app.workspace.getActiveViewOfType(import_obsidian9.MarkdownView);\n          const cm = mv?.editor?.cm;\n          if (!mv || cm !== view) return;", "        (view) => {\n          if (!owns(view)) return;\n          const mv = this.app.workspace.getActiveViewOfType(import_obsidian9.MarkdownView);\n          const cm = mv?.editor?.cm;\n          if (!mv || cm !== view) return;");
//    b. A user's edit is noted for the editor's own note (a split or a pop-out window too), as in the Codex mode.
once("user edits: own note", "        if (!u2.docChanged) return;\n        const userish = u2.transactions.some((tr4) => [\"input\", \"delete\", \"move\", \"undo\", \"redo\"].some((e2) => tr4.isUserEvent(e2)));\n        if (!userish) return;\n        const view = this.app.workspace.getActiveViewOfType(import_obsidian9.MarkdownView);\n        const cm = view?.editor?.cm;\n        if (view?.file && cm === u2.view) this.controller.noteUserEdit(view.file.path, u2.state.doc.toString());", "        if (!u2.docChanged || !owns(u2.view)) return;\n        const userish = u2.transactions.some((tr4) => [\"input\", \"delete\", \"move\", \"undo\", \"redo\"].some((e2) => tr4.isUserEvent(e2)));\n        if (!userish) return;\n        const directFile = u2.state.field(import_obsidian9.editorInfoField, false)?.file ?? null;\n        const activeView = directFile ? null : this.app.workspace.getActiveViewOfType(import_obsidian9.MarkdownView);\n        const file = directFile ?? (activeView && activeView.editor?.cm === u2.view ? activeView.file : null);\n        if (file) this.controller.noteUserEdit(file.path, u2.state.doc.toString());");
//    c. Output callouts: the n-th callout of a section shows the n-th output block (a running panel or the
//       "edited" badge went on every callout of the section when any one block matched).
once("callouts: one block each", "      for (const callout of Array.from(callouts)) {\n        if (panel && blocks.some((b3) => b3.marker?.state === \"running\")) {", "      Array.from(callouts).forEach((callout, idx) => {\n        const b3 = blocks[idx];\n        if (!b3) return;\n        if (panel && b3.marker?.state === \"running\") {");
once("callouts: tampered badge", "        } else if (blocks.some((b3) => isOutputTampered(sectionLines, b3))) {\n          const title = callout.querySelector(\".callout-title\");\n          if (title && !title.querySelector(\".ncli-tampered-badge\")) title.appendChild(createSpan({ cls: \"ncli-tampered-badge\", text: t2(\"tamperedBadge\") }));\n        }\n      }\n    });", "        } else if (isOutputTampered(sectionLines, b3)) {\n          const title = callout.querySelector(\".callout-title\");\n          if (title && !title.querySelector(\".ncli-tampered-badge\")) title.appendChild(createSpan({ cls: \"ncli-tampered-badge\", text: t2(\"tamperedBadge\") }));\n        }\n      });\n    });");
//    d. The limit on runs at once counts the notes that are starting and those already running.
once("run limit", "    if (this.starting.size >= limit) {", "    if (new Set([...this.starting, ...this.active.keys()]).size >= limit) {");
//    e. The settings tab is given the real plugin (PluginSettingTab needs one), not the engine.
once("setting tab: real plugin", "var NoteCliSettingTab = class extends import_obsidian9.PluginSettingTab {\n  constructor(app, plugin) {\n    super(app, plugin);", "var NoteCliSettingTab = class extends import_obsidian9.PluginSettingTab {\n  constructor(app, plugin) {\n    super(app, plugin.hostPlugin ?? plugin);");

//    f. The input bar asks the engine what can follow a command line ("--flag", "claude mcp …"): the
//       table and the descriptions (14 languages) are the engine's own.
once("cli completion for the bar", "  async saveSettings() {\n    await this.saveData(this.conf);\n  }\n};\nvar NoteCliSettingTab", "  async saveSettings() {\n    await this.saveData(this.conf);\n  }\n  cliComplete(before) {\n    const c = cliCompletion(before);\n    return c ? { from: c.from, query: c.query, items: cliSuggestions(c).slice(0, 120) } : null;\n  }\n};\nvar NoteCliSettingTab");

// 3. Header.
const banner = text.slice(0, text.indexOf("\n") + 1);
if (!banner.startsWith("/*! Claude Note CLI")) throw new Error("unexpected first line");
text = [
  "// Generated by scripts/extract-claude-0.6.2.mjs from Claude Note CLI 0.6.2 main.js",
  `// (SHA-256 ${SHA256}). Do not edit by hand.`,
  "// Copyright (c) 2026 Matthew. MIT License (see LICENSE).",
  "// The code is the published 0.6.2 build with the changes listed in the script.",
  "/* eslint-disable */",
  "",
].join("\n") + text.slice(banner.length);

mkdirSync(dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT, text);
console.log(`wrote ${OUTPUT}: ${text.split("\n").length} lines (removed ${removed.split("\n").length} lines of xterm.js)`);
