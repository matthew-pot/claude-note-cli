/**
 * Which mode a key press belongs to (spec 7th ed. 5.0: input and shortcuts switch with the note's
 * mode). Both engines listen to the whole window (keydown, capture phase) for their run key, their
 * shortcuts, Esc and the trigger. Without this, the Claude Code mode — registered first — saw the
 * keys typed in Codex notes and in Codex's interactive screen before Codex did.
 *
 * A key belongs to:
 *   - the interactive screen's mode, when it is pressed in a screen tab;
 *   - the note's mode, when it is pressed in a note's editor (or anything inside that tab);
 *   - otherwise (a dialog, the settings, a sidebar), the mode of the active note.
 */
import type { ModeId } from "./modes";

/** The view types of the two interactive screens. */
export const SCREEN_VIEW_MODES: Readonly<Record<string, ModeId>> = Object.freeze({
  "note-cli-terminal": "claude",
  "note-cli-codex-terminal": "codex",
});

/** The host's own views: their keys belong to no engine (the chat panel handles its own). */
export const HOST_VIEW_TYPES: ReadonlySet<string> = new Set(["note-cli-panel"]);

export interface KeyPlace {
  /** data-type of the workspace leaf the key was pressed in, or null (not in a leaf). */
  leafType: string | null;
  /** The mode of the note shown in that leaf, when it shows one. */
  leafNoteMode: ModeId | null;
}

/** null: the key was pressed in one of the host's own views, and no engine gets it. */
export function keyOwner(place: KeyPlace, activeNoteMode: ModeId): ModeId | null {
  if (place.leafType !== null) {
    if (HOST_VIEW_TYPES.has(place.leafType)) return null;
    const screen = SCREEN_VIEW_MODES[place.leafType];
    if (screen) return screen;
    if (place.leafNoteMode !== null) return place.leafNoteMode;
  }
  return activeNoteMode;
}

/** The DOM events whose window- or document-wide listeners are given to one mode only. */
export const GATED_EVENTS: ReadonlySet<string> = new Set(["keydown", "keyup", "keypress"]);
