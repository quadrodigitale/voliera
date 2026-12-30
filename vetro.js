// Vetro liquido: i pannelli sono lenti vere, disegnate dal motore 3D sopra la scena gia' stampata.
// Il bordo curvo piega la campagna, separa appena i colori e prende la luce, che gira quando gira la vista.
"use strict";
const VETRO=(()=>{
const MAX=44,OM=26; // quanti vetri, e quanta aria intorno per l'ombra
const VS=`#version 300 es
uniform vec4 uR[${MAX}];uniform vec2 uRis;uniform float uAr;out vec2 vP;flat out int vI;
void main(){vec2 q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);vec4 r=uR[gl_InstanceID];vP=q*(r.zw+uAr);vI=gl_InstanceID;gl_Position=vec4((r.xy+vP)/uRis*2.-1.,0.,1.);}`;
const FS=`#version 300 es
precision highp float;precision highp int;in vec2 vP;flat in int vI;out vec4 o;
uniform vec4 uR[${MAX}],uS[${MAX}],uV[${MAX}];uniform sampler2D uB;uniform vec2 uRis,uLd,uMv;uniform float uDp;
float sd(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 pr(vec2 u,float l){return textureLod(uB,clamp(u/uRis,.001,.999),l).rgb;}
void main(){vec2 b=uR[vI].zw;vec4 s=uS[vI];float r=s.x,d=sd(vP,b,r),al=s.w;
 // fuori: solo un'ombra morbida, piu' bassa del pannello
 float om=0.;if(uV[vI].w>-.5){float e=max(0.,sd(vP+vec2(0.,5.*uDp),b,r));om=.10*exp(-e*e/(150.*uDp*uDp));}
 float cop=clamp(.5-d,0.,1.);if(cop<=0.){if(om<.004)discard;o=vec4(0.,0.,0.,om*al);return;}
 // la curva del bordo: profilo di una lente, ripido sul bordo e piano al centro
 float mn=min(b.x,b.y),B=min(mn*.62,14.*uDp),x=clamp(-d/B,0.,1.),e=1.-x,h=sqrt(max(0.,1.-e*e)),c1=1.-h;
 vec2 g=vec2(sd(vP+vec2(1.,0.),b,r)-sd(vP-vec2(1.,0.),b,r),sd(vP+vec2(0.,1.),b,r)-sd(vP-vec2(0.,1.),b,r));vec2 n=g/max(length(g),1e-4);
 float A=min(mn*.34,s.y>3.?14.*uDp:9.*uDp);
 // quando la vista si muove, quello che si vede nel vetro resta un attimo indietro
 vec2 u=gl_FragCoord.xy-vP*(.015*(1.-c1))+uMv*(.20+.30*h)*uDp;vec2 f=n*A*c1;
 float sf=s.y*uDp*(1.-.55*e*e);vec3 c=vec3(0.);
 float lv=max(0.,log2(max(1.,sf*.5)));
 if(s.y<.5){vec2 k=f*.05;c=vec3(pr(u-f+k,0.).r,pr(u-f,0.).g,pr(u-f-k,0.).b);}
 else{vec3 w=vec3(0.);for(int i=0;i<9;i++){float t=float(i)/8.,a=float(i)*2.39996,q=sqrt((float(i)+.3)/9.)*sf;vec3 z=vec3(.25)+vec3(max(0.,1.-2.2*t),1.-abs(t-.5)*2.,max(0.,2.2*t-1.2));vec3 v=pr(u-f*(1.+.06*(.5-t)*-1.*2.*c1)+vec2(cos(a),sin(a))*q,lv);c+=v*z;w+=z;}c/=w;}
 // appena un velo, chiaro o scuro, per leggere le scritte
 float l=dot(c,vec3(.26,.64,.10));c=mix(vec3(l),c,1.12);
 // dove dietro e' scuro schiarisce di piu', dove e' chiaro scurisce di piu': il resto resta limpido
 if(s.z>0.)c=1.-(1.-c)*(1.-s.z*(1.75-1.45*l));else c*=1.+s.z*(.35+1.55*l);
 vec4 ti=uV[vI];if(ti.w>0.)c=mix(c,ti.rgb*(.72+.55*l),ti.w);
 // luce sul bordo: due riflessi opposti che girano con la vista, e un filo chiaro tutto intorno
 float ln=dot(n,uLd),sp=pow(abs(ln),3.),ri=smoothstep(-1.35*uDp,-.55*uDp,d);
 // sul cielo chiaro il vetro si legge dal bordo scuro, sul prato da quello acceso
 float ch=smoothstep(.55,.95,l),lu=1.-.80*ch;c*=1.-(.05*max(-ln,0.)+.10*ch*(.35+.65*abs(n.y)))*pow(e,3.);
 c+=ri*(.075+.17*sp*(ln>0.?1.:.55))*mix(1.,.80,ch)*(ti.w<-.5?.55:1.);c+=pow(e,4.)*(.015+.05*max(ln,0.))*lu;
 c+=.035*smoothstep(0.,1.,vP.y/b.y)*lu;
 float a=cop+(1.-cop)*om;o=vec4(clamp(c,0.,1.)*cop/max(a,.001),a*al);}`;
let daL=false,P=null,sc=null,va=null,gl=null,lum=null,LW=0,LH=0,pbo=null,pbo2=null,attesa=null,ultL=0,mv=[0,0],vMv=[0,0],azP=null,elP=null,tP=0,sveglia=0,giro=0,ultF='',acceso=false,lenti=new Map,rgg=new WeakMap,extra=null;
const R=new Float32Array(MAX*4),S=new Float32Array(MAX*4),T=new Float32Array(MAX*4),INK=new WeakMap;
const calmo=matchMedia('(prefers-reduced-motion:reduce)'),opaco=matchMedia('(prefers-reduced-transparency:reduce)');
function monta(scena){sc=scena;gl=sc.g;try{P=sc.prog(VS,FS,'vetro')}catch(e){console.warn('vetro',e.message);P=null;return}va=gl.createVertexArray();sc.vetro=stampa;acceso=true;document.body.classList.toggle('vgl',!opaco.matches);opaco.onchange=()=>{document.body.classList.toggle('vgl',!opaco.matches);desta()};
  new MutationObserver(L=>{if(L.some(m=>!(m.target.parentNode?.id==='gvoli'||m.target.id==='gvoli')))desta(600)}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','hidden','aria-pressed','aria-checked','open']});for(const e of['pointerdown','pointerup','resize','keydown','transitionrun'])addEventListener(e,()=>desta(700),{passive:true,capture:true});
  // il testo cambia solo dopo che il dialogo si apre
  desta(1500)}
// mentre qualcosa si muove, si ristampa solo l'ultimo passaggio: la scena 3D non si rifa'
function desta(ms=700){if(!acceso)return;sveglia=Math.max(sveglia,performance.now()+ms);if(!giro)giro=requestAnimationFrame(vai)}
function vai(t){giro=0;if(!acceso||document.hidden)return;if(sc.fin&&t-(sc.ultS||0)>14&&!window.__ferma){const f=firma();if(f!==ultF||anima||mv[0]||mv[1])sc.finale()}if(attesa||daL)leggi();if(!giro&&(t<sveglia||anima))giro=requestAnimationFrame(vai)}
const raggio=(e,r)=>{const k=Math.round(r.width)+'x'+Math.round(r.height);let v=rgg.get(e);if(v?.k!==k){const s=getComputedStyle(e).borderTopLeftRadius;v={k,r:s.endsWith('%')?1e4:parseFloat(s)||0};rgg.set(e,v)}return Math.min(v.r,r.width/2,r.height/2)};
let anima=false,E=[];
// i vetri di adesso, dal basso verso l'alto
function raccogli(){E=[];const W=innerWidth,H=innerHeight,agg=(e,o)=>{const r=e.getBoundingClientRect();if(r.width<4||r.height<4||r.right<-30||r.bottom<-30||r.left>W+30||r.top>H+30)return null;let a=1;if(o.via){a=+getComputedStyle(e).opacity;if(a<.02)return null}const v={e,x:r.left+r.width/2,y:r.top+r.height/2,w:r.width/2,h:r.height/2,r:raggio(e,r),a,...o};if(E.length<MAX)E.push(v);return v};
  // sotto i pannelli grandi non devono spuntare quote e scritte
  const dl=document.querySelector('dialog[open]');for(const[k,g]of[['quote','pann'],['gvoli','gfoglio']]){const a=document.getElementById(k),b=document.getElementById(g);if(!a||!b)continue;let c='';if(!b.hidden){const r=b.getBoundingClientRect();if(r.width&&r.top<H&&r.left<W)c=r.width>W*.7?`inset(0 0 ${Math.round(Math.max(0,H-r.top))}px 0)`:r.height>H*.8?`inset(0 ${Math.round(W-r.left)}px 0 0)`:`polygon(0 0,${r.left|0}px 0,${r.left|0}px 100%,0 100%,0 0,100% 0,100% ${r.top|0}px,${r.left|0}px ${r.top|0}px,${r.left|0}px 0)`}if(a._c!==c){a._c=c;a.style.clipPath=c}const v=dl&&k==='quote'?'hidden':'';if(a._v!==v){a._v=v;a.style.visibility=v}}
  // e un comando non deve trasparire sotto un foglio aperto
  const alto=dl||[...document.querySelectorAll('#gfoglio:not([hidden]),#menust:not([hidden])')].pop(),q=alto?.getBoundingClientRect();for(const e of document.querySelectorAll('.vetro,#gleva')){let c=false;if(q&&q.width&&e!==alto&&!alto.contains(e)&&e.id!=='pann'){const r=e.getBoundingClientRect();c=r.width>0&&Math.min(r.right,q.right)-Math.max(r.left,q.left)>3&&Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>3}if(!!e._s!==c){e._s=c;e.classList.toggle('sotto',c)}}
  if(!dl)for(const e of document.querySelectorAll('.quota:not([hidden])'))agg(e,{sf:0,ink:1,piccolo:1});
  for(const e of document.querySelectorAll('.vetro:not([hidden],.sotto),#gleva:not(.sotto),dialog[open]')){const id=e.id,gr=id==='pann'||id==='gfoglio'||id==='menust'||e.tagName==='DIALOG',v=agg(e,{sf:gr?6:id==='gleva'?1.2:2.8,ink:id!=='gleva',grande:gr,via:e.classList.contains('via')||id==='gdetto'||id==='dritta'});if(!v)continue;if(id==='gleva'){agg(e.firstElementChild,{sf:0,lente:1,chiaro:.34});continue}if(gr)continue;
    // la goccia della scelta scivola da un posto all'altro
    for(const g of e.matches('#gatt')?[e]:e.querySelectorAll('.seg')){const b=g.querySelector('[aria-pressed=true]');let q=lenti.get(g);if(!b){lenti.delete(g);continue}const r=b.getBoundingClientRect();if(!r.width)continue;const X=r.left+r.width/2-v.x,Y=r.top+r.height/2-v.y;if(!q||calmo.matches||Math.abs(q.W-W-v.w)>1)lenti.set(g,q={x:X,y:Y,w:r.width/2,h:r.height/2,vx:0,vw:0,vy:0,W:W+v.w});q.X=X;q.Y=Y;q.WW=r.width/2;q.HH=r.height/2;const st=Math.min(.35,Math.abs(q.vx)*.0009);if(E.length<MAX)E.push({x:v.x+q.x,y:v.y+q.y,w:q.w*(1+st),h:q.h*(1-st*.5),r:Math.min(raggio(b,r),q.h*(1-st*.5)),a:v.a,sf:0,lente:1,chiaro:g===e?0:.30,tinta:g===e})}}
  return E}
const chiave=()=>E.map(v=>[Math.round(v.x),Math.round(v.y),Math.round(v.w),Math.round(v.h),v.a.toFixed(2),INK.get(v.e)?.s?1:0].join()).join(';'),firma=()=>{raccogli();return chiave()};
function molle(dt){anima=false;for(const[g,q]of lenti){if(!g.isConnected){lenti.delete(g);continue}for(const[p,v,D]of[['x','vx','X'],['y','vy','Y'],['w','vw','WW']]){const k=Math.min(dt,.034);q[v]=(q[v]||0)+((q[D]-q[p])*210-(q[v]||0)*21)*k;q[p]+=q[v]*k;if(Math.abs(q[D]-q[p])<.15&&Math.abs(q[v])<3){q[p]=q[D];q[v]=0}else anima=true}q.h=q.HH}}
const spento=new Float32Array([0,0,0,0]);
function stampa(){sc.prima?.();if(!P||sc.nudo||!document.body.classList.contains('vgl'))return;const g=gl,t=performance.now(),dt=Math.min(.1,(t-tP)/1000);tP=t;sc.ultS=t;
  // la spinta: quanto gira la vista
  const d=sc.guardo;if(d){const az=Math.atan2(d[0],d[2]),el=Math.asin(Math.max(-1,Math.min(1,d[1])));if(azP!==null&&dt>0&&!calmo.matches){let a=az-azP;a=Math.atan2(Math.sin(a),Math.cos(a));const m=22,vx=Math.max(-m,Math.min(m,a/dt*13)),vy=Math.max(-m,Math.min(m,-(el-elP)/dt*13));vMv=[vx,vy]}azP=az;elP=el}
  const k=1-Math.exp(-9*dt);mv=mv.map((v,i)=>v+(vMv[i]-v)*k);vMv=vMv.map(v=>v*Math.exp(-7*dt));if(Math.hypot(...mv)<.05)mv=[0,0];
  const n0=raccogli();molle(dt);if(mv[0]||mv[1])desta(200);ultF=chiave();const n=E.length;if(!n)return;
  const W=sc.cv.width,H=sc.cv.height,q=W/innerWidth;E.forEach((v,i)=>{const s=INK.get(v.e)?.s,mm=INK.get(v.e)?.m||1;R.set([v.x*q,H-v.y*q,v.w*q,v.h*q],i*4);const velo=v.lente?v.chiaro||.05:v.ink?mm*(s?(v.grande?-.20:-.13):(v.grande?.22:v.piccolo?.26:.11)):.06;S.set([v.r*q,v.sf,velo,v.a],i*4);T.set(v.tinta?[.86,.38,.17,.66]:v.lente?[0,0,0,-1]:spento,i*4)});
  sc.lega(11,sc.g0.t);g.useProgram(P.p);const u=P.u;g.uniform1i(u.uB,11);g.uniform4fv(u.uR,R);g.uniform4fv(u.uS,S);g.uniform4fv(u.uV,T);g.uniform2f(u.uRis,W,H);g.uniform1f(u.uAr,OM*q);g.uniform1f(u.uDp,q);const an=-2.05+(azP||0)*1.0+(elP||0)*.8;g.uniform2f(u.uLd,-Math.cos(an),-Math.sin(an));g.uniform2f(u.uMv,mv[0],mv[1]);
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,W,H);g.disable(g.DEPTH_TEST);g.depthMask(false);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.bindVertexArray(va);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,n);g.disable(g.BLEND);g.depthMask(true);g.bindVertexArray(null);daL=true;leggi()}
// ---------- quanto e' chiara la scena sotto ogni vetro: le scritte diventano nere o bianche da sole ----------
function leggi(){const g=gl,t=performance.now();if(attesa){const r=g.clientWaitSync(attesa,0,0);if(r===g.TIMEOUT_EXPIRED)return;g.deleteSync(attesa);attesa=null;if(r!==g.WAIT_FAILED){g.bindBuffer(g.PIXEL_PACK_BUFFER,pbo);g.getBufferSubData(g.PIXEL_PACK_BUFFER,0,lum);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);[pbo,pbo2]=[pbo2,pbo];inchiostri()}return}
  if(!daL)return;if(t-ultL<260){desta(320);return}ultL=t;daL=false;const lv=sc.g0.lv,w=Math.max(1,sc.g0.w>>lv),h=Math.max(1,sc.g0.h>>lv);if(!pbo||w*h!==LW*LH){for(const b of[pbo,pbo2])b&&g.deleteBuffer(b);lum=new Uint8Array(w*h*4);[pbo,pbo2]=[0,1].map(()=>{const b=g.createBuffer();g.bindBuffer(g.PIXEL_PACK_BUFFER,b);g.bufferData(g.PIXEL_PACK_BUFFER,lum.length,g.STREAM_READ);return b})}g.bindBuffer(g.PIXEL_PACK_BUFFER,pbo);LW=w;LH=h;
  g.bindFramebuffer(g.FRAMEBUFFER,sc.g0.fl);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,0);g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);attesa=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);g.flush();desta(320)}
function media(x0,y0,x1,y1){const a=Math.max(0,Math.min(LW-1,Math.floor(x0*LW))),b=Math.max(a,Math.min(LW-1,Math.ceil(x1*LW)-1)),c=Math.max(0,Math.min(LH-1,Math.floor((1-y1)*LH))),d=Math.max(c,Math.min(LH-1,Math.ceil((1-y0)*LH)-1));let s=0,z=0,n=0;for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const k=(j*LW+i)*4,v=(lum[k]*.26+lum[k+1]*.64+lum[k+2]*.10)/255;s+=v;z+=v*v;n++}s/=n;return[s,Math.sqrt(Math.max(0,z/n-s*s))]}
function inchiostri(){const W=innerWidth,H=innerHeight;for(const v of E){if(!v.ink||!v.e)continue;const[l,va]=media((v.x-v.w)/W,(v.y-v.h)/H,(v.x+v.w)/W,(v.y+v.h)/H);let q=INK.get(v.e);const s=q&&q.s!==null?(q.s?l<.55:l<.47):l<.51;const m=1+Math.min(v.grande?.8:2.2,Math.max(0,va-.07)*(v.grande?3:9));if(!q)INK.set(v.e,q={s:null,m});q.m+=(m-q.m)*.45;if(q.s!==s){q.s=s;v.e.classList.toggle('scuro',s)}}}
return{monta,desta,get stato(){return{E,mv,LW,LH,lum}},INK}})();
