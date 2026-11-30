/**
 * The Claude Code mode (spec 7th ed. 3.3). Its engine is Claude Note CLI 0.6.2's plugin, taken out
 * of the published main.js unchanged apart from four listed edits (scripts/extract-claude-0.6.2.mjs),
 * so the mode behaves exactly as 0.6.2 did. Rewriting it in TypeScript is the next step of stage 2.
 */
import type { App, PluginManifest } from "obsidian";
import type { EngineBase } from "../../host/engine";

/** What the host reads from the 0.6.2 engine. Everything else stays inside it. */
export interface ClaudeEngine extends EngineBase {
  conf: Record<string, unknown>;
  controller?: ClaudeController;
  /** What can follow a command line ("--…", "claude …") up to the cursor (added by the extract script). */
  cliComplete?(before: string): { from: number; query: string; items: Array<{ label: string; insert: string; hint?: string; desc?: string }> } | null;
}

/** The parts of 0.6.2's Controller that the host and the tests use. */
export interface ClaudeController {
  isBusy(path: string): boolean;
  isRunning(path: string): boolean;
  hasOpenScreen(path: string): boolean;
  runFile(file: unknown): Promise<void>;
  abortAll(): void;
}

export type ClaudeEngineClass = new (app: App, manifest: PluginManifest) => ClaudeEngine;

// The engine is CommonJS (the 0.6.2 bundle's own module form); esbuild bundles it into main.js.
const engineModule = require("./engine062.cjs") as ClaudeEngineClass & { default: ClaudeEngineClass };

export const ClaudeEngineCtor: ClaudeEngineClass = engineModule.default ?? engineModule;
