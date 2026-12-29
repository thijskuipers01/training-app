const {chromium,devices}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const S='/tmp/app-';const D=path.join(__dirname,'../docs');
const T={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0].replace(/^\/app/,'');if(f==='/'||!f)f='/index.html';try{const b=fs.readFileSync(D+f);r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)}catch{r.writeHead(404);r.end()}});
let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x??'')};
(async()=>{await new Promise(r=>srv.listen(8123,r));const URL='http://localhost:8123/app/';
const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 14'],permissions:['clipboard-read','clipboard-write'],acceptDownloads:true,timezoneId:'Europe/Amsterdam'});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
const tap=(n,o={})=>p.getByRole('button',{name:n,exact:o.exact??true}).nth(o.i||0).click({timeout:4000});const has=async t=>(await p.locator('#app').innerText()).includes(t);const shot=n=>p.screenshot({path:S+n+'.png'});
await p.goto(URL);ok('starts empty',await has('Add your first training'));ok('no food or agenda yet',!(await has('kcal'))&&!(await has('Agenda')));await shot('1first');
// strength
await tap('Add your first training');await tap('Strength');await p.getByLabel('Training name').fill('Leg day');for(const n of ['Back squat','Leg press'])await tap(n);
await p.getByLabel('Find or add an exercise').fill('Sled push');await tap('Add "Sled push"');await shot('2plan');await tap('Start now');ok('first time',await has('first time'));
await p.getByRole('button',{name:/Leg press/}).click();await p.getByLabel('Weight in kg').fill('100');await tap('Set done');ok('rest runs',await has('Rest'));await tap('Set done');await shot('3log');
await p.reload();ok('resumes mid-workout',await has('Leg press')&&await has('100×10'));
await tap('All exercises');await p.getByRole('button',{name:/Back squat/}).click();await tap('More weight');await tap('Set done');await tap('All exercises');await tap('Finish training');ok('asks',await has('Finish with 0 of 3 done?'));await tap('Finish');ok('result',await has('3 sets')&&await has('kg lifted'));await shot('4done');
// run yesterday, unplanned
await tap('Week');await p.getByRole('button',{name:/Add training on Monday/}).click();await tap('Run');await tap('Log result');await p.evaluate(()=>navigator.clipboard.writeText('Hardlopen\n5,21 km\n0:28:14'));await tap('Paste from Apple Watch');await p.waitForTimeout(300);ok('watch paste',await p.getByLabel('Distance in km').inputValue()==='5.21'&&await p.getByLabel('Minutes').inputValue()==='28');ok('pace',await has('5:25 per km'));
await p.evaluate(()=>navigator.clipboard.writeText('hello'));await tap('Paste from Apple Watch');await p.waitForTimeout(300);ok('watch paste refuses rubbish',await has('No distance or time found'));await shot('5run');await tap('Save run');ok('run saved',await has('28:14'));
// next week plan swim, crossfit today
await tap('Next week');ok('next week empty',await has('Nothing planned'));await p.getByRole('button',{name:/Add training on Wednesday/}).click();await tap('Swim');await tap('Save plan');ok('planned',await has('Swim saved for Wednesday'));
await tap('Today');await tap('Add a training');await tap('CrossFit');await p.getByRole('button',{name:/Cindy/}).click();await tap('Start now');await tap('Start timer');await tap('Round done');await tap('Round done');await p.waitForTimeout(1600);await p.reload();await p.waitForTimeout(700);const c=await p.getByRole('timer').innerText();ok('timer survives reload',/^19:5/.test(c),c);await shot('6amrap');await tap('Stop');await tap('Save 2 rounds');
// progress
await tap('Progress');ok('bests',await has('Leg press')&&await has('100 kg × 10')&&await has('5.2 km run'));await p.getByLabel('Body weight in kg').fill('78,5');await shot('7progress');await p.getByRole('button',{name:/Leg press/}).click();await shot('8best');await tap('Back');
await tap('Today');await tap('One glass more');await tap('Settings');await shot('9settings');
const dl=p.waitForEvent('download');await tap('Save a backup');const f=await dl;await f.saveAs('/tmp/b.json');ok('backup noted',await has('Last backup: today'));const bk=JSON.parse(fs.readFileSync('/tmp/b.json'));ok('backup content',bk.sessions.length===4&&bk.weights[0].v===78.5,JSON.stringify(bk).slice(0,300));
// offline
await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(800);srv.close();srv.closeAllConnections();await p.goto(URL);ok('works offline',await has('Settings'),await p.locator('#app').innerText());
// wipe & restore
await p.evaluate(()=>localStorage.clear());await p.reload();await p.evaluate(()=>localStorage.clear());
const p2=await ctx.newPage();await p.close();await p2.goto(URL);const h2=async t=>(await p2.locator('#app').innerText()).includes(t);
await p2.getByRole('button',{name:'Settings'}).click();const inp=p2.locator('input[type=file]');fs.writeFileSync('/tmp/x.json','{"a":1}');await inp.setInputFiles('/tmp/x.json');await p2.waitForTimeout(200);ok('bad file refused',await h2('not a backup'));await p2.getByRole('button',{name:'Cancel'}).click();
await inp.setInputFiles('/tmp/b.json');await p2.waitForTimeout(200);ok('restore asks',await h2('has 4 trainings'));await p2.getByRole('button',{name:'Replace'}).click();ok('restored',await h2('Leg day'));await p2.reload();ok('restored stays',await h2('Leg day'));
// width overflow
ok('no sideways scroll',await p2.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
ok('no page errors',!errs.length,errs);await b.close();console.log(bad?bad+' FAILED':'ALL OK');process.exit(bad?1:0)})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
