// Builds the formula collection of Enter a formula… (specification rev. D, 5.6.7) into main.js, between the <formulas>
// markers. Usage: node tools/build-formulas.js
// The formulas themselves are written and checked here: each has a numeric test that main.js's own engine must pass
// (the build stops otherwise). Their names and aliases in the interface languages, and what the symbols stand for
// (P7235 "in defining formula" with P9758 "symbol represents"), come from Wikidata (CC0), one request per 40 items.
// Wikidata's own formulas (P2534) are not copied: their notation varies too much to be read and computed reliably.
'use strict';
const fs=require('fs'),path=require('path'),Module=require('module');
const MAIN=path.join(__dirname,'..','main.js');
// [Wikidata ID, field, formula, condition, test values]. A test sets every symbol, so the formula becomes an equation to check.
const FORMULAS=[
  ['Q15909572','math','x=\\frac{-b\\pm\\sqrt{b^{2}-4ac}}{2a}','a\\neq 0',{a:'1',b:'-3',c:'2',x:'1'}],
  ['Q41299','math','ax^{2}+bx+c=0','a\\neq 0',{a:'1',b:'-3',c:'2',x:'2'}],
  ['Q11518','math','c^{2}=a^{2}+b^{2}','',{a:'3',b:'4',c:'5'}],
  ['Q164321','math','c^{2}=a^{2}+b^{2}-2ab\\cos C','',{a:'3',b:'4',c:'5',C:'\\frac{\\pi}{2}'}],
  ['Q170181','math','\\frac{a}{\\sin A}=\\frac{b}{\\sin B}','',{a:'1',A:'\\frac{\\pi}{6}',b:'\\sqrt{2}',B:'\\frac{\\pi}{4}'}],
  ['Q182714','math','A=\\sqrt{s\\left(s-a\\right)\\left(s-b\\right)\\left(s-c\\right)}','s=\\frac{a+b+c}{2}',{a:'3',b:'4',c:'5',s:'6',A:'6'}],
  ['Q41690','math','\\varphi=\\frac{1+\\sqrt{5}}{2}','',{'φ':'1.6180339887498949'}],
  ['Q173523','math','a_{n}=a_{1}q^{n-1}','',{a_n:'54',a_1:'2',q:'3',n:'4'}],
  ['Q470877','math','n!\\approx\\sqrt{2\\pi n}\\left(\\frac{n}{e}\\right)^{n}','',{n:'10'}],
  ['Q275447','math','m=\\frac{y_{2}-y_{1}}{x_{2}-x_{1}}','x_{1}\\neq x_{2}',{m:'2',y_2:'7',y_1:'3',x_2:'3',x_1:'1'}],
  ['Q50695','math','f\\left(x\\right)=ax^{2}+bx+c','a\\neq 0',{a:'2',b:'1',c:'-1',x:'3'},'20'],
  ['Q203425','math','x^{2}+y^{2}=1','',{x:'0.6',y:'0.8'}],
  ['Q852973','math','\\chi=V-E+F','',{'χ':'2',V:'8',E:'12',F:'6'}],
  ['Q133871','stats','f\\left(x\\right)=\\frac{1}{\\sigma\\sqrt{2\\pi}}e^{-\\frac{\\left(x-\\mu\\right)^{2}}{2\\sigma^{2}}}','\\sigma>0',{x:'0','μ':'0','σ':'1'},'0.3989422804014327'],
  ['Q205692','stats','P\\left(k\\right)=\\frac{\\lambda^{k}e^{-\\lambda}}{k!}','',{'λ':'2',k:'3'},'0.18044704431548356'],
  ['Q237193','stats','f\\left(x\\right)=\\lambda e^{-\\lambda x}','x\\geq 0',{'λ':'2',x:'1'},'0.2706705664732254'],
  ['Q729523','stats','P\\left(k\\right)=\\left(1-p\\right)^{k-1}p','',{p:'0.5',k:'2'},'0.25'],
  ['Q2397319','physics','F=ma','',{F:'6',m:'2',a:'3'}],
  ['Q46276','physics','T=\\frac{1}{2}mv^{2}','',{T:'9',m:'2',v:'3'}],
  ['Q35875','physics','E=mc^{2}','',{E:'9',m:'1',c:'3'}],
  ['Q41591','physics','I=\\frac{V}{R}','',{I:'2',V:'6',R:'3'}],
  ['Q191785','physics','pV=nRT','',{p:'2',V:'3',n:'1',R:'2',T:'3'}],
  ['Q83152','physics','F=\\frac{1}{4\\pi\\varepsilon_{0}}\\frac{q_{1}q_{2}}{r^{2}}','',{F:'1','ε_0':'\\frac{1}{4\\pi}',q_1:'2',q_2:'3',r:'\\sqrt{6}'}],
  ['Q134465','physics','F=G\\frac{m_{1}m_{2}}{r^{2}}','',{F:'6',G:'1',m_1:'2',m_2:'12',r:'2'}],
  ['Q170282','physics','F=-kx','',{F:'-6',k:'2',x:'3'}],
  ['Q41273','physics','p=mv','',{p:'6',m:'2',v:'3'}],
  ['Q42213','physics','W=Fs','',{W:'6',F:'2',s:'3'}],
  ['Q25342','physics','P=\\frac{W}{t}','',{P:'2',W:'6',t:'3'}],
  ['Q29539','physics','\\rho=\\frac{m}{V}','',{'ρ':'2',m:'6',V:'3'}],
  ['Q39552','physics','p=\\frac{F}{A}','',{p:'2',F:'6',A:'3'}],
  ['Q172881','physics','F=\\frac{mv^{2}}{r}','',{F:'9',m:'2',v:'3',r:'2'}],
  ['Q20702','physics','T=2\\pi\\sqrt{\\frac{l}{g}}','',{T:'2\\pi',l:'9.8',g:'9.8'}],
  ['Q208391','physics','n_{1}\\sin\\theta_{1}=n_{2}\\sin\\theta_{2}','',{n_1:'1','θ_1':'\\frac{\\pi}{2}',n_2:'2','θ_2':'\\frac{\\pi}{6}'}],
  ['Q175974','physics','pV=k','',{p:'2',V:'3',k:'6'}],
  ['Q193523','physics','\\frac{V}{T}=k','',{V:'6',T:'3',k:'2'}],
  ['Q166530','physics','v_{e}=\\sqrt{\\frac{2GM}{r}}','',{v_e:'2',G:'1',M:'2',r:'1'}],
  ['Q704747','physics','M=\\sigma T^{4}','',{M:'32','σ':'2',T:'2'}],
  ['Q214336','physics','\\lambda=\\frac{b}{T}','',{'λ':'2',b:'6',T:'3'}],
  ['Q76436','physics','f=\\frac{c+v_{r}}{c+v_{s}}f_{0}','',{f:'4',c:'3',v_r:'1',v_s:'0',f_0:'3'}],
  ['Q599404','physics','\\gamma=\\frac{1}{\\sqrt{1-\\frac{v^{2}}{c^{2}}}}','v<c',{'γ':'1.25',v:'0.6',c:'1'}],
  ['Q164399','physics','C=\\frac{Q}{V}','',{C:'2',Q:'6',V:'3'}],
  ['Q25358','physics','R=\\frac{u}{i}','',{R:'2',u:'6',i:'3'}],
  ['Q582659','math','x_{t}=x_{0}\\left(1+r\\right)^{t}','',{x_t:'121',x_0:'100',r:'0.1',t:'2'}],
  ['Q11652','physics','f=\\frac{1}{T}','',{f:'0.5',T:'2'}],
  ['Q834020','physics','\\omega=2\\pi f','',{'ω':'2\\pi',f:'1'}],
  ['Q192510','physics','\\sigma=\\frac{1}{\\lambda}','',{'σ':'0.5','λ':'2'}],
  ['Q13824','physics','c=\\frac{\\omega}{k}','',{c:'2','ω':'6',k:'3'}],
  ['Q2297853','physics','U=-\\frac{GMm}{r}','',{U:'-3',G:'1',M:'3',m:'2',r:'2'}],
  ['Q503869','physics','\\gamma=\\frac{c_{p}}{c_{V}}','',{'γ':'1.4',c_p:'7',c_V:'5'}],
  ['Q683556','physics','v=\\frac{1}{\\rho}','',{v:'0.5','ρ':'2'}],
  ['Q749542','physics','\\gamma=\\rho g','',{'γ':'6','ρ':'2',g:'3'}],
  ['Q487112','physics','V_{m}=\\frac{V}{n}','',{V_m:'2',V:'6',n:'3'}],
];
const LANGS={en:['en'],ja:['ja'],de:['de'],es:['es'],fr:['fr'],id:['id'],it:['it'],ko:['ko'],'pt-BR':['pt-br','pt'],tr:['tr'],uk:['uk'],vi:['vi'],'zh-CN':['zh-cn','zh-hans','zh'],'zh-TW':['zh-tw','zh-hant','zh']};
const WD_LANGS=[...new Set(Object.values(LANGS).flat())].join('|');
const AGENT={'User-Agent':'neurodian-formula-collection-build/1.0 (https://github.com/matthew-pot/neurodian)'};
async function entities(ids,props){
  const out={};
  for(let i=0;i<ids.length;i+=40){
    const u='https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props='+props+'&languages='+encodeURIComponent(WD_LANGS)+'&ids='+ids.slice(i,i+40).join('|');
    const r=await fetch(u,{headers:AGENT});
    if(!r.ok)throw new Error('Wikidata: HTTP '+r.status);
    Object.assign(out,(await r.json()).entities);
    await new Promise(res=>setTimeout(res,3000));
  }
  return out;
}
const pick=(map,codes)=>{for(const c of codes)if(map?.[c])return map[c];return null;};
function engine(){
  const load=Module._load;
  class Stub{}
  Module._load=function(req,...a){return req==='obsidian'?new Proxy({},{get:(t,k)=>k==='normalizePath'?(s=>s):k==='getLanguage'?(()=>'en'):Stub}):load.call(this,req,...a);};
  try{return require(MAIN).mathInternals;}finally{Module._load=load;}
}
async function main(){
  const M=engine();
  // The tests first: nothing is written when one fails.
  const symbolsOf=tex=>new Set(M.mVars(M.mFromTex(tex)));
  for(const [id,,tex,,env,value] of FORMULAS){
    const tree=M.mFromTex(tex),vals={};
    for(const [k,v] of Object.entries(env))vals[k]=M.mEval(M.mFromTex(v),{},{});
    const r=M.mResult(tree,vals,{});
    const ok=value?(r.kind==='values' && M.mCmp(r.values[0],M.mEval(M.mFromTex(value))).equal):(r.kind==='check' && r.ok);
    if(!ok)throw new Error(id+' '+tex+': the test fails ('+JSON.stringify(r,(k,v)=>typeof v==='bigint'?String(v):v)+')');
    for(const s of symbolsOf(tex))if(!(s in env) && !(value && tex.startsWith(s)))throw new Error(id+': the test does not set '+s);
  }
  const ids=FORMULAS.map(f=>f[0]);
  const items=await entities(ids,'labels|aliases|claims');
  const symbolItems=new Set(),out=[];
  for(const [id,field,tex,cond] of FORMULAS){
    const e=items[id];if(!e||e.missing!==undefined)throw new Error(id+' is not on Wikidata');
    const names={};
    for(const [lang,codes] of Object.entries(LANGS)){
      const label=pick(e.labels,codes)?.value,aliases=(pick(e.aliases,codes)||[]).map(a=>a.value);
      const list=[...new Set([label,...aliases].filter(Boolean))].slice(0,6);
      if(list.length)names[lang]=list;
    }
    if(!names.en)throw new Error(id+' has no English name');
    // What a symbol stands for, kept only for the symbols that the formula here uses.
    const used=symbolsOf(tex),symbols={};
    for(const st of e.claims?.P7235||[]){
      const raw=String(st.mainsnak.datavalue?.value||''),q=st.qualifiers?.P9758?.[0]?.datavalue?.value?.id;
      if(!q)continue;
      const s=(()=>{try{const v=M.mVars(M.mFromTex(raw));return v.length===1?v[0]:null;}catch{return null;}})();
      if(s && used.has(s) && !symbols[s]){symbols[s]=q;symbolItems.add(q);}
    }
    out.push({id,field,tex,cond,names,symbols});
  }
  const sym=await entities([...symbolItems],'labels');
  const meanings={};
  for(const q of symbolItems){
    const m={};for(const [lang,codes] of Object.entries(LANGS)){const v=pick(sym[q]?.labels,codes)?.value;if(v)m[lang]=v;}
    meanings[q]=m;
  }
  const block='// <formulas> generated by tools/build-formulas.js on '+new Date().toISOString().slice(0,10)+': names, aliases and symbol meanings from Wikidata (CC0)\n'
    +'const M_FORMULAS='+JSON.stringify(out)+';\n'
    +'const M_SYMBOL_MEANINGS='+JSON.stringify(meanings)+';\n'
    +'// </formulas>\n';
  let src=fs.readFileSync(MAIN,'utf8');
  const a=src.search(/\/\/ <formulas>[^\n]*\n/),b=src.indexOf('// </formulas>\n');
  if(a<0||b<a)throw new Error('the formulas markers were not found in main.js');
  src=src.slice(0,a)+block+src.slice(b+'// </formulas>\n'.length);
  fs.writeFileSync(MAIN,src);
  console.log(out.length+' formulas, '+symbolItems.size+' symbol meanings, '+Math.round(block.length/1024)+' KB');
}
main().catch(e=>{console.error(e.message);process.exit(1);});
