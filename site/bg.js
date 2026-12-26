// The night behind every page: dithered waves, side mist and stars, drawn in 5px cells. Also holds the motion switch.
const calm=(()=>{const q=matchMedia('(prefers-reduced-motion:reduce)');let off=false;try{off=localStorage.canorumStill==='1'}catch{}return{get matches(){return q.matches||off},set(v){off=v;try{localStorage.canorumStill=v?'1':'0'}catch{}document.documentElement.classList.toggle('still',off)},get off(){return off}}})();calm.set(calm.off);
{const c=document.createElement('canvas');c.id='night';c.setAttribute('aria-hidden','true');document.body.prepend(c);const gl=c.getContext('webgl',{antialias:false,alpha:true});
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
 float skyL=L;bool open_=true;float lt=max(-x,0.),rt=max(x,0.),k=mix(1.,.6,nar);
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
  bool clear=hero?(M<.5?(ax<mix(66.,R.x,nar)&&by>H*mix(.2,.16,nar)&&by<H*mix(.74,.62,nar)):(b.x*z<R.x*mix(.62,1.,nar)&&by>H*.2&&by<H*.84)):ax<min(R.x,114.);
  float want=hero?mix(.3,1.,smoothstep(.2,.8,abs(x)))*(.62+.38*smoothstep(.05,.5,y/H)):.34;
  if(a<want&&!clear){vec2 s=1.+floor(vec2(h1(b+3.1),h1(b+7.7))*(z-2.)),d=abs(o-s);float c=h1(b+11.3),w=sin(T*(.5+c)+c*40.)*.5+.5,big=step(.8,h1(b+5.9));
   vec3 sc=c>.72?pal(9.):c>.46?pal(6.):c>.22?pal(4.):pal(3.);if(big>.5&&w<.2)sc=pal(4.);if(d.x+d.y<.5||(big>.5&&d.x+d.y<1.5&&s.x<z-1.&&s.y<z-1.))col=sc;}}
 gl_FragColor=vec4(col/255.,1.);}`;
let ok=false,U={};if(gl){const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,F));gl.linkProgram(P);ok=gl.getProgramParameter(P,gl.LINK_STATUS);if(ok){gl.useProgram(P);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(P,0,'a');gl.vertexAttribPointer(gl.getAttribLocation(P,'a'),2,gl.FLOAT,false,0,0);for(const n of'RSTHDM')U[n]=gl.getUniformLocation(P,n)}}
if(!ok)c.remove();else{let C=5,hero=0,doc=0,T=20,last=0,dirty=true,sy=-1;const sub=document.body.dataset.bg==='sub',top=document.querySelector('[data-hero]');
 const fit=()=>{C=innerWidth<700?4:5;const w=document.documentElement.clientWidth;c.width=Math.ceil(w/C);c.height=Math.ceil(innerHeight/C)+1;c.style.width=c.width*C+'px';c.style.height=c.height*C+'px';gl.viewport(0,0,c.width,c.height);const r=top?.getBoundingClientRect();hero=r?(r.bottom+scrollY)/C:-999;doc=document.documentElement.scrollHeight/C;dirty=true};
 const draw=()=>{const s=Math.max(0,scrollY)/C,f=Math.floor(s);c.style.transform=`translateY(${-(s-f)*C}px)`;gl.uniform2f(U.R,c.width,c.height);gl.uniform1f(U.S,f);gl.uniform1f(U.T,T);gl.uniform1f(U.H,Math.floor(hero));gl.uniform1f(U.D,Math.floor(doc));gl.uniform1f(U.M,sub?1:0);gl.drawArrays(gl.TRIANGLES,0,3)};
 new ResizeObserver(fit).observe(document.documentElement);addEventListener('resize',fit);fit();
 const loop=n=>{requestAnimationFrame(loop);const m=scrollY!==sy;if(document.hidden||(!m&&!dirty&&(calm.matches||n-last<50)))return;if(!calm.matches)T+=Math.min(.1,(n-last)/1000);last=n;sy=scrollY;dirty=false;draw()};requestAnimationFrame(loop)}
addEventListener('DOMContentLoaded',()=>{for(const b of document.querySelectorAll('.still-b')){const s=()=>b.textContent=calm.off?'Play motion':'Pause motion';s();b.onclick=()=>{calm.set(!calm.off);s()}}})}
