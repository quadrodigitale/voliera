// Manovre del trattore: trova la strada piu' corta fra due posizioni, avanti e indietro, senza toccare niente.
// Le posizioni sono quelle dell'asse dietro: {x,z,y} con y verso; avanti = (cos y, -sin y), +y = gira a sinistra.
"use strict";
const PILOTA=(()=>{const pi=Math.PI,ang=a=>{a=(a+pi)%(2*pi);return a<0?a+pi:a-pi};
// un passo lungo d (con segno) con curvatura k
const passo=(p,d,k)=>{if(!k)return{x:p.x+Math.cos(p.y)*d,z:p.z-Math.sin(p.y)*d,y:p.y};const y=p.y+k*d,r=1/k;return{x:p.x+(Math.sin(y)-Math.sin(p.y))*r,z:p.z+(Math.cos(y)-Math.cos(p.y))*r,y}};
// da: partenza; a: arrivo; sta(x,z,y): ci sta li'?; R: raggio piu' stretto
// cerca a rate: ogni tanto si ferma (yield), cosi' chi chiama puo' distribuire il conto su piu' fotogrammi
function*cerca(da,a,sta,R=1.9,o={}){if(!sta(a.x,a.z,a.y))return null;const N=o.max||26000,L=R*pi/8,K=[0,1/R,-1/R,.5/R,-.5/R],c=Math.cos(a.y),s=-Math.sin(a.y),H=[],F=[],nodi=[],visti=new Map;
  const rel=p=>{const dx=p.x-a.x,dz=p.z-a.z;return[dx*c+dz*s,-dx*s+dz*c,ang(p.y-a.y)]},ch=(p,d)=>(Math.round(p.x/.24)+4000)*8000*64+(Math.round(p.z/.24)+4000)*64+((Math.round(p.y/(pi/16))%32+32)%32)*2+(d>0?1:0);
  const h=p=>{const[u,v,q]=rel(p),aq=Math.abs(q);return Math.max(Math.hypot(u,v),aq*R+(Math.abs(v)>.3&&aq<.3?Math.min(1.6,Math.abs(v)*.8):0))*1.25};
  const su=(n,f)=>{let i=H.length;H.push(n);F.push(f);while(i){const p=i-1>>1;if(F[p]<=f)break;H[i]=H[p];F[i]=F[p];i=p}H[i]=n;F[i]=f},giu=()=>{const r=H[0],n=H.pop(),f=F.pop(),l=H.length;if(l){let i=0;for(;;){let c=2*i+1;if(c>=l)break;if(c+1<l&&F[c+1]<F[c])c++;if(F[c]>=f)break;H[i]=H[c];F[i]=F[c];i=c}H[i]=n;F[i]=f}return r};
  const n0={p:{x:da.x,z:da.z,y:da.y},g:0,d:0,k:0,da:-1};nodi.push(n0);su(0,h(da));let fine=-1,ret=null,giri=0;
  while(H.length&&giri++<N){const i=giu(),n=nodi[i];if(n.chiuso)continue;n.chiuso=true;if(!(giri&127))yield;
    // se e' gia' in linea con l'arrivo ci va diritto
    const[u,v,q]=rel(n.p);if(Math.abs(v)<.16&&Math.abs(q)<.11){let ok=true;const m=Math.abs(u),d=u>0?-1:1;for(let e=.3;e<m&&ok;e+=.3)ok=sta(n.p.x+Math.cos(a.y)*e*d,n.p.z-Math.sin(a.y)*e*d,a.y);if(ok){fine=i;ret=[m,d];break}}
    for(const d of[1,-1])for(const k of K){let p=n.p,ok=true;for(let j=0;j<2&&ok;j++){p=passo(p,d*L/2,k);ok=sta(p.x,p.z,p.y)}if(!ok)continue;const g=n.g+L*(d<0?1.12:1)+(n.d&&n.d!==d?1.5:0)+(k!==n.k?.12:0)+(k?.04:0),key=ch(p,d),w=visti.get(key);if(w!==undefined&&w<=g+1e-6)continue;visti.set(key,g);nodi.push({p,g,d,k,da:i});su(nodi.length-1,g+h(p))}}
  if(fine<0)return null;
  // dai nodi ai punti fitti, con l'errore finale spalmato su tutta la manovra
  const S=[];for(let i=fine;i>=0;i=nodi[i].da)S.push(nodi[i]);S.reverse();const P=[{...S[0].p,d:0,k:0}];for(let i=1;i<S.length;i++){let p=S[i-1].p;for(let j=0;j<4;j++){p=passo(p,S[i].d*L/4,S[i].k);P.push({...p,d:S[i].d,k:S[i].k})}}
  const e=P[P.length-1],[m,d]=ret;if(m>.02)for(let j=1,n=Math.ceil(m/.1);j<=n;j++)P.push({x:e.x+Math.cos(e.y)*m*j/n*d,z:e.z-Math.sin(e.y)*m*j/n*d,y:e.y,d,k:0});
  const f=P[P.length-1],ex=a.x-f.x,ez=a.z-f.z,ey=ang(a.y-f.y);let t=0;P[0].t=0;for(let i=1;i<P.length;i++){t+=Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z);P[i].t=t}
  for(const p of P){const w=t>.01?p.t/t:1,r=w*w*(3-2*w);p.x+=ex*r;p.z+=ez*r;p.y+=ey*r}return{P:morbida(P,a,sta),lunga:P[P.length-1].t,giri}}
// lo sterzo di un trattore non scatta: la curva entra ed esce piano. Fra un cambio di marcia e l'altro si smussa il verso e si rifa' la strada
function morbida(P,a,sta){const n=P.length;if(n<6)return P;const Q=P.map(p=>({...p}));let i0=0;for(let i=1;i<=n;i++){if(i<n&&(i===1||P[i].d===P[i-1].d||!P[i-1].d))continue;const i1=i-1,T0=P[i0].t,T1=P[i1].t;if(i1-i0>3){for(let j=i0+1;j<i1;j++){const s=Math.min(P[j].t-T0,T1-P[j].t),w=Math.min(.62,s*.9);let y=0,q=0;for(let h=i0;h<=i1;h++){const e=(P[h].t-P[j].t)/Math.max(.05,w);if(Math.abs(e)<1.6){const g=Math.exp(-e*e*2)*((P[Math.min(i1,h+1)].t-P[Math.max(i0,h-1)].t)||.05);y+=ang(P[h].y-P[j].y)*g;q+=g}}Q[j].y=P[j].y+(q?y/q:0)}
      for(let j=i0+1;j<=i1;j++){const d=P[j].d||1,l=P[j].t-P[j-1].t,m=Q[j-1].y+ang(Q[j].y-Q[j-1].y)/2;Q[j].x=Q[j-1].x+Math.cos(m)*l*d;Q[j].z=Q[j-1].z-Math.sin(m)*l*d}
      const ex=P[i1].x-Q[i1].x,ez=P[i1].z-Q[i1].z;for(let j=i0+1;j<=i1;j++){const w=(P[j].t-T0)/(T1-T0||1),r=w*w*(3-2*w);Q[j].x+=ex*r;Q[j].z+=ez*r}}i0=i1}
  for(let i=1;i<n;i++){const l=Q[i].t-Q[i-1].t;Q[i].k=l>.01?Math.max(-1.2,Math.min(1.2,ang(Q[i].y-Q[i-1].y)/l*(Q[i].d||1))):Q[i-1].k||0}
  for(let i=1;i<n-1;i++)if(!sta(Q[i].x,Q[i].z,Q[i].y))return P;return Q}
const subito=g=>{let q;do q=g.next();while(!q.done);return q.value};
return{cerca,subito,trova:(...a)=>subito(cerca(...a)),passo,ang}})();
