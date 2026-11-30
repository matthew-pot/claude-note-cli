/**
 * The plugin's one settings tab (spec 7th ed. 8): "Common", then each mode's own tab as a section.
 * The modes' tabs are the engines' unchanged PluginSettingTab classes; each draws into its section.
 * ("Providers" is stage 4.)
 */
import { App, Plugin, PluginSettingTab, Setting } from "obsidian";
import { ht } from "./i18n";
import type { ModeId } from "./modes";

export interface SettingsHost {
  newNoteMode(): ModeId;
  setNewNoteMode(mode: ModeId): Promise<void>;
  /** The engine's own tab, or null when the mode is off. */
  modeTab(mode: ModeId): PluginSettingTab | null;
  /** Why the mode is off (shown in its section), or null. */
  modeOff(mode: ModeId): string | null;
}

const MODE_TITLES: Record<ModeId, string> = { claude: "Claude Code", codex: "Codex" };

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
          .addOption("claude", MODE_TITLES.claude)
          .addOption("codex", MODE_TITLES.codex)
          .setValue(this.host.newNoteMode())
          .onChange(async (v) => {
            if (v === "claude" || v === "codex") await this.host.setNewNoteMode(v);
          }),
      );
    for (const mode of ["claude", "codex"] as const) {
      new Setting(containerEl).setName(MODE_TITLES[mode]).setHeading();
      const section = containerEl.createDiv({ cls: `notecli-settings-${mode}` });
      const off = this.host.modeOff(mode);
      const tab = this.host.modeTab(mode);
      if (off !== null || tab === null) {
        section.createEl("p", { text: ht("modeOff", { reason: off ?? "" }) });
        continue;
      }
      // The engine's tab draws into its own containerEl; point it at this section.
      tab.containerEl = section;
      tab.display();
    }
  }

  hide(): void {
    for (const mode of ["claude", "codex"] as const) this.host.modeTab(mode)?.hide();
    super.hide();
  }
}
