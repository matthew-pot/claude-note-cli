source <(sed -n '1,/^mkhome()/p' probe_a.sh); source <(sed -n '/^run() {/,/^}/p' probe_a.sh)
printf '#!/bin/sh\necho sk-from-helper\n' > "$HERE/helper.sh"; chmod +x "$HERE/helper.sh"
H=$(mkhome "{\"apiKeyHelper\":\"$HERE/helper.sh\"}")
printf '%s' '{"apiKeyHelper":"","env":{"ANTHROPIC_BASE_URL":"http://127.0.0.1:18102","ANTHROPIC_AUTH_TOKEN":"tok-flag","ANTHROPIC_API_KEY":""}}' > "$HERE/f_empty.json"
EXTRA="--settings $HERE/f_empty.json" run "15 helper + flag(apiKeyHelper:\"\")" HOME="$H"
printf '#!/bin/sh\ncat "%s"\n' "$HERE/tok.txt" > "$HERE/own_helper.sh"; chmod 700 "$HERE/own_helper.sh"; printf 'tok-own' > "$HERE/tok.txt"
printf '%s' "{\"apiKeyHelper\":\"$HERE/own_helper.sh\",\"env\":{\"ANTHROPIC_BASE_URL\":\"http://127.0.0.1:18102\",\"ANTHROPIC_AUTH_TOKEN\":\"tok-flag\",\"ANTHROPIC_API_KEY\":\"\"}}" > "$HERE/f_own.json"
EXTRA="--settings $HERE/f_own.json" run "16 helper + flag(own apiKeyHelper)" HOME="$H"
printf '%s' "{\"apiKeyHelper\":\"$HERE/own_helper.sh\",\"env\":{\"ANTHROPIC_BASE_URL\":\"http://127.0.0.1:18102\",\"ANTHROPIC_API_KEY\":\"\"}}" > "$HERE/f_own2.json"
EXTRA="--settings $HERE/f_own2.json" run "17 helper + flag(own helper, no AUTH_TOKEN)" HOME="$H"
