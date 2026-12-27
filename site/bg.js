// The night behind every page: dithered waves, side mist and stars, drawn in 5px cells. Also holds the motion switch.
const calm=(()=>{const q=matchMedia('(prefers-reduced-motion:reduce)');let off=false;try{off=localStorage.canorumStill==='1'}catch{}return{get matches(){return q.matches||off},set(v){off=v;try{localStorage.canorumStill=v?'1':'0'}catch{}document.documentElement.classList.toggle('still',off)},get off(){return off}}})();calm.set(calm.off);
{const c=document.createElement('canvas');c.id='night';c.setAttribute('aria-hidden','true');{const n=document.createElement('div');n.id='sky-back';n.append(c);document.body.prepend(n)}const gl=c.getContext('webgl',{antialias:false,alpha:true});
const F=`precision highp float;uniform vec2 R;uniform float S,T,H,D,M;
float B(vec2 p){p=mod(p,4.);vec2 a=mod(p,2.),b=floor(p/2.);float l=mod(a.x*2.+a.y*3.-4.*a.x*a.y+4.,4.),h=mod(b.x*2.+b.y*3.-4.*b.x*b.y+4.,4.);return(l*4.+h+.5)/16.;}
float h1(vec2 p){p=mod(p,997.);return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float g(float x,float c,float w){x=(x-c)/w;return exp(-x*x);}
vec3 pal(float n){if(n<.5)return vec3(12,14,24);if(n<1.5)return vec3(18,23,46);if(n<2.5)return vec3(26,36,78);if(n<3.5)return vec3(38,54,118);if(n<4.5)return vec3(54,80,170);if(n<5.5)return vec3(80,116,222);if(n<6.5)return vec3(120,160,248);if(n<7.5)return vec3(164,196,255);if(n<8.5)return vec3(204,220,255);return vec3(255,240,222);}
float up(float x,float e,float p){return pow(max(0.,(x-e)/(1.-e)),p);}
float L;
// one fold of light: a lit edge, a soft falloff, a second strand inside, then a body
void fold(float d,float peak,float w,float body,float str){if(d>0.){float v=body+(peak-body)*exp(-d/w)+str*exp(-pow((d-w*2.3)/(w*.55),2.))-1.1*exp(-pow((d-w*1.55)/(w*.5),2.));L=max(v,0.);}}
void main(){vec2 p=floor(gl_FragCoord.xy);float y=R.y-1.-p.y+S,x=(p.x+.5)/R.x*2.-1.,nar=1.-step(150.,R.x),t=T*.13;
 float sky=1.-smoothstep(H*.9,H*1.2,y);
 L=.15+.35*max(0.,sin(x*2.1+y*.017)+sin(x*3.7-y*.011+1.7)-.6)+sky*.75*smoothstep(H*.35,H*.95,y);
 float e=smoothstep(.62,1.08,abs(x)),r=1.-abs(sin(y*.017+x*5.+1.6*sin(y*.023+x*2.+t*.6)));L+=(1.-sky)*(e*e*(4.6*r*r*r+1.)+.55);
 float skyL=L;bool open_=true;float lt=max(-x,0.),rt=max(x,0.),k=mix(1.,.3,nar);
 if(y<H*1.32){float base=L,q=x*3.1,f=y/H,w=H*.075,s1=.011*sin(q*1.4+t),s2=.012*sin(q*1.9-t*1.2+2.),s3=.01*sin(q*2.6+t*1.4+4.);
  if(M<.5){
  float A=.87-k*.43*up(lt,.02,1.12)-k*.42*up(rt,.12,1.25)+s1;                       fold(f*H-A*H,2.7,w*.9,.35,.7);
  float B1=.885-k*.15*exp(-pow((x+.56)/.3,2.))-k*.52*up(rt,.2,1.7)+s2;                fold(f*H-B1*H,5.7,w*.8,1.9,1.5);
  float C1=.885-k*.36*up(lt,.24,1.75)-.028*exp(-pow((x-.02)/.17,2.))+.16*up(rt,.18,1.)+s3;fold(f*H-C1*H,9.6-1.8*smoothstep(.72,1.,lt),w*(.62+.5*lt),3.6,1.6);
  float D1=.9+.4*max(0.,.36-x)-k*.45*up(rt,.4,1.45)+s1;                    fold(f*H-D1*H,4.2+5.5*smoothstep(.24,.52,x),w*(.5+.6*rt),4.3-.4*smoothstep(.5,.2,x),1.2*smoothstep(.2,.5,x));
  float E1=.905-k*.2*up(rt,.52,1.2)+.5*max(0.,.56-x)+s2;                                              fold(f*H-E1*H,4.+3.3*smoothstep(.42,.7,x),w*.9,3.2,1.3*smoothstep(.42,.7,x));
  float F1=.965-k*.12*exp(-pow((x+.74)/.27,2.))-.03*exp(-pow((x-.62)/.22,2.))+s3;      fold(f*H-F1*H,3.1,w*.8,1.1,1.1);
  float G1=.985-k*.23*up(lt,.6,1.2)+.5*max(0.,x+.62)+s1;                                              fold(f*H-G1*H,4.4,w*.7,1.7,1.);
  }else{
  float A=.9-k*.3*up(rt,.1,1.5)+s1;fold(f*H-A*H,3.,w,.6,.7);
  float C1=.93-.012*exp(-pow((x+.15)/.3,2.))-k*.42*up(rt,.45,1.35)+s2;fold(f*H-C1*H,9.6,w*(.45+.6*rt),3.6,1.4);
  float E1=.965-k*.2*up(rt,.45,1.1)+s3;fold(f*H-E1*H,6.6,w*.8,2.6,1.2);
  }
  open_=L==base;L=mix(base,L,1.-smoothstep(M<.5?.93:.98,M<.5?1.2:1.2,f));}
 float u=96.,f=y-(D-u);if(f>0.){float q=x*3.1;bool b0=true;
  float g1=.6-.24*up(rt,.35,1.4)-.12*up(lt,.5,1.2)+.03*sin(q+t);fold(f-u*g1,3.,u*.14,.8,.8);
  float g2=.72-.2*up(lt,.25,1.3)-.05*exp(-pow((x-.15)/.2,2.))+.03*sin(q*1.5-t+1.);fold(f-u*g2,9.6,u*.1,3.6,1.4);
  float g3=.83-.17*up(rt,.3,1.3)+.03*sin(q*1.8+t+3.);fold(f-u*g3,8.,u*.1,2.8,1.3);
  float g4=.94+.02*sin(q*2.4-t*1.3);fold(f-u*g4,4.,u*.1,1.4,1.);if(f>u*min(g1,g2))open_=false;}
 float n=clamp(floor(L+B(vec2(p.x,y))),0.,9.);vec3 col=pal(n);float lo=floor(L);vec3 flat_=mix(pal(clamp(lo,0.,9.)),pal(clamp(lo+1.,0.,9.)),clamp(L-lo,0.,1.));col=mix(flat_,col,.12+.88*smoothstep(1.,2.2,L));
 if(open_&&y<H*1.02&&mod(p.x,3.)<.5&&mod(y,3.)<.5)col+=vec3(9,11,20)*step(.35,h1(floor(vec2(p.x,y)/3.)))*(.4+.6*smoothstep(.2,1.,abs(x)));
 if(open_&&L<2.6){float z=9.;vec2 v=vec2(p.x,y),b=floor(v/z),o=v-b*z;float a=h1(b+.5),ax=abs(b.x*z+5.-R.x*.5),by=b.y*z+5.;bool hero=y<H*1.02;
  bool clear=hero?(M<.5?(ax<mix(66.,R.x,nar)&&by>H*mix(.2,.3,nar)&&by<H*mix(.74,.8,nar)):(b.x*z<R.x*mix(.62,1.,nar)&&by>H*.2&&by<H*.84)):ax<min(R.x,121.);
  float want=hero?mix(.3,1.,smoothstep(.2,.8,abs(x)))*(.62+.38*smoothstep(.05,.5,y/H)):.34;
  if(a<want&&!clear){vec2 s=1.+floor(vec2(h1(b+3.1),h1(b+7.7))*(z-2.)),d=abs(o-s);float c=h1(b+11.3),w=sin(T*(.5+c)+c*40.)*.5+.5,big=step(.8,h1(b+5.9));
   vec3 sc=c>.72?pal(9.):c>.46?pal(6.):c>.22?pal(4.):pal(3.);if(big>.5&&w<.2)sc=pal(4.);if(d.x+d.y<.5||(big>.5&&d.x+d.y<1.5&&s.x<z-1.&&s.y<z-1.))col=sc;}}
 gl_FragColor=vec4(col/255.,1.);}`;
let ok=false,U={};if(gl){const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,F));gl.linkProgram(P);ok=gl.getProgramParameter(P,gl.LINK_STATUS);if(ok){gl.useProgram(P);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(P,0,'a');gl.vertexAttribPointer(gl.getAttribLocation(P,'a'),2,gl.FLOAT,false,0,0);for(const n of'RSTHDM')U[n]=gl.getUniformLocation(P,n);const t=new Uint8Array(4);c.width=c.height=8;gl.viewport(0,0,8,8);gl.uniform2f(U.R,8,8);gl.uniform1f(U.D,999);gl.uniform1f(U.H,-999);gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(4,4,1,1,gl.RGBA,gl.UNSIGNED_BYTE,t);const y=gl.getExtension('WEBGL_debug_renderer_info'),who=y?String(gl.getParameter(y.UNMASKED_RENDERER_WEBGL)):'';ok=t[3]===255&&t[2]>8&&!gl.isContextLost()&&!/swiftshader|llvmpipe|software/i.test(who)}}
// No WebGL here: draw the same night on the processor, still, one frame at a time.
const soft=!ok?(()=>{const n=document.createElement('canvas');n.id='night';n.setAttribute('aria-hidden','true');c.replaceWith(n);const g2=n.getContext('2d'),{exp,sin,abs,max,min,floor,pow}=Math,P=[[12,14,24],[18,23,46],[26,36,78],[38,54,118],[54,80,170],[80,116,222],[120,160,248],[164,196,255],[204,220,255],[255,240,222]],BY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16),
 cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)},up=(x,e,p)=>pow(max(0,(x-e)/(1-e)),p),ga=(x,m,w)=>exp(-pow((x-m)/w,2)),mix=(a,b,k)=>a+(b-a)*k,h=(x,y)=>{x=((x%997)+997)%997;y=((y%997)+997)%997;const v=sin(x*12.9898+y*78.233)*43758.5453;return v-floor(v)};
 return{el:n,draw(W,R,S,T,H,D,M){const im=g2.createImageData(W,R),px=im.data,t=T*.13,nar=W<150?1:0,k=nar?.3:1,w=H*.075,col=[];let L=0;const fold=(d,pk,w,bo,st)=>{if(d>0)L=max(0,bo+(pk-bo)*exp(-d/w)+st*exp(-pow((d-w*2.3)/(w*.55),2))-1.1*exp(-pow((d-w*1.55)/(w*.5),2)))};
  for(let i=0;i<W;i++){const x=(i+.5)/W*2-1,lt=max(-x,0),rt=max(x,0),q=x*3.1,s1=.011*sin(q*1.4+t),s2=.012*sin(q*1.9-t*1.2+2),s3=.01*sin(q*2.6+t*1.4+4),u=96;
   const F=M?[[.9-k*.3*up(rt,.1,1.5)+s1,3,w,.6,.7],[.93-.012*ga(x,-.15,.3)-k*.42*up(rt,.45,1.35)+s2,9.6,w*(.45+.6*rt),3.6,1.4],[.965-k*.2*up(rt,.45,1.1)+s3,6.6,w*.8,2.6,1.2]]
   :[[.87-k*.43*up(lt,.02,1.12)-k*.42*up(rt,.12,1.25)+s1,2.7,w*.9,.35,.7],[.885-k*.15*ga(x,-.56,.3)-k*.52*up(rt,.2,1.7)+s2,5.7,w*.8,1.9,1.5],[.885-k*.36*up(lt,.24,1.75)-.028*ga(x,.02,.17)+.16*up(rt,.18,1)+s3,9.6-1.8*ss(.72,1,lt),w*(.62+.5*lt),3.6,1.6],[.9+.4*max(0,.36-x)-k*.45*up(rt,.4,1.45)+s1,4.2+5.5*ss(.24,.52,x),w*(.5+.6*rt),4.3-.4*(1-ss(.2,.5,x)),1.2*ss(.2,.5,x)],[.905-k*.2*up(rt,.52,1.2)+.5*max(0,.56-x)+s2,4+3.3*ss(.42,.7,x),w*.9,3.2,1.3*ss(.42,.7,x)],[.965-k*.12*ga(x,-.74,.27)-.03*ga(x,.62,.22)+s3,3.1,w*.8,1.1,1.1],[.985-k*.23*up(lt,.6,1.2)+.5*max(0,x+.62)+s1,4.4,w*.7,1.7,1]];
   const G=[[.6-.24*up(rt,.35,1.4)-.12*up(lt,.5,1.2)+.03*sin(q+t),3,u*.14,.8,.8],[.72-.2*up(lt,.25,1.3)-.05*ga(x,.15,.2)+.03*sin(q*1.5-t+1),9.6,u*.1,3.6,1.4],[.83-.17*up(rt,.3,1.3)+.03*sin(q*1.8+t+3),8,u*.1,2.8,1.3],[.94+.02*sin(q*2.4-t*1.3),4,u*.1,1.4,1]];
   for(let j=0;j<R;j++){const y=j+S,sky=1-ss(H*.9,H*1.2,y),e=ss(.62,1.08,abs(x));L=.15+.35*max(0,sin(x*2.1+y*.017)+sin(x*3.7-y*.011+1.7)-.6)+sky*.75*ss(H*.35,H*.95,y);if(sky<1){const r=1-abs(sin(y*.017+x*5+1.6*sin(y*.023+x*2+t*.6)));L+=(1-sky)*(e*e*(4.6*r*r*r+1)+.55)}
    let open=true;if(y<H*1.32&&H>0){const b=L;for(const f of F)fold(y-f[0]*H,f[1],f[2],f[3],f[4]);open=L===b;L=mix(b,L,1-ss(M?.98:.93,1.2,y/H))}
    const f=y-(D-u);if(f>0){for(const a of G)fold(f-u*a[0],a[1],a[2],a[3],a[4]);if(f>u*min(G[0][0],G[1][0]))open=false}
    const lo=floor(L),fr=L-lo,A=P[cl(lo,0,9)],Z=P[cl(lo+1,0,9)],Q=P[cl(floor(L+BY[((y&3)<<2)+(i&3)]),0,9)],m=.12+.88*ss(1,2.2,L);let c0=mix(mix(A[0],Z[0],fr),Q[0],m),c1=mix(mix(A[1],Z[1],fr),Q[1],m),c2=mix(mix(A[2],Z[2],fr),Q[2],m);
    if(open&&L<2.6){const z=9,bx=floor(i/z),by=floor(y/z),ax=abs(bx*z+5-W*.5),yy=by*z+5,hero=y<H*1.02,clear=hero?(M?(bx*z<W*(nar?1:.62)&&yy>H*.2&&yy<H*.84):(ax<(nar?W:66)&&yy>H*(nar?.3:.2)&&yy<H*(nar?.8:.74))):ax<min(W,121);
     if(!clear&&h(bx+.5,by+.5)<(hero?mix(.3,1,ss(.2,.8,abs(x)))*(.62+.38*ss(.05,.5,y/H)):.34)){const sx=1+floor(h(bx+3.1,by+3.1)*7),sy=1+floor(h(bx+7.7,by+7.7)*7),d=abs(i-bx*z-sx)+abs(y-by*z-sy);if(d<.5||(d<1.5&&h(bx+5.9,by+5.9)>.8&&sx<8&&sy<8)){const v=h(bx+11.3,by+11.3);[c0,c1,c2]=P[v>.72?9:v>.46?6:v>.22?4:3]}}}
    const o=(j*W+i)*4;px[o]=c0;px[o+1]=c1;px[o+2]=c2;px[o+3]=255}}g2.putImageData(im,0,0)}}})():null,cv=soft?soft.el:c;
// The canvas is three screens tall and scrolls with the page itself, so moving is as smooth as the browser. It is only re-placed near its edge.
{let C=5,hero=0,doc=0,T=20,last=0,dirty=true,sy=-1,last2='',base=0,vh=0,vw=0;const sub=document.body.dataset.bg==='sub',top=document.querySelector('[data-hero]'),touch=matchMedia('(pointer:coarse)').matches;
 const fit=()=>{const w=document.documentElement.clientWidth,h=touch?Math.max(innerHeight,screen.height||0):innerHeight;if(w!==vw||!touch)vh=h;else vh=Math.max(vh,h);vw=w;C=innerWidth<700?4:5;
  const dh=document.body.offsetHeight,W=Math.ceil(w/C),R=Math.ceil(Math.min(vh*3,Math.max(dh,innerHeight))/C);if(cv.width!==W||cv.height!==R){cv.width=W;cv.height=R;cv.style.width=W*C+'px';cv.style.height=R*C+'px';if(!soft)gl.viewport(0,0,W,R);last2=''}
  const r=top?.getBoundingClientRect();hero=r?(r.bottom+scrollY)/C:-999;doc=Math.max(dh,innerHeight)/C;place(true);dirty=true;if(document.hidden)draw()};
 const place=force=>{const s=Math.max(0,scrollY)/C,v=innerHeight/C,R=cv.height,end=Math.max(0,Math.ceil(doc)-R);if(!force&&(s-base>v*.35||base===0)&&(base+R-s-v>v*.35||base>=end))return false;const n=Math.min(end,Math.max(0,Math.floor(s-(R-v)/2)));if(n===base&&!force)return false;base=n;return true};
 const draw=()=>{const H=Math.floor(hero),D=Math.floor(doc),M=sub?1:0;if(soft){const key=[base,cv.width,cv.height,H,D].join();if(key!==last2){last2=key;soft.draw(cv.width,cv.height,base,T,H,D,M)}}else{gl.uniform2f(U.R,c.width,c.height);gl.uniform1f(U.S,base);gl.uniform1f(U.T,T);gl.uniform1f(U.H,H);gl.uniform1f(U.D,D);gl.uniform1f(U.M,M);gl.drawArrays(gl.TRIANGLES,0,3)}cv.style.transform=`translateY(${base*C}px)`};
 new ResizeObserver(fit).observe(document.body);addEventListener('resize',fit);fit();
 const loop=n=>{requestAnimationFrame(loop);if(document.hidden)return;if(scrollY!==sy){sy=scrollY;if(place())dirty=true}if(!dirty&&(soft||calm.matches))return;if(!soft&&!calm.matches)T+=Math.min(.1,(n-last)/1000);last=n;dirty=false;draw()};requestAnimationFrame(loop)}
addEventListener('DOMContentLoaded',()=>{for(const b of document.querySelectorAll('.still-b')){const s=()=>b.textContent=calm.off?'Play motion':'Pause motion';s();b.onclick=()=>{calm.set(!calm.off);s()}}})}
