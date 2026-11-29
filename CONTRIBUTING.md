# Contributing to Claude Note CLI

Thanks for your interest in improving Claude Note CLI. Bug reports and suggestions are welcome.

## Reporting a bug

Please [open an issue](https://github.com/matthew-pot/claude-note-cli/issues) and include:

- What you did, what you expected, and what happened instead.
- The plugin version, your Obsidian version and your operating system.
- Your Claude Code version. The plugin's settings show it next to **Claude Code executable path** after you select **Detect**, or run `claude --version` in a terminal.
- Whether you use a Claude subscription login or an API key, if the problem is about starting a run or signing in.
- The input block you ran and the output block or error message you got, if you can share them.

Please don't share notes, command output or file paths that contain private information, and never paste an API key or anything from Claude Code's credential files into an issue.

## Reporting a security issue

If you find a way around the plugin's protections (for example, a way for Claude Code to write to the session note or the vault's configuration folder, read Claude Code's credential files, or skip an approval card), please don't describe it in a public issue. Open an issue that only says you have a security report and how to reach you, and the details can be shared privately.

## Suggesting a feature

Open an issue describing the problem you want to solve and how you use session notes. Suggestions that keep the plugin's approach (the note is the session, every tool use goes through an approval card unless you allowed it, and output cannot run code in your vault) are the easiest to accept.

## Code

This repository holds the built plugin. `main.js` is not minified, so you can read it, but it is generated, so pull requests that edit `main.js` directly can't be merged as they are. If you want to propose a code change, open an issue describing it; a patch or a pull request is welcome as a reference.

The interface is translated into 14 languages (English is used for all others). Corrections to a translation are welcome as issues: name the language, the text as shown and your suggested text.

## Releases

Releases are made by the maintainer. Publishing a GitHub release attaches `main.js`, `manifest.json` and `styles.css` from the tagged commit and creates artifact attestations for them automatically.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
