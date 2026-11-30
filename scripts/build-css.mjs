// Builds styles.css from src/styles/: the host's rules, the Claude Code mode's (0.6.2), the Codex
// mode's (0.4.2) and one copy of xterm.js's stylesheet, which both modes' interactive screens use.
import { readFileSync, writeFileSync } from "node:fs";
const parts = ["host", "panel", "claude", "codex", "xterm"];
const out = parts.map((p) => readFileSync(`src/styles/${p}.css`, "utf8").trimEnd() + "\n").join("\n");
writeFileSync("styles.css", out);
console.log(`wrote styles.css (${out.split("\n").length} lines from ${parts.length} parts)`);
