#!/usr/bin/env node
// A stand-in for `claude -p` used by the AI action tests. FAKE_CLAUDE_MODE chooses the behaviour,
// FAKE_CLAUDE_LOG names a file that receives the arguments, the standard input and the working folder.
'use strict';
const fs = require('fs');
const mode = process.env.FAKE_CLAUDE_MODE || 'ok';
if (process.argv.includes('--version')) { console.log(process.env.FAKE_CLAUDE_VERSION || '2.1.335 (Claude Code)'); process.exit(0); }
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', d => { input += d; });
process.stdin.on('end', () => {
  const args = process.argv.slice(2);
  // `codex exec --json`: the schema file is read while it exists, and events are printed one per line.
  const codex = args[0] === 'exec';
  const schemaAt = args.indexOf('--output-schema');
  const schema = codex && schemaAt >= 0 ? JSON.parse(fs.readFileSync(args[schemaAt + 1], 'utf8')) : null;
  if (process.env.FAKE_CLAUDE_LOG) fs.writeFileSync(process.env.FAKE_CLAUDE_LOG, JSON.stringify({ args, stdin: input, cwd: process.cwd(), pid: process.pid, schema, codexKey: process.env.CODEX_API_KEY || '' }));
  if (codex) {
    const ev = e => console.log(JSON.stringify(e));
    ev({ type: 'thread.started', thread_id: 't' }); ev({ type: 'turn.started' });
    switch (mode) {
      case 'ok': ev({ type: 'item.completed', item: { id: 'i0', type: 'agent_message', text: 'Looking.' } });
        ev({ type: 'item.completed', item: { id: 'i1', type: 'agent_message', text: process.env.FAKE_CLAUDE_OUTPUT || '{"text":"done"}' } }); ev({ type: 'turn.completed', usage: {} }); break;
      case 'auth': ev({ type: 'error', message: JSON.stringify({ type: 'error', error: { message: 'Not logged in' }, status: 401 }) });
        ev({ type: 'turn.failed', error: { message: JSON.stringify({ type: 'error', error: { message: 'Not logged in' }, status: 401 }) } }); break;
      case 'badshape': ev({ type: 'item.completed', item: { id: 'i0', type: 'agent_message', text: '{"text":42}' } }); ev({ type: 'turn.completed', usage: {} }); break;
      case 'usage': process.stderr.write("error: unexpected argument '--ephemeral' found\n"); process.exit(2);
    }
    return;
  }
  const result = (extra) => console.log(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, num_turns: 2, result: '', ...extra }));
  switch (mode) {
    case 'ok': result({ structured_output: JSON.parse(process.env.FAKE_CLAUDE_OUTPUT || '{"text":"done"}') }); break;
    case 'auth': result({ is_error: true, result: 'Authentication error · Please run /login' }); break;
    case 'garbage': process.stderr.write('panic: something broke\nsecond line\n'); console.log('not json'); break;
    case 'nostructured': result({ result: 'I cannot help with that.' }); break;
    case 'badshape': result({ structured_output: { text: 42 } }); break;
    case 'slow': setTimeout(() => result({ structured_output: { text: 'late' } }), 60000); break;
    case 'stubborn': process.on('SIGINT', () => {}); setTimeout(() => {}, 60000); break;
    case 'delay': setTimeout(() => result({ structured_output: JSON.parse(process.env.FAKE_CLAUDE_OUTPUT || '{"text":"done"}') }), Number(process.env.FAKE_CLAUDE_DELAY || 300)); break;
  }
});
