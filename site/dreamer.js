// The dreamer: a small pixel jellyfish. Drawn from code, on every page.
self.Dreamer={
 pal:['#0d2266','#1f55dc','#4c9dff','#a6d6ff','#f1f9ff'],
 draw(g,x,y,t,o={}){const P=this.pal,s=o.small?.62:1,rx=Math.round(12*s),ry=Math.round(12*s),pulse=Math.sin(t*2.2)*.9*s,lx=o.lean||0,px=(a,b,c)=>{g.fillStyle=c;g.fillRect(Math.round(x+a),Math.round(y+b),1,1)};
  const n=o.small?3:5;for(let k=0;k<n;k++){const bx=(k-(n-1)/2)*(o.small?4:4.6),len=Math.round((k%2?15:11)*s);for(let j=0;j<len;j++){const w=Math.sin(t*2.6-j*.42+k*1.3)*(j*.17)-lx*j*.34;if(j>len-4&&j%2)continue;px(bx+w,j+1,P[j<3?2:j<len*.6?1:0]);if(!o.small&&j<4)px(bx+w+1,j+1,P[1])}}
  for(let b=-ry;b<=1;b++){const w=Math.sqrt(Math.max(0,1-((b-1)/(ry+1))**2))*(rx+pulse*(1+b/ry));for(let a=-Math.floor(w);a<=w;a++){const e=(a+rx*.45)/rx,f=(b+ry*.72)/ry,q=Math.hypot(e,f),d=((a&1)^(b&1))*.12;let c=q+d<.3?4:q+d<.62?3:q+d<1.05?2:1;if(b>=0&&((a+99)%4===0))continue;px(a,b,P[c])}}
  const ex=Math.round((o.look?.[0]||0)*1.6*s),ey=Math.round((o.look?.[1]||0)*1.2*s),d=Math.round(4*s);
  for(const z of[-d,d])if(o.sleep)for(let a=-1;a<=1;a++)px(z+a,-3+(a?0:1),'#04060d');else{for(let a=0;a<2;a++)for(let b=0;b<3;b++)px(z+a+ex-(z>0?1:0),-5+b+ey,'#04060d');px(z+ex-(z>0?1:0),-5+ey,P[4])}
 }};
{const all=[...document.querySelectorAll('.mini')].map(c=>c.getContext('2d'));let look=[0,0],still=0;addEventListener('pointermove',e=>{look=[Math.sign(e.clientX-innerWidth/2)*.8,Math.min(1,e.clientY/300)-.3];still=0});
const f=()=>{const t=calm.matches?0:performance.now()/1000;still++;for(const g of all){const w=g.canvas.width,big=w>30;g.clearRect(0,0,w,w);Dreamer.draw(g,w>>1,big?20+Math.sin(t*1.3)*2:12+Math.sin(t*1.6),t,{small:!big,look,sleep:g.canvas.dataset.sleep?true:still>40})}};f();setInterval(()=>{if(!document.hidden&&!calm.matches)f()},110)}
