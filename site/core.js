// Puzzle wording and answer checking. Used by the page and by the tests.
(root=>{
const g=(a,b)=>b?g(b,a%b):Math.abs(a)||1,fr=(n,d)=>{if(!d)throw Error('It divides by zero');if(d<0){n=-n;d=-d}const k=g(n,d);return[n/k,d/k]};
const op={'+':(a,b)=>fr(a[0]*b[1]+b[0]*a[1],a[1]*b[1]),'-':(a,b)=>fr(a[0]*b[1]-b[0]*a[1],a[1]*b[1]),'*':(a,b)=>fr(a[0]*b[0],a[1]*b[1]),'/':(a,b)=>fr(a[0]*b[1],a[1]*b[0])};
function calc(s){ // exact fractions; numbers, + - * / and brackets only
 const t=s.replace(/[×x]/g,'*').replace(/[÷]/g,'/').replace(/[−–]/g,'-').replace(/=.*$/,'').match(/\d+|[-+*/()]|\S/g)||[];let i=0;const used=[];
 const atom=()=>{const x=t[i++];if(x==='('){const v=sum();if(t[i++]!==')')throw Error('A bracket is missing');return v}if(/^\d+$/.test(x)){used.push(+x);return[+x,1]}throw Error('It is not a plain sum')};
 const prod=()=>{let v=atom();while(t[i]==='*'||t[i]==='/')v=op[t[i++]](v,atom());return v};
 const sum=()=>{let v=prod();while(t[i]==='+'||t[i]==='-')v=op[t[i++]](v,prod());return v};
 const v=sum();if(i<t.length)throw Error('It is not a plain sum');return{v,used}}
const list=a=>(Array.isArray(a)?a:String(a).split(/,|;|\n|→|->/)).map(x=>String(x).trim()).filter(Boolean);
const D={U:[-1,0],D:[1,0],L:[0,-1],R:[0,1]};
function slide(grid,p,m){let[r,c]=p;const[a,b]=D[m];while(grid[r+a]?.[c+b]&&grid[r+a][c+b]!=='#'){r+=a;c+=b}return[r,c]}
const find=(grid,ch)=>{for(let r=0;r<grid.length;r++){const c=grid[r].indexOf(ch);if(c>=0)return[r,c]}};
function pourStep(caps,s,m){const x=/^(fill|empty)\s+([ABC])$/i.exec(m),y=/^pour\s+([ABC])\s*(?:>|to|into)\s*([ABC])$/i.exec(m);s=[...s];
 if(x){const i='ABC'.indexOf(x[2].toUpperCase());s[i]=x[1].toLowerCase()==='fill'?caps[i]:0;return s}
 if(y){const i='ABC'.indexOf(y[1].toUpperCase()),j='ABC'.indexOf(y[2].toUpperCase());if(i===j)throw Error('It pours a jug into itself');const q=Math.min(s[i],caps[j]-s[j]);s[i]-=q;s[j]+=q;return s}
 throw Error('"'+m.slice(0,30)+'" is not a move')}
const next=(rules,s)=>{const o=new Set;for(const[a,b]of rules)for(let i=s.indexOf(a);i>=0;i=s.indexOf(a,i+1))o.add(s.slice(0,i)+b+s.slice(i+a.length));return o};
const K={
numbers:{name:'Numbers',text:p=>`Make ${p.target} using each of these numbers exactly once: ${p.nums.join(', ')}. You may use + - * / and brackets, nothing else. Fractions along the way are allowed.`,form:'one expression as a string, such as "(1+2)*3"',
 check(p,a){const{v,used}=calc(String(a));const s=x=>[...x].sort((m,n)=>m-n).join();if(s(used)!==s(p.nums))throw Error('It does not use each number exactly once');if(v[1]!==1||v[0]!==p.target)throw Error('It makes '+(v[1]===1?v[0]:v.join('/')))}},
jugs:{name:'Jugs',text:p=>`Three empty jugs hold exactly A=${p.caps[0]}, B=${p.caps[1]} and C=${p.caps[2]} litres, with no markings. A move fills one jug to the top, empties one jug, or pours one jug into another until the first is empty or the second is full. Leave exactly ${p.target} litres in any one jug, in at most ${p.max} moves.`,form:'a list of moves, such as ["fill A","pour A>B","empty B"]',
 check(p,a){const m=list(a);if(m.length>p.max)throw Error(`It takes ${m.length} moves`);const s=m.reduce((s,x)=>pourStep(p.caps,s,x),[0,0,0]);if(!s.includes(p.target))throw Error('It ends with '+s.join(', ')+' litres')}},
letters:{name:'Letters',text:p=>`Turn ${p.from} into ${p.to}. Each step replaces one piece of the text, anywhere in it, using one of these rules, left to right only: ${p.rules.map(r=>r.join(' becomes ')).join('; ')}. Use at most ${p.max} steps.`,form:'a list of the full text after each step, starting with the starting text, such as ["AB","BA","C"]',
 check(p,a){const m=list(a);if(m[0]!==p.from)m.unshift(p.from);if(m.length-1>p.max)throw Error(`It takes ${m.length-1} steps`);for(let i=1;i<m.length;i++)if(!next(p.rules,m[i-1]).has(m[i]))throw Error(`Step ${i} breaks the rules`);if(m[m.length-1]!==p.to)throw Error('It ends at '+m[m.length-1].slice(0,30))}},
ice:{name:'Ice',text:p=>`You slide on ice from S and must stop exactly on G. Each move is U, D, L or R, and you keep sliding until a wall (#) or the edge stops you. Passing over G does not count. Use at most ${p.max} moves.\n${p.grid.join('\n')}`,form:'a string of moves, such as "RDLU"',
 check(p,a){const m=(Array.isArray(a)?a.join(''):String(a)).toUpperCase().replace(/[\s,]/g,'');if(!/^[UDLR]+$/.test(m))throw Error('It is not a list of moves');if(m.length>p.max)throw Error(`It takes ${m.length} moves`);let q=find(p.grid,'S');for(const x of m)q=slide(p.grid,q,x);const e=find(p.grid,'G');if(q[0]!==e[0]||q[1]!==e[1])throw Error('It stops in the wrong place')}}};
const check=(p,a)=>{if(a===undefined||a===null||a==='')return{ok:false,why:'No readable answer'};try{K[p.kind].check(p,a);return{ok:true,why:'Solved'}}catch(e){return{ok:false,why:e.message}}};
root.TVD={K,check,calc,slide,find,next,pourStep,D};
})(typeof module!=='undefined'?module.exports:self);
