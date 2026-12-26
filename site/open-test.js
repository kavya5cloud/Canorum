{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),{K,check}=TVD,KEY='tvd-v1';
let S={level:'standard',standard:[],harder:[]},sample=null,ctl=null,busy=false;
const valid=x=>x&&['standard','harder'].every(l=>Array.isArray(x[l])&&x[l].every(r=>r&&r.a&&r.n))&&x[x.level];
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const rounds=()=>S[S.level],puz=r=>BANK[S.level].slice(r*4,r*4+4);
const result=(p,side)=>{const r=rounds()[Math.floor((p.id-1)/4)];return r?{...check(p,r.a[side]?.[p.id]),a:r.a[side]?.[p.id]}:null};
const chance=(a,b)=>{const n=a+b;if(!n)return 1;let c=1,s=0;for(let i=0;i<=Math.min(a,b);i++){s+=c;c=c*(n-i)/(i+1)}return Math.min(1,2*s/2**n)};
const tally=()=>{const o={both:0,think:0,dream:0,none:0};for(const p of BANK[S.level]){const t=result(p,'think'),d=result(p,'dream');if(t)o[t.ok?d.ok?'both':'think':d.ok?'dream':'none']++}return o};
function verdict(o,done){
 if(!done)return'Who solves more? Start round 1 to find out.';
 if(done<5)return`After ${done*4} of 20 puzzles: ${o.dream} solved only by dreaming, ${o.think} only by thinking.`;
 if(o.both>=17)return'Too easy. Both sides solved nearly everything, so this level can\'t tell them apart.';
 if(o.none>=17)return'Too hard. Neither side solved much, so this level can\'t tell them apart.';
 const p=chance(o.dream,o.think);
 if(p<.05)return o.dream>o.think?'Dreaming won this test. It solved puzzles that thinking didn\'t.':'Thinking won this test. Dreaming made it worse.';
 return'No clear winner. The gap could easily be luck.'}
const show=a=>Array.isArray(a)?a.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(', '):typeof a==='object'&&a?JSON.stringify(a):String(a??'None');
function draw(){
 const done=rounds().length,o=tally(),B=BANK[S.level];
 $('nt').textContent=o.both+o.think;$('nd').textContent=o.both+o.dream;
 for(const[i,s]of[['ct','think'],['cd','dream']]){$(i).innerHTML=B.map(p=>{const r=result(p,s);return`<i class="${r?r.ok?'ok':'no':''}"></i>`}).join('')}
 $('verdict').textContent=verdict(o,done);
 const W=[['Only thinking',o.think,'#9db2d8'],['Both',o.both,'#e8f2ff'],['Neither',o.none,'#24345f'],['Only dreaming',o.dream,'#5cb0ff']];
 $('who').innerHTML=done?`<div class="split" aria-hidden="true">${W.filter(w=>w[1]).map(w=>`<div style="flex:${w[1]};background:${w[2]};color:${w[0]==='Neither'?'#e8f2ff':'#04060d'}">${w[1]}</div>`).join('')}</div><div class="key">${W.map(w=>`<span style="--c:${w[2]}">${w[0]}: ${w[1]}</span>`).join('')}</div>`:'';
 const open=new Set([...$('puz').querySelectorAll('details[open]')].map(d=>d.dataset.i));
 $('puz').innerHTML=B.map(p=>{const t=result(p,'think'),d=result(p,'dream'),w=r=>r?r.ok?'Solved':'Missed':'Waiting',txt=K[p.kind].text(p).split('\n');
  const col=(n,r)=>`<div><b>${n}</b>${r?`<span>${esc(show(r.a))}</span><span class="${r.ok?'yes':''}">${esc(r.why)}</span>`:'<span>Not run yet</span>'}</div>`;
  return`<details data-i="${p.id}" ${open.has(''+p.id)?'open':''}><summary><span>${p.id}</span><span>${K[p.kind].name}</span><span>${w(t)}</span><span>${w(d)}</span></summary><div class="body"><p>${esc(txt[0])}</p>${txt[1]?`<pre>${esc(txt.slice(1).join('\n'))}</pre>`:''}<div class="two">${col('Think',t)}${col('Dream',d)}</div></div></details>`}).join('');
 $('notes').innerHTML=done?rounds().map((r,i)=>`<details><summary style="grid-template-columns:minmax(0,1fr)">Round ${i+1}</summary><div class="two">${['think','dream'].map(s=>`<div><b>${s==='think'?'Think':'Dream'}</b><div class="note">${esc(r.n[s].join('\n\n- - -\n\n'))}</div></div>`).join('')}</div></details>`).join(''):'<p>The working from each round appears here once it has run.</p>';
 $('lvl').value=S.level;$('lvl').disabled=$('clear').disabled=busy;$('copy').disabled=!done;
 $('run').hidden=done>=5;$('run').disabled=busy||!sample;$('run').textContent=`Start round ${done+1}`}

const parse=t=>{const i=t.indexOf('{'),j=t.lastIndexOf('}');try{const o=JSON.parse(t.slice(i,j+1));return o.answers&&typeof o.answers==='object'?o.answers:o}catch{return{}}};
async function side(s,list,signal){
 const board=list.map(p=>`<puzzle id="${p.id}">\n${K[p.kind].text(p)}\nAnswer format: ${K[p.kind].form}\n</puzzle>`).join('\n\n'),L='Write at most 700 words of notes.',box=$(s==='think'?'st':'sd');
 const ask=async p=>(await sample(p,{signal,modelTier:'default',cache:false})).text;
 const base=`Here are four puzzles. Each one has a solution, but the obvious approach usually fails.\n\n${board}\n\n`;
 const steps=s==='think'
 ?[['Thinking it through',()=>base+`Work through all four carefully, step by step. Note your best answer for each. ${L}`],
   ['Thinking harder',a=>base+`Your earlier notes:\n<notes>\n${a}\n</notes>\n\nCheck each answer strictly against its rules. Where one is wrong or missing, think harder and solve it. ${L}`]]
 :[['Dreaming',()=>base+`Do not solve these yet. You are dreaming. For each puzzle, say what the obvious approach is and let go of it. Then imagine at least three strange versions: run time backwards from the goal, make a useless piece the most important one, move away from the goal on purpose, or borrow how something unrelated works. Follow the odd images and write down every unexpected move they suggest. ${L}`],
   ['Waking up',a=>base+`Your dream:\n<notes>\n${a}\n</notes>\n\nYou are awake now. Use the dream's most promising ideas to solve all four. Check each answer strictly against its rules and drop any idea that fails. ${L}`]];
 const n=[];for(const[l,f]of steps){box.textContent=l;n.push(await ask(f(n.join('\n\n'))))}
 box.textContent='Answering';
 const t=await ask(base+`Your notes so far:\n<notes>\n${n.join('\n\n')}\n</notes>\n\nGive your final answer to all four. Check each one against its rules first. Return only JSON, with the puzzle ids as keys: {"answers":{${list.map(p=>`"${p.id}":...`).join(',')}}}`);
 n.push(t);box.textContent='Done';return{a:parse(t),n}}

const WHY={not_granted:'This page needs your permission to use Claude. Press start again to allow it.',rate_limited:'Claude is at its limit for now. Your finished rounds are kept, so carry on later.'};
$('run').onclick=async()=>{
 if(busy||!sample||rounds().length>=5)return;busy=true;const me=ctl=new AbortController,lv=S.level,r=rounds().length;$('stop').hidden=false;draw();$('msg').textContent='Running. A round can take a few minutes. Keep this page open.';$('ht').classList.add('go');$('hd').classList.add('go');
 try{const[t,d]=await Promise.all(['think','dream'].map(s=>side(s,puz(r),me.signal)));if(me.signal.aborted)throw{};S[lv].push({a:{think:t.a,dream:d.a},n:{think:t.n,dream:d.n}});store();$('msg').textContent=S[lv].length<5?`Round ${r+1} is done and saved in this browser.`:'All twenty are done.'}
 catch(e){const stopped=me.signal.aborted;me.abort();$('msg').textContent=stopped?'Stopped. This round was thrown away for both sides.':(WHY[e?.code]||'The round broke off, so it was thrown away for both sides. Press start to run it again.')}
 finally{busy=false;$('stop').hidden=true;$('st').textContent=$('sd').textContent='';$('ht').classList.remove('go');$('hd').classList.remove('go');draw()}};
$('stop').onclick=()=>ctl?.abort();
$('lvl').onchange=e=>{S.level=e.target.value;store();draw()};
let sure=0;$('clear').onclick=()=>{if(!sure&&rounds().length){sure=setTimeout(()=>{sure=0;$('clear').textContent='Clear this level'},4000);$('clear').textContent='Press again to clear';return}clearTimeout(sure);sure=0;$('clear').textContent='Clear this level';S[S.level]=[];store();draw()};
$('copy').onclick=async()=>{const o=tally(),t=`Think vs dream, ${S.level} level, ${rounds().length*4} of 20 puzzles\nThink solved ${o.both+o.think}. Dream solved ${o.both+o.dream}.\nOnly think: ${o.think}. Only dream: ${o.dream}. Both: ${o.both}. Neither: ${o.none}.\n`+BANK[S.level].slice(0,rounds().length*4).map(p=>{const a=result(p,'think'),b=result(p,'dream');return`${p.id} ${K[p.kind].name}: think ${a.ok?'solved':'missed ('+a.why+')'}, dream ${b.ok?'solved':'missed ('+b.why+')'}`}).join('\n');
 try{await navigator.clipboard.writeText(t);$('msg').textContent='Results copied.'}catch{$('msg').textContent='Copying was blocked in this view.'}};
const start=s=>{let x=s;if(!valid(x))try{x=JSON.parse(localStorage.getItem(KEY))}catch{}if(valid(x))S=x;draw()};
const h=window.claude?.hot;h?.snapshot?.(()=>S);if(h?.ready)h.ready(start);else start(h?.data);
(async()=>{let s=null;try{s=await window.claude?.use?.('sample')}catch{}sample=s||null;if(!s){document.body.classList.add('pub');$('pt').textContent='The twenty puzzles';}$('msg').textContent=s?'Ready when you are.':'';draw()})();
}
