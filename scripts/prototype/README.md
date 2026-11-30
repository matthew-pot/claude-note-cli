# Prototype probes (spec 8th ed. draft, stage 0)

- `probe_session.mjs` — (b) how the panel talks to Claude Code: one long-lived stream-json process
  vs one process per turn with `--resume`; a fork after an earlier turn with
  `--resume-session-at <assistant uuid> --fork-session`; the original session's record unchanged.
  Uses `mock_echo.py` (a Messages stand-in that answers `REPLY:<last user text>`). Runs the real
  `claude` in an empty environment; set `CLAUDE_BIN` to point at it.

The other prototypes are tests: `test/unit/turns.test.ts`, `test/integration/reflect.test.ts`
(c), and `test/dom/input.test.ts`, `test/dom/hideMarkers.test.ts` (a, d).
