#!/bin/sh
# Builds liblouis as one JavaScript file with WebAssembly inside, for the braille encoding of the translate action.
# Needs the Emscripten SDK (https://emscripten.org) on PATH. Usage: tools/build-liblouis.sh <work folder>
# Then run: node tools/embed-braille.js <work folder>/louis.js <work folder>/liblouis-3.40.0/tables
set -e
W=${1:?work folder}
V=3.40.0
mkdir -p "$W" && cd "$W"
[ -d liblouis-$V ] || curl -sL https://github.com/liblouis/liblouis/releases/download/v$V/liblouis-$V.tar.gz | tar -xz
cd liblouis-$V
[ -f liblouis/config.h ] || emconfigure ./configure --disable-shared --enable-static --without-yaml >/dev/null
cd liblouis
emcc -O2 -DHAVE_CONFIG_H -Drpl_malloc=malloc -Drpl_free=free -Drpl_realloc=realloc -I. -I../gnulib -DTABLESDIR=\"/liblouis/tables\" \
  compileTranslationTable.c lou_translateString.c lou_backTranslateString.c commonTranslationFunctions.c metadata.c pattern.c logging.c utils.c maketable.c \
  -o "$W/louis.js" -sMODULARIZE=1 -sEXPORT_NAME=createLouis -sSINGLE_FILE=1 -sENVIRONMENT=web -sFORCE_FILESYSTEM=1 -sALLOW_MEMORY_GROWTH=1 \
  -sEXPORTED_FUNCTIONS=_lou_translateString,_lou_backTranslateString,_lou_setDataPath,_lou_getTable,_lou_free,_lou_version,_malloc,_free \
  -sEXPORTED_RUNTIME_METHODS=FS,cwrap,UTF8ToString,HEAPU16,HEAP32
echo "$W/louis.js"
