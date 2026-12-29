import fs from 'fs';import {buildSync} from 'esbuild';import crypto from 'crypto';
// view.html -> view.js
const src=fs.readFileSync('src/view.html','utf8'),VOID=new Set(['input']);
const re=/<(\/?)([\w-]+)((?:\s+[\w:-]+="[^"]*")*)\s*>|([^<]+)/g;let m;const root={k:[]},st=[root];let last=0;
while(m=re.exec(src)){if(m.index!==last)throw Error('markup near '+src.slice(last,last+80));last=re.lastIndex;const top=st[st.length-1];
 if(m[4]!==undefined){if(m[4].trim()||(!m[4].includes('\n')&&m[4]))top.k.push(m[4].replace(/\s*\n\s*/g,' '));continue}
 if(m[1]){const x=st.pop();if(x.t!==m[2])throw Error('closing '+m[2]+' for '+x.t);continue}
 const a={};for(const y of m[3].matchAll(/([\w:-]+)="([^"]*)"/g))a[y[1]]=y[2];const n={t:m[2],a,k:[]};top.k.push(n);if(!VOID.has(m[2]))st.push(n)}
if(st.length!==1)throw Error('unclosed '+st[st.length-1].t);
const ref=(p,sc)=>{p=p.trim();return sc.includes(p.split('.')[0])?p:'v.'+p};
const val=(s,sc)=>{const w=s.match(/^\{\{([^}]+)\}\}$/);if(w)return ref(w[1],sc);return s.includes('{{')?'`'+s.replace(/\{\{([^}]+)\}\}/g,(_,p)=>'${'+ref(p,sc)+'}')+'`':JSON.stringify(s)};
const kids=(k,sc)=>k.map(n=>gen(n,sc)).join(',');
function gen(n,sc){if(typeof n==='string'){return n.split(/(\{\{[^}]+\}\})/).filter(Boolean).map(x=>x.startsWith('{{')?val(x,sc):JSON.stringify(x.replace(/&amp;/g,'&'))).join(',')}
 if(n.t==='sc-if')return `(${val(n.a.value,sc)})?h(F,null,${kids(n.k,sc)}):null`;
 if(n.t==='sc-for')return `h(F,null,${val(n.a.list,sc)}.map((${n.a.as},_n)=>h(F,{key:_n},${kids(n.k,[...sc,n.a.as])})))`;
 const at=Object.entries(n.a).map(([k,x])=>JSON.stringify(k==='onChange'&&n.a.type!=='file'?'onInput':k)+':'+val(x,sc)).join(',');
 return `h(${JSON.stringify(n.t)},{${at}}${n.k.length?','+kids(n.k,sc):''})`}
fs.writeFileSync('src/view.js',`// Made from view.html by build.mjs\nimport{h,Fragment as F}from'preact';\nexport const view=(v)=>h(F,null,${kids(root.k,[])});\n`);
const js=buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,format:'iife',target:'safari16'}).outputFiles[0].text;
fs.mkdirSync('docs',{recursive:true});buildSync({entryPoints:['src/scan.js'],bundle:true,minify:true,format:'iife',globalName:'barcodeScan',target:'safari16',outfile:'docs/scan.js',define:{'import.meta.url':'document.baseURI'}});fs.copyFileSync('node_modules/zxing-wasm/dist/reader/zxing_reader.wasm','docs/zxing_reader.wasm');
const font=(f,w)=>`@font-face{font-family:'${f==='barlow'?'Barlow':'Barlow Condensed'}';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${f}/files/${f}-latin-${w}-normal.woff2`).toString('base64')}) format('woff2')}`;
const css=[500,600,700].map(w=>font('barlow',w)).join('')+font('barlow-condensed',700)+`html,body{margin:0;height:100%;background:#E9EDF1;overscroll-behavior:none;-webkit-text-size-adjust:100%}#app{height:100dvh}button,a,label,input{touch-action:manipulation;-webkit-tap-highlight-color:transparent}button{-webkit-user-select:none;user-select:none}input,textarea{-webkit-appearance:none;appearance:none}button:active{opacity:.7}:focus-visible{outline:3px solid #1D4FB8;outline-offset:2px}::-webkit-scrollbar{display:none}`;
const NAME='Training';
const html=`<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>${NAME}</title>\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="${NAME}">\n<meta name="apple-mobile-web-app-status-bar-style" content="default">\n<meta name="theme-color" content="#E9EDF1">\n<meta name="format-detection" content="telephone=no">\n<meta name="robots" content="noindex">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icon-180.png">\n<link rel="icon" href="icon-192.png">\n<style>${css}</style>\n</head>\n<body>\n<div id="app"></div>\n<script>${js.replace(/<\/script/g,'<\\/script')}</script>\n</body>\n</html>\n`;
fs.mkdirSync('docs',{recursive:true});fs.writeFileSync('docs/index.html',html);
fs.writeFileSync('docs/manifest.webmanifest',JSON.stringify({name:NAME,short_name:NAME,start_url:'./',scope:'./',display:'standalone',background_color:'#E9EDF1',theme_color:'#E9EDF1',icons:[192,512].map(n=>({src:`icon-${n}.png`,sizes:`${n}x${n}`,type:'image/png'}))},null,1));
const ver=crypto.createHash('sha1').update(html).digest('hex').slice(0,10);
const BIG=['foods.json','scan.js','zxing_reader.wasm'],hb=crypto.createHash('sha1');BIG.forEach(f=>hb.update(fs.readFileSync('docs/'+f)));const big=hb.digest('hex').slice(0,10);
fs.writeFileSync('docs/sw.js',`const A='training-${ver}',B='training-big-${big}',SMALL=['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'],BIG=${JSON.stringify(BIG)};
const fill=(name,files)=>caches.open(name).then((c)=>Promise.all(files.map((f)=>(name===B?c.match(f):Promise.resolve()).then((r)=>r||fetch(new Request(f,{cache:'reload'})).then((r)=>{if(!r.ok)throw Error(f);return c.put(f,r);})))));
self.addEventListener('install',(e)=>e.waitUntil(Promise.all([fill(A,SMALL),fill(B,BIG)]).then(()=>self.skipWaiting())));
self.addEventListener('activate',(e)=>e.waitUntil(caches.keys().then((k)=>Promise.all(k.filter((x)=>x.startsWith('training-')&&x!==A&&x!==B).map((x)=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',(e)=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;const q=e.request.mode==='navigate'?'./':e.request;e.respondWith(Promise.all([A,B].map((n)=>caches.open(n).then((c)=>c.match(q,{ignoreSearch:true})))).then(([a,b])=>a||b||fetch(e.request)));});
`);
fs.writeFileSync('docs/.nojekyll','');console.log('built',ver,Math.round(html.length/1024)+' KB');
