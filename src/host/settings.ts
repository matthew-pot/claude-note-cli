/**
 * The plugin's one settings tab (spec 7th ed. 8): "Common", then each mode's own tab as a section.
 * The modes' tabs are the engines' unchanged PluginSettingTab classes. Each keeps its own
 * containerEl, which is placed inside its section, so the tab can redraw itself (display()) in place.
 * A mode whose tab fails to draw shows the error in its section; the other sections are still drawn.
 * ("Providers" is stage 4.)
 */
import { App, Plugin, PluginSettingTab, Setting } from "obsidian";
import { ht, type HostKey } from "./i18n";
import type { ModeId } from "./modes";

export interface SettingsHost {
  newNoteMode(): ModeId;
  setNewNoteMode(mode: ModeId): Promise<void>;
  /** The engine's own tab, or null when the mode is off. */
  modeTab(mode: ModeId): PluginSettingTab | null;
  /** Why the mode is off (shown in its section), or null. */
  modeOff(mode: ModeId): string | null;
}

/** Product names, the same in every language (the dropdown). */
export const MODE_NAMES: Record<ModeId, string> = { claude: "Claude Code", codex: "Codex" };

/**
 * Section headings. They say "mode", because the Claude Code mode's own settings have a heading
 * "Claude Code" (its options for Claude Code's settings files), which a plain "Claude Code" repeated.
 */
const SECTION_KEYS: Record<ModeId, HostKey> = { claude: "secModeClaude", codex: "secModeCodex" };

export function sectionTitle(mode: ModeId): string {
  return ht(SECTION_KEYS[mode]);
}

export class HostSettingTab extends PluginSettingTab {
  constructor(app: App, plugin: Plugin, private readonly host: SettingsHost) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    new Setting(containerEl).setName(ht("secCommon")).setHeading();
    new Setting(containerEl)
      .setName(ht("setNewNoteMode"))
      .setDesc(ht("setNewNoteModeDesc"))
      .addDropdown((d) =>
        d
          .addOption("claude", MODE_NAMES.claude)
          .addOption("codex", MODE_NAMES.codex)
          .setValue(this.host.newNoteMode())
          .onChange(async (v) => {
            if (v === "claude" || v === "codex") await this.host.setNewNoteMode(v);
          }),
      );
    for (const mode of ["claude", "codex"] as const) this.drawMode(containerEl, mode);
  }

  private drawMode(containerEl: HTMLElement, mode: ModeId): void {
    new Setting(containerEl).setName(sectionTitle(mode)).setHeading();
    const section = containerEl.createDiv({ cls: `notecli-settings-section notecli-settings-${mode}` });
    const off = this.host.modeOff(mode);
    const tab = this.host.modeTab(mode);
    if (off !== null || tab === null) {
      section.createEl("p", { text: ht("modeOff", { reason: off ?? "" }) });
      return;
    }
    // The tab's own element goes into the section; Obsidian's padding for a whole tab is not wanted there.
    tab.containerEl.removeClass("vertical-tab-content");
    tab.containerEl.addClass("notecli-settings-body");
    section.appendChild(tab.containerEl);
    try {
      tab.display();
    } catch (e) {
      console.error(`[note-cli] the ${mode} settings could not be drawn`, e);
      section.createEl("p", { cls: "notecli-settings-error", text: ht("settingsFailed", { error: e instanceof Error ? e.message : String(e) }) });
    }
  }

  hide(): void {
    for (const mode of ["claude", "codex"] as const) {
      try {
        this.host.modeTab(mode)?.hide();
      } catch (e) {
        console.error(`[note-cli] the ${mode} settings could not be hidden`, e);
      }
    }
    super.hide();
  }
}
