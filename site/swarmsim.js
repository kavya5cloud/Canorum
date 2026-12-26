// The paper's idea tree and searches, for any mix of goal-followers (T) and dreamers (D).
self.Sim=(()=>{const RT=[10,11,12,13,14,15,16,13,10,7,4,2,0];
const world=D=>{const N=(3**(D+1)-1)/2,LV=new Uint8Array(N);for(let i=1;i<N;i++)LV[i]=LV[(i-1)/3|0]+1;return{D,N,h:i=>i<0?RT[-i]:i===0?10:Math.max(1,10-LV[i]),kids:i=>i<0?(-i<12?[i-1]:[]):[...(i===0?[-1]:[]),...(LV[i]<D?[3*i+1,3*i+2,3*i+3]:[])]}};
class Board{constructor(w){this.w=w;this.L=new Map;this.add(0)}add(i){const h=this.w.h(i);this.L.has(h)||this.L.set(h,[]);this.L.get(h).push(i)}take(h){const a=this.L.get(h),j=Math.random()*a.length|0,u=a[j];a[j]=a[a.length-1];a.pop();a.length||this.L.delete(h);return u}
pick(dream){if(!this.L.size)return null;const k=[...this.L.keys()];return this.take(dream?k[Math.random()*k.length|0]:Math.min(...k))}
round(kinds,seen){const fresh=[];let out=false;const o=[...kinds].sort(()=>Math.random()-.5);for(const k of o){const u=this.pick(k==='D'||(typeof k==='number'&&Math.random()<k));if(u===null)continue;seen(u,k);if(u===-12)out=true;fresh.push(...this.w.kids(u))}fresh.forEach(i=>this.add(i));return out}}
return{RT,world,Board}})();
