# Claude Note CLI

Turn an Obsidian note into a Claude Code session or a Codex thread. You write an instruction in the note, press a key, and Claude Code's answer, its tool approvals and the files it touched come back into the same note. The note keeps the whole conversation, so you can read it later, link to it, and pick the session up again.

> **Status:** this branch is the development version of 0.7.0 (stages 0–2 of the integration with Codex Note CLI), not a release. 0.6.2 is the version in the [Community plugins directory](https://community.obsidian.md/plugins/note-cli). Version 0.5 was tested on macOS; 0.6 and this branch have so far been tested only with automated tests on Linux, not yet inside Obsidian. Windows is not yet tested.

> **Not affiliated with Anthropic or OpenAI.** This is an independent plugin. "Claude" and "Claude Code" are trademarks of Anthropic; "Codex" is a trademark of OpenAI. The plugin starts the Claude Code and Codex programs that you install yourself; it does not include or redistribute any Anthropic or OpenAI software.

## Modes (0.7.0 development)

Each session note is in one of two modes:

- **Claude Code** — the note works exactly as in Claude Note CLI 0.6.2 (input blocks ` ```ncli `, properties `notecli-…`). Everything below describes this mode.
- **Codex** — the note works exactly as in [Codex Note CLI](https://github.com/matthew-pot/codex-note-cli) 0.4.2 (input blocks ` ```cxcli `, properties `cxnote-…`); see that plugin's README for its input and shortcuts. Notes made with Codex Note CLI open and continue here.

A note's mode comes from its properties: `notecli-backend`, then `cxnote-…` (Codex), then `notecli-…` (Claude Code). An ordinary note uses the setting **Mode for new notes** (Claude Code unless changed): it decides which mode's trigger answers and whose status bar items show. Both modes have their own commands; Codex's are named "Codex: …". You need at least one of `claude` and `codex` installed.

If Codex Note CLI is also enabled in the vault, the Codex mode stays off (both would run the same notes); disable Codex Note CLI to use it. Switching a note's mode, the `:mode` command and choosing a provider (OpenRouter and others) are later stages of 0.7.0.

## How it works

A *session note* holds a sequence of input blocks and output blocks:

````markdown
```ncli
List every prime between 1 and 100.

[[Notes on primes]]
```

> [!ncli-out] Turn 1 · 2026-11-28 12:00
> 2, 3, 5, 7, 11, …
````

- Write your instruction in the last `ncli` code block and press **Cmd+Enter** (macOS) or **Ctrl+Enter** (Windows and Linux).
- The plugin starts Claude Code in the session's working folder and streams the answer into the note. When Claude Code wants to run a command or change a file, an approval card appears in the note (or in a dialog if the note is not on screen).
- When the turn ends, the answer is written as an `ncli-out` callout, and a new empty input block is added for the next instruction. The next turn continues the same Claude Code conversation.

## Features

- **Notes as context.** `[[Note]]` tells Claude Code where the note is and lets it read that one file during the run. `![[Note]]` puts the note's text directly into the prompt; `![[Note#Heading]]` and `![[Note#^block]]` send just that part. Links in the input block can be clicked, previewed and completed like normal links.
- **Shell lines.** A line starting with `!` runs a shell command in the working folder. Its output is sent with the instruction, or kept for the next instruction if the block has only `!` lines.
- **Claude Code commands.** A block whose first line starts with `/` is sent to Claude Code as a command, with completion for built-in and custom commands. Commands that only exist in Claude Code's own terminal interface (`/theme`, `/agents`, `/permissions` and the like) open the interactive screen and are typed there. `/clear` starts a new session note.
- **Claude Code's command line.** A block that starts with `claude` runs that command: `claude mcp list`, `claude doctor`, `claude auth status`, `claude -p "…"` and other commands that just print something write their output into the note; commands that need a terminal (`claude`, `claude -c`, `claude auth login`, `claude agents`, …) open the interactive screen. A block that starts with flags, such as `--model opus --permission-mode plan Refactor the parser`, opens the interactive screen with those flags and that prompt. Subcommands, flags and `@` file mentions are completed as you type, each with a one-sentence description. (macOS turns `--` into an em dash while you type; `—model` is read as `--model`.)
- **Interactive screen.** The command **Open the interactive screen** runs Claude Code's real terminal interface in a tab below the note, on the note's conversation. Everything Claude Code can do in a terminal works there, including every keyboard shortcut. When you close it, the turns you made are written into the note, and the note carries on the same conversation.
- **Claude Code's shortcuts in the input block.** Ctrl+C, Ctrl+R (search past inputs), ↑/↓ (recall them), Ctrl+G (external editor), Shift+Tab (permission mode: default, acceptEdits, plan), Option/Alt+P (model for this note), Esc Esc (clear, or rewind) and more. Type `?` in an empty input block, or run **Show keyboard shortcuts**, for the list. They can be turned off in the settings.
- **Plugin commands.** `:cwd path` changes the working folder, `:fork [turn]` branches the session into a new note, `:undo` reverts the file changes of the previous turn, `:summary` writes a summary into the note's properties, and `:full [[Session note]]` embeds another session in full.
- **Prompt bar.** The **Ask Claude** command, or typing `/cc` at the start of a line in any note, opens a prompt bar. From a normal note it starts a new session note that links back to it (and includes the selection, if any).
- **Approvals you control.** Each tool use needs your approval unless you chose "always allow" for that kind of action in that working folder. Remembered rules are stored only on this device and can be removed in the settings.
- **Protection.** The plugin always blocks Claude Code from writing to the session note itself, from writing to the vault's configuration folder, and from reading or writing Claude Code's credential files. By default it also blocks reading the configuration folder (which can hold other plugins' API keys) and changing Claude Code, MCP and Git settings; you can allow the reading, or send those changes to an approval card instead, in the settings. You can also block folders, tags and file patterns.
- **Safe output.** Answers are rendered so that they cannot run code, load remote content, or create dangerous links in your vault.
- **14 languages.** The interface follows Obsidian's language setting: English, German, Spanish, French, Indonesian, Italian, Japanese, Korean, Portuguese (Brazil), Turkish, Ukrainian, Vietnamese, Simplified Chinese and Traditional Chinese. Every other language setting shows English. With **English (GB)**, dates are written day first (`30/11/2026 21:05`).

## Requirements

- Obsidian 1.11.4 or later, **desktop only**.
- [Claude Code](https://code.claude.com/docs) installed on the same computer (the plugin finds `claude` through your login shell's `PATH`, or you can set its path in the settings). Version 2.1.282 or later.
- For the interactive screen only: **Python 3.8 or later** on the same computer (already present on macOS with the developer tools and on most Linux systems). On Windows the `pywinpty` package is also needed (`pip install pywinpty`). The rest of the plugin works without Python.
- **An account is required, and usage may cost money.** Claude Code needs either a Claude subscription that includes Claude Code or an Anthropic API key. Usage is billed or counted by Anthropic under your own account and terms. The plugin can show Claude Code's cost estimate for each turn and can stop a run at a spending limit you set.

## Installation

### From Community plugins

1. Open **Settings → Community plugins** and select **Browse**.
2. Search for "Claude Note CLI", then select **Install** and **Enable**.

You can also select **Add to Obsidian** on the plugin's [Community page](https://community.obsidian.md/plugins/note-cli).

### Manually

1. Download `main.js`, `manifest.json` and `styles.css` from the latest release on this repository's [Releases](https://github.com/matthew-pot/claude-note-cli/releases) page.
2. Put them in `<your vault>/.obsidian/plugins/note-cli/`.
3. Reload Obsidian, then enable **Claude Note CLI** in **Settings → Community plugins**.

## Usage

1. Run the command **New session note**, or type `/cc` at the start of a line in any note.
2. Write an instruction and press **Cmd/Ctrl+Enter**.
3. Approve or deny tool use on the cards that appear. Press **Esc** (or the Stop button) to stop a run.

### What the input block understands

| The block starts with | What happens |
| --- | --- |
| ordinary text | It is sent to Claude Code as your instruction |
| `/name` | A Claude Code command or skill. Commands that need Claude Code's own screen are typed into the interactive screen |
| `claude …` | Claude Code's command line. The output goes into the note, or the interactive screen opens, depending on the command |
| `--flag …` | The interactive screen opens with these flags; the rest of the block is the first prompt |
| `!command` (any line) | A shell command |
| `:cwd`, `:fork`, `:undo`, `:summary` | The plugin's own commands |
| `\claude …`, `\--flag …`, `\/…`, `\!…`, `\:…` | The backslash is removed and the rest is sent as ordinary text |

`claude` followed by plain words (`claude explain this file`) is ordinary text; it is read as a command only when a known subcommand, a flag or a quoted prompt follows. Commands that read standard input cannot be run from a note; use a shell line instead, for example `!cat notes.txt | claude -p "summarise"`.

### Commands

| Command | What it does |
| --- | --- |
| New session note | Creates a session note with an empty input block |
| Ask Claude | Opens the prompt bar |
| Go to the input block | Moves the cursor to the session note's input block |
| Run the current input block | Same as Cmd/Ctrl+Enter |
| Stop the run | Stops the running turn |
| Open the interactive screen | Runs Claude Code's terminal interface on this note's conversation, in a tab below the note |
| Show keyboard shortcuts | Lists the Claude Code shortcuts that work in the input block |
| Save output block as a new note | Copies an answer into its own note |

No default hotkeys are assigned.

### Settings

Claude Code's path and model, the line-start trigger, the folder for new session notes, the default working folder, thinking effort, a spending limit per run, an approval timeout, an optional API key from Obsidian's secret storage, whether to load your Claude Code settings and MCP servers, automatic summaries, blocked folders, tags and patterns, shell options, cost display, Claude Code shortcuts in the input block, the Python path and font size for the interactive screen, and the lists of remembered "always allow" rules and trusted working folders.

## Disclosures

### Network use

The plugin itself makes no network requests and has no telemetry. It starts the Claude Code program, which sends your instructions, the notes and command output you include, and the files Claude Code reads with its tools to Anthropic (or to the provider you configured in Claude Code), and which may use the internet through its own tools such as web search and web fetch. See Anthropic's terms and privacy policy for how that data is handled. In the Codex mode, the plugin starts the Codex CLI, which sends the same kinds of data to OpenAI (or to the provider set in your Codex configuration); web search follows Codex's own setting unless you change it in the plugin settings, and the network for commands in Codex's sandbox is off unless you turn it on.

### Programs the plugin starts (Node.js `child_process`)

The plugin is a front end for the Claude Code CLI, so it starts programs on your computer. Programs started this way have the same access to your computer as programs you start yourself. The plugin starts them only as part of something you do in a session note, a command or the settings:

- Claude Code (`claude`) for each run, and `claude --version` when it looks for Claude Code;
- in the Codex mode, the Codex CLI (`codex app-server`) for each run, `codex` in the interactive screen and for the `codex …` command lines you type, and `codex --version` when it looks for Codex;
- your login shell once, to read the `PATH` and other environment variables a terminal would have (macOS and Linux; it prints the environment and exits);
- Python (`python3`, `python` on Windows, or the path in the settings) for the interactive screen, with a small helper script that creates a terminal for `claude` (the script is passed on the command line and no file is written), and once to check that it works;
- your shell for the commands you write on `!` lines;
- the editor named by `VISUAL` or `EDITOR` when you press Ctrl+G;
- on Windows, `taskkill` to stop a run's programs when you stop the run.

Claude Code itself runs commands and MCP servers on your computer through its own tools, with the approvals you give. `!` lines are run by the plugin itself in your shell, not through Claude Code's tools.

### Working folder

Claude Code runs in a working folder. By default this is the vault folder. With `:cwd` or the default-working-folder setting it can be any folder you choose, and Claude Code can read and, with your approval, change files there. The first time you use a folder, the plugin asks you to confirm that you trust it, because Claude Code will apply that folder's own settings, hooks and MCP servers.

### Files outside the vault (Node.js `fs`)

Notes are read and written through Obsidian's own API. The plugin uses Node.js's file access only for:

- finding `claude`: checking whether the path in the settings, the folders on your `PATH` and the usual install locations hold it;
- the working folder: its real path, whether it exists, and whether it holds `.claude` or `.mcp.json` (before asking whether you trust it); and listing its file names for `@` completion (hidden folders and `node_modules` skipped, at most 5000 files, 8 levels deep);
- Claude Code's own files: to check whether a session can be resumed, it lists the session files under Claude Code's configuration folder (`~/.claude/projects/`, or `CLAUDE_CONFIG_DIR`); after the interactive screen closes, it reads that session's conversation record there (`<session>.jsonl`) to write the turns into the note. It never reads Claude Code's credential files and blocks Claude Code's tools from reading them;
- resolving the real paths of the notes and folders that Claude Code's tools must not touch;
- the temporary file of Ctrl+G, in your system's temporary folder, which it deletes afterwards;
- in the Codex mode: whether the working folder holds `AGENTS.md` or `.codex`; the copies of files taken before an approved change (for `:undo`) and the diffs for `/diff`, in your user cache folder (`~/Library/Caches/note-cli/codex`, `%LOCALAPPDATA%\note-cli\codex\Cache` or `~/.cache/note-cli/codex`; at most the 20 newest turns and 50 MB).

It does not write any other file outside the vault.

### Vault enumeration

The plugin goes through the vault's file list in three places: to find notes with a blocked tag, so that Claude Code's tools are kept away from them; to offer file names when you type `[[` inside an input block; and, after a file is renamed, to update links in the unsent input blocks of session notes (Obsidian does not update links inside code blocks).

### Clipboard

The plugin uses the clipboard only in the interactive screen: it writes the selection when you copy, and reads the clipboard when you paste.

### Data stored by the plugin

Settings are saved in the plugin's `data.json`, each mode's in its own section (`claude`, `codex`) with the shared ones in `common`; the Claude Code settings are also kept at the top level, as 0.6.2 stored them, so that going back to 0.6.2 keeps them. In the Codex mode, "always allow" rules, trusted folders, each note's `/permissions` choice and the notes whose screen turns are not written in yet are kept in this device's local storage under names starting `note-cli-codex-` (not shared with Codex Note CLI). Trusted folders, "always allow" rules, the list of available commands, per-session cost totals, each note's permission mode and your past inputs (for recall with ↑ and Ctrl+R, up to 200) are saved in this device's local storage and are not synced. The model chosen for a note with Option/Alt+P is written to the note's `notecli-model` property.

## Limitations

- Blocking applies to Claude Code's file tools and to paths that appear in shell commands. A shell command or script can still read a blocked file indirectly. Use Claude Code's own sandbox or permission settings if you need a hard boundary.
- The plugin talks to Claude Code through its stream-JSON interface. A future Claude Code release may change it; the plugin warns when it finds a Claude Code version newer than the one it was tested with (2.1.332).
- **In the interactive screen, Claude Code's own permission prompts apply, not the note's approval cards.** The plugin starts it in the note's permission mode and passes the paths it protects (the session note, the vault's configuration folder, blocked folders, tags and patterns) as deny rules, but the checks that need the plugin while a tool runs (tags added during the run, symbolic links, paths inside shell commands) are not available there, "always allow" rules do not apply, and you can change the permission mode inside the screen. File changes made there are not covered by the note's approval record.
- The permission modes `acceptEdits` and `plan` for turns run in the note (Shift+Tab) are passed to Claude Code as they are; in `acceptEdits`, edits inside the working folder no longer show an approval card. Protected paths stay blocked in every mode.
- Windows support is untested.
- The Codex mode has Codex Note CLI 0.4.2's limitations (see its README): among them, its sandbox was checked on Linux only, and its interactive screen uses Codex's own approvals.
- Stopping the plugin (or quitting Obsidian) hangs up open interactive screens: the program gets a hang-up signal and three seconds to save its turn, and is then ended. Turns it saved are written into the note at its next run.

## Contributing

Bug reports and suggestions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 Matthew. `main.js` and `styles.css` include [xterm.js](https://github.com/xtermjs/xterm.js) (MIT License), which draws the interactive screen; see [NOTICE](NOTICE).
