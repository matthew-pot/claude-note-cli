source <(sed -n '1,/^S_FULL=/p' probe_a.sh | sed '$d')
true
printf '%s' '{"env":{"ANTHROPIC_BASE_URL":"http://127.0.0.1:18102","ANTHROPIC_AUTH_TOKEN":"tok-flag","ANTHROPIC_API_KEY":"","ANTHROPIC_MODEL":"model-flag"}}' > "$HERE/flag2.json"
H=$(mkhome '{"env":{"ANTHROPIC_API_KEY":"sk-user-settings"}}')
EXTRA="--settings $HERE/flag2.json" run "10 user ANTHROPIC_API_KEY + flag(token, empty key)" HOME="$H"
printf '#!/bin/sh\necho sk-from-helper\n' > "$HERE/helper.sh"; chmod +x "$HERE/helper.sh"
H=$(mkhome "{\"apiKeyHelper\":\"$HERE/helper.sh\"}")
EXTRA="--settings $HERE/flag2.json" run "11 user apiKeyHelper + flag(token, empty key)" HOME="$H"
printf '%s' "{\"apiKeyHelper\":null,\"env\":{\"ANTHROPIC_BASE_URL\":\"http://127.0.0.1:18102\",\"ANTHROPIC_AUTH_TOKEN\":\"tok-flag\",\"ANTHROPIC_API_KEY\":\"\"}}" > "$HERE/flag3.json"
EXTRA="--settings $HERE/flag3.json" run "12 user apiKeyHelper + flag(apiKeyHelper:null)" HOME="$H"
run "13 process env ANTHROPIC_API_KEY + flag" HOME="$(mkhome '{}')" ANTHROPIC_API_KEY=sk-proc-env
EXTRA="--settings $HERE/flag2.json" run "14 process env API_KEY + flag(empty key)" HOME="$(mkhome '{}')" ANTHROPIC_API_KEY=sk-proc-env
