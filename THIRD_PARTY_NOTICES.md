# Third-party notices

## liblouis

The braille encoding of the Translate… action uses **liblouis 3.40.0**
(https://github.com/liblouis/liblouis, release
https://github.com/liblouis/liblouis/releases/tag/v3.40.0), copyright the
liblouis developers (see the AUTHORS file of liblouis).

liblouis and its braille tables are free software: you can redistribute and
modify them under the terms of the GNU Lesser General Public License, version
2.1 or (at your option) any later version. A copy of the license is in
[licenses/LGPL-2.1.txt](licenses/LGPL-2.1.txt). liblouis is distributed in the
hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.

How it is included: the unmodified liblouis source of the release above was
compiled to WebAssembly by
[tools/build-liblouis.sh](tools/build-liblouis.sh). From Neurodian 2.1,
[tools/embed-braille.js](tools/embed-braille.js) writes the compiled code into
main.js (between the `<liblouis>` markers), and the braille tables listed below
(unmodified, gzipped, base64) into braille-tables.json, a data file in this
repository: the plugin downloads it from the tag of its version the first time braille is used and
checks it against the SHA-256 in main.js. Nothing downloaded is run as code. To
use another or a modified liblouis, build it with the first script and run the
second (which also updates the SHA-256 in main.js), then place main.js and
braille-tables.json in the plugin folder. main.js uses liblouis only through
its exported functions.

Tables included: IPA-unicode-range.uti, Pl-Pl-g1.utb, afr-za-g1.ctb, ar-ar-g1-core.uti, ar-ar-g1.utb, ar-ar-math.uti, ar.tbl, bel.utb, bg.utb, braille-patterns.cti, ca-chardefs.cti, ca-g1.ctb, ca.tbl, countries.cti, cs-chardefs.cti, cs-g1.ctb, cs-translation.cti, cs.tbl, cyrillicLetterDef6Dots.uti, cyrillicTableLatinCompatibility.uti, da-dk-6miscChars.cti, da-dk-g16.ctb, da-dk-octobraille.dis, de-accents.cti, de-chardefs6.cti, de-eurobrl6.dis, de-g0-core.uti, de-g0.utb, devanagari.cti, digits6Dots.uti, digits6DotsPlusDot6.uti, digits8Dots.uti, el.ctb, en-chardefs.cti, en-in-g1.ctb, en-ueb-chardefs.uti, en-ueb-g1.ctb, en-ueb-g2.ctb, en-ueb-math.ctb, en-us-compbrl.uti, en-us-emphasis.uti, en-us-g1.ctb, en-us-g2.ctb, eo-g1.ctb, eo.tbl, es-chardefs.cti, es-g1.ctb, et-6dot.utb, fa-ir-g1.utb, fi.utb, fr-bfu-comp6-puncs-math.uti, fr-bfu-comp6.utb, fr-bfu-comp68.cti, ga-g1.utb, gurumuki.cti, he-IL.utb, hi-in-g1.utb, hi.tbl, hr-chardefs.cti, hr-digits.uti, hr-g1.ctb, hr-g1.tbl, hr-translation.cti, ht-frenchcompatibility.uti, ht-g1.utb, hu-backtranslate-correction.dis, hu-backtranslate-word-corrections.cti, hu-chardefs.cti, hu-exceptionwords.cti, hu-hu-g1.ctb, hu-hu-g1_braille_input.cti, is-chardefs6.cti, is.tbl, it-it-comp6.utb, ka-in-g1.utb, ka.utb, kannada.cti, kmr.tbl, kn.tbl, ko-2006-g2.ctb, ko-2006.cti, ko-chars.cti, ko-g2-rules.cti, ky-g1.utb, latinLetterDef6Dots.uti, latinLowercase.uti, latinUppercaseComp6.uti, lg-ug-g1.utb, litdigits6Dots.uti, litdigits6DotsPlusDot6.uti, loweredDigits6Dots.uti, lt-6dot.utb, malayalam.cti, ml-in-g1.utb, ml.tbl, mn-MN-common.cti, mn-MN-g1.utb, mr-in-g1.utb, mr.tbl, mt.ctb, mt.tbl, nl-NL-g0.utb, nl-chardefs.uti, nl-print.dis, no-no-chardefs6.uti, no-no-cyrillic6dot.uti, no-no-g0.utb, no-no-latinLetterDef6Dots_diacritics.uti, no-no.dis, nso-za-g1.utb, ny-mw.utb, pa.tbl, pl.tbl, pt-pt-g1.utb, pu-in-g1.utb, quotation-marks.uti, ro-g0.utb, ru-litbrl.ctb, ru-math.uti, ru-unicode.dis, rw-rw-g1.utb, sk-g1.ctb, sot-za-g1.ctb, spaces.uti, sr-Cyrl.ctb, sr-common.cti, sr-cyrletters.cti, sr-g1.ctb, sr-latletters.cti, sv-6common.uti, sv-g0.utb, sv-phon.uti, sw-ke-g1.utb, text_nabcc.dis, tr-g1.ctb, tsn-za-g1.ctb, uk.utb, unicode.dis, ur-pk-g1.utb, ve-za-g1.utb, vi-charsdef.uti, vi-lettersdef.uti, vi-puncsdef.uti, vi-vn-g0.utb, xh-za-g1.utb, zu-za-g1.utb.
