# Claude Note CLI 1.4.2

Chat with Claude Code, Codex or OpenRouter from a panel at the bottom of the Obsidian window, attach files, and write the conversation into your Markdown notes.

For Obsidian desktop 1.11.4 or later. Open and close the panel with the **Terminal** tab at the bottom edge of the window, or with **Claude Note CLI: Terminal** in the command palette.

A Japanese version of this document is in [README.ja.md](README.ja.md).

> **Not affiliated with Anthropic, OpenAI or OpenRouter.** This is an independent plugin. It starts the Claude Code and Codex programs that you install yourself and does not include or redistribute their software. See [NOTICE](NOTICE).

## Install and update

1. If you use an earlier version, disable it under **Community plugins** in Obsidian's settings.
2. Download `Claude-Note-CLI-1.4.2.zip` from the [release](https://github.com/matthew-pot/claude-note-cli/releases/tag/1.4.2), unzip it, and copy everything inside its `note-cli` folder to `.obsidian/plugins/note-cli/` in your vault. Voice input on a Mac also needs the included `NoteSpeech.app`. Keep your existing `data.json`. The plugin ID is the same as in earlier versions.
3. Restart Obsidian and enable Claude Note CLI under **Community plugins**.
4. Open a Markdown note, click the tab at the bottom, and choose a provider.

The release also carries `main.js`, `manifest.json` and `styles.css` on their own. Those three files are enough for everything except the macOS on-device speech recognition, which needs `NoteSpeech.app` in the plugin folder.

## Providers

- **Claude Code** uses the `claude` program installed on your computer. Start it once in a terminal and sign in first.
- **Claude Code sign-in** in the settings chooses how usage is billed. **Automatic** follows the CLI's default: if the environment variable `ANTHROPIC_API_KEY` is set, Claude Code uses that key (billed as API usage); otherwise it uses your Claude subscription. **Claude subscription** ignores an API key in the environment. **API key** uses the Anthropic API key saved in the settings (or the environment variable if none is saved). Obsidian started from the Dock inherits variables set with `launchctl setenv`, so check this to avoid unexpected API charges.
- **Codex** uses `codex app-server`. Sign in with `codex` first. Selecting the model field fetches the list of models the CLI can use; you can also type a model ID.
- Choosing **API key** under **Codex sign-in** runs Codex with the OpenAI API key saved in the settings. `codex app-server` does not read the environment variable `OPENAI_API_KEY`, so the plugin registers the key with Codex. To avoid overwriting your ChatGPT sign-in, it then uses a separate folder, `~/.claude-note-cli/codex`, with a copy of the settings in `~/.codex/config.toml`. Switching the sign-in method starts a new Codex conversation.
- **OpenRouter** needs an API key saved in the settings, which is kept in Obsidian's secret storage. The environment variable `OPENROUTER_API_KEY` also works. Fetching the model list needs an internet connection.
- If a CLI can't be found, enter the full path of its executable in Claude Note CLI's settings. On a Mac, `command -v claude` or `command -v codex` in a terminal shows it.
- The model and thinking effort are remembered per provider. **Automatic** uses the provider's default. Which effort levels a model accepts depends on the model.
- Claude Code and Codex work in the current vault. What is sent to OpenRouter is the questions and answers of the same conversation. Choosing a note only sets where the conversation is written.

## Conversation and notes

Press Enter to send and Shift+Enter for a new line. Confirming a Japanese (or other IME) conversion does not send. While an answer is being generated, **Stop** interrupts it.

**Write to note** is on by default. Click the note name at the top of the panel to search for and choose any Markdown note in the vault. If you open another note while waiting for an answer, the plugin still writes to the note chosen when you sent. The question is added to the end of the note when you send, and the answer is added right after that question when it is complete. In a note that is open in the editor, text is inserted through the editor and saved. So that the insertion point is not lost while you edit during a wait, a hidden marker comment is added to the Markdown. If you stop or a connection error occurs, the question already sent stays in the note. If writing fails, use **Retry saving** in the panel.

`-----` is placed before each question, and `=====` before and after each answer. The time shown is the local time on your computer when the answer finished, followed by its time zone, for example (JST). By default each answer shows its date and time, both in the panel and in the note; turn this off with **Answer timestamps** in the settings. With English (GB), dates are day/month/year and times use the 24-hour clock.

The conversation in the panel is kept per note and per provider, and is cleared when the plugin restarts. With **Write to note** off, nothing is written to the Markdown. Claude Code and Codex save their sessions according to each CLI's own settings.

## Attaching files

Use the **+** on the left of the input field to attach one or more files. You can also drag files onto the panel or paste them from the clipboard. Each file can be up to 20 MB. When you send, attached files are saved in the vault according to Obsidian's **Default location for new attachments** setting. When writing to a note, embed links are added below the question.

- **Claude Code**: images (PNG, JPEG, GIF, WebP, up to 5 MB) are sent as images. For other files, the plugin passes their path in the vault and Claude Code reads them.
- **Codex**: images are sent as images; for other files the path is passed.
- **OpenRouter**: images and PDFs are sent as they are. Text files (up to 300 KB) are included in the message. Other formats can't be sent.

## Commands and permissions

`/` and `--` show all suggestions for the current provider; `claude` and `codex` show them for the named provider. Typing just the first two or more letters, such as `cl` or `co`, shows commands that start with `claude` or `codex`. If you type a provider name followed by a slash command, such as `claude /compact`, the panel switches to that provider and sends it. The suggestion list scrolls; use the Down arrow to choose a suggestion and Enter to confirm.

The panel's own commands are `/new`, `/help`, `/note`, `/model`, `/effort`, `/history on|off`, `/timestamps on|off` and `/voice`. `/new` resets the current panel conversation. The **New chat** button (a speech bubble with a plus sign) at the top right of the panel does the same. The slash commands Claude Code exposes are fetched from the CLI. Codex's `/review` and `/compact` call their dedicated APIs. Launch options and subcommands of both CLIs, and items that need Codex's own screens, are also shown as reference suggestions. Each suggestion has a short description. Choosing a launch option or a reference item for Codex's own screens shows its details in the panel.

When a CLI asks for confirmation, the panel shows the operation and three buttons: **Deny**, **Always allow** and **Allow**. **Always allow** is coloured as a warning, because matching requests then run without asking. The dialog shows what **Always allow** covers before you choose it. Remembered approvals are limited to this vault and provider and cover a category of requests, as in Claude Code:

| Request | Always allow covers |
|---|---|
| Shell command (Claude Code Bash, Codex) | Each part of the command (split at `&&`, `\|\|`, `;`, `\|`) by how it starts, for example `git status …`, `npm run …`, `rm …`, `sudo rm …` or `python3 build.py …` (Claude Code's own suggestion is used when it has one). A command runs without asking when every part is covered. For Codex, also the same working folder. |
| Edit, Write (Claude Code), file changes (Codex) | Edits to files directly in the same folder |
| Read, Grep, Glob | Reads in the same folder and its subfolders |
| WebFetch | The same domain |
| Other tools, such as MCP tools | The same tool |

Every request can be remembered. A part that cannot be split up safely (with `$(…)`, backticks, loops or subshells, `VAR=value` in front, inline code such as `python3 -c`, or `find` with `-exec` or `-delete`), and a request with no category, is remembered as that exact text and shown with `=` in the dialog.

## Folders AI cannot access

Under **Folders AI cannot access** in the settings, add the vault folders that Claude Code and Codex must not use. Type a folder path (suggestions appear as you type) and choose **Add folder**; the trash button removes a folder. The setting covers each folder and all of its subfolders, and applies from the next message you send.

- **Claude Code** gets deny rules for reading and editing files in those folders. On macOS and Linux, its commands run in Claude Code's sandbox, which cannot read or write those folders, and commands cannot ask to leave the sandbox. If the sandbox cannot start (on Linux it needs `bubblewrap`), Claude Code reports an error instead of running commands unprotected. On Windows, where that sandbox is not available, Claude Code's command tools (Bash and PowerShell) are turned off while folders are listed.
- **Codex** runs with a permission profile like `workspace-write` in which those folders have no access. This needs a Codex version with permission profiles (tested with 0.172).
- In both, a request for approval that names one of the folders is refused without asking, even if you chose **Always allow** for it before, and a notice says which folder caused it.
- **OpenRouter** cannot open files in the vault; it receives only what you type and the files you attach.

The folders are hidden from the AI, not encrypted: a note you write the conversation to, or a file you attach yourself, is still sent.

## Voice input

**On a Mac, the default is "macOS · Apple Speech".** Press the microphone icon on the right of the input field, allow microphone access, and speak. While recording, the icon becomes a red stop button; press it to start transcription, and the result is placed in the input field. Check it and send. Recordings are up to 60 seconds. Typing `/voice` in the input field and sending it also starts recording, like the microphone icon. Send `/voice` again, or press the stop button, to stop and transcribe. Setting **Speech language** to, for example, `ja-JP` recognizes Japanese regardless of Obsidian's display language.

- **On Apple silicon with macOS 26 or later**, SpeechAnalyzer and SpeechTranscriber are used, and the required language model is downloaded from Apple the first time. The first transcription may take a while. Audio is processed on the device.
- **On other supported Macs**, and for languages the method above can't handle, Apple's earlier on-device speech recognition is tried. Allow speech recognition for "Claude Note CLI Speech". The Mac needs dictation data for the language; some languages are not supported on the device.
- **whisper.cpp** can also be chosen. Enter the paths of `whisper-cli` and a multilingual model (for example `ggml-base.bin`) in Claude Note CLI's settings. See [whisper.cpp's quick start](https://github.com/ggml-org/whisper.cpp#quick-start).
- **Cloud speech recognition** can also be chosen. In **Speech recognition** in the settings, the options are listed as macOS (Apple Speech), OpenAI, Google Gemini, whisper.cpp, Groq and Deepgram. Each cloud service needs that company's API key in the settings. Audio is sent to the company you choose, and charges and limits follow your own agreement with it. The plugin never switches from a local method to a cloud service on its own.
  - **OpenAI**: the default model is `gpt-transcribe` (`whisper-1` can also be used). The OpenAI API key is shared with Codex when Codex uses an API key. [Documentation](https://developers.openai.com/api/docs/guides/speech-to-text)
  - **Google Gemini**: the default model is `gemini-3.5-flash-lite`. The plugin sends a transcription instruction with the audio and puts the returned text in the input field. [Documentation](https://ai.google.dev/gemini-api/docs/audio)
  - **Groq**: the default model is `whisper-large-v3-turbo`. To use the free tier, use a key from the Free plan. [Documentation](https://console.groq.com/docs/speech-to-text)
  - **Deepgram**: the default model is `nova-3`, which supports Japanese. [Documentation](https://developers.deepgram.com/docs/models-languages-overview)
  - The model can be changed in the **Model** field in the settings. If it is empty, the default above is used.

If the microphone doesn't work on a Mac, check Obsidian's permission in System Settings → Privacy & Security → Microphone. The included helper is not notarized by Apple. Where macOS restricts it, choose whisper.cpp or a cloud service in the settings instead. The helper's source code is in [native-src](native-src).

## License

[MIT](LICENSE). See [NOTICE](NOTICE) for trademarks and third-party services.
