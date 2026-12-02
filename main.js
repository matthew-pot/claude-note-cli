/* Claude Note CLI · Copyright 2026 Matthew · MIT */
"use strict";
const bundledHelp={
  "claude": {
    "--add-dir": "More directories Claude can access",
    "--agent": "Agent for the current session. Overrides the 'agent' setting.",
    "--agents": "JSON object defining custom agents, or with --print the path to a file that holds one (e.g. '{\"reviewer\": {\"description\": \"Reviews code\", \"prompt\": \"You are a code reviewer\"}}')",
    "--allow-dangerously-skip-permissions": "Enable bypassing all permission checks as an option, without it being enabled by default. Recommended only for sandboxes with no internet access.",
    "--allowed-tools": "Comma or space-separated list of tool names to allow (e.g. \"Bash(git *) Edit\")",
    "--append-system-prompt": "Add text to the end of the default system prompt",
    "--autocompact": "Auto-compact window size (auto, or at least 100k tokens)",
    "--ax-screen-reader": "Render screen-reader friendly output (flat text, no decorative borders or animations).",
    "--background": "Start the session in the background and return immediately. Prints the id that `claude attach`, `logs`, `stop` and `rm` take; `claude agents` lists them. With --resume <session-id>, continues that session in the background under the same ID, or starts a copy and says so when the session is already running",
    "--bare": "Minimal mode: skip hooks (those defined in settings and by installed plugins; features built into Claude Code and the hooks of your organization's managed plugins are unaffected), LSP, plugin sync, attribution, auto-memory, background prefetches, keychain reads, and CLAUDE.md auto-discovery. Sets CLAUDE_CODE_SIMPLE=1. Anthropic auth is strictly ANTHROPIC_API_KEY or apiKeyHelper via --settings (OAuth and keychain are never read). Third-party providers (Bedrock/Vertex/Foundry) use their own credentials. Skills still resolve via /skill-name. Explicitly provide context via: --system-prompt[-file], --append-system-prompt[-file], --add-dir (CLAUDE.md dirs), --mcp-config, --settings, --agents, --plugin-dir.",
    "--betas": "Beta headers to include in API requests (API key users only)",
    "--brief": "Turn on the SendUserMessage tool, which Claude uses to message you",
    "--chrome": "Turn on Claude in Chrome",
    "--cloud": "Create a cloud session with the given description, or attach to an existing one by session ID or claude.ai/code URL",
    "--continue": "Continue the most recent conversation in the current directory",
    "--dangerously-skip-permissions": "Bypass all permission checks. Recommended only for sandboxes with no internet access.",
    "--debug": "Enable debug mode with optional category filtering (e.g., --debug=hooks,mcp or --debug='!hooks,!mcp')",
    "--debug-file": "Write debug logs to a specific file path (implicitly enables debug mode)",
    "--desktop": "Open in the Claude Desktop app instead of the terminal (with --continue or --resume <id> to pick the session)",
    "--disable-slash-commands": "Disable all skills and commands",
    "--disallowed-tools": "Comma or space-separated list of tool names to deny (e.g. \"Bash(git *) Edit\")",
    "--effort": "Effort level for the current session (low, medium, high, xhigh, max)",
    "--environment": "Create a new cloud session that runs on the given self-hosted environment (ccpool_...).",
    "--exclude-dynamic-system-prompt-sections": "Move per-machine sections (cwd, env info, memory paths, git status) from the system prompt into the first user message. Improves cross-user prompt-cache reuse. Only applies with the default system prompt (ignored with --system-prompt). (default: false)",
    "--fallback-model": "Models to fall back to when the main model is busy or unavailable (comma-separated, in order). The main model is tried again at the start of each turn.",
    "--file": "Files to download at startup. Format: file_id:relative_path (e.g., --file file_abc:doc.txt file_def:img.png)",
    "--fork-session": "When resuming, create a new session ID instead of reusing the original (use with --resume or --continue)",
    "--forward-subagent-text": "Forward subagent text and thinking blocks as assistant/user messages with parent_tool_use_id set (only works with --print and --output-format=stream-json)",
    "--from-pr": "Resume a session linked to a PR by number or URL, or pick from a list (optionally with a search term)",
    "--help": "Display help for command",
    "--ide": "Automatically connect to IDE on startup if exactly one valid IDE is available",
    "--include-hook-events": "Include all hook lifecycle events in the output stream (only works with --output-format=stream-json)",
    "--include-partial-messages": "Include partial message chunks as they arrive (only works with --print and --output-format=stream-json)",
    "--input-format": "Input format (only works with --print): \"text\" (default), or \"stream-json\" (realtime streaming input) (choices: \"text\", \"stream-json\")",
    "--json-schema": "JSON Schema for structured output validation (only works with --print). Example: {\"type\":\"object\",\"properties\":{\"name\":{\"type\":\"string\"}},\"required\":[\"name\"]}",
    "--max-budget-usd": "Maximum dollar amount to spend on API calls (only works with --print)",
    "--mcp-config": "Load MCP servers from JSON files or strings (space-separated)",
    "--model": "Model for the current session. Use an alias for the latest model (e.g. 'fable', 'opus', or 'sonnet') or a model's full name.",
    "--name": "Set a display name for this session (shown in the prompt box, /resume picker, and terminal title). Also names a new cloud session.",
    "--no-chrome": "Turn off Claude in Chrome",
    "--no-session-persistence": "Don't save sessions to disk; they can't be resumed (only works with --print)",
    "--output-format": "Output format (only works with --print): \"text\" (default), \"json\" (single result), or \"stream-json\" (realtime streaming) (choices: \"text\", \"json\", \"stream-json\")",
    "--permission-mode": "Permission mode to use for the session (choices: \"acceptEdits\", \"auto\", \"bypassPermissions\", \"manual\", \"dontAsk\", \"plan\")",
    "--permission-prompts": "Who answers permission prompts with --print: \"host\" (the SDK host or --permission-prompt-tool) or \"none\" (nobody: anything that would prompt is denied automatically; the permission mode still decides everything else) (choices: \"host\", \"none\", default: \"host\")",
    "--plugin-dir": "Load a plugin from a directory or .zip for this session only; a folder of plugins loads each child (repeatable: --plugin-dir A --plugin-dir B.zip) (default: [])",
    "--plugin-url": "Fetch a plugin .zip from a URL for this session only (repeatable: --plugin-url A --plugin-url B) (default: [])",
    "--print": "Print response and exit (useful for pipes). Note: The workspace trust dialog is skipped when Claude is run in non-interactive mode (via -p, or when stdout is not a TTY, e.g. piped or redirected output). Only use this in directories you trust. Settings files that fail validation are silently ignored in this mode (no error dialog is shown).",
    "--prompt-suggestions": "Turn on prompt suggestions. In print/SDK mode, sends a prompt_suggestion message after each turn with a predicted next user prompt (choices: \"true\", \"false\", \"1\", \"0\", \"yes\", \"no\", \"on\", \"off\", preset: \"true\")",
    "--remote-control": "Start an interactive session with Remote Control enabled (optionally named)",
    "--remote-control-session-name-prefix": "Prefix for auto-generated Remote Control session names (default: hostname)",
    "--replay-user-messages": "Re-emit user messages from stdin back on stdout for acknowledgment (only works with --input-format=stream-json and --output-format=stream-json)",
    "--restricted": "Restricted mode: removes the built-in tools that run commands or code (Bash, PowerShell and the other code-running tools) and WebFetch unless --tools names them, and ignores user, project and local settings files (managed settings and --settings still apply; add --strict-mcp-config to skip MCP servers too). Also starts no plugin language servers, confines the file tools to the working directories (--add-dir included), refuses bypassPermissions, and lets only a person or the configured permission handler approve writes to settings, git and tool-configuration files.",
    "--resume": "Resume a conversation by session ID or name, or pick from a list (optionally with a search term)",
    "--safe-mode": "Start with all customizations (CLAUDE.md, skills, installed plugins, hooks, MCP servers, custom commands and agents, output styles, workflows, custom themes, keybindings, and more) disabled — useful for troubleshooting a broken configuration. Admin-managed (policy) settings and the hooks of managed plugins still apply. Auth, model selection, built-in tools and plugins, and permissions work normally. Sets CLAUDE_CODE_SAFE_MODE=1.",
    "--session-id": "Use a specific session ID for the conversation (must be a valid UUID)",
    "--setting-sources": "Comma-separated list of setting sources to load (user, project, local).",
    "--settings": "Settings file or JSON string to load more settings from",
    "--strict-mcp-config": "Only use MCP servers from --mcp-config, ignoring all other MCP configurations",
    "--system-prompt": "System prompt to use for the session",
    "--system-prompt-snapshot": "Record the system prompt once per conversation and reuse it verbatim on every request and resume. on (the default, except under --bare outside cloud and background sessions): the prompt is rendered on the conversation's first request — a --system-prompt or --append-system-prompt included — sent, and recorded; every later request and resume sends the record as-is, even when a later launch passes different text, until the conversation is compacted. off: never record; the prompt is rendered fresh every request (for iterating on prompt text). (choices: \"on\", \"off\")",
    "--teleport": "Resume a teleport session, optionally specify session ID",
    "--tmux": "Create a tmux session for the worktree (requires --worktree). Uses iTerm2 native panes when available; use --tmux=classic for traditional tmux.",
    "--tools": "Built-in tools to make available: \"\" for none, \"default\" for the default set, or tool names (e.g. \"Bash,Edit,Read\")",
    "--verbose": "Override the verbose setting",
    "--version": "Output the version number",
    "--worktree": "Create a git worktree for this session (optionally named)",
    "claude agents": "Manage background agents",
    "claude attach": "Open a background session in this terminal. <id> is the short id that `claude --bg` prints and `claude agents` lists. Part of the session name works too",
    "claude auth": "Manage authentication",
    "claude auto-mode": "Inspect or reset auto mode configuration",
    "claude doctor": "Check the health of your Claude Code installation. Reads settings files in the current directory without a trust prompt. For a full checkup that can also fix issues, run /doctor in a session.",
    "claude gateway": "Run the enterprise auth/telemetry gateway",
    "claude import": "Import config from another AI coding agent into Claude Code",
    "claude install": "Install the Claude Code native build. Use [target] to pick a version (stable, latest, or a version number)",
    "claude logs": "Print a background session's recent terminal output",
    "claude mcp": "Configure and manage MCP servers",
    "claude plugin": "Manage Claude Code plugins",
    "claude purge": "Delete a project's Claude Code data (transcripts, tasks, file history, and its entry in ~/.claude.json) from this computer only",
    "claude respawn": "Restart a background session, or all of them with --all, so it runs the current Claude Code version",
    "claude rm": "If it's safe, remove a background session from the list and delete its worktree. Its conversation is kept: `claude --resume` lists it. Works on sessions that have already exited",
    "claude setup-token": "Set up a long-lived authentication token (requires Claude subscription)",
    "claude stop": "Stop a background session. Its conversation is kept: `claude attach <id>` opens it again, `claude --resume` works once it is stopped",
    "claude ultrareview": "Run a cloud-hosted multi-agent code review of the current branch (or a PR number / base branch) and print the findings",
    "claude update": "Check for updates and install if available; package-manager installs update through the package manager"
  },
  "codex": {
    "codex agents": "Open the agent command center to browse and switch sessions",
    "codex exec": "Run Codex non-interactively [aliases: e]",
    "codex review": "Run a code review non-interactively",
    "codex login": "Manage login",
    "codex logout": "Remove stored authentication credentials",
    "codex mcp": "Manage external MCP servers for Codex",
    "codex plugin": "Manage Codex plugins",
    "codex app-server": "[experimental] Run the app server or related tooling",
    "codex remote-control": "[experimental] Manage the app-server daemon with remote control enabled",
    "codex app": "Launch the Desktop app (opens the app installer if missing)",
    "codex completion": "Generate shell completion scripts",
    "codex update": "Update Codex to the latest version",
    "codex doctor": "Diagnose local Codex installation, config, auth, and runtime health",
    "codex sandbox": "Run commands within a Codex-provided sandbox",
    "codex debug": "Debugging tools",
    "codex apply": "Apply the latest diff produced by Codex agent as a `git apply` to your local working tree [aliases: a]",
    "codex resume": "Resume a previous interactive session (picker by default; use --last to continue the most recent)",
    "codex queue": "Queue a message for an existing session",
    "codex archive": "Archive a saved session by id or session name",
    "codex delete": "Permanently delete a saved session by id or session name",
    "codex migrate-rollouts": "Inspect or migrate legacy local sessions to paginated thread history",
    "codex migrate-nfs-db": "[experimental] Migrate configured SQLite databases to DELETE mode in place",
    "codex unarchive": "Unarchive a saved session by id or session name",
    "codex fork": "Fork a previous interactive session (picker by default; use --last to fork the most recent)",
    "codex cloud": "[EXPERIMENTAL] Browse tasks from Codex Cloud and apply changes locally",
    "codex exec-server": "[EXPERIMENTAL] Run the standalone exec-server service",
    "codex features": "Inspect feature flags",
    "codex help": "Print this message or the help of the given subcommand(s)",
    "--config": "Override a configuration value that would otherwise be loaded from `~/.codex/config.toml`. Use a dotted path (`foo.bar.baz`) to override nested values. The `value` portion is parsed as TOML. If it fails to parse as TOML, the raw string is used as a literal. Examples: - `-c model=\"o3\"` - `-c 'sandbox_permissions=[\"disk-full-read-access\"]'` - `-c shell_environment_policy.inherit=all`",
    "--enable": "Enable a feature (repeatable). Equivalent to `-c features.<name>=true`",
    "--disable": "Disable a feature (repeatable). Equivalent to `-c features.<name>=false`",
    "--remote": "Connect the TUI to a remote app server endpoint. Accepted forms: `ws://host:port`, `wss://host:port`, `unix://`, or `unix://PATH`.",
    "--remote-auth-token-env": "Name of the environment variable containing the bearer token to send to a remote app server websocket",
    "--strict-config": "Error out when config.toml contains fields that are not recognized by this version of Codex",
    "--image": "Optional image(s) to attach to the initial prompt",
    "--model": "Model the agent should use",
    "--oss": "Use open-source provider",
    "--local-provider": "Specify which local provider to use (lmstudio or ollama). If not specified with --oss, will use config default or show selection",
    "--profile": "Layer $CODEX_HOME/<name>.config.toml on top of the base user config",
    "--sandbox": "Select the sandbox policy to use when executing model-generated shell commands [possible values: read-only, workspace-write, danger-full-access]",
    "--approve-for-me": "Route approval requests through automatic review using the workspace-write sandbox",
    "--dangerously-bypass-approvals-and-sandbox": "Skip all confirmation prompts and execute commands without sandboxing. EXTREMELY DANGEROUS. Intended solely for running in environments that are externally sandboxed",
    "--dangerously-bypass-hook-trust": "Run enabled hooks without requiring persisted hook trust for this invocation. DANGEROUS. Intended only for automation that already vets hook sources",
    "--cd": "Tell the agent to use the specified directory as its working root",
    "--worktree": "Run the session in a new managed Git worktree",
    "--add-dir": "Additional directories that should be writable alongside the primary workspace",
    "--ask-for-approval": "Configure when the model requires human approval before executing a command Possible values: - on-request: The model decides when to ask the user for approval - never:      Never ask for user approval Execution failures are immediately returned to the model",
    "--search": "Enable live web search. When enabled, the native Responses `web_search` tool is available to the model (no per‑call approval)",
    "--no-alt-screen": "Disable alternate screen mode Runs the TUI in inline mode, preserving terminal scrollback history.",
    "--no-daemon": "Run without the shared background server, even if it is already running",
    "--help": "Print help (see a summary with '-h')",
    "--version": "Print version"
  }
};
const codexSlash=["model","effort","reasoning","fast","permissions","status","usage","debug-config","warnings","goal","rename","archive","delete","resume","logout","mcp","skills","plugins","apps","hooks","experimental","memories","import","compact","review","init","plan","side","mention","diff","copy","export","recap","new","clear","fork","cd","pwd","app","codex","ide","setup-default-sandbox","config","keymap","vim","agents","subagents","exit","approve","feedback","presets","daybreak","voice","ps","stop","raw","statusline","title","theme","pets","tui","worktree","daemon","cloud","cloud-environment","ide-context","local","project"]
;
const {spawn} = require('child_process');
const readline = require('readline');
const path = require('path');
const os = require('os');
const fs = require('fs');
function env() {
  const home = os.homedir();
  return {...process.env, PATH: [process.env.PATH, path.join(home,'.local','bin'), path.join(home,'.claude','local'), path.join(home,'.cargo','bin'), '/opt/homebrew/bin','/usr/local/bin'].filter(Boolean).join(path.delimiter)};
}
const VERSION='1.6.0';
const imageTypes={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp'};
function mimeOf(name){const ext=String(name).split('.').pop().toLowerCase();return imageTypes[ext]||(ext==='pdf'?'application/pdf':'');}
// Folders AI cannot access: vault-relative paths without leading or trailing slashes.
function blockedFolders(list){return [...new Set((list||[]).map(f=>String(f).replace(/\\/g,'/').replace(/\/{2,}/g,'/').replace(/^\/+|\/+$/g,'').trim()).filter(f=>f && f!=='.'))];}
// Claude Code permission rules take an absolute path after "//", in POSIX form (C:\x is /c/x).
function rulePath(abs){const p=abs.replace(/\\/g,'/'),m=/^([A-Za-z]):\//.exec(p);return '//'+(m?m[1].toLowerCase()+p.slice(2):p.replace(/^\/+/,''));}
// Read and Edit deny rules cover Claude Code's file tools. Commands run in Claude Code's sandbox, which cannot
// see the folders, and may not leave it. Where that sandbox does not exist (Windows), commands are turned off.
function claudeGuard(cwd,folders){
  if(!folders.length)return null;
  const abs=folders.map(f=>path.join(cwd,f));
  const deny=abs.flatMap(a=>['Read','Edit'].map(t=>t+'('+rulePath(a)+'/**)'));
  const sandboxed=process.platform==='darwin'||process.platform==='linux';
  if(!sandboxed)deny.push('Bash','PowerShell');
  const settings={permissions:{deny}};
  if(sandboxed)settings.sandbox={enabled:true,failIfUnavailable:true,autoAllowBashIfSandboxed:false,allowUnsandboxedCommands:false,network:{allowedDomains:['*'],allowLocalBinding:true,allowAllUnixSockets:true},filesystem:{denyRead:abs,denyWrite:abs}};
  // macOS: without the system's certificate trust service, gh and other Go programs fail every HTTPS request
  // ("x509: OSStatus -26276"), so GitHub looks signed out. The network is open to all domains already.
  if(process.platform==='darwin')settings.sandbox.enableWeakerNetworkIsolation=true;
  return JSON.stringify(settings);
}
// Codex: a permission profile like workspace-write in which the folders have no access at all.
function codexGuard(folders){
  if(!folders.length)return null;
  const name='claude-note-cli';
  return {default_permissions:name,permissions:{[name]:{filesystem:{':root':'read',':tmpdir':'write',':workspace_roots':{'.':'write',...Object.fromEntries(folders.map(f=>[f,'none']))}}}}};
}
// Text that is file content or prose rather than a path: an edit's old and new text, a file being written,
// a diff, a task description. A word in it that happens to equal a folder name does not name the folder.
const proseKeys=new Set(['content','old_string','new_string','new_source','diff','unified_diff','description','prompt','plan','reason','questions','todos','query','text']);
// Every path-like string (and object key) in an approval request, so a request naming a blocked folder is refused.
function texts(v,out=[]){
  if(typeof v==='string')out.push(v);
  else if(Array.isArray(v))for(const x of v)texts(x,out);
  else if(v && typeof v==='object')for(const [k,x] of Object.entries(v)){
    if(proseKeys.has(k))continue;
    // Grep's pattern is a regular expression; Glob's is a path pattern and has a slash or a wildcard.
    if(k==='pattern' && typeof x==='string' && !/[/*]/.test(x))continue;
    out.push(k);texts(x,out);
  }
  return out;
}
// A request names a blocked folder when it holds a path inside that folder of the vault: the absolute path
// (also with ~ for the home folder or with escaped spaces), or a path relative to the vault such as
// Private, ./Private/a.md or "Private/**". A word that is only spelled like the folder, such as /private/tmp
// on macOS or the keyword private in a command, is not the folder, so Allow all requests still allows it.
function blockedHit(details,folders,cwd){
  if(!folders.length)return null;
  const fold=x=>{x=String(x).replace(/\\/g,'/');return process.platform==='linux'?x:x.toLowerCase();};
  const strings=texts(details).map(fold);
  const base=fold(cwd).replace(/\/+$/,'');
  const own=typeof details?.cwd==='string'?fold(details.cwd).replace(/\/+$/,''):'';
  const roots=[...new Set([base,own].filter(r=>r===base||r.startsWith(base+'/')))];
  const home=fold(os.homedir()).replace(/\/+$/,'');
  const absolute=x=>x.startsWith('/')||/^[a-z]:\//i.test(x);
  const join=(root,rel)=>path.posix.normalize(root+'/'+rel);
  const within=(x,dir)=>x===dir||x.startsWith(dir+'/');
  const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const end='(?=$|[^\\p{L}\\p{N}_.-])';
  return folders.find(f=>{
    const dir=join(base,fold(f));
    // Absolute forms are searched in the whole text, since a vault path may contain spaces.
    // A space escaped for the shell (\ ) reads as "/ " here, because backslashes were turned into slashes.
    const tilde=home && within(dir,home)?'~'+dir.slice(home.length):null;
    const forms=[dir,tilde].filter(Boolean).flatMap(x=>[x,x.replace(/ /g,'/ ')]);
    const re=new RegExp('(?:'+[...new Set(forms)].map(esc).join('|')+')'+end,'mu');
    if(strings.some(t=>re.test(t)))return true;
    // Relative forms are single words, split at spaces, quotes, brackets and shell punctuation.
    for(const t of strings)for(let w of t.split(/[\s'"`()[\]{}<>|;&,=]+/)){
      if(!w || absolute(w) || w.startsWith('~') || /^[a-z][a-z0-9+.-]*:/i.test(w))continue;
      w=w.replace(/^(?:\*\*\/)+/,'');
      if(roots.some(r=>within(join(r,w),dir)))return true;
    }
    return false;
  })||null;
}
// The shell command of a Claude Code Bash request or a Codex command approval, or null.
function shellCommand(tool,details){
  if(!['Bash','item/commandExecution/requestApproval'].includes(tool))return null;
  let c=details?.command;
  if(Array.isArray(c))c=c.length===3 && /(^|\/)(ba|z)?sh$/.test(c[0]) && /^-l?c$/.test(c[1])?c[2]:c.join(' ');
  return typeof c==='string' && c.trim()?c.trim():null;
}
// Commands that wait for a person at a terminal (sign-ins, passwords). The panel has no terminal, so these are
// offered to run in the Terminal app even while Allow all requests is on.
const interactiveCommand=/(^|[\s;&|(])(gh\s+auth\s+(login|refresh)|npm\s+(login|adduser)|docker\s+login|gcloud\s+auth\s+(login|application-default\s+login)|az\s+login|firebase\s+login|vercel\s+login|netlify\s+login|ssh-keygen|ssh-copy-id|sudo|passwd)(?=$|[\s;&|)])/;
const terminalApp=process.platform==='darwin';
const terminalSent='The user chose to run this command in the macOS Terminal app, because it needs an interactive terminal. Do not run it again. Wait for the user to tell you the result.';
// Opens a new window of the macOS Terminal app in the vault, with the user's login shell, and runs the command
// there when one is given. The window stays open at a prompt afterwards. Never invokes a shell from Obsidian.
function openTerminal(cwd,command){
  if(!terminalApp)return Promise.reject(Error('macOS only'));
  const q=x=>"'"+String(x).replace(/'/g,"'\\''")+"'";
  let target=cwd;
  if(command){
    const shell='"${SHELL:-/bin/zsh}"';
    target=path.join(os.tmpdir(),'claude-note-cli-'+crypto.randomUUID()+'.command');
    fs.writeFileSync(target,'#!/bin/sh\nrm -f "$0"\ncd '+q(cwd)+' || exit 1\nexec '+shell+' -l -i -c '+q(command+'\nexec '+shell+' -l -i')+'\n',{mode:0o700});
  }
  return new Promise((ok,fail)=>require('child_process').execFile('open',['-a','Terminal',target],{windowsHide:true},e=>e?fail(e):ok()));
}
function fileList(files){return files.length?'\n\nAttached files (saved in the vault):\n'+files.map(f=>'- '+f.path).join('\n'):'';}
// Secrets live in Obsidian's secret storage; keys saved by version 1.0 (prefix "note-cli-") are still read.
function secret(app,name){const s=app.secretStorage;return s.getSecret('claude-note-cli-'+name)||s.getSecret('note-cli-'+name)||'';}
function setSecret(app,name,value){app.secretStorage.setSecret('claude-note-cli-'+name,value);}
// Claude Code prefers ANTHROPIC_API_KEY over a claude.ai sign-in when both exist.
function claudeEnv(p){
  const e=env(),mode=p.s.claudeAuth;
  if(mode==='subscription'){delete e.ANTHROPIC_API_KEY;delete e.ANTHROPIC_AUTH_TOKEN;}
  if(mode==='apikey'){
    const key=secret(p.app,'anthropic')||e.ANTHROPIC_API_KEY;
    if(!key)throw Error(p.t('anthropicKey'));
    e.ANTHROPIC_API_KEY=key;
  }
  return e;
}
// codex app-server ignores OPENAI_API_KEY, so API-key mode signs in through the protocol
// inside a private CODEX_HOME and leaves the ChatGPT sign-in in ~/.codex untouched.
function codexLaunch(p){
  if(p.s.codexAuth!=='apikey')return {env:env()};
  const apiKey=secret(p.app,'openai')||process.env.OPENAI_API_KEY;
  if(!apiKey)throw Error(p.t('openaiKey'));
  const home=path.join(os.homedir(),'.claude-note-cli','codex');
  fs.mkdirSync(home,{recursive:true,mode:0o700});
  const source=path.join(process.env.CODEX_HOME||path.join(os.homedir(),'.codex'),'config.toml'),dest=path.join(home,'config.toml');
  try{const a=fs.statSync(source);let b=null;try{b=fs.statSync(dest);}catch{}if(!b||a.mtimeMs>b.mtimeMs)fs.copyFileSync(source,dest);}catch{}
  return {env:{...env(),CODEX_HOME:home},apiKey,home};
}
function executable(name, custom) {
  if(custom) return custom;
  return name;
}
// One newline-delimited transport per turn. Never invoke a shell.
function wire(ctx, args, handle, init) {
  return new Promise((resolve,reject)=>{
    const proc = spawn(executable(ctx.provider, ctx.binary),args,{cwd:ctx.cwd,env:ctx.env||env(),windowsHide:true,stdio:'pipe'});
    let done=false, tail='', seq=0;
    const pending=new Map();
    const lines=readline.createInterface({input:proc.stdout,crlfDelay:Infinity});
    const write = obj=>{if(!done) proc.stdin.write(JSON.stringify(obj)+'\n');};
    function finish(error, value) {
      if(done) return;
      done=true;
      ctx.signal.removeEventListener('abort',cancel);
      lines.close();
      for(const q of pending.values()) q.reject(error || Error('Closed'));
      pending.clear();
      // Signal completion even when Electron supplies DOM-style timer IDs.
      // EOF gives the CLI time to flush its resumable session to disk.
      proc.stdin.end();
      if(error) proc.kill();
      const kill=require('node:timers').setTimeout(()=>{
        if(proc.exitCode===null && proc.signalCode===null) proc.kill('SIGKILL');
      },3000);
      kill.unref();
      proc.once('close',()=>require('node:timers').clearTimeout(kill));
      if(error) reject(error); else resolve(value);
    }
    const cancel=()=>finish(Error(ctx.t('stopped')));
    function rpc(method,params) {
      return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});write({id,method,params});});
    }
    const api={write,rpc,ok:v=>finish(null,v),fail:e=>finish(e)};
    proc.on('error',e=>finish(e));
    proc.stdin.on('error',e=>finish(e));
    proc.stderr.on('data',d=>{tail=(tail+d).slice(-2500);});
    proc.on('close',code=>finish(Error(tail.trim() || ctx.provider+' exited ('+code+')')));
    lines.on('line',line=>{
      try {
        const m=JSON.parse(line);
        if(m.id!=null && !m.method && pending.has(m.id)){
          const q=pending.get(m.id);pending.delete(m.id);
          if(m.error) q.reject(Error(m.error.message)); else q.resolve(m.result);
        } else Promise.resolve(handle(m,api)).catch(e=>finish(e));
      } catch(e){finish(e);}
    });
    if(ctx.signal.aborted) return cancel();
    ctx.signal.addEventListener('abort',cancel,{once:true});
    Promise.resolve().then(()=>init(api)).catch(e=>finish(e));
  });
}
// "Always allow" remembers a category of requests, not one exact request, and every request can be remembered:
// a command prefix for each part of a shell command, a folder for edits, a folder tree for reads,
// a web domain, or a tool name. A request runs without asking only when every part it needs is covered.
// Commands whose parts cannot be read safely (for example $(…) or backticks) are remembered as the exact command.
// Commands whose second word chooses what they do, so the prefix keeps two words (git status, npm run).
const subcommandTools=new Set('git npm pnpm yarn npx cargo go docker kubectl brew pip pip3 uv poetry gh make dotnet mvn gradle swift xcodebuild terraform helm rustup composer bundle rails flutter dart conda'.split(' '));
// Wrappers run the command after them, so the prefix also names that command (sudo rm, xargs grep).
const wrapperTools=new Set('sudo doas env nohup time nice timeout xargs exec command'.split(' '));
// Interpreters run a script, so the prefix names the script (python3 build.py); inline code is remembered exactly.
const interpreterTools=new Set('sh bash zsh fish dash ksh node nodejs deno bun python python3 python2 perl ruby php lua osascript pwsh powershell'.split(' '));
// Splits a shell command into its parts at unquoted &&, ||, ;, |, & and newlines, and each part into words.
// Returns null when the command cannot be read safely.
function shellParts(command){
  const text=String(command||'');
  const parts=[];let words=[],word='',has=false,q='';
  const endWord=()=>{if(has)words.push(word);word='';has=false;};
  const endPart=()=>{endWord();if(words.length)parts.push(words);words=[];};
  for(let i=0;i<text.length;i++){
    const c=text[i],n=text[i+1];
    if(q==="'"){if(c==="'")q='';else word+=c;continue;}
    if(q==='"'){
      if(c==='"')q='';
      else if(c==='`'||c==='$'&&n==='(')return null;
      else if(c==='\\'&&n!=null){word+=n;i++;}
      else word+=c;
      continue;
    }
    if(c==="'"||c==='"'){q=c;has=true;continue;}
    if(c==='\\'&&n!=null){if(n!=='\n'){word+=n;has=true;}i++;continue;}
    if(c==='`'||c==='$'&&n==='('||(c==='<'||c==='>')&&n==='(')return null;
    if(c===' '||c==='\t'){endWord();continue;}
    if(c==='\n'||c===';'){endPart();continue;}
    if(c==='&'||c==='|'){
      // 2>&1, &> and >| are redirections, not separators.
      if(c==='&'&&(word.endsWith('>')||word.endsWith('<')||n==='>')){word+=c;has=true;continue;}
      if(c==='|'&&word.endsWith('>')){word+=c;has=true;continue;}
      endPart();if(n===c)i++;continue;
    }
    word+=c;has=true;
  }
  if(q)return null;
  endPart();
  return parts.length?parts:null;
}
const shellKeywords=new Set('for while until if then else elif fi do done case esac select function [[ ]] { } ( ) ! time coproc'.split(' '));
function wordPrefix(w){
  let i=0;
  while(i<w.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(w[i]))i++;
  if(i)return null; // VAR=value cmd: remembered exactly
  const head=path.basename(w[0]);
  if(wrapperTools.has(head)){
    let j=1;while(j<w.length && (w[j].startsWith('-')||/^[A-Za-z_][A-Za-z0-9_]*=/.test(w[j])||head==='timeout'&&/^\d/.test(w[j])))j++;
    if(j>=w.length)return w.slice();
    const rest=wordPrefix(w.slice(j));
    return rest?[...w.slice(0,j),...rest]:null;
  }
  if(interpreterTools.has(head)){
    if(w.length===1)return w.slice();
    return w[1].startsWith('-')?null:w.slice(0,2);
  }
  if(subcommandTools.has(head)){
    if(w.length===1)return w.slice();
    return w[1].startsWith('-')?null:w.slice(0,2);
  }
  // find with -exec, -execdir, -ok or -delete runs or deletes, so it is remembered exactly.
  if(head==='find' && w.some(x=>/^-(exec|execdir|ok|okdir|delete)$/.test(x)))return null;
  return w.slice(0,1);
}
function commandNeeds(base,command,suggested){
  let parts=shellParts(command);
  // Loops, conditionals, subshells and groups are remembered as the exact command.
  if(parts && parts.some(w=>shellKeywords.has(w[0])||w.some(x=>/^[({]|[)}]$/.test(x))))parts=null;
  if(!parts)return [{...base,kind:'commandExact',words:[String(command||'').trim()]}];
  const sug=(suggested||[]).filter(x=>typeof x==='string' && /^[^*?]+(:\*| \*)$/.test(x)).map(x=>x.replace(/(:\*| \*)$/,'').trim().split(/\s+/));
  const seen=new Set(),needs=[];
  for(const w of parts){
    // Claude Code's own suggestion (for example "npm run *") is used when it is a prefix of this part.
    const prefix=sug.find(sp=>sp.length<=w.length && sp.every((x,i)=>w[i]===x)) || wordPrefix(w);
    const need=prefix?{...base,kind:'command',prefix}:{...base,kind:'commandExact',words:w};
    const id=JSON.stringify(need);
    if(!seen.has(id)){seen.add(id);needs.push(need);}
  }
  return needs;
}
function inside(child,folder){
  const rel=path.relative(folder,child);
  return rel==='' || !!rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}
function shellScript(command){
  // Codex sends either a string or an argv list such as ["bash","-lc","git status"].
  if(Array.isArray(command)){
    if(command.length===3 && /^(ba|z|)sh$/.test(path.basename(command[0])) && /^-l?c$/.test(command[1])) return command[2];
    return command.map(x=>/^[\w@%+=:,./-]+$/.test(x)?x:"'"+String(x).replace(/'/g,"'\\''")+"'").join(' ');
  }
  return command;
}
const editTools=new Set(['Edit','Write','MultiEdit','NotebookEdit']);
const readTools=new Set(['Read','Grep','Glob','LS']);
const exactNeed=(provider,tool,input)=>{
  const text=JSON.stringify(input);
  return [{provider,kind:'exact',tool,hash:crypto.createHash('sha256').update(text).digest('hex'),label:text.length>120?text.slice(0,119)+'…':text}];
};
// Returns what "Always allow" saves for this request: a list of rules, all of which must match.
function grantNeeds(provider,tool,input,cwd,suggestions){
  input=input||{};
  if(provider==='claude'){
    if(tool==='Bash' || tool==='PowerShell'){
      const sug=(suggestions||[]).flatMap(x=>x?.type==='addRules'?x.rules||[]:[]).filter(r=>r.toolName===tool).map(r=>r.ruleContent);
      return typeof input.command==='string'?commandNeeds({provider,tool},input.command,sug):exactNeed(provider,tool,input);
    }
    if(editTools.has(tool)){
      const file=input.file_path||input.notebook_path;
      return typeof file==='string'?[{provider,kind:'editFolder',tool:'edit',folder:path.dirname(path.resolve(cwd,file))}]:exactNeed(provider,tool,input);
    }
    if(readTools.has(tool)){
      const target=input.file_path||input.path||cwd;
      if(typeof target!=='string')return exactNeed(provider,tool,input);
      const abs=path.resolve(cwd,target);
      return [{provider,kind:'readTree',tool:'read',folder:tool==='Read'?path.dirname(abs):abs}];
    }
    if(tool==='WebFetch'){
      try{const host=new URL(input.url).hostname;if(host)return [{provider,kind:'domain',tool,host}];}catch{}
      return exactNeed(provider,tool,input);
    }
    return [{provider,kind:'tool',tool}];
  }
  if(provider==='codex'){
    if(tool==='item/commandExecution/requestApproval' && input.command!=null)
      return commandNeeds({provider,tool,cwd:input.cwd?path.resolve(input.cwd):''},shellScript(input.command));
    if(tool==='item/fileChange/requestApproval'){
      const files=(input.changes||[]).map(c=>c?.path).filter(x=>typeof x==='string');
      const base=input.grantRoot||cwd;
      if(files.length)return [...new Set(files.map(f=>path.dirname(path.resolve(base,f))))].map(folder=>({provider,kind:'editFolder',tool:'edit',folder}));
    }
  }
  return exactNeed(provider,tool,input);
}
function grantMatches(rule,req){
  if(!rule || typeof rule!=='object' || !req || rule.provider!==req.provider || rule.kind!==req.kind)return false;
  if(rule.kind==='command')return rule.tool===req.tool && (rule.cwd||'')===(req.cwd||'') && req.prefix.length>=rule.prefix.length && rule.prefix.every((x,i)=>req.prefix[i]===x);
  if(rule.kind==='commandExact')return rule.tool===req.tool && (rule.cwd||'')===(req.cwd||'') && JSON.stringify(rule.words)===JSON.stringify(req.words);
  if(rule.kind==='editFolder')return rule.folder===req.folder;
  if(rule.kind==='readTree')return inside(req.folder,rule.folder);
  if(rule.kind==='domain')return rule.host===req.host;
  if(rule.kind==='tool')return rule.tool===req.tool;
  if(rule.kind==='exact')return rule.tool===req.tool && rule.hash===req.hash;
  return false;
}
function claude(ctx){
  const args=['-p','--input-format','stream-json','--output-format','stream-json','--verbose','--permission-mode','default','--permission-prompt-tool','stdio'];
  if(ctx.model) args.push('--model',ctx.model);
  if(ctx.effort) args.push('--effort',ctx.effort);
  if(ctx.session.id) args.push('--resume',ctx.session.id);
  const guard=claudeGuard(ctx.cwd,ctx.blocked||[]);
  if(guard) args.push('--settings',guard);
  let finalText='';
  const files=ctx.files||[];
  // Images go inline; every file is also saved in the vault and listed by path for the Read tool.
  const images=files.filter(f=>f.mime.startsWith('image/') && f.data.length<=5000000);
  const content=files.length?[{type:'text',text:ctx.prompt+fileList(files)},...images.map(f=>({type:'image',source:{type:'base64',media_type:f.mime,data:f.data.toString('base64')}}))]:ctx.prompt;
  return wire(ctx,args,async(m,api)=>{
    if(m.type==='system' && m.subtype==='init') ctx.session.id=m.session_id;
    if(m.type==='assistant'){
      const parts=(m.message?.content||[]).filter(c=>c.type==='text').map(c=>c.text);
      if(parts.length){const text=parts.join('\n');ctx.preview(text);if(m.message?.stop_reason==='end_turn')finalText=text;}
    }
    if(m.type==='control_request'){
      const r=m.request;
      const verdict=r.subtype==='can_use_tool' && await ctx.approve(r.tool_name,r.input,r.input,r.permission_suggestions);
      const response=verdict===true?{behavior:'allow',updatedInput:r.input}:{behavior:'deny',message:typeof verdict==='string'?verdict:ctx.t('deny')};
      api.write({type:'control_response',response:{subtype:'success',request_id:m.request_id,response}});
    }
    if(m.type==='result'){
      if(m.is_error || m.subtype!=='success') throw Error(m.result || m.errors?.join('\n') || m.subtype);
      api.ok(m.result || finalText);
    }
  },api=>api.write({type:'user',session_id:'',parent_tool_use_id:null,message:{role:'user',content}}));
}
function codex(ctx){
  const items=new Map(), drafts=new Map(), changes=new Map();
  let reviewText='';const compact=ctx.prompt==='/compact';
  // A thread lives in one CODEX_HOME; switching sign-in starts a new one.
  if(ctx.session.home!==ctx.home){ctx.session.id=null;ctx.session.home=ctx.home;}
  return wire(ctx,['app-server'],async(m,api)=>{
    const p=m.params||{};
    if(m.id!=null){
      const perm=m.method==='item/permissions/requestApproval';
      const cmd=m.method==='item/commandExecution/requestApproval';
      const edit=m.method==='item/fileChange/requestApproval';
      if(!(perm || cmd || edit)){
        api.write({id:m.id,error:{code:-32601,message:'Unsupported request: '+m.method}});return;
      }
      let scope;
      if(perm) scope={cwd:p.cwd,permissions:p.permissions};
      if(cmd && p.command) scope={cwd:p.cwd,command:p.command,network:p.networkApprovalContext,environment:p.environmentId};
      if(edit && changes.get(p.itemId)?.length) scope={grantRoot:p.grantRoot,changes:changes.get(p.itemId)};
      const allowed=(await ctx.approve(m.method,{...p,...scope},scope))===true;
      api.write({id:m.id,result:perm?{permissions:allowed?p.permissions:{},scope:'turn'}:{decision:allowed?'accept':'decline'}});
    } else if(m.method==='item/started' && p.item.type==='fileChange') changes.set(p.item.id,p.item.changes);
    else if(m.method==='item/agentMessage/delta'){
      drafts.set(p.itemId,(drafts.get(p.itemId)||'')+p.delta);
      ctx.preview(drafts.get(p.itemId));
    } else if(m.method==='item/completed' && p.item.type==='agentMessage') items.set(p.item.id,p.item);
    else if(m.method==='item/completed' && p.item.type==='exitedReviewMode') reviewText=p.item.review;
    else if(m.method==='turn/completed'){
      if(p.turn.status!=='completed') throw Error(p.turn.error?.message || p.turn.status);
      const all=[...items.values()];
      const finals=all.filter(i=>i.phase==='final_answer');
      api.ok(reviewText || (finals.length?finals:all.filter(i=>!i.phase).slice(-1)).map(i=>i.text).join('\n\n') || (compact?ctx.t('done'):''));
    }
  },async api=>{
    await api.rpc('initialize',{clientInfo:{name:'claude_note_cli',title:'Claude Note CLI',version:VERSION},capabilities:{experimentalApi:true}});
    api.write({method:'initialized'});
    if(ctx.apiKey)await api.rpc('account/login/start',{type:'apiKey',apiKey:ctx.apiKey});
    const opts={cwd:ctx.cwd,approvalPolicy:'on-request'};
    const guard=codexGuard(ctx.blocked||[]);
    if(guard)opts.config=guard;else opts.sandbox='workspace-write';
    if(ctx.model) opts.model=ctx.model;
    const thread=ctx.session.id?await api.rpc('thread/resume',{...opts,threadId:ctx.session.id}):await api.rpc('thread/start',opts);
    ctx.session.id=thread.thread.id;
    if(compact){await api.rpc('thread/compact/start',{threadId:ctx.session.id});return;}
    if(/^\/review(?:\s|$)/.test(ctx.prompt)){
      const tail=ctx.prompt.slice(7).trim();
      const target=tail?{type:'custom',instructions:tail}:{type:'uncommittedChanges'};
      await api.rpc('review/start',{threadId:ctx.session.id,target,delivery:'inline'});return;
    }
    const files=ctx.files||[];
    const input=[{type:'text',text:ctx.prompt+fileList(files),text_elements:[]},...files.filter(f=>f.mime.startsWith('image/')).map(f=>({type:'localImage',path:f.abs}))];
    const turn={threadId:ctx.session.id,input};
    if(ctx.effort) turn.effort=ctx.effort;
    await api.rpc('turn/start',turn);
  });
}
async function router(ctx){
  const key=ctx.key || process.env.OPENROUTER_API_KEY;
  if(!key) throw Error(ctx.t('key'));
  let text=ctx.prompt;const parts=[];
  for(const f of ctx.files||[]){
    const url='data:'+f.mime+';base64,'+f.data.toString('base64');
    if(f.mime.startsWith('image/'))parts.push({type:'image_url',image_url:{url}});
    else if(f.mime==='application/pdf')parts.push({type:'file',file:{filename:f.name,file_data:url}});
    else{
      let body;
      try{if(f.data.length>300000)throw 0;body=new TextDecoder('utf-8',{fatal:true}).decode(f.data);}
      catch{throw Error(ctx.t('unsupported')+': '+f.name);}
      text+='\n\n'+f.name+':\n````\n'+body+'\n````';
    }
  }
  const messages=[...ctx.session.messages,{role:'user',content:parts.length?[{type:'text',text},...parts]:text}];
  const body={model:ctx.model || 'openrouter/auto',messages};
  if(ctx.effort) body.reasoning={effort:ctx.effort};
  const res=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),signal:ctx.signal});
  const json=await res.json();if(!res.ok || json.error) throw Error(json.error?.message || 'HTTP '+res.status);
  const answer=json.choices?.[0]?.message?.content;
  if(typeof answer!=='string'||!answer.trim()) throw Error(ctx.t('empty'));
  ctx.session.messages=[...messages,{role:'assistant',content:answer}];
  return answer;
}

const ids='panel provider model effort auto history time note none send stop mic submit user allow deny always reset done stopped empty key cli voiceModel settings help fresh choose on off retry'.split(' ');
const words={
en:'Terminal|Provider|Model|Thinking effort|Automatic|Write to note|Answer timestamps|Note|No note|Send|Stop|Dictate|Type a message…|You|Allow|Deny|Always allow|Forget approvals|Done|Stopped|No answer received|OpenRouter API key|CLI executable|Whisper model (.bin)|Settings|Show commands.|Start a new conversation.|Choose a value.|On|Off|Retry saving',
ja:'ターミナル|接続先|モデル|思考量|自動|ノートに書く|回答の日時|ノート|ノート未選択|送信|停止|音声入力|メッセージを入力…|あなた|許可|拒否|常に許可|記憶した許可を消去|完了|停止しました|回答を受信できませんでした|OpenRouter APIキー|CLI実行ファイル|Whisperモデル（.bin）|設定|コマンド一覧を表示します。|新しい会話を始めます。|値を選択します。|オン|オフ|保存を再試行',
de:'Terminal|Anbieter|Modell|Denkaufwand|Automatisch|In Notiz schreiben|Zeitstempel|Notiz|Keine Notiz|Senden|Stoppen|Diktieren|Nachricht eingeben…|Sie|Erlauben|Ablehnen|Immer erlauben|Freigaben löschen|Fertig|Gestoppt|Keine Antwort erhalten|OpenRouter-API-Schlüssel|CLI-Programm|Whisper-Modell (.bin)|Einstellungen|Befehle anzeigen.|Neues Gespräch beginnen.|Wert auswählen.|Ein|Aus|Speichern wiederholen',
es:'Terminal|Proveedor|Modelo|Esfuerzo de razonamiento|Automático|Escribir en la nota|Fecha y hora|Nota|Sin nota|Enviar|Detener|Dictar|Escribe un mensaje…|Tú|Permitir|Denegar|Permitir siempre|Borrar permisos|Listo|Detenido|Sin respuesta|Clave API de OpenRouter|Ejecutable CLI|Modelo Whisper (.bin)|Ajustes|Muestra los comandos.|Inicia una conversación.|Elige un valor.|Sí|No|Reintentar guardado',
fr:'Terminal|Fournisseur|Modèle|Effort de réflexion|Automatique|Écrire dans la note|Horodatage|Note|Aucune note|Envoyer|Arrêter|Dicter|Saisir un message…|Vous|Autoriser|Refuser|Toujours autoriser|Effacer les autorisations|Terminé|Arrêté|Aucune réponse reçue|Clé API OpenRouter|Exécutable CLI|Modèle Whisper (.bin)|Paramètres|Afficher les commandes.|Commencer une conversation.|Choisir une valeur.|Activé|Désactivé|Réessayer la sauvegarde',
id:'Terminal|Penyedia|Model|Upaya penalaran|Otomatis|Tulis ke catatan|Waktu jawaban|Catatan|Tanpa catatan|Kirim|Hentikan|Dikte|Ketik pesan…|Anda|Izinkan|Tolak|Selalu izinkan|Hapus izin|Selesai|Dihentikan|Tidak ada jawaban|Kunci API OpenRouter|Program CLI|Model Whisper (.bin)|Pengaturan|Tampilkan perintah.|Mulai percakapan baru.|Pilih nilai.|Aktif|Nonaktif|Coba simpan lagi',
it:'Terminale|Fornitore|Modello|Sforzo di ragionamento|Automatico|Scrivi nella nota|Data e ora|Nota|Nessuna nota|Invia|Ferma|Detta|Scrivi un messaggio…|Tu|Consenti|Nega|Consenti sempre|Cancella autorizzazioni|Fatto|Interrotto|Nessuna risposta|Chiave API OpenRouter|Eseguibile CLI|Modello Whisper (.bin)|Impostazioni|Mostra i comandi.|Avvia una conversazione.|Scegli un valore.|Sì|No|Riprova a salvare',
ko:'터미널|제공자|모델|추론 강도|자동|노트에 쓰기|응답 날짜 및 시간|노트|노트 없음|전송|중지|음성 입력|메시지 입력…|사용자|허용|거부|항상 허용|저장된 권한 지우기|완료|중지됨|응답이 없습니다|OpenRouter API 키|CLI 실행 파일|Whisper 모델 (.bin)|설정|명령 목록을 표시합니다.|새 대화를 시작합니다.|값을 선택합니다.|켜기|끄기|저장 다시 시도',
'pt-BR':'Terminal|Provedor|Modelo|Esforço de raciocínio|Automático|Escrever na nota|Data e hora da resposta|Nota|Sem nota|Enviar|Parar|Ditar|Digite uma mensagem…|Você|Permitir|Negar|Sempre permitir|Limpar permissões|Concluído|Interrompido|Nenhuma resposta|Chave de API do OpenRouter|Executável da CLI|Modelo Whisper (.bin)|Configurações|Mostra os comandos.|Inicia uma conversa.|Escolha um valor.|Ligado|Desligado|Tentar salvar novamente',
tr:'Terminal|Sağlayıcı|Model|Akıl yürütme düzeyi|Otomatik|Nota yaz|Yanıt zamanı|Not|Not yok|Gönder|Durdur|Dikte|İleti yazın…|Siz|İzin ver|Reddet|Her zaman izin ver|İzinleri temizle|Tamam|Durduruldu|Yanıt alınamadı|OpenRouter API anahtarı|CLI yürütülebilir dosyası|Whisper modeli (.bin)|Ayarlar|Komutları gösterir.|Yeni konuşma başlatır.|Bir değer seçin.|Açık|Kapalı|Kaydetmeyi yeniden dene',
uk:'Термінал|Постачальник|Модель|Глибина міркування|Автоматично|Писати в нотатку|Час відповіді|Нотатка|Нотатку не вибрано|Надіслати|Зупинити|Диктувати|Введіть повідомлення…|Ви|Дозволити|Відхилити|Завжди дозволяти|Очистити дозволи|Готово|Зупинено|Відповідь не отримано|Ключ API OpenRouter|Виконуваний файл CLI|Модель Whisper (.bin)|Налаштування|Показати команди.|Почати нову розмову.|Вибрати значення.|Увімк.|Вимк.|Повторити збереження',
vi:'Thiết bị đầu cuối|Nhà cung cấp|Mô hình|Mức suy luận|Tự động|Viết vào ghi chú|Thời gian trả lời|Ghi chú|Chưa chọn ghi chú|Gửi|Dừng|Nhập bằng giọng nói|Nhập tin nhắn…|Bạn|Cho phép|Từ chối|Luôn cho phép|Xóa quyền đã lưu|Xong|Đã dừng|Không nhận được câu trả lời|Khóa API OpenRouter|Tệp thực thi CLI|Mô hình Whisper (.bin)|Cài đặt|Hiển thị lệnh.|Bắt đầu hội thoại mới.|Chọn một giá trị.|Bật|Tắt|Thử lưu lại',
'zh-CN':'终端|服务商|模型|推理强度|自动|写入笔记|回答时间|笔记|未选择笔记|发送|停止|语音输入|输入消息…|你|允许|拒绝|总是允许|清除已存许可|完成|已停止|未收到回答|OpenRouter API 密钥|CLI 可执行文件|Whisper 模型 (.bin)|设置|显示命令。|开始新对话。|选择一个值。|开|关|重试保存',
'zh-TW':'終端機|服務商|模型|推理強度|自動|寫入筆記|回答時間|筆記|未選擇筆記|傳送|停止|語音輸入|輸入訊息…|你|允許|拒絕|一律允許|清除已存許可|完成|已停止|未收到回答|OpenRouter API 金鑰|CLI 執行檔|Whisper 模型 (.bin)|設定|顯示指令。|開始新對話。|選擇一個值。|開|關|重試儲存'
};
function language(raw){
  const s=String(raw||'en').replace(/_/g,'-').toLowerCase();
  if(s==='en-gb') return ['en','en-GB'];
  if(s.startsWith('zh')){const k=/tw|hant|hk|mo/.test(s)?'zh-TW':'zh-CN';return [k,k];}
  if(s.startsWith('pt')) return ['pt-BR','pt-BR'];
  const k=s.split('-')[0];return words[k]?[k,k]:['en','en'];
}

// Each completion uses a single short sentence; CLI help remains in its source language.
const tips={
en:'Choose a model.|Set thinking effort.|Select a note.|Turn writing to the note on or off.|Toggle timestamps.|Switch provider.|Send a Claude command.',
ja:'モデルを選びます。|思考量を設定します。|書き込むノートを選びます。|ノートに書くかどうかを切り替えます。|日時の表示を切り替えます。|接続先を選びます。|Claude にコマンドを送ります。',
de:'Modell auswählen.|Denkaufwand einstellen.|Notiz auswählen.|Schreiben in die Notiz ein- oder ausschalten.|Zeitstempel umschalten.|Anbieter wechseln.|Claude-Befehl senden.',
es:'Elige un modelo.|Ajusta el razonamiento.|Selecciona una nota.|Activa o desactiva la escritura en la nota.|Alterna la fecha y hora.|Cambia de proveedor.|Envía un comando a Claude.',
fr:'Choisir un modèle.|Régler l’effort de réflexion.|Choisir une note.|Activer ou désactiver l’écriture dans la note.|Afficher ou masquer la date.|Changer de fournisseur.|Envoyer une commande à Claude.',
id:'Pilih model.|Atur upaya penalaran.|Pilih catatan.|Aktifkan atau nonaktifkan tulis ke catatan.|Alihkan tampilan waktu.|Ganti penyedia.|Kirim perintah ke Claude.',
it:'Scegli un modello.|Imposta lo sforzo di ragionamento.|Seleziona una nota.|Attiva o disattiva la scrittura nella nota.|Mostra o nascondi la data.|Cambia fornitore.|Invia un comando a Claude.',
ko:'모델을 선택합니다.|추론 강도를 설정합니다.|노트를 선택합니다.|노트에 쓰기를 켜거나 끕니다.|시간 표시를 전환합니다.|제공자를 변경합니다.|Claude에 명령을 보냅니다.',
'pt-BR':'Escolha um modelo.|Defina o esforço de raciocínio.|Selecione uma nota.|Ative ou desative a escrita na nota.|Alterne a data e hora.|Troque de provedor.|Envie um comando ao Claude.',
tr:'Modeli seçin.|Akıl yürütme düzeyini ayarlayın.|Not seçin.|Nota yazmayı açıp kapatın.|Zaman damgasını açıp kapatın.|Sağlayıcıyı değiştirin.|Claude’a komut gönderin.',
uk:'Виберіть модель.|Задайте глибину міркування.|Виберіть нотатку.|Увімкніть або вимкніть писання в нотатку.|Перемкніть показ часу.|Змініть постачальника.|Надішліть команду Claude.',
vi:'Chọn mô hình.|Đặt mức suy luận.|Chọn ghi chú.|Bật hoặc tắt viết vào ghi chú.|Bật hoặc tắt dấu thời gian.|Đổi nhà cung cấp.|Gửi lệnh đến Claude.',
'zh-CN':'选择模型。|设置推理强度。|选择笔记。|切换是否写入笔记。|切换时间显示。|切换服务商。|向 Claude 发送命令。',
'zh-TW':'選擇模型。|設定推理強度。|選擇筆記。|切換是否寫入筆記。|切換時間顯示。|切換服務商。|向 Claude 傳送指令。'
};

function readHelp(provider,output){
  const entries=new Map();let section='',active='';
  for(const line of output.split('\n')){
    if(/^\S/.test(line)){section=line.trim();active='';continue;}
    if(/^  \S/.test(line) || /^ {3,8}--[\w-]+/.test(line)){
      active='';
      const parts=line.trim().split(/\s{2,}/);
      const flags=parts[0].match(/--[a-z][\w-]*/g)||[];
      if(section==='Options:' && flags.length)active=flags[flags.length-1];
      if(section==='Commands:')active=provider+' '+parts[0].split(/[ |[]/)[0];
      if(active)entries.set(active,parts.slice(1).join(' '));
    }else if(active && line.trim())entries.set(active,(entries.get(active)+' '+line.trim()).trim());
  }
  return Object.fromEntries(entries);
}
function catalog(p,provider){
  const result=new Map(specs.map(([key,desc])=>[key,{key,desc:p.description(desc),local:true}]));
  if(!['claude','codex'].includes(provider))return [...result.values()];
  for(const [key,detail] of Object.entries(p.cliHelp?.[provider]||bundledHelp[provider])){
    const ja=key.startsWith('--')?flagJa[key.slice(2)]:subJa[key.split(' ')[1]];
    const desc=(p.lang==='ja' && ja) || shortDescription(detail || bundledHelp[provider][key] || key);
    if(!result.has(key))result.set(key,{key,desc,detail:detail||desc});
  }
  for(const item of provider==='codex'?codexSlash:(p.claudeSlash||['compact','init','review'])){
    const k=typeof item==='string'?item:item.name,key='/'+k;
    if(result.has(key))continue;
    const known=slashText[k],native=provider==='claude'||['compact','review'].includes(k);
    const desc=(p.lang==='ja' && known?.[0]) || shortDescription(item.description || known?.[1] || k);
    result.set(key,{key,desc,detail:native?null:desc+' (Codex TUI)'});
  }
  return [...result.values()];
}
// "cl" … "claude" and "co" … "codex": a partly typed provider name (2+ letters).
function partialProvider(text){
  if(text.length<2)return null;
  return ['claude','codex'].find(name=>name.startsWith(text))||null;
}
// Splits "claude /compact" into the provider and the rest; null when no provider prefix.
function splitProvider(text){
  const m=text.match(/^(claude|codex)(?:\s+([\s\S]*))?$/i);
  return m?{provider:m[1].toLowerCase(),rest:(m[2]||'').trim()}:null;
}
// Menu entries for the input text: {provider, named, items:[{item,label}]} or null.
function suggestions(p,raw){
  const text=raw.trim().toLowerCase();
  const partial=partialProvider(text);
  const named=splitProvider(text)?.provider||partial;
  if(!named && !/^(?:\/|--)/.test(text))return null;
  const provider=named||p.s.provider;
  // "/", "--", "claude", "codex" and partial names ("cl", "co") list everything.
  const prefix=partial||['/','--'].includes(text)?'':named?text.slice(named.length).trimStart():text;
  const items=[];
  for(const item of catalog(p,provider)){
    if(prefix && !(item.key.startsWith(prefix)||item.key.startsWith(text)))continue;
    // Show the full command ("claude /model") when the provider is named or partly typed.
    const full=named && !item.key.startsWith(provider+' ')?provider+' '+item.key:item.key;
    items.push({item,full,label:full+'  '+item.desc});
  }
  return {provider,named,items};
}
function shortDescription(text){
  const first=text.replace(/\s+/g,' ').split(/(?<=[.!?。])\s|\s+\[aliases:|\s+\(e\.g\./)[0].trim();
  const clause=first.split(/;| — /)[0].trim();
  const short=clause.length>116?clause.slice(0,113).replace(/\s+\S*$/,'')+'…':clause;
  return /[.!?…。]$/.test(short)?short:short+'.';
}
const flagJa={
  "add-dir": "作業を許可するディレクトリを追加します。",
  "agent": "使用するエージェントを指定します。",
  "agents": "カスタムエージェントを定義します。",
  "allow-dangerously-skip-permissions": "権限確認を省略できる起動モードを有効にします。",
  "allowed-tools": "自動許可するツールを指定します。",
  "append-system-prompt": "システム指示の末尾に指示を加えます。",
  "autocompact": "会話を圧縮する条件を設定します。",
  "ax-screen-reader": "スクリーンリーダー向けの表示にします。",
  "background": "セッションをバックグラウンドで開始します。",
  "bare": "フックなどを省いて起動します。",
  "betas": "試験提供中の機能を指定します。",
  "brief": "簡潔な応答モードを使います。",
  "chrome": "Chromeとの連携を有効にします。",
  "cloud": "クラウドセッションを開始します。",
  "continue": "直近の会話を続けます。",
  "dangerously-skip-permissions": "ツールの権限確認を省略します。",
  "debug": "デバッグ出力を有効にします。",
  "debug-file": "デバッグログの保存先を指定します。",
  "desktop": "デスクトップアプリで会話を開きます。",
  "disable-slash-commands": "スラッシュコマンドを無効にします。",
  "disallowed-tools": "使用を禁止するツールを指定します。",
  "environment": "クラウドで使う実行環境を指定します。",
  "exclude-dynamic-system-prompt-sections": "動的に生成されるシステム指示を除外します。",
  "fallback-model": "主モデルが使えない場合の代替モデルを選びます。",
  "file": "セッションに渡すファイルを指定します。",
  "fork-session": "保存済みの会話から別の会話を始めます。",
  "forward-subagent-text": "サブエージェントの発言を出力に含めます。",
  "from-pr": "プルリクエストに紐づく会話を再開します。",
  "help": "コマンドと引数の使い方を一覧表示します。",
  "ide": "起動時にエディターへ接続します。",
  "include-hook-events": "フックのイベントを出力に含めます。",
  "include-partial-messages": "生成途中のメッセージも出力します。",
  "input-format": "標準入力のデータ形式を指定します。",
  "json-schema": "回答のJSON構造を指定します。",
  "max-budget-usd": "利用料金の上限を米ドルで指定します。",
  "mcp-config": "MCPサーバー設定を読み込みます。",
  "name": "セッション名を指定します。",
  "no-chrome": "Chromeとの連携を無効にします。",
  "no-session-persistence": "会話をディスクに保存しない設定にします。",
  "output-format": "回答の出力形式を選びます。",
  "permission-mode": "ツールの許可モードを選びます。",
  "permission-prompts": "権限確認の応答先を指定します。",
  "plugin-dir": "指定したフォルダからプラグインを読み込みます。",
  "plugin-url": "指定したURLからプラグインを読み込みます。",
  "print": "一つの質問に回答して終了します。",
  "prompt-suggestions": "次のプロンプト候補の生成を切り替えます。",
  "remote-control": "リモート操作を有効にします。",
  "remote-control-session-name-prefix": "リモートセッション名の接頭辞を設定します。",
  "replay-user-messages": "入力したメッセージも出力に含めます。",
  "restricted": "制限付きモードで起動します。",
  "resume": "保存済みのセッションを再開します。",
  "safe-mode": "安全モードで起動します。",
  "session-id": "特定のセッションIDを指定します。",
  "setting-sources": "読み込む設定元を選びます。",
  "settings": "設定ファイルまたはJSONを指定します。",
  "strict-mcp-config": "明示したMCP設定だけを使用します。",
  "system-prompt": "システム指示を指定します。",
  "system-prompt-snapshot": "システム指示のスナップショットを指定します。",
  "teleport": "リモートの会話をローカルで再開します。",
  "tmux": "tmuxセッションを使用します。",
  "tools": "使用可能なツールを指定します。",
  "verbose": "詳細な実行ログを表示します。",
  "version": "インストール済みのバージョンを表示します。",
  "worktree": "独立したGit作業ツリーで起動します。",
  "config": "設定項目の値を上書きします。",
  "enable": "指定の機能を有効にします。",
  "disable": "指定の機能を無効にします。",
  "remote": "接続先のリモートサーバーを指定します。",
  "remote-auth-token-env": "認証トークンを含む環境変数を指定します。",
  "strict-config": "未対応の設定項目をエラーとして扱います。",
  "image": "質問に画像を添付します。",
  "oss": "ローカルのオープンウェイトモデルを使用します。",
  "local-provider": "ローカル推論の接続先を指定します。",
  "profile": "起動設定のプロファイルを選びます。",
  "sandbox": "コマンドの実行制限を指定します。",
  "approve-for-me": "権限確認を自動審査に回します。",
  "dangerously-bypass-approvals-and-sandbox": "権限確認とサンドボックスを無効にします。",
  "dangerously-bypass-hook-trust": "フックの信頼確認を省略します。",
  "cd": "起動時の作業ディレクトリを指定します。",
  "ask-for-approval": "操作の許可を求める条件を設定します。",
  "search": "ウェブ検索を有効にします。",
  "no-alt-screen": "通常のターミナル画面で実行します。",
  "no-daemon": "バックグラウンドサービスを使わず起動します。"
};
const subJa={
  "agents": "登録済みのエージェントを一覧表示します。",
  "attach": "バックグラウンドセッションに接続します。",
  "auth": "アカウント認証を管理します。",
  "auto-mode": "自動モードの設定を確認します。",
  "doctor": "CLIのインストール状態を診断します。",
  "gateway": "ゲートウェイ接続を管理します。",
  "import": "既存データを取り込みます。",
  "install": "CLIをインストールします。",
  "logs": "セッションのログを表示します。",
  "mcp": "MCPサーバーを管理します。",
  "plugin": "プラグインを管理します。",
  "purge": "プロジェクトのローカル会話データを削除します。",
  "respawn": "バックグラウンドセッションを再起動します。",
  "rm": "終了済みのセッションを取り除きます。",
  "setup-token": "長期利用する認証トークンを設定します。",
  "stop": "バックグラウンドセッションを停止します。",
  "ultrareview": "クラウドでコードレビューを実行します。",
  "update": "CLIを更新します。",
  "exec": "対話画面を開かずにタスクを実行します。",
  "review": "コードの変更点をレビューします。",
  "login": "アカウントにログインします。",
  "logout": "保存した認証情報を削除します。",
  "app-server": "外部アプリから接続するサーバーを起動します。",
  "remote-control": "リモート操作用のサービスを管理します。",
  "app": "デスクトップアプリを開きます。",
  "completion": "シェル用の補完スクリプトを生成します。",
  "sandbox": "サンドボックス内でコマンドを実行します。",
  "debug": "デバッグ用ツールを起動します。",
  "apply": "エージェントが提案した差分を適用します。",
  "resume": "保存した対話セッションを再開します。",
  "queue": "既存のセッションにメッセージを追加します。",
  "archive": "セッションをアーカイブに移します。",
  "delete": "保存したセッションを削除します。",
  "migrate-rollouts": "旧形式の会話履歴を移行します。",
  "migrate-nfs-db": "共有ファイルシステム向けにデータベースを移行します。",
  "unarchive": "アーカイブしたセッションを戻します。",
  "fork": "保存した会話から新しく分岐します。",
  "cloud": "クラウド上の作業を一覧表示します。",
  "exec-server": "コマンド実行用のサーバーを起動します。",
  "features": "機能フラグの状態を確認します。",
  "help": "サブコマンドの使い方を表示します。"
};
const slashText={
  "reasoning": [
    "推論に使う計算量を選びます。",
    "Choose the reasoning effort."
  ],
  "fast": [
    "高速な処理枠を切り替えます。",
    "Toggle the fast service tier."
  ],
  "permissions": [
    "操作の許可範囲を変更します。",
    "Adjust tool permissions."
  ],
  "status": [
    "現在のモデルとセッション情報を表示します。",
    "Inspect the current session."
  ],
  "usage": [
    "モデルの使用量を確認します。",
    "Inspect model usage."
  ],
  "debug-config": [
    "読み込んだ設定の詳細を表示します。",
    "Inspect the resolved configuration."
  ],
  "warnings": [
    "セッション内の警告を一覧表示します。",
    "List session warnings."
  ],
  "goal": [
    "作業目標を設定または更新します。",
    "Set or update the task goal."
  ],
  "rename": [
    "会話の名前を変更します。",
    "Rename the conversation."
  ],
  "archive": [
    "会話をアーカイブに移します。",
    "Archive a conversation."
  ],
  "delete": [
    "保存済みの会話を削除します。",
    "Delete a saved conversation."
  ],
  "resume": [
    "保存した会話を再開します。",
    "Resume a saved conversation."
  ],
  "logout": [
    "現在のアカウントからログアウトします。",
    "Sign out of the current account."
  ],
  "mcp": [
    "MCPサーバーの接続状況を確認します。",
    "Inspect MCP server connections."
  ],
  "skills": [
    "利用できるスキルを一覧表示します。",
    "List available skills."
  ],
  "plugins": [
    "プラグインを管理します。",
    "Manage installed plugins."
  ],
  "apps": [
    "連携アプリを確認します。",
    "Inspect connected apps."
  ],
  "hooks": [
    "イベントに設定したフックを確認します。",
    "Inspect event hooks."
  ],
  "experimental": [
    "実験的な機能を設定します。",
    "Configure experimental features."
  ],
  "memories": [
    "保存されたメモリを管理します。",
    "Manage saved memories."
  ],
  "import": [
    "既存の設定を取り込みます。",
    "Import existing settings."
  ],
  "compact": [
    "これまでの会話を短くまとめます。",
    "Compact the conversation context."
  ],
  "review": [
    "変更内容をレビューします。",
    "Review code changes."
  ],
  "init": [
    "プロジェクト用の指示ファイルを作成します。",
    "Create project instructions."
  ],
  "plan": [
    "実装前の計画を作成します。",
    "Plan the requested work."
  ],
  "side": [
    "現在の作業から分岐して質問します。",
    "Ask a side question."
  ],
  "mention": [
    "ファイルを会話に添付します。",
    "Attach a file to the conversation."
  ],
  "diff": [
    "作業中の差分を表示します。",
    "Show working changes."
  ],
  "copy": [
    "直前の回答をコピーします。",
    "Copy the last answer."
  ],
  "export": [
    "会話をファイルに書き出します。",
    "Export the conversation."
  ],
  "recap": [
    "これまでの作業を要約します。",
    "Summarize the work so far."
  ],
  "clear": [
    "会話を初期化します。",
    "Clear the conversation."
  ],
  "fork": [
    "会話を複製して分岐します。",
    "Fork the conversation."
  ],
  "cd": [
    "作業ディレクトリを変更します。",
    "Change the working directory."
  ],
  "pwd": [
    "現在の作業ディレクトリを表示します。",
    "Show the working directory."
  ],
  "app": [
    "デスクトップアプリを開きます。",
    "Open the desktop app."
  ],
  "codex": [
    "Codexにコマンドを渡します。",
    "Pass a command to Codex."
  ],
  "ide": [
    "エディターとの接続を管理します。",
    "Manage the IDE connection."
  ],
  "setup-default-sandbox": [
    "標準サンドボックスを設定します。",
    "Configure the default sandbox."
  ],
  "config": [
    "CLIの構成を確認します。",
    "Inspect CLI settings."
  ],
  "keymap": [
    "キーボード操作の割り当てを確認します。",
    "Inspect keyboard shortcuts."
  ],
  "vim": [
    "Vim方式のキー操作を切り替えます。",
    "Toggle Vim-style keys."
  ],
  "agents": [
    "エージェントの一覧を開きます。",
    "List agents."
  ],
  "subagents": [
    "サブエージェントを確認します。",
    "Inspect subagents."
  ],
  "exit": [
    "対話セッションを終了します。",
    "Exit the interactive session."
  ],
  "approve": [
    "保留中の操作を承認します。",
    "Approve a pending operation."
  ],
  "feedback": [
    "フィードバックを送ります。",
    "Send feedback."
  ],
  "presets": [
    "保存したプロンプトを呼び出します。",
    "Recall saved prompts."
  ],
  "daybreak": [
    "Daybreakモードを切り替えます。",
    "Toggle Daybreak mode."
  ],
  "voice": [
    "音声会話を切り替えます。",
    "Toggle voice conversation."
  ],
  "ps": [
    "バックグラウンド作業を一覧表示します。",
    "List background processes."
  ],
  "stop": [
    "実行中の作業を停止します。",
    "Stop running work."
  ],
  "raw": [
    "生の出力表示を切り替えます。",
    "Toggle raw output."
  ],
  "statusline": [
    "ステータス行の表示項目を選びます。",
    "Configure the status line."
  ],
  "title": [
    "ターミナルタイトルの表示項目を選びます。",
    "Configure the terminal title."
  ],
  "theme": [
    "配色テーマを選びます。",
    "Choose the colour theme."
  ],
  "pets": [
    "ターミナルのペットを設定します。",
    "Configure the terminal pet."
  ],
  "tui": [
    "対話型画面を開きます。",
    "Open the terminal interface."
  ],
  "worktree": [
    "独立したGit作業ツリーを使います。",
    "Use an isolated Git worktree."
  ],
  "daemon": [
    "バックグラウンドサーバーを管理します。",
    "Manage the background server."
  ],
  "cloud": [
    "クラウド上のタスクを開きます。",
    "Open cloud tasks."
  ],
  "cloud-environment": [
    "クラウドの実行環境を選びます。",
    "Choose a cloud environment."
  ],
  "ide-context": [
    "エディターから渡す文脈を切り替えます。",
    "Toggle IDE context."
  ],
  "local": [
    "ローカル実行環境を選びます。",
    "Choose a local environment."
  ],
  "project": [
    "現在のプロジェクトを選びます。",
    "Select the current project."
  ]
};

// PCM, one channel, 16 kHz, as required by whisper-cli.
function wave(samples){
  const size=samples.reduce((sum,part)=>sum+part.length,0);
  const out=Buffer.alloc(44+2*size);
  out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);
  out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(1,22);
  out.writeUInt32LE(16000,24);out.writeUInt32LE(32000,28);out.writeUInt16LE(2,32);out.writeUInt16LE(16,34);
  out.write('data',36);out.writeUInt32LE(size*2,40);
  let offset=44;
  for(const part of samples) for(const x of part){out.writeInt16LE(Math.round(Math.max(-1,Math.min(1,x))*(x<0?32768:32767)),offset);offset+=2;}
  return out;
}
async function captureAudio(signal,onLimit){
  if(!navigator.mediaDevices?.getUserMedia || !globalThis.MediaRecorder)throw Error('MediaRecorder / getUserMedia');
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  const release=()=>stream.getTracks().forEach(track=>track.stop());
  let recorder,timer;
  try{
    signal.throwIfAborted();
    const mime=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
    recorder=new MediaRecorder(stream,mime?{mimeType:mime,audioBitsPerSecond:64000}:undefined);
    const chunks=[];
    let resolve,reject;
    const result=new Promise((ok,fail)=>{resolve=ok;reject=fail;});
    result.catch(()=>{});
    const cleanup=()=>{clearTimeout(timer);release();signal.removeEventListener('abort',abort);};
    const abort=()=>{if(recorder.state!=='inactive')recorder.stop();cleanup();reject(signal.reason);};
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    recorder.onerror=e=>{cleanup();reject(e.error||Error('MediaRecorder'));onLimit();};
    recorder.onstop=()=>{cleanup();if(signal.aborted)return reject(signal.reason);resolve(new Blob(chunks,{type:recorder.mimeType||mime}));};
    signal.addEventListener('abort',abort,{once:true});
    recorder.start();timer=setTimeout(onLimit,60000);
    return ()=>{if(recorder.state!=='inactive')recorder.stop();return result;};
  }catch(e){release();throw e;}
}
async function pcmAudio(blob){
  const decoder=new AudioContext();
  let decoded;
  try{decoded=await decoder.decodeAudioData(await blob.arrayBuffer());}finally{await decoder.close();}
  const render=new OfflineAudioContext(1,Math.max(1,Math.ceil(decoded.duration*16000)),16000);
  const source=render.createBufferSource();source.buffer=decoded;source.connect(render.destination);source.start();
  const audio=await render.startRendering();return wave([audio.getChannelData(0)]);
}
function execAudio(file,args,signal,timeout=125000){
  return new Promise((ok,fail)=>require('child_process').execFile(file,args,{env:env(),signal,timeout,windowsHide:true},e=>e?fail(e):ok()));
}
// Cloud speech recognition. Order here is the order shown in settings (after Apple Speech).
const cloudVoice={
  openai:{label:'OpenAI',secret:'openai',model:'gpt-transcribe'},
  gemini:{label:'Google Gemini',secret:'gemini',model:'gemini-3.5-flash-lite'},
  groq:{label:'Groq',secret:'groq',model:'whisper-large-v3-turbo'},
  deepgram:{label:'Deepgram',secret:'deepgram',model:'nova-3'}
};
function voiceModelOf(plugin,engine){return plugin.s.voiceModels?.[engine]||cloudVoice[engine].model;}
async function multipart(fields){
  const form=new FormData();
  for(const [k,v,name] of fields)name?form.append(k,v,name):form.append(k,v);
  const body=new Response(form);
  return {contentType:body.headers.get('content-type'),body:await body.arrayBuffer()};
}
async function post(label,options,signal){
  const res=await require('obsidian').requestUrl({method:'POST',throw:false,...options});
  signal.throwIfAborted();
  if(res.status>=400){
    let detail;try{const j=res.json;detail=j?.error?.message||j?.err_msg||j?.message;}catch{}
    throw Error(label+' '+res.status+': '+String(detail||res.text||'').slice(0,300));
  }
  return res.json;
}
async function cloudTranscribe(plugin,blob,engine,lang,signal){
  const spec=cloudVoice[engine],key=secret(plugin.app,spec.secret),model=voiceModelOf(plugin,engine),code=lang.split(/[-_]/)[0];
  if(!key)throw Error(spec.label+' API key');
  if(engine==='groq'){
    // Groq accepts the recorder's own format, which keeps uploads small.
    if(blob.size>25000000)throw Error('25 MB');
    const ext=/mp4/.test(blob.type)?'m4a':/ogg/.test(blob.type)?'ogg':'webm';
    const req=await multipart([['file',blob,'audio.'+ext],['model',model],['language',code]]);
    return (await post('Groq',{url:'https://api.groq.com/openai/v1/audio/transcriptions',headers:{Authorization:'Bearer '+key},...req},signal)).text;
  }
  // The others get 16 kHz mono WAV (about 1.9 MB per minute), which all three accept.
  const wav=await pcmAudio(blob);signal.throwIfAborted();
  const bytes=wav.buffer.slice(wav.byteOffset,wav.byteOffset+wav.byteLength);
  if(engine==='openai'){
    const fields=[['file',new Blob([bytes],{type:'audio/wav'}),'audio.wav'],['model',model],['response_format','json']];
    // Per OpenAI's docs gpt-transcribe takes "languages" instead of "language"; without either it detects the language.
    if(model!=='gpt-transcribe')fields.push(['language',code]);
    return (await post('OpenAI',{url:'https://api.openai.com/v1/audio/transcriptions',headers:{Authorization:'Bearer '+key},...await multipart(fields)},signal)).text;
  }
  if(engine==='deepgram'){
    const query=new URLSearchParams({model,language:code,smart_format:'true',punctuate:'true'});
    const json=await post('Deepgram',{url:'https://api.deepgram.com/v1/listen?'+query,headers:{Authorization:'Token '+key},contentType:'audio/wav',body:bytes},signal);
    return json?.results?.channels?.[0]?.alternatives?.[0]?.transcript||'';
  }
  const prompt='Transcribe this audio verbatim in its spoken language (expected: '+lang+'). Output only the transcript with natural punctuation. If there is no speech, output nothing.';
  const json=await post('Gemini',{url:'https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',headers:{'x-goog-api-key':key},contentType:'application/json',
    body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt},{inline_data:{mime_type:'audio/wav',data:wav.toString('base64')}}]}],generationConfig:{temperature:0}})},signal);
  return (json?.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('').trim();
}
async function transcribe(plugin,blob,engine,signal){
  signal.throwIfAborted();
  const lang=plugin.s.speechLocale || navigator.language || plugin.locale;
  if(!blob.size)throw Error(plugin.vt('empty'));
  if(cloudVoice[engine])return cloudTranscribe(plugin,blob,engine,lang,signal);
  const dir=await fs.promises.mkdtemp(path.join(os.tmpdir(),'claude-note-cli-voice-'));
  try{
    const file=path.join(dir,'audio.wav');
    await fs.promises.writeFile(file,await pcmAudio(blob),{mode:0o600});signal.throwIfAborted();
    if(engine==='mac'){
      const appPath=path.join(plugin.app.vault.adapter.getBasePath(),plugin.manifest.dir || path.join(plugin.app.vault.configDir,'plugins',plugin.manifest.id),'NoteSpeech.app');
      await fs.promises.access(path.join(appPath,'Contents','MacOS','NoteSpeech'),fs.constants.X_OK);
      const resultFile=path.join(dir,'result.json');
      if(process.arch==='arm64' && Number(os.release().split('.')[0])>=25){
        const modern=path.join(appPath,'Contents','Helpers','ModernSpeech');
        await execAudio(modern,[dir,lang],signal,600000);
        const result=JSON.parse(await fs.promises.readFile(resultFile,'utf8'));
        if(!result.error)return result.text;
        if(result.error!=='offline')throw Error(result.error);
        await fs.promises.unlink(resultFile);
      }
      await execAudio('/usr/bin/open',['-n','-W',appPath,'--args',dir,lang],signal);
      const result=JSON.parse(await fs.promises.readFile(path.join(dir,'result.json'),'utf8'));
      if(result.error)throw Error(plugin.vt(result.error));return result.text;
    }
    await execAudio(plugin.s.whisper||'whisper-cli',['-m',plugin.s.voiceModel,'-f',file,'-l','auto','-nt','-otxt','-of',path.join(dir,'result')],signal);
    return await fs.promises.readFile(path.join(dir,'result.txt'),'utf8');
  }finally{await fs.promises.rm(dir,{recursive:true,force:true});}
}
const voiceLabels={
  en:['Speech recognition','Speech language','Waiting for microphone','Recording','Transcribing','No speech was recognized.','Allow speech recognition in macOS Privacy & Security.','On-device recognition is unavailable for this language.','Speech recognition timed out.'],
  ja:['音声認識方式','音声の言語','マイクの許可待ち','録音中','文字起こし中','音声を認識できませんでした。','macOSの「プライバシーとセキュリティ」→「音声認識」で許可してください。','この言語の端末内音声認識を利用できません。Macの音声入力の言語設定を確認してください。','音声認識が時間内に完了しませんでした。'],
  de:['Spracherkennung','Sprache','Warten auf Mikrofon','Aufnahme','Transkription'],
  es:['Reconocimiento de voz','Idioma del audio','Esperando el micrófono','Grabando','Transcribiendo'],
  fr:['Reconnaissance vocale','Langue de dictée','Accès au micro','Enregistrement','Transcription'],
  id:['Pengenalan suara','Bahasa suara','Menunggu mikrofon','Merekam','Mentranskripsi'],
  it:['Riconoscimento vocale','Lingua del dettato','In attesa del microfono','Registrazione','Trascrizione'],
  ko:['음성 인식 방식','음성 언어','마이크 대기 중','녹음 중','변환 중'],
  'pt-BR':['Reconhecimento de voz','Idioma da fala','Aguardando microfone','Gravando','Transcrevendo'],
  tr:['Konuşma tanıma','Konuşma dili','Mikrofon bekleniyor','Kaydediliyor','Yazıya dökülüyor'],
  uk:['Розпізнавання мовлення','Мова диктування','Очікування мікрофона','Запис','Розпізнавання'],
  vi:['Nhận dạng giọng nói','Ngôn ngữ nói','Đang chờ micrô','Đang ghi âm','Đang chép lời'],
  'zh-CN':['语音识别方式','语音语言','等待麦克风','录音中','转写中'],
  'zh-TW':['語音辨識方式','語音語言','等候麥克風','錄音中','轉錄中']
};

const {Plugin,PluginSettingTab,Setting,Modal,FuzzySuggestModal,AbstractInputSuggest,TFolder,normalizePath,TFile,Notice,getLanguage,setIcon,ToggleComponent,MarkdownRenderer}=require('obsidian');
const crypto=require('crypto');
const APP='Claude Note CLI';
const names={claude:'Claude Code',codex:'Codex',openrouter:'OpenRouter'};
const defaults={provider:'claude',history:true,time:true,models:{},efforts:{},grants:[],allowAll:false,claude:'',codex:'',whisper:'',voiceModel:'',voiceModels:{},claudeAuth:'auto',codexAuth:'login',blocked:[]};
const efforts={claude:['low','medium','high','xhigh','max'],codex:['minimal','low','medium','high','xhigh'],openrouter:['minimal','low','medium','high','xhigh']};
const options={claude:['fable','opus','sonnet','haiku'],codex:[],openrouter:['openrouter/auto','openrouter/free']};
const MAX_FILE=20000000;

// Strings added in 1.1. Settings-only entries fall back to English.
const grantIds=['allowAll','allowAllDesc','allowAllOn'];
const grantText={
en:'Allow all requests|While this is on, every request from Claude Code and Codex is allowed without asking. Requests that name a folder AI cannot access are still refused.|All requests are now allowed without asking. Turn this off in the settings: Allow all requests.',
ja:'全ての要求を許可|オンの間は、Claude Code と Codex からの要求をすべて確認なしで許可します。AIがアクセスできないフォルダを含む要求は引き続き拒否します。|以後、全ての要求を確認なしで許可します。設定の「全ての要求を許可」でオフにできます。',
de:'Alle Anfragen erlauben|Solange dies aktiv ist, werden alle Anfragen von Claude Code und Codex ohne Rückfrage erlaubt. Anfragen zu Ordnern ohne KI-Zugriff werden weiterhin abgelehnt.|Alle Anfragen werden jetzt ohne Rückfrage erlaubt. Ausschalten in den Einstellungen: Alle Anfragen erlauben.',
es:'Permitir todas las solicitudes|Mientras esté activado, todas las solicitudes de Claude Code y Codex se permiten sin preguntar. Las que nombran una carpeta sin acceso para la IA se siguen denegando.|Ahora se permiten todas las solicitudes sin preguntar. Desactívalo en Ajustes: Permitir todas las solicitudes.',
fr:'Autoriser toutes les demandes|Tant que cette option est activée, toutes les demandes de Claude Code et Codex sont autorisées sans confirmation. Celles qui visent un dossier interdit à l’IA restent refusées.|Toutes les demandes sont désormais autorisées sans confirmation. Désactivez-le dans les paramètres : Autoriser toutes les demandes.',
id:'Izinkan semua permintaan|Selama aktif, semua permintaan dari Claude Code dan Codex diizinkan tanpa bertanya. Permintaan yang menyebut folder yang tidak boleh diakses AI tetap ditolak.|Semua permintaan kini diizinkan tanpa bertanya. Matikan di pengaturan: Izinkan semua permintaan.',
it:'Consenti tutte le richieste|Finché è attivo, tutte le richieste di Claude Code e Codex sono consentite senza chiedere. Quelle che citano una cartella vietata all’IA restano negate.|Ora tutte le richieste sono consentite senza chiedere. Disattivalo nelle impostazioni: Consenti tutte le richieste.',
ko:'모든 요청 허용|켜져 있는 동안 Claude Code와 Codex의 모든 요청을 묻지 않고 허용합니다. AI가 접근할 수 없는 폴더를 포함한 요청은 계속 거부합니다.|이제 모든 요청을 묻지 않고 허용합니다. 설정의 "모든 요청 허용"에서 끌 수 있습니다.',
'pt-BR':'Permitir todos os pedidos|Enquanto estiver ligado, todos os pedidos do Claude Code e do Codex são permitidos sem perguntar. Pedidos que citam uma pasta sem acesso para a IA continuam negados.|Agora todos os pedidos são permitidos sem perguntar. Desligue nas configurações: Permitir todos os pedidos.',
tr:'Tüm isteklere izin ver|Açıkken Claude Code ve Codex’in tüm isteklerine sormadan izin verilir. Yapay zekânın erişemeyeceği bir klasörü içeren istekler yine reddedilir.|Artık tüm isteklere sormadan izin veriliyor. Ayarlardan kapatın: Tüm isteklere izin ver.',
uk:'Дозволити всі запити|Поки це ввімкнено, усі запити Claude Code і Codex дозволяються без запитання. Запити до папок, недоступних для ШІ, і далі відхиляються.|Тепер усі запити дозволяються без запитання. Вимкніть у налаштуваннях: Дозволити всі запити.',
vi:'Cho phép mọi yêu cầu|Khi bật, mọi yêu cầu từ Claude Code và Codex được cho phép mà không hỏi. Yêu cầu chứa thư mục AI không được truy cập vẫn bị từ chối.|Giờ mọi yêu cầu được cho phép mà không hỏi. Tắt trong cài đặt: Cho phép mọi yêu cầu.',
'zh-CN':'允许所有请求|开启期间，Claude Code 和 Codex 的所有请求都会直接允许，不再询问。涉及 AI 不可访问文件夹的请求仍会被拒绝。|此后所有请求都会直接允许。可在设置的“允许所有请求”中关闭。',
'zh-TW':'允許所有請求|開啟期間，Claude Code 和 Codex 的所有請求都會直接允許，不再詢問。涉及 AI 無法存取資料夾的請求仍會被拒絕。|此後所有請求都會直接允許。可在設定的「允許所有請求」中關閉。'
};
const extraIds='attach close hint copy copied tooBig unsupported removeFile newChat claudeAuth codexAuth authAuto authSub authKey authLogin anthropicKey openaiKey envKey connection notes'.split(' ');
const extra={
en:'Add files|Close|Type a message and press Enter. Type / for commands, or add files with +.|Copy|Copied|Files over 20 MB cannot be added|This file type cannot be sent to OpenRouter|Remove|New chat|Claude Code sign-in|Codex sign-in|Automatic|Claude subscription|API key|ChatGPT sign-in|Anthropic API key|OpenAI API key|ANTHROPIC_API_KEY is set for apps on this Mac. In Automatic mode Claude Code uses this key and API usage is billed.|Connection|Notes',
ja:'ファイルを追加|閉じる|メッセージを入力してEnterで送信します。/ でコマンド一覧、+ でファイルを追加できます。|コピー|コピーしました|20 MBを超えるファイルは追加できません|このファイル形式はOpenRouterに送れません|削除|新しいチャット|Claude Code の認証|Codex の認証|自動|Claude サブスクリプション|APIキー|ChatGPT アカウント|Anthropic APIキー|OpenAI APIキー|このMacのアプリ環境に ANTHROPIC_API_KEY が設定されています。「自動」では Claude Code がこのキーを使い、API料金が発生します。|接続|ノート',
de:'Dateien hinzufügen|Schließen|Nachricht eingeben und mit Enter senden. / zeigt Befehle, + fügt Dateien hinzu.|Kopieren|Kopiert|Dateien über 20 MB können nicht hinzugefügt werden|Dieser Dateityp kann nicht an OpenRouter gesendet werden|Entfernen|Neuer Chat',
es:'Añadir archivos|Cerrar|Escribe un mensaje y pulsa Intro. / muestra los comandos y + añade archivos.|Copiar|Copiado|No se pueden añadir archivos de más de 20 MB|Este tipo de archivo no se puede enviar a OpenRouter|Quitar|Nuevo chat',
fr:'Ajouter des fichiers|Fermer|Saisissez un message et appuyez sur Entrée. / affiche les commandes, + ajoute des fichiers.|Copier|Copié|Impossible d’ajouter un fichier de plus de 20 Mo|Ce type de fichier ne peut pas être envoyé à OpenRouter|Retirer|Nouvelle discussion',
id:'Tambah berkas|Tutup|Ketik pesan lalu tekan Enter. / menampilkan perintah, + menambah berkas.|Salin|Disalin|Berkas di atas 20 MB tidak dapat ditambahkan|Jenis berkas ini tidak dapat dikirim ke OpenRouter|Hapus|Obrolan baru',
it:'Aggiungi file|Chiudi|Scrivi un messaggio e premi Invio. / mostra i comandi, + aggiunge file.|Copia|Copiato|Non è possibile aggiungere file oltre 20 MB|Questo tipo di file non può essere inviato a OpenRouter|Rimuovi|Nuova chat',
ko:'파일 추가|닫기|메시지를 입력하고 Enter를 누르세요. /로 명령 목록, +로 파일을 추가합니다.|복사|복사됨|20MB를 넘는 파일은 추가할 수 없습니다|이 파일 형식은 OpenRouter로 보낼 수 없습니다|삭제|새 채팅',
'pt-BR':'Adicionar arquivos|Fechar|Digite uma mensagem e pressione Enter. / mostra os comandos, + adiciona arquivos.|Copiar|Copiado|Não é possível adicionar arquivos acima de 20 MB|Este tipo de arquivo não pode ser enviado ao OpenRouter|Remover|Nova conversa',
tr:'Dosya ekle|Kapat|Bir ileti yazıp Enter’a basın. / komutları gösterir, + dosya ekler.|Kopyala|Kopyalandı|20 MB’tan büyük dosyalar eklenemez|Bu dosya türü OpenRouter’a gönderilemez|Kaldır|Yeni sohbet',
uk:'Додати файли|Закрити|Введіть повідомлення й натисніть Enter. / показує команди, + додає файли.|Копіювати|Скопійовано|Не можна додати файл, більший за 20 МБ|Цей тип файлу не можна надіслати в OpenRouter|Вилучити|Новий чат',
vi:'Thêm tệp|Đóng|Nhập tin nhắn rồi nhấn Enter. / để xem lệnh, + để thêm tệp.|Sao chép|Đã sao chép|Không thể thêm tệp lớn hơn 20 MB|Không thể gửi loại tệp này tới OpenRouter|Xóa|Cuộc trò chuyện mới',
'zh-CN':'添加文件|关闭|输入消息后按 Enter 发送。输入 / 查看命令，点 + 添加文件。|复制|已复制|无法添加超过 20 MB 的文件|无法将此类文件发送到 OpenRouter|移除|新对话',
'zh-TW':'新增檔案|關閉|輸入訊息後按 Enter 傳送。輸入 / 查看指令，按 + 新增檔案。|複製|已複製|無法新增超過 20 MB 的檔案|無法將此類檔案傳送到 OpenRouter|移除|新對話'
};

// Strings added in 1.6: running a command in the macOS Terminal app.
const termIds='terminal terminalDesc terminalOnlyMac'.split(' ');
const termText={
en:'Run in Terminal|Open the Terminal app in the vault, or run a command there: /terminal gh auth login|The Terminal app is only available on macOS',
ja:'ターミナルで実行|保管庫でターミナルを開くか、そこでコマンドを実行します: /terminal gh auth login|ターミナルで実行できるのは macOS だけです',
de:'Im Terminal ausführen|Terminal im Tresor öffnen oder dort einen Befehl ausführen: /terminal gh auth login|Das Terminal ist nur unter macOS verfügbar',
es:'Ejecutar en Terminal|Abre Terminal en la bóveda o ejecuta allí un comando: /terminal gh auth login|Terminal solo está disponible en macOS',
fr:'Exécuter dans Terminal|Ouvrir Terminal dans le coffre ou y exécuter une commande : /terminal gh auth login|Terminal n’est disponible que sur macOS',
id:'Jalankan di Terminal|Buka Terminal di vault atau jalankan perintah di sana: /terminal gh auth login|Terminal hanya tersedia di macOS',
it:'Esegui nel Terminale|Apri il Terminale nella cartella o esegui lì un comando: /terminal gh auth login|Il Terminale è disponibile solo su macOS',
ko:'터미널에서 실행|보관소에서 터미널을 열거나 명령을 실행합니다: /terminal gh auth login|터미널 실행은 macOS에서만 가능합니다',
'pt-BR':'Executar no Terminal|Abre o Terminal no cofre ou executa um comando nele: /terminal gh auth login|O Terminal só está disponível no macOS',
tr:'Terminal’de çalıştır|Kasada Terminal’i açar veya orada komut çalıştırır: /terminal gh auth login|Terminal yalnızca macOS’ta kullanılabilir',
uk:'Виконати в Терміналі|Відкрити Термінал у сховищі або виконати там команду: /terminal gh auth login|Термінал доступний лише в macOS',
vi:'Chạy trong Terminal|Mở Terminal trong kho hoặc chạy lệnh ở đó: /terminal gh auth login|Chỉ chạy được Terminal trên macOS',
'zh-CN':'在终端中运行|在仓库中打开终端，或在其中运行命令：/terminal gh auth login|仅 macOS 可在终端中运行',
'zh-TW':'在終端機中執行|在儲存庫中開啟終端機，或在其中執行指令：/terminal gh auth login|僅 macOS 可在終端機中執行'
};
// Strings added in 1.3 for folders AI cannot access, translated into every language.
const blockedIds='blocked blockedDesc blockedAdd blockedDenied'.split(' ');
const blockedText={
en:'Folders AI cannot access|Claude Code and Codex cannot read or change files in these folders or their subfolders, and commands run in a sandbox that hides them. OpenRouter only receives what you type and attach.|Add folder|Denied: this request uses a folder AI cannot access',
ja:'AIがアクセスできないフォルダ|Claude Code と Codex は、これらのフォルダとサブフォルダ内のファイルを読むことも変更することもできません。コマンドはこれらのフォルダが見えないサンドボックスで実行されます。OpenRouter には入力した内容と添付したファイルだけが送られます。|フォルダを追加|AIがアクセスできないフォルダを使う操作のため拒否しました',
de:'Ordner ohne KI-Zugriff|Claude Code und Codex können Dateien in diesen Ordnern und ihren Unterordnern weder lesen noch ändern; Befehle laufen in einer Sandbox, die sie verbirgt. OpenRouter erhält nur, was Sie eingeben und anhängen.|Ordner hinzufügen|Abgelehnt: Diese Anfrage betrifft einen Ordner ohne KI-Zugriff',
es:'Carpetas sin acceso para la IA|Claude Code y Codex no pueden leer ni modificar archivos de estas carpetas ni de sus subcarpetas, y los comandos se ejecutan en un entorno aislado que las oculta. OpenRouter solo recibe lo que escribes y adjuntas.|Añadir carpeta|Denegado: esta solicitud usa una carpeta sin acceso para la IA',
fr:'Dossiers interdits à l’IA|Claude Code et Codex ne peuvent ni lire ni modifier les fichiers de ces dossiers et de leurs sous-dossiers ; les commandes s’exécutent dans un bac à sable qui les masque. OpenRouter ne reçoit que ce que vous saisissez et joignez.|Ajouter un dossier|Refusé : cette demande utilise un dossier interdit à l’IA',
id:'Folder yang tidak dapat diakses AI|Claude Code dan Codex tidak dapat membaca atau mengubah berkas di folder ini dan subfoldernya, dan perintah dijalankan di sandbox yang menyembunyikannya. OpenRouter hanya menerima apa yang Anda ketik dan lampirkan.|Tambah folder|Ditolak: permintaan ini memakai folder yang tidak dapat diakses AI',
it:'Cartelle non accessibili all’IA|Claude Code e Codex non possono leggere né modificare i file in queste cartelle e nelle loro sottocartelle; i comandi vengono eseguiti in una sandbox che le nasconde. OpenRouter riceve solo ciò che scrivi e alleghi.|Aggiungi cartella|Negato: questa richiesta usa una cartella non accessibile all’IA',
ko:'AI가 접근할 수 없는 폴더|Claude Code와 Codex는 이 폴더와 하위 폴더의 파일을 읽거나 변경할 수 없으며, 명령은 이 폴더가 보이지 않는 샌드박스에서 실행됩니다. OpenRouter에는 입력하고 첨부한 내용만 전송됩니다.|폴더 추가|거부됨: AI가 접근할 수 없는 폴더를 사용하는 요청입니다',
'pt-BR':'Pastas sem acesso para a IA|O Claude Code e o Codex não podem ler nem alterar arquivos nestas pastas e em suas subpastas, e os comandos são executados em uma sandbox que as oculta. O OpenRouter só recebe o que você digita e anexa.|Adicionar pasta|Negado: este pedido usa uma pasta sem acesso para a IA',
tr:'Yapay zekânın erişemeyeceği klasörler|Claude Code ve Codex bu klasörlerdeki ve alt klasörlerindeki dosyaları okuyamaz veya değiştiremez; komutlar bu klasörleri gizleyen bir korumalı alanda çalışır. OpenRouter yalnızca yazdığınızı ve eklediğinizi alır.|Klasör ekle|Reddedildi: bu istek yapay zekânın erişemeyeceği bir klasörü kullanıyor',
uk:'Теки, недоступні для ШІ|Claude Code і Codex не можуть читати чи змінювати файли в цих теках та їхніх підтеках, а команди виконуються в пісочниці, яка їх приховує. OpenRouter отримує лише те, що ви вводите й додаєте.|Додати теку|Відхилено: цей запит використовує теку, недоступну для ШІ',
vi:'Thư mục AI không được truy cập|Claude Code và Codex không thể đọc hay thay đổi tệp trong các thư mục này và thư mục con của chúng; lệnh chạy trong hộp cát ẩn các thư mục này. OpenRouter chỉ nhận những gì bạn nhập và đính kèm.|Thêm thư mục|Đã từ chối: yêu cầu này dùng thư mục AI không được truy cập',
'zh-CN':'AI 无法访问的文件夹|Claude Code 和 Codex 无法读取或修改这些文件夹及其子文件夹中的文件，命令会在隐藏这些文件夹的沙盒中运行。OpenRouter 只会收到你输入和附加的内容。|添加文件夹|已拒绝：此请求使用了 AI 无法访问的文件夹',
'zh-TW':'AI 無法存取的資料夾|Claude Code 和 Codex 無法讀取或修改這些資料夾及其子資料夾中的檔案，指令會在隱藏這些資料夾的沙盒中執行。OpenRouter 只會收到你輸入和附加的內容。|新增資料夾|已拒絕：此請求使用了 AI 無法存取的資料夾'
};

function el(parent,tag,txt,cls){
  const a=parent.ownerDocument.createElement(tag);parent.appendChild(a);
  if(cls) a.className=cls;if(txt!=null) a.textContent=txt;return a;
}
function button(parent,label,fn){
  const b=el(parent,'button',label);b.type='button';b.onclick=fn;return b;
}
function iconButton(parent,icon,label,fn,cls){
  const b=button(parent,null,fn);b.className='clickable-icon cnc-icon'+(cls?' '+cls:'');
  setIcon(b,icon);b.setAttribute('aria-label',label);return b;
}
function glyph(parent,icon){const g=el(parent,'span',null,'cnc-glyph');setIcon(g,icon);return g;}
function select(parent,label,items,val,change){
  const s=el(parent,'select',null,'dropdown');s.title=label;s.setAttribute('aria-label',label);
  for(const [key,text] of items){const o=el(s,'option',text);o.value=key;}
  s.value=val;s.onchange=()=>change(s.value);return s;
}
function sizeLabel(n){return n<1e6?Math.max(1,Math.round(n/1e3))+' KB':(n/1e6).toFixed(1)+' MB';}
// The time zone is written after the time, for example (JST), so a note read elsewhere stays unambiguous.
const zoneNames={'Asia/Tokyo':'JST','Asia/Seoul':'KST','Asia/Kolkata':'IST','Asia/Calcutta':'IST'};
function zoneLabel(date,locale){
  const name=l=>{try{return new Intl.DateTimeFormat(l,{timeZoneName:'short'}).formatToParts(date).find(x=>x.type==='timeZoneName')?.value||'';}catch{return '';}};
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
  if(zoneNames[zone])return zoneNames[zone];
  const offset=v=>!v||/^(GMT|UTC)([+\-−]|$)/.test(v);
  for(const l of [locale,'en-US']){const v=name(l);if(!offset(v))return v;}
  const v=name('en-US');
  return v?v.replace(/^GMT/,'UTC'):'UTC';
}
function dateLabel(date,locale){
  const text=new Intl.DateTimeFormat(locale,{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',...(locale==='en-GB'?{hourCycle:'h23'}:{})}).format(date);
  return text+' ('+zoneLabel(date,locale)+')';
}
function patchTurn(old,entry){
  const pending='<!-- claude-note-cli:'+entry.id+':pending -->';
  const complete='<!-- claude-note-cli:'+entry.id+':complete -->';
  if(old.includes(complete))return old;
  let value=old;
  if(!value.includes(pending)){
    const gap=value.length?(value.endsWith('\n\n')?'':value.endsWith('\n')?'\n':'\n\n'):'';
    value+=gap+'-----\n\n**'+entry.user+'**\n\n'+entry.question+'\n\n'+pending+'\n';
  }
  if(entry.answer==null)return value;
  const answer='=====\n\n**'+entry.provider+'**'+(entry.date?' · '+entry.date:'')+'\n\n'+entry.answer+'\n\n=====\n'+complete;
  return value.replace(pending,()=>answer);
}
async function writeTurn(app,file,entry){
  if(app.vault.getAbstractFileByPath(file.path)!==file)throw Error(file.path);
  const leaves=app.workspace.getLeavesOfType?.('markdown')||[];
  const view=leaves.map(l=>l.view).find(v=>v.file===file && v.getMode?.()==='source' && v.editor);
  if(!view){await app.vault.process(file,old=>patchTurn(old,entry));return;}
  const editor=view.editor,old=editor.getValue(),next=patchTurn(old,entry);
  if(old!==next){
    let start=0,end=old.length,stop=next.length;
    while(start<end && start<stop && old[start]===next[start])start++;
    while(end>start && stop>start && old[end-1]===next[stop-1]){end--;stop--;}
    editor.replaceRange(next.slice(start,stop),editor.offsetToPos(start),editor.offsetToPos(end));
  }
  await view.save();
}
class NotePicker extends FuzzySuggestModal{
  constructor(p,after){super(p.app);this.p=p;this.after=after;this.setPlaceholder(p.t('note'));}
  getItems(){return this.app.vault.getMarkdownFiles();}
  getItemText(f){return f.path;}
  onChooseItem(f){this.p.target=f;this.p.paint();this.after?.();}
}
class Approval extends Modal {
  constructor(p,title,details,resolve,command){super(p.app);Object.assign(this,{p,title,details,resolve,command});}
  onOpen(){
    const h=this.contentEl;el(h,'h3',this.title);
    el(h,'pre',JSON.stringify(this.details,null,2),'cnc-details');
    // Deny, Allow all requests, Allow: Allow all requests sits between the two and is coloured as a warning,
    // because every later request then runs without asking until it is turned off in the settings.
    const row=el(h,'div',null,'cnc-actions');
    button(row,this.p.t('deny'),()=>this.close());
    const all=button(row,this.p.t('allowAll'),()=>{this.answer={yes:true,all:true};this.close();});
    all.className='mod-warning';
    // A command can instead run in the Terminal app, where it can ask for input; the CLI is told so.
    if(this.command && terminalApp)button(row,this.p.t('terminal'),()=>{this.answer={yes:false,terminal:true};this.close();});
    const yes=button(row,this.p.t('allow'),()=>{this.answer={yes:true,remember:false};this.close();});yes.className='mod-cta';
  }
  onClose(){this.resolve(this.answer || {yes:false});}
}
class FolderSuggest extends AbstractInputSuggest{
  getSuggestions(query){
    const q=query.toLowerCase();
    return this.app.vault.getAllLoadedFiles().filter(f=>f instanceof TFolder && !f.isRoot() && f.path.toLowerCase().includes(q)).slice(0,100);
  }
  renderSuggestion(folder,elm){elm.setText(folder.path);}
  selectSuggestion(folder){this.setValue(folder.path);this.close();}
}
class Preferences extends PluginSettingTab{
  constructor(p){super(p.app,p);this.p=p;}
  display(){
    const p=this.p,s=p.s,h=this.containerEl,t=p.t;h.empty();
    const keyField=(title,name)=>new Setting(h).setName(title).addText(x=>{x.inputEl.type='password';x.setValue(secret(p.app,name)).onChange(v=>setSecret(p.app,name,v.trim()));});
    new Setting(h).setName(t('connection')).setHeading();
    const auth=new Setting(h).setName(t('claudeAuth')).addDropdown(x=>x.addOption('auto',t('authAuto')).addOption('subscription',t('authSub')).addOption('apikey',t('authKey')).setValue(s.claudeAuth).onChange(v=>{s.claudeAuth=v;p.save();this.display();}));
    if(process.env.ANTHROPIC_API_KEY && s.claudeAuth==='auto')auth.setDesc(t('envKey'));
    if(s.claudeAuth==='apikey')keyField(t('anthropicKey'),'anthropic');
    new Setting(h).setName(t('codexAuth')).addDropdown(x=>x.addOption('login',t('authLogin')).addOption('apikey',t('authKey')).setValue(s.codexAuth).onChange(v=>{s.codexAuth=v;p.save();this.display();}));
    if(s.codexAuth==='apikey')keyField(t('openaiKey'),'openai');
    keyField(t('key'),'openrouter');
    for(const [k,title] of [['claude','Claude Code: '+t('cli')],['codex','Codex: '+t('cli')]])
      new Setting(h).setName(title).addText(x=>x.setPlaceholder(k).setValue(s[k]||'').onChange(v=>{s[k]=v.trim();p.save();}));
    new Setting(h).setName(t('notes')).setHeading();
    for(const k of ['history','time']) new Setting(h).setName(t(k)).addToggle(x=>x.setValue(s[k]).onChange(async v=>{s[k]=v;await p.save();p.paint();}));
    new Setting(h).setName(t('allowAll')).setDesc(t('allowAllDesc')).addToggle(x=>x.setValue(!!s.allowAll).onChange(async v=>{s.allowAll=v;await p.save();}));
    new Setting(h).setName(t('reset')).addButton(x=>x.setButtonText(t('reset')).onClick(async()=>{s.grants=[];await p.save();new Notice(t('done'));}));
    new Setting(h).setName(t('blocked')).setHeading();
    let field;
    const add=async()=>{
      const v=blockedFolders([normalizePath(field.getValue())])[0];
      if(!v)return;
      s.blocked=blockedFolders([...s.blocked,v]);await p.save();this.display();
    };
    new Setting(h).setName(t('blockedAdd')).setDesc(t('blockedDesc'))
      .addText(x=>{field=x;x.setPlaceholder('Private');new FolderSuggest(this.app,x.inputEl);x.inputEl.addEventListener('keydown',e=>{if(e.key==='Enter' && !e.isComposing){e.preventDefault();add();}});})
      .addButton(x=>x.setButtonText(t('blockedAdd')).onClick(add));
    for(const folder of s.blocked)
      new Setting(h).setName(folder).addExtraButton(x=>x.setIcon('trash-2').setTooltip(t('removeFile')).onClick(async()=>{s.blocked=s.blocked.filter(f=>f!==folder);await p.save();this.display();}));
    new Setting(h).setName(t('mic')).setHeading();
    new Setting(h).setName(p.vt('engine')).addDropdown(x=>{
      if(process.platform==='darwin')x.addOption('mac','macOS: Apple Speech');
      x.addOption('openai','OpenAI').addOption('gemini','Google Gemini').addOption('whisper','whisper.cpp').addOption('groq','Groq').addOption('deepgram','Deepgram');
      x.setValue(p.voiceEngine()).onChange(v=>{s.voiceEngine=v;p.save();this.display();});
    });
    new Setting(h).setName(p.vt('locale')).addText(x=>x.setPlaceholder(navigator.language).setValue(s.speechLocale||'').onChange(v=>{s.speechLocale=v.trim();p.save();}));
    const engine=cloudVoice[p.voiceEngine()];
    if(engine){
      // The OpenAI key is shared with Codex; show it once.
      if(!(engine.secret==='openai' && s.codexAuth==='apikey'))keyField(engine.secret==='openai'?t('openaiKey'):engine.label+' API key',engine.secret);
      new Setting(h).setName(t('model')).addText(x=>x.setPlaceholder(engine.model).setValue(s.voiceModels?.[p.voiceEngine()]||'').onChange(v=>{s.voiceModels={...s.voiceModels,[p.voiceEngine()]:v.trim()};p.save();}));
    }
    if(p.voiceEngine()==='whisper')for(const [k,title] of [['whisper','whisper-cli: '+t('cli')],['voiceModel',t('voiceModel')]])
      new Setting(h).setName(title).addText(x=>x.setValue(s[k]||'').onChange(v=>{s[k]=v.trim();p.save();}));
  }
}
const specs=[
  ['/help','help'],['/new','fresh'],['/model','model'],['--model','model'],['/effort','effort'],['--effort','effort'],['/note','note'],['/history','history'],['/timestamps','time'],['/provider','provider'],['/voice','voice'],['/terminal','terminal']
];
class ClaudeNoteCli extends Plugin{
  async onload(){
    this.raw=(await this.loadData())||{};
    this.s={...defaults,...this.raw.terminalV1};
    this.s.models={...this.s.models};this.s.efforts={...this.s.efforts};this.s.grants=[...this.s.grants];this.s.blocked=blockedFolders(this.s.blocked);
    // 1.2: date and time next to each answer became the default; older saved settings switch once.
    const migrate=!this.s.timeDefault12;
    if(migrate){this.s.time=true;this.s.timeDefault12=true;}
    const [lang,locale]=language(getLanguage());this.locale=locale;this.lang=lang;this.labels=Object.fromEntries('model effort note history time provider native'.split(' ').map((k,i)=>[k,tips[lang].split('|')[i]]));
    const strings=words[lang].split('|'),more=(extra[lang]||'').split('|'),fallback=extra.en.split('|');
    this.t=id=>{const i=ids.indexOf(id);if(i>=0)return strings[i]||id;const j=extraIds.indexOf(id);if(j>=0)return more[j]||fallback[j]||id;const g=grantIds.indexOf(id);if(g>=0)return (grantText[lang]||grantText.en).split('|')[g];const m=termIds.indexOf(id);if(m>=0)return (termText[lang]||termText.en).split('|')[m]||termText.en.split('|')[m];const k=blockedIds.indexOf(id);return (blockedText[lang]||blockedText.en).split('|')[k]||blockedText.en.split('|')[k]||id;};
    this.tail=Promise.resolve();this.chats=new Map();this.draft='';this.visible=false;this.files=[];
    if(migrate)this.save();
    this.addSettingTab(new Preferences(this));
    this.addCommand({id:'toggle-terminal',name:this.t('panel'),callback:()=>this.toggle()});
    this.app.workspace.onLayoutReady(()=>{
      this.target=this.app.workspace.getActiveFile();if(this.target?.extension!=='md') this.target=null;
      const root=this.root=el(this.app.workspace.containerEl,'section',null,'cnc-dock');
      root.setAttribute('aria-label',APP);root.hidden=true;
      // Files dropped anywhere on the panel join the next message.
      root.addEventListener('dragover',e=>{if(!e.dataTransfer?.types.includes('Files')||this.controller)return;e.preventDefault();root.classList.add('is-dropping');});
      root.addEventListener('dragleave',e=>{if(!root.contains(e.relatedTarget))root.classList.remove('is-dropping');});
      root.addEventListener('drop',e=>{root.classList.remove('is-dropping');if(!e.dataTransfer?.files.length||this.controller)return;e.preventDefault();this.addFiles(e.dataTransfer.files);});
      const tab=this.tab=this.addStatusBarItem();tab.addClass('mod-clickable','cnc-tab');
      glyph(tab,'square-terminal');el(tab,'span',this.t('panel'));
      tab.setAttribute('role','button');tab.tabIndex=0;tab.setAttribute('aria-label',APP);tab.setAttribute('aria-expanded','false');
      tab.onclick=()=>this.toggle();tab.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();this.toggle();}};
      this.registerEvent(this.app.workspace.on('file-open',f=>{if(f instanceof TFile && f.extension==='md'){this.target=f;this.paint();}}));
      this.registerEvent(this.app.vault.on('rename',()=>this.paint()));
      this.registerEvent(this.app.vault.on('delete',f=>{if(this.target===f){this.target=null;this.paint();}}));
    });
  }
  save(){
    const data={...this.raw,terminalV1:JSON.parse(JSON.stringify(this.s))};
    this.tail=this.tail.catch(()=>{}).then(()=>this.saveData(data));return this.tail;
  }
  onunload(){this.dead=true;this.controller?.abort();this.voiceAbort?.abort();this.discovery?.abort();this.catalogAbort?.abort();this.dialog?.close();this.root?.remove();}
  toggle(){
    if(!this.root)return;
    this.visible=!this.visible;this.root.hidden=!this.visible;
    this.tab.setAttribute('aria-expanded',String(this.visible));
    this.tab.classList.toggle('is-active',this.visible);
    if(this.visible){this.paint();this.input.focus();}
  }
  // Starts a new chat with the current provider for this note (same as /new).
  reset(){
    if(this.controller)return;
    const c=this.conversation();c.id=null;c.messages=[];c.rows=[];
    this.menu?.replaceChildren();this.paint();this.input?.focus();
  }
  conversation(){
    const key=this.target || null;
    if(!this.chats.has(key))this.chats.set(key,new Map());
    const channels=this.chats.get(key),p=this.s.provider;
    if(!channels.has(p)) channels.set(p,{rows:[],messages:[],id:null});
    return channels.get(p);
  }
  paint(){
    if(!this.visible || this.dead)return;
    const root=this.root,s=this.s,p=s.provider,t=this.t,busy=!!this.controller;root.replaceChildren();
    root.dataset.provider=p;root.classList.toggle('is-busy',busy);

    const bar=el(root,'header',null,'cnc-bar');
    const group=el(bar,'div',null,'cnc-providers');group.setAttribute('role','group');group.setAttribute('aria-label',t('provider'));
    for(const [key,label] of Object.entries(names)){
      const b=button(group,label,()=>{if(s.provider===key)return;s.provider=key;this.save();this.paint();this.input.focus();});
      b.dataset.provider=key;b.setAttribute('aria-pressed',String(key===p));b.disabled=busy;
      if(key===p)this.providerBox=b;
    }
    const tune=el(bar,'div',null,'cnc-tune');
    const model=el(tune,'input',null,'cnc-model');
    model.value=s.models[p]||'';model.placeholder=t('model')+': '+t('auto');model.setAttribute('aria-label',t('model'));model.setAttribute('list','cnc-model-list');model.spellcheck=false;
    this.modelBox=model;
    const list=el(tune,'datalist');list.id='cnc-model-list';
    for(const value of new Set([...(this.modelChoices?.[p]||options[p]),s.models[p]].filter(Boolean)))el(list,'option').value=value;
    model.onchange=()=>{s.models[p]=model.value.trim();this.save();};
    // A datalist only offers entries matching the box's text, so "opus" in the box hid every other model.
    // Empty the box while it has focus (the current value stays visible as the placeholder) to list them all.
    model.onfocus=()=>{model.placeholder=s.models[p]||t('model')+': '+t('auto');model.value='';this.discover(p,list);};
    model.onblur=()=>{model.value=s.models[p]||'';model.placeholder=t('model')+': '+t('auto');};
    this.effortBox=select(tune,t('effort'),[['',t('effort')+': '+t('auto')],...efforts[p].map(x=>[x,x])],s.efforts[p]||'',v=>{s.efforts[p]=v;this.save();});

    const note=el(bar,'div',null,'cnc-note');
    const pick=this.noteButton=button(note,null,()=>new NotePicker(this).open());pick.className='cnc-note-pick';
    glyph(pick,'file-text');el(pick,'span',this.target?this.target.basename:t('none'),'cnc-note-name');
    pick.setAttribute('aria-label',t('note')+': '+(this.target?.path||t('none')));
    pick.classList.toggle('is-empty',!this.target);
    const sw=el(note,'div',null,'cnc-switch');
    const toggle=new ToggleComponent(sw).setValue(s.history).onChange(v=>{if(s.history===v)return;s.history=v;this.save();});
    toggle.toggleEl.setAttribute('aria-label',t('history'));
    el(sw,'span',t('history')).onclick=()=>{const v=!s.history;s.history=v;this.save();toggle.setValue(v);};

    const tools=el(bar,'div',null,'cnc-tools');
    iconButton(tools,'message-square-plus',t('newChat'),()=>this.reset(),'cnc-new').disabled=busy;
    iconButton(tools,'settings',t('settings'),()=>{this.app.setting?.open();this.app.setting?.openTabById(this.manifest.id);});
    iconButton(tools,'x',t('close'),()=>this.toggle());

    this.log=el(root,'div',null,'cnc-log');this.log.setAttribute('role','log');
    const rows=this.conversation().rows;
    if(!rows.length)el(el(this.log,'div',null,'cnc-empty'),'p',t('hint'));
    for(const row of rows)this.line(row);

    const composer=el(root,'div',null,'cnc-composer');
    this.menu=el(composer,'div',null,'cnc-menu');
    const box=el(composer,'div',null,this.files.length?'cnc-box has-files':'cnc-box');
    if(this.files.length){
      const chips=el(box,'div',null,'cnc-files');
      this.files.forEach((f,i)=>{
        const c=el(chips,'span',null,'cnc-chip');glyph(c,mimeOf(f.name).startsWith('image/')?'image':'file');
        el(c,'span',f.name,'cnc-chip-name').title=f.name;el(c,'span',sizeLabel(f.size),'cnc-chip-size');
        iconButton(c,'x',t('removeFile')+': '+f.name,()=>{this.files.splice(i,1);this.paint();this.input.focus();},'cnc-chip-remove');
      });
    }
    const line=el(box,'div',null,'cnc-line');
    const picker=el(line,'input');picker.type='file';picker.multiple=true;picker.hidden=true;
    picker.onchange=()=>{const files=[...picker.files];picker.value='';this.addFiles(files);};
    iconButton(line,'plus',t('attach'),()=>picker.click(),'cnc-attach').disabled=busy;
    this.input=el(line,'textarea');this.input.rows=1;this.input.value=this.draft;this.input.placeholder=t('submit');
    this.input.setAttribute('aria-label',t('submit'));
    const fit=()=>{this.input.style.height='auto';this.input.style.height=Math.min(this.input.scrollHeight,root.clientHeight*0.4)+'px';};
    this.input.oninput=()=>{this.draft=this.input.value;fit();this.showMenu();};
    this.input.onpaste=e=>{const f=e.clipboardData?.files;if(f?.length && !busy){e.preventDefault();this.addFiles(f);}};
    this.input.onkeydown=e=>{
      if(e.isComposing || e.keyCode===229)return;
      if(e.key==='Escape'){this.menu.replaceChildren();return;}
      if(e.key==='ArrowDown' && this.menu.firstChild){e.preventDefault();this.menu.firstChild.focus();return;}
      if(e.key==='Enter' && !e.shiftKey){e.preventDefault();this.submit();}
    };
    const phase=this.voicePhase;
    this.voiceButton=iconButton(line,phase==='recording'?'square':phase?'loader':'mic',phase?this.vt(phase)+': '+t('stop'):t('mic'),()=>this.voice(),'cnc-mic');
    this.voiceButton.dataset.phase=phase||'';this.voiceButton.setAttribute('aria-pressed',String(!!phase));
    this.voiceButton.disabled=busy;
    this.sendButton=iconButton(line,busy?'square':'arrow-up',busy?t('stop'):t('send'),()=>busy?this.controller.abort():this.submit(),'cnc-send');
    this.sendButton.disabled=!!this.voiceAbort;
    fit();this.scroll();
  }
  scroll(){if(this.log)this.log.scrollTop=this.log.scrollHeight;}
  line(row){
    const kind=row.kind||'reply';
    const block=el(this.log,'article',null,'cnc-turn is-'+kind+(row.error?' is-error':''));
    if(row.provider)block.dataset.provider=row.provider;
    const head=el(block,'div',null,'cnc-turn-head');
    el(head,'span',row.who,'cnc-who');
    if(row.date)el(head,'time',row.date,'cnc-date');
    const body=row.body=el(block,'div',null,'cnc-body');
    if(row.pending)body.classList.add('is-pending');
    if(row.md && !row.error){
      body.classList.add('markdown-rendered');
      MarkdownRenderer.render(this.app,row.text,body,row.source||'',this);
      const copy=iconButton(el(head,'span',null,'cnc-turn-tools'),'copy',this.t('copy'),async()=>{await navigator.clipboard.writeText(row.text);new Notice(this.t('copied'));});
      copy.classList.add('cnc-copy');
    }else if(!row.pending)body.textContent=row.text;
    if(row.files?.length){
      const list=el(block,'div',null,'cnc-files');
      for(const name of row.files){const c=el(list,'span',null,'cnc-chip');glyph(c,mimeOf(name).startsWith('image/')?'image':'file');el(c,'span',name,'cnc-chip-name');}
    }
    if(row.retry){const r=button(block,this.t('retry'),row.retry);r.className='cnc-retry';}
    return block;
  }
  async addFiles(list){
    for(const file of Array.from(list||[])){
      if(file.size>MAX_FILE){new Notice(this.t('tooBig')+': '+file.name);continue;}
      this.files.push({name:file.name,size:file.size,data:Buffer.from(await file.arrayBuffer())});
    }
    this.paint();this.input?.focus();
  }
  // Saves attachments next to the note (Obsidian's attachment setting) so the CLI can read them.
  async storeFiles(files,target){
    const out=[],base=this.app.vault.adapter.getBasePath();
    for(const f of files){
      const where=await this.app.fileManager.getAvailablePathForAttachment(f.name,target?.path||'');
      const file=await this.app.vault.createBinary(where,f.data.buffer.slice(f.data.byteOffset,f.data.byteOffset+f.data.byteLength));
      out.push({name:f.name,path:file.path,abs:path.join(base,file.path),mime:mimeOf(f.name),data:f.data,file});
    }
    return out;
  }
  showMenu(){
    this.menu.replaceChildren();
    const found=suggestions(this,this.input.value);
    if(!found)return;
    const {provider,named}=found;
    this.refreshCatalog(provider);
    this.menu.dataset.provider=provider;
    for(const {item,full} of found.items){
      const b=button(this.menu,null,()=>{
        if(named && this.s.provider!==named){this.s.provider=named;this.save();}
        if(item.detail!=null){this.conversation().rows.push({kind:'system',who:names[provider],text:item.key+'\n'+item.detail});this.draft='';this.paint();this.input.focus();return;}
        this.draft=item.key;this.paint();this.input.focus();
        this.menu.replaceChildren();
      });
      b.className='cnc-option';el(b,'code',full);el(b,'span',item.desc);
      b.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();(e.key==='ArrowDown'?b.nextElementSibling:b.previousElementSibling||this.input)?.focus();}if(e.key==='Escape'){this.menu.replaceChildren();this.input.focus();}};
    }
  }
  description(k){return k==='terminal'?this.t('terminalDesc'):k==='voice'?this.t('mic'):['help','fresh'].includes(k)?this.t(k):this.labels[k];}
  refreshCatalog(provider){
    if(!names[provider]||provider==='openrouter')return;
    this.checkedCatalog??=new Set();
    if(this.checkedCatalog.has(provider))return;
    this.checkedCatalog.add(provider);
    require('child_process').execFile(this.s[provider]||provider,['--help'],{env:env(),timeout:6000,windowsHide:true},(error,out)=>{
      if(error||this.dead)return;
      this.cliHelp={...this.cliHelp,[provider]:readHelp(provider,out)};
      if(this.visible)this.showMenu();
    });
    if(provider==='claude'){
      const ctrl=new AbortController();this.catalogAbort=ctrl;
      const timer=setTimeout(()=>ctrl.abort(),7000);
      let launch;try{launch=claudeEnv(this);}catch{launch=env();}
      wire({provider,binary:this.s.claude,env:launch,cwd:this.app.vault.adapter.getBasePath(),signal:ctrl.signal,t:this.t},['-p','--verbose','--input-format','stream-json','--output-format','stream-json'],(m,api)=>{
        if(m.type==='control_response' && m.response.request_id==='commands'){
          const data=m.response.response;
          api.ok({commands:(data?.commands||[]).map(x=>({name:x.name,description:x.description})),models:(data?.models||[]).map(x=>x.value).filter(v=>v && v!=='default')});
        }
      },api=>api.write({type:'control_request',request_id:'commands',request:{subtype:'initialize'}})).then(({commands,models})=>{
        if(commands.length)this.claudeSlash=commands;
        // The models this Claude Code account can use (e.g. fable, opus, sonnet, haiku and dated versions).
        if(models.length){
          this.modelChoices={...this.modelChoices,claude:models};
          const list=this.modelBox?.list;
          if(list && this.s.provider==='claude'){list.replaceChildren();for(const value of new Set([...models,this.s.models.claude].filter(Boolean)))el(list,'option').value=value;}
        }
        if(!this.dead && this.visible)this.showMenu();
      }).catch(()=>{}).finally(()=>clearTimeout(timer));
    }
  }
  async discover(p,list){
    if(p==='claude'){this.refreshCatalog('claude');return;}
    if(this.modelChoices?.[p]||this.discovering)return;
    this.discovering=true;const ctrl=new AbortController();this.discovery=ctrl;const timeout=setTimeout(()=>ctrl.abort(),7000);
    try{
      let choices;
      if(p==='openrouter'){
        const res=await fetch('https://openrouter.ai/api/v1/models',{signal:ctrl.signal});
        if(!res.ok)return;choices=(await res.json()).data.map(m=>m.id);
      }else{
        const launch=codexLaunch(this);
        choices=await wire({provider:p,binary:this.s[p],env:launch.env,cwd:this.app.vault.adapter.getBasePath(),signal:ctrl.signal,t:this.t},['app-server'],()=>{},async api=>{
          await api.rpc('initialize',{clientInfo:{name:'claude_note_cli',title:APP,version:VERSION},capabilities:{}});
          api.write({method:'initialized'});
          if(launch.apiKey)await api.rpc('account/login/start',{type:'apiKey',apiKey:launch.apiKey});
          const models=[];let cursor=null;do{const r=await api.rpc('model/list',{limit:100,cursor});models.push(...r.data);cursor=r.nextCursor;}while(cursor);api.ok(models.map(m=>m.model));
        });
      }
      this.modelChoices={...this.modelChoices,[p]:choices};
      list.replaceChildren();for(const value of choices)el(list,'option').value=value;
    }catch{}finally{clearTimeout(timeout);this.discovering=false;}
  }
  command(text){
    const m=text.match(/^(?:(claude|codex)\s+)?(\/[-\w]+|--[-\w]+)(?:\s+([\s\S]+))?$/);
    if(!m || !specs.some(([c])=>c===m[2]))return false;
    const [,provider,cmd,arg]=m;
    // /terminal [command]: the user's own command in the Terminal app; nothing is sent to the AI.
    if(cmd==='/terminal'){
      this.draft='';this.paint();
      if(!terminalApp)new Notice(this.t('terminalOnlyMac'));
      else openTerminal(this.app.vault.adapter.getBasePath(),arg?.trim()).catch(e=>new Notice(this.t('terminal')+': '+e.message,8000));
      return true;
    }
    if(provider)this.s.provider=provider;
    const p=this.s.provider,c=this.conversation();
    const key=Object.fromEntries(specs)[cmd];
    this.draft='';
    if(key==='help')c.rows.push({kind:'system',who:APP,text:catalog(this,p).map(i=>i.key+'  '+i.desc).join('\n')});
    if(key==='fresh'){c.id=null;c.messages=[];c.rows=[];c.home=undefined;}
    if(key==='model' && arg)this.s.models[p]=arg;
    if(key==='effort' && efforts[p].includes(arg))this.s.efforts[p]=arg;
    if(key==='provider' && names[arg])this.s.provider=arg;
    if(key==='history'||key==='time')this.s[key]=arg==='on'?true:arg==='off'?false:!this.s[key];
    this.save();this.paint();
    if(key==='note')new NotePicker(this).open();
    if(!arg)({model:this.modelBox,effort:this.effortBox,provider:this.providerBox})[key]?.focus();
    // /voice works like the microphone button: start, then /voice again (or the button) to stop and transcribe.
    if(key==='voice')this.voice();
    return true;
  }
  queueApproval(...args){
    const controller=this.controller;
    const previous=this.approvalTail||Promise.resolve();
    const result=previous.catch(()=>false).then(()=>this.controller===controller && this.approve(...args));
    this.approvalTail=result;
    return result;
  }
  async approve(provider,tool,details,scope,suggestions){
    if(this.controller?.signal.aborted||this.dead)return false;
    // A request that names a folder AI cannot access is refused, even when a matching request was always allowed.
    const hit=blockedHit(details,blockedFolders(this.s.blocked),this.app.vault.adapter.getBasePath());
    if(hit){new Notice(this.t('blockedDenied')+': '+hit,8000);return false;}
    // Allow all requests (turned on from the dialog, off in the settings) answers every request without asking.
    const cwd=this.app.vault.adapter.getBasePath();
    const command=shellCommand(tool,details);
    // A command that waits for a person is still offered to run in the Terminal app.
    const interactive=terminalApp && !!command && interactiveCommand.test(command);
    if(this.s.allowAll && !interactive)return true;
    const needs=grantNeeds(provider,tool,scope||details,cwd,suggestions);
    // Approvals saved by 1.4.0 and earlier matched one exact request by its hash; they still work.
    const key=scope?crypto.createHash('sha256').update(JSON.stringify([provider,tool,scope])).digest('hex'):null;
    if(key && this.s.grants.includes(key))return true;
    if(!interactive && needs.every(n=>this.s.grants.some(g=>grantMatches(g,n))))return true;
    const signal=this.controller.signal;
    const answer=await new Promise(resolve=>{
      const dialog=new Approval(this,tool,details,resolve,command);
      this.dialog=dialog;const close=()=>dialog.close();signal.addEventListener('abort',close,{once:true});
      dialog.resolve=value=>{signal.removeEventListener('abort',close);resolve(value);};
      dialog.open();
    });
    if(this.dead||signal.aborted)return false;
    if(answer.terminal){
      try{await openTerminal(cwd,command);return terminalSent;}
      catch(e){new Notice(this.t('terminal')+': '+e.message,8000);return false;}
    }
    if(answer.all){this.s.allowAll=true;await this.save();new Notice(this.t('allowAllOn'),8000);}
    return answer.yes;
  }
  voiceEngine(){
    return this.s.voiceEngine || (process.platform==='darwin'?'mac':'whisper');
  }
  vt(key){
    const index=['engine','locale','waiting','recording','processing','empty','permission','offline','timeout'].indexOf(key);
    return voiceLabels[this.lang]?.[index] || voiceLabels.en[index] || key;
  }
  async voice(){
    if(this.finishVoice){const stop=this.finishVoice;this.finishVoice=null;await stop();return;}
    if(this.voiceAbort){this.voiceAbort.abort();return;}
    if(this.controller)return;
    const engine=this.voiceEngine();
    if(engine==='whisper' && !this.s.voiceModel){new Notice(this.t('settings')+': '+this.t('voiceModel'));return;}
    if(cloudVoice[engine] && !secret(this.app,cloudVoice[engine].secret)){new Notice(this.t('settings')+': '+cloudVoice[engine].label+' API key');return;}
    const ctrl=new AbortController();this.voiceAbort=ctrl;this.voicePhase='waiting';this.paint();
    const clean=()=>{this.finishVoice=null;this.voiceAbort=null;this.voicePhase=null;this.paint();if(this.visible&&!this.dead)this.input.focus();};
    const error=e=>{if(!ctrl.signal.aborted && !this.dead)new Notice(this.t('mic')+': '+e.message,10000);};
    try{
      const stop=await captureAudio(ctrl.signal,()=>this.voice());
      this.voicePhase='recording';
      this.finishVoice=async()=>{
        try{
          this.voicePhase='processing';this.paint();
          const text=(await transcribe(this,await stop(),engine,ctrl.signal))?.trim();
          ctrl.signal.throwIfAborted();
          if(!text)throw Error(this.vt('empty'));
          this.draft+=(this.draft?' ':'')+text;
        }catch(e){error(e);}finally{clean();}
      };
      this.paint();
    }catch(e){error(e);clean();}
  }
  async submit(){
    let text=this.input.value.trim();
    if((!text && !this.files.length)||this.controller||(this.voiceAbort && !/^\/voice$/i.test(text)))return;
    if(text && !this.files.length){
      if(this.command(text))return;
      const split=splitProvider(text);
      const chosen=split?.provider||this.s.provider;
      const reference=catalog(this,chosen).find(x=>x.detail!=null && (x.key===text || (split && x.key===split.rest)));
      if(reference){this.draft='';this.conversation().rows.push({kind:'system',who:names[chosen],text:text+'\n'+reference.detail});this.paint();return;}
      if(['/','--'].includes(text) || (split && !split.rest) || partialProvider(text.toLowerCase())){this.showMenu();return;}
      // "claude /compact" typed in full: send the slash command to the named provider.
      if(split && split.rest.startsWith('/')){
        if(this.s.provider!==split.provider){this.s.provider=split.provider;this.save();}
        text=split.rest;
      }
    }
    const target=this.target,s=this.s,provider=s.provider,c=this.conversation(),log=s.history && text!=='/compact',stamp=s.time;
    if(log && !target){this.draft=this.input.value;new NotePicker(this,()=>this.submit()).open();return;}
    const pendingFiles=this.files;
    const ctrl=new AbortController();this.controller=ctrl;this.draft='';this.files=[];
    c.rows.push({kind:'user',who:this.t('user'),text,files:pendingFiles.map(f=>f.name)});
    const row={kind:'reply',provider,who:names[provider],text:'',pending:true};c.rows.push(row);this.paint();
    const entry={id:crypto.randomUUID(),user:this.t('user'),question:text,provider:row.who};
    let writeQueue=Promise.resolve();
    const write=()=>{
      if(!log)return Promise.resolve();
      const snapshot={...entry};
      writeQueue=writeQueue.then(async()=>{
        try{await writeTurn(this.app,target,snapshot);delete row.retry;}
        catch(e){
          row.retry=async()=>{await write();this.paint();};
          new Notice(this.t('retry')+': '+target.path+': '+e.message);
        }
      });
      return writeQueue;
    };
    const preview=v=>{
      row.text=v;row.pending=false;
      if(this.visible && !this.dead && row.body?.isConnected){row.body.classList.remove('is-pending');row.body.textContent=v;this.scroll();}
    };
    let stored=false;
    try{
      const files=await this.storeFiles(pendingFiles,target);stored=true;
      if(files.length)entry.question=[text,...files.map(f=>'!'+this.app.fileManager.generateMarkdownLink(f.file,target?.path||''))].filter(Boolean).join('\n\n');
      await write();
      const launch=provider==='claude'?{env:claudeEnv(this)}:provider==='codex'?codexLaunch(this):{};
      const ctx={provider,binary:s[provider],env:launch.env,apiKey:launch.apiKey,home:launch.home,files,cwd:this.app.vault.adapter.getBasePath(),model:s.models[provider],effort:s.efforts[provider],key:provider==='openrouter'?secret(this.app,'openrouter'):null,session:c,blocked:blockedFolders(s.blocked),signal:ctrl.signal,t:this.t,preview,prompt:text,approve:(tool,details,scope,suggestions)=>this.queueApproval(provider,tool,details,scope,suggestions)};
      const answer=await ({claude,codex,openrouter:router})[provider](ctx);
      if(!answer?.trim())throw Error(this.t('empty'));
      row.text=answer;row.md=true;row.source=target?.path||'';row.date=stamp?dateLabel(new Date(),this.locale):'';
      entry.answer=answer;entry.date=row.date;await write();
    }catch(e){if(!stored)this.files=pendingFiles;row.error=true;row.text=ctrl.signal.aborted?this.t('stopped'):e.message;}
    finally{
      row.pending=false;
      const doc=this.root.ownerDocument,focus=doc.activeElement;
      const refocus=!focus || focus===doc.body || focus===this.input || focus===this.sendButton;
      this.controller=null;this.paint();
      if(refocus && this.visible && !this.dead)this.input.focus();
    }
  }
}
module.exports=ClaudeNoteCli;
