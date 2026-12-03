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
  if (process.env.FAKE_CLAUDE_LOG) fs.writeFileSync(process.env.FAKE_CLAUDE_LOG, JSON.stringify({ args: process.argv.slice(2), stdin: input, cwd: process.cwd(), pid: process.pid }));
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
