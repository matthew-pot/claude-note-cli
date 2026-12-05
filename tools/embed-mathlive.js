// Bundles MathLive (the formula field of Enter a formula…: specification rev. E, 5.6.2, 7.5, 7.6, 10.4).
// Usage: npm pack mathlive@0.111.4 && tar xzf mathlive-0.111.4.tgz && node tools/embed-mathlive.js package
// Writes mathlive.min.js, unmodified, into main.js between the <mathlive> markers, inside a function that is run the
// first time the panel opens (nothing is evaluated when the plugin loads); and the KaTeX fonts that come with MathLive
// into styles.css between the <mathlive-fonts> markers, as data: URIs, so that nothing is fetched at run time
// (the plugin sets MathfieldElement.fontsDirectory and soundsDirectory to null).
'use strict';
const fs=require('fs'),path=require('path');
const dir=process.argv[2];
if(!dir){console.error('usage: node tools/embed-mathlive.js <unpacked mathlive package>');process.exit(1);}
const pkg=JSON.parse(fs.readFileSync(path.join(dir,'package.json'),'utf8'));
const MAIN=path.join(__dirname,'..','main.js'),CSS=path.join(__dirname,'..','styles.css');
const swap=(file,open,close,body)=>{
  const src=fs.readFileSync(file,'utf8'),a=src.indexOf(open),b=src.indexOf(close);
  if(a<0||b<a)throw new Error(open+' not found in '+file);
  fs.writeFileSync(file,src.slice(0,a)+body+src.slice(b));
};
let js=fs.readFileSync(path.join(dir,'mathlive.min.js'),'utf8').replace(/\n\/\/# sourceMappingURL=.*$/,'');
swap(MAIN,'// <mathlive>','// </mathlive>','// <mathlive> MathLive '+pkg.version+' (MIT, https://github.com/arnog/mathlive), mathlive.min.js unmodified: see THIRD_PARTY_NOTICES.md\n'+
  'function mMathLiveModule(){const module={exports:{}},exports=module.exports;\n'+js+'\nreturn module.exports;}\n');
let css=fs.readFileSync(path.join(dir,'mathlive-fonts.css'),'utf8').replace(/^\/\*.*?\*\//,'');
css=css.replace(/url\(fonts\/([^)]+\.woff2)\)/g,(m,f)=>'url(data:font/woff2;base64,'+fs.readFileSync(path.join(dir,'fonts',f)).toString('base64')+')');
swap(CSS,'/* <mathlive-fonts>','/* </mathlive-fonts> */','/* <mathlive-fonts> KaTeX fonts of MathLive '+pkg.version+', written by tools/embed-mathlive.js: see THIRD_PARTY_NOTICES.md */\n'+css+'\n');
console.log('MathLive',pkg.version,'embedded:',Math.round(js.length/1024)+' KB of code,',Math.round(css.length/1024)+' KB of fonts');
