# Stage 0 probes (spec 7th ed. 10.1)

One-off checks of how a provider can be handed to the user's `claude` and `codex` without changing
their configuration files. Run on Linux with Claude Code 2.1.332 and Codex CLI 0.172.0 against local
stand-ins; results are in the development log (0.7.0-dev, stage 0). They run the programs with an
empty environment (`env -i`) so that the machine's own variables do not interfere.

- `probe_a.sh`, `probe_a2.sh`, `probe_a3.sh` — (a) process environment vs `~/.claude/settings.json`
  `env` vs `--settings`, and whether a key from the user's `apiKeyHelper` leaks to another provider.
- `pty_probe.py` — runs a program in a pseudo-terminal and types into it (interactive `claude`/`codex`).
- `probe_b.mjs` — (b) `-c model_providers…` in `codex app-server` and in `codex --no-daemon`.
- `mock_messages.py`, `mock_responses_auth.py` — stand-ins that log where each request went and which key it carried.

Paths inside the scripts are those of the machine they were run on; adjust `CLAUDE_BIN` / `CODEX_BIN`.
