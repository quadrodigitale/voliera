// Geometria: pietre, tubi, rete, casetta, alberi, pavoni. Misure in metri. y = alto, +z = davanti.
"use strict";
const MAT={opaco:0,pietra:1,metallo:2,legno:3,cotto:4,canne:5,piuma:6,foglia:7,terra:8,telo:9};
// stagione in corso: decide foglie, fiori e colori delle piante
let STAG='inverno';const CADE=['betulla','quercia','noce','fico','mandorlo','melograno','gelso'],FIORISCE=['mimosa','mandorlo'];
// come si vede una pianta: 'auto' segue la stagione, altrimenti resta come scelto
const vesti=(t,asp='auto')=>{const ca=CADE.includes(t),fi=FIORISCE.includes(t);if(asp==='fiore'&&fi)return'fiore';if(asp==='spoglio'&&ca)return'nudo';if(asp==='secche'&&t==='quercia')return'secche';if(asp==='foglie')return'foglie';return fi&&STAG==='primavera'?'fiore':ca&&STAG==='inverno'?'nudo':'foglie'};
const TINTE_F={primavera:[[116,146,70],[134,160,82],[98,132,60]],estate:[[88,126,50],[106,142,58],[74,110,46]],autunno:[[206,166,58],[190,124,44],[164,96,42],[150,140,62]]};
const FOGLIE={betulla:{autunno:[[224,190,70],[208,166,52],[186,170,80]]},quercia:{autunno:[[176,112,52],[150,92,46],[190,136,62],[128,112,54]]},noce:{autunno:[[212,176,64],[182,140,54],[150,120,52]]},fico:{autunno:[[216,190,74],[186,170,70],[140,140,58]],primavera:[[126,164,66],[146,178,82]]},mandorlo:{autunno:[[204,150,64],[184,116,52],[150,136,66]]},melograno:{autunno:[[230,190,60],[214,164,50],[196,176,72]]},gelso:{autunno:[[222,196,72],[196,174,60],[150,154,62]]}};
const tinteF=t=>{const s=STAG==='inverno'?'estate':STAG;return FOGLIE[t]?.[s]||TINTE_F[s]};
// la luce scivola sulla chioma come su un volume unico, non foglia per foglia
function gonfia(T,k=.8){let y1=0,r=0;for(let i=0;i<T.n;i++){y1=Math.max(y1,T.p[i*3+1]);r=Math.max(r,Math.hypot(T.p[i*3],T.p[i*3+2]))}let y0=y1;for(let i=0;i<T.n;i++)if(T.q[i*4+3]===7)y0=Math.min(y0,T.p[i*3+1]);const cy=(y0*.62+y1*.38),h=Math.max(.05,(y1-y0)*.62);r=Math.max(r,.05);
  for(let i=0;i<T.n;i++){const j=i*4;if(T.q[j+3]!==7)continue;const x=T.p[i*3]/r,y=(T.p[i*3+1]-cy)/h,z=T.p[i*3+2]/r,l=Math.hypot(x,y,z)||1;let a=x/l*k+T.q[j]/127*(1-k)*1.6,b=y/l*k+Math.abs(T.q[j+1]/127)*(1-k)*1.6,c=z/l*k+T.q[j+2]/127*(1-k)*1.6;const m=Math.hypot(a,b,c)||1;T.q[j]=a/m*127;T.q[j+1]=b/m*127;T.q[j+2]=c/m*127;T.c[j+3]=Math.min(255,T.c[j+3]*clamp(.42+.62*l,.42,1))}return T}
const hsh=(a,b,c)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,2147483647)|0;h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>15,1911520717);return((h^h>>>16)>>>0)/4294967296};
const rngOf=s=>{let i=0;return()=>hsh(++i,s,7)};
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

class Mesh{
  constructor(cap=6000){this.n=0;this.cap=cap;this.p=new Float32Array(cap*3);this.q=new Int8Array(cap*4);this.c=new Uint8ClampedArray(cap*4);this.x=null}
  grow(){this.cap*=2;for(const k of['p','q','c']){const o=this[k],a=new o.constructor(o.length*2);a.set(o);this[k]=a}}
  // trasformazione semplice: scala, rotazione su y, spostamento
  at(x,y,z,yaw=0,s=1){this.x={x,y,z,c:Math.cos(yaw),s:Math.sin(yaw),k:s};return this}
  v(x,y,z,a,b,c,m,col,ao=1){
    if(this.n>=this.cap)this.grow();const t=this.x;
    if(t){const X=x*t.k,Z=z*t.k;x=t.x+X*t.c+Z*t.s;y=t.y+y*t.k;z=t.z-X*t.s+Z*t.c;const A=a*t.c+c*t.s;c=-a*t.s+c*t.c;a=A}
    const i=this.n*3,j=this.n*4;this.p[i]=x;this.p[i+1]=y;this.p[i+2]=z;
    this.q[j]=a*127;this.q[j+1]=b*127;this.q[j+2]=c*127;this.q[j+3]=m;
    this.c[j]=col[0];this.c[j+1]=col[1];this.c[j+2]=col[2];this.c[j+3]=clamp(ao,0,1)*255;this.n++}
  // triangolo a faccia piatta; r = punto interno per orientare la normale
  tri(A,B,C,r,m,col,a=1,b=1,c=1){
    const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2];
    let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z);if(l<1e-9)return;x/=l;y/=l;z/=l;
    if(r&&x*(A[0]-r[0])+y*(A[1]-r[1])+z*(A[2]-r[2])<0){x=-x;y=-y;z=-z}
    this.v(A[0],A[1],A[2],x,y,z,m,col,a);this.v(B[0],B[1],B[2],x,y,z,m,col,b);this.v(C[0],C[1],C[2],x,y,z,m,col,c)}
  quad(A,B,C,D,r,m,col,a=1,b=1,c=1,d=1){this.tri(A,B,C,r,m,col,a,b,c);this.tri(A,C,D,r,m,col,a,c,d)}
  tubo(A,B,r,col,m=MAT.metallo,seg=8,r2=r,ao=1){
    const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=Math.hypot(...d)||1;d[0]/=l;d[1]/=l;d[2]/=l;
    const h=Math.abs(d[1])>.9?[1,0,0]:[0,1,0];
    let u=[d[1]*h[2]-d[2]*h[1],d[2]*h[0]-d[0]*h[2],d[0]*h[1]-d[1]*h[0]];const k=Math.hypot(...u);u=u.map(x=>x/k);
    const w=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
    const N=i=>{const t=i/seg*6.28318,c=Math.cos(t),s=Math.sin(t);return[u[0]*c+w[0]*s,u[1]*c+w[1]*s,u[2]*c+w[2]*s]};
    let a=N(0);for(let i=1;i<=seg;i++){const b=N(i);
      const e=(P,n,R)=>this.v(P[0]+n[0]*R,P[1]+n[1]*R,P[2]+n[2]*R,n[0],n[1],n[2],m,col,ao);
      e(A,a,r);e(B,a,r2);e(B,b,r2);e(A,a,r);e(B,b,r2);e(A,b,r);
      if(r2>.008){this.v(B[0],B[1],B[2],...d,m,col,ao);this.v(B[0]+a[0]*r2,B[1]+a[1]*r2,B[2]+a[2]*r2,...d,m,col,ao);this.v(B[0]+b[0]*r2,B[1]+b[1]*r2,B[2]+b[2]*r2,...d,m,col,ao)}
      a=b}}
  sfera(c,rx,ry,rz,col,m=MAT.opaco,nu=10,nv=7,ao=1){
    const f=typeof col==='function'?col:()=>col;
    const P=(i,j)=>{const a=i/nu*6.28318,b=j/nv*3.14159,s=Math.sin(b);return[Math.cos(a)*s,Math.cos(b),Math.sin(a)*s]};
    const e=n=>{const g=Math.hypot(n[0]/rx,n[1]/ry,n[2]/rz)||1;this.v(c[0]+n[0]*rx,c[1]+n[1]*ry,c[2]+n[2]*rz,n[0]/rx/g,n[1]/ry/g,n[2]/rz/g,m,f(n),ao)};
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=P(i,j),b=P(i+1,j),d=P(i,j+1),g=P(i+1,j+1);if(j)[a,b,g].forEach(e);if(j<nv-1)[a,g,d].forEach(e)}}
  // concio squadrato con spigoli smussati. T porta le coordinate locali nel mondo
  blocco(T,sx,sy,sz,bev,jit,seed,col,m=MAT.pietra,ao=1,aob=ao){
    const o=T(0,0,0),V={};let q=0;
    for(const a of[-1,1])for(const b of[-1,1])for(const c of[-1,1]){
      const j=()=>(hsh(++q,seed,3)-.5)*2*jit,dx=j(),dy=j(),dz=j(),x=a*sx/2+dx,y=b*sy/2+dy,z=c*sz/2+dz;
      V[a+','+b+','+c]=[T(x,y-b*bev,z-c*bev),T(x-a*bev,y,z-c*bev),T(x-a*bev,y-b*bev,z)]}
    const g=(a,b,c,k)=>V[a+','+b+','+c][k],A=b=>b<0?aob:ao;
    for(const s of[-1,1]){
      this.quad(g(s,-1,-1,0),g(s,1,-1,0),g(s,1,1,0),g(s,-1,1,0),o,m,col,aob,ao,ao,aob);
      this.quad(g(-1,s,-1,1),g(1,s,-1,1),g(1,s,1,1),g(-1,s,1,1),o,m,col,A(s),A(s),A(s),A(s));
      this.quad(g(-1,-1,s,2),g(1,-1,s,2),g(1,1,s,2),g(-1,1,s,2),o,m,col,aob,aob,ao,ao);
      for(const t of[-1,1]){
        this.quad(g(s,t,-1,0),g(s,t,1,0),g(s,t,1,1),g(s,t,-1,1),o,m,col,A(t),A(t),A(t),A(t));
        this.quad(g(s,-1,t,0),g(s,1,t,0),g(s,1,t,2),g(s,-1,t,2),o,m,col,aob,ao,ao,aob);
        this.quad(g(-1,s,t,1),g(1,s,t,1),g(1,s,t,2),g(-1,s,t,2),o,m,col,A(s),A(s),A(s),A(s));
        for(const u of[-1,1])this.tri(g(s,t,u,0),g(s,t,u,1),g(s,t,u,2),o,m,col,A(t),A(t),A(t))}}}
  cassa(x0,y0,z0,x1,y1,z1,col,m=MAT.legno,ao=1,seed=1){this.blocco((x,y,z)=>[(x0+x1)/2+x,(y0+y1)/2+y,(z0+z1)/2+z],x1-x0,y1-y0,z1-z0,.004,0,seed,col,m,ao)}
  sasso(c,sx,sy,sz,seed,col,ao=1,aob=.5){
    const k=[];for(let i=0;i<9;i++){const a=hsh(i,seed,1)*6.283,b=hsh(i,seed,2)*2-1,s=Math.sqrt(1-b*b);k.push([Math.cos(a)*s,b,Math.sin(a)*s,.62+.3*hsh(i,seed,3)])}
    const y=hsh(1,seed,9)*6.283,cy=Math.cos(y),sy_=Math.sin(y);
    const Q=this.lo&&Math.max(sx,sy,sz)<.34?ICO0:ICO,W=Q.v.map(v=>{let t=1;for(const p of k){const d=v[0]*p[0]+v[1]*p[1]+v[2]*p[2];if(d>p[3])t=Math.min(t,p[3]/d)}
      const X=v[0]*t*sx,Z=v[2]*t*sz;return[c[0]+X*cy+Z*sy_,c[1]+v[1]*t*sy,c[2]-X*sy_+Z*cy]});
    const A=p=>lerp(aob,ao,clamp((p[1]-c[1]+sy)/(sy*1.2),0,1));
    for(const f of Q.f)this.tri(W[f[0]],W[f[1]],W[f[2]],c,MAT.pietra,col,A(W[f[0]]),A(W[f[1]]),A(W[f[2]]))}
}
const ICO0={};const ICO=(()=>{const t=(1+Math.sqrt(5))/2,v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(a=>{const l=Math.hypot(...a);return a.map(x=>x/l)});
  const V0=v.map(a=>[...a]),F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]],f=[],m={};ICO0.v=V0;ICO0.f=F;
  const mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(m[k]==null){const p=v[a].map((x,i)=>x+v[b][i]),l=Math.hypot(...p);m[k]=v.push(p.map(x=>x/l))-1}return m[k]};
  for(const[a,b,c]of F){const x=mid(a,b),y=mid(b,c),z=mid(c,a);f.push([a,x,z],[b,y,x],[c,z,y],[x,y,z])}return{v,f}})();

// rocce calcaree: dodici forme con facce piane e spigoli rotti, in due finezze
const ROCCE=(()=>{let R=null;return()=>{if(R)return R;const suddividi=I=>{const v=I.v.map(a=>[...a]),f=[],m={},mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(m[k]==null){const p=v[a].map((x,i)=>x+v[b][i]),l=Math.hypot(...p);m[k]=v.push(p.map(x=>x/l))-1}return m[k]};for(const[a,b,c]of I.f){const x=mid(a,b),y=mid(b,c),z=mid(c,a);f.push([a,x,z],[b,y,x],[c,z,y],[x,y,z])}return{v,f}},I1=ICO,I2=suddividi(I1),I3=suddividi(I2);
  const una=(I,s)=>{const K=[];for(let i=0;i<13;i++){const a=hsh(i,s,1)*6.283,b=hsh(i,s,2)*2-1,q=Math.sqrt(1-b*b);K.push([Math.cos(a)*q,b,Math.sin(a)*q,1/(.58+.42*hsh(i,s,3))])}for(const y of[1,-1])K.push([.12,y,.05,1/(.72+.2*hsh(y+3,s,4))]);
    const W=I.v.map(v=>{let t=0;for(const k of K){const d=(v[0]*k[0]+v[1]*k[1]+v[2]*k[2])*k[3];if(d>0)t+=d**15}let r=t>0?t**(-1/15):1.2;r=Math.min(r,1.15);const n=rum(v[0]*2.3+7,v[1]*2.3+v[2]*1.9,s)*.10+rum(v[0]*5.4+3,v[2]*5.4+v[1]*4.7,s+5)*.055+rum(v[1]*12+4,v[0]*12+v[2]*11,s+9)*.022;r*=.93+n;return v.map(x=>x*r)});
    const N=W.map(()=>[0,0,0]),T=[];for(const[a,b,c]of I.f){const u=W[b].map((x,i)=>x-W[a][i]),v=W[c].map((x,i)=>x-W[a][i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const g=n[0]*W[a][0]+n[1]*W[a][1]+n[2]*W[a][2]<0?-1:1;for(const i of[a,b,c])for(let j=0;j<3;j++)N[i][j]+=n[j]*g;const l=Math.hypot(...n)||1;T.push([a,b,c,n.map(x=>x/l*g)])}for(const n of N){const l=Math.hypot(...n)||1;for(let j=0;j<3;j++)n[j]/=l}return{W,N,T}};
  return R=[0,1].map(q=>Array.from({length:12},(_,i)=>una(q?I2:I1,i*17+3))).concat([Array.from({length:3},(_,i)=>una(I3,i*29+11))])}})();
Mesh.prototype.roccia=function(c,sx,sy,sz,seed,col,ao=1,aob=.45,fine){const L=ROCCE(),Q=fine===2?L[2][seed%3]:L[Math.max(sx,sy,sz)>.125||fine?1:0][Math.abs(seed)%12],y=hsh(1,seed,9)*6.283,cy=Math.cos(y),s_=Math.sin(y),fx=hsh(2,seed,9)<.5?-1:1,fy=hsh(3,seed,9)<.5?-1:1,V=Q.W.map(v=>{const X=v[0]*sx*fx,Z=v[2]*sz;return[c[0]+X*cy+Z*s_,c[1]+v[1]*sy*fy,c[2]-X*s_+Z*cy]}),nn=n=>{const X=n[0]*fx/sx,Y=n[1]*fy/sy,Z=n[2]/sz,l=Math.hypot(X,Y,Z)||1;return[(X*cy+Z*s_)/l,Y/l,(-X*s_+Z*cy)/l]},N=Q.N.map(nn),y0=c[1]-sy;for(const[a,b,d,fn]of Q.T){const F_=nn(fn);for(const i of[a,b,d]){const p=V[i],n=[0,1,2].map(j=>N[i][j]*.55+F_[j]*.45),l=Math.hypot(...n)||1,k=.90+.18*rum(p[0]*9,p[2]*9+p[1]*7,3);this.v(p[0],p[1],p[2],n[0]/l,n[1]/l,n[2]/l,MAT.pietra,[col[0]*k,col[1]*k,col[2]*k],lerp(aob,ao,clamp((p[1]-y0)/(sy*1.1),0,1)))}}};

// ---------- muro a secco ----------
const PAL={ // colori presi dalle foto: [r,g,b,peso]
  nuovo:[[222,212,196,24],[211,198,179,20],[199,179,153,16],[194,156,130,11],[176,128,102,7],[168,162,153,11],[128,121,113,7],[228,221,208,8]],
  antico:[[168,164,157,22],[150,146,140,20],[184,178,168,16],[130,126,120,14],[160,149,134,12],[112,108,103,8]],
  chiaro:[[210,196,172,22],[194,180,157,20],[218,208,190,16],[176,164,146,14],[206,184,154,10],[156,147,133,8],[228,220,205,8]],
  concio:[[176,168,156,20],[163,157,148,20],[192,176,154,14],[150,144,136,14]]};
const pick=(pal,r,k)=>{let s=0;for(const c of pal)s+=c[3];r*=s;for(const c of pal){r-=c[3];if(r<=0)return[clamp(c[0]*k,0,255),clamp(c[1]*k,0,255),clamp(c[2]*k,0,255)]}return pal[0]};
const clip=(P,nx,ny,d)=>{const o=[];for(let i=0,n=P.length;i<n;i++){const a=P[i],b=P[(i+1)%n],da=nx*a[0]+ny*a[1]-d,db=nx*b[0]+ny*b[1]-d;if(da<=0)o.push(a);if(da<0&&db>0||da>0&&db<0){const t=da/(da-db);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return o};

// Una faccia di muro: ogni pietra è una cella irregolare incastrata con le vicine
function faccia(M,o,U,N,len,h0,h1,{cw=.245,ch=.168,jit=1.05,drop=.2,seed=1,holes=[],pal=PAL.nuovo,gap=.007,dep=.055,a=0,b=len,y0=0,fine=true,corsi=1}={}){
  const H=Math.max(h0,h1),C=Math.ceil(len/cw)+3,Rr=Math.ceil((H-y0)/ch)+2,W=C+3,pts=new Array(W*(Rr+3));
  const id=(i,j)=>(j+2)*W+i+2;
  for(let j=-2;j<Rr;j++)for(let i=-2;i<C;i++){const d=j===0?drop+.3:j===1?drop*.5:drop;
    pts[id(i,j)]=hsh(i,j,seed)<d?null:[i+.5+(corsi>1?hsh(j,seed,31):(j&1)*.5)+jit*(corsi>1?1.5:1)*(hsh(i,j,seed+11)-.5),j+.5+(corsi>1?.42*(hsh(j,seed,29)-.5)+.12*(hsh(i,j,seed+23)-.5):jit*.85*(hsh(i,j,seed+23)-.5))]}
  const sl=(h1-h0)/len;
  for(let j=-1;j<Rr-1;j++)for(let i=-1;i<C-1;i++){const p=pts[id(i,j)];if(!p)continue;
    let P=[[p[0]-1.6,p[1]-1.6],[p[0]+1.6,p[1]-1.6],[p[0]+1.6,p[1]+1.6],[p[0]-1.6,p[1]+1.6]];
    for(let dj=-2;dj<=2&&P.length;dj++)for(let di=-2;di<=2;di++){if(!di&&!dj||i+di<-2||i+di>=C||j+dj<-2||j+dj>=Rr)continue;const q=pts[id(i+di,j+dj)];if(!q)continue;
      const nx=q[0]-p[0],ny=(q[1]-p[1])*corsi;P=clip(P,nx,ny,(nx*(p[0]+q[0])+ny*(p[1]+q[1]))/2);if(!P.length)break}
    if(P.length<3)continue;P=P.map(v=>[v[0]*cw,y0+v[1]*ch]);const pu=p[0]*cw,pv=y0+p[1]*ch;
    P=clip(P,-1,0,-a);P=clip(P,1,0,b);P=clip(P,0,-1,-y0);P=clip(P,-sl,1,h0);
    let no=false;for(const k of holes){if(pu>k[0]&&pu<k[1]&&pv>k[2]&&pv<k[3]){no=true;break}
      if(!P.some(q=>q[0]>k[0]-.02&&q[0]<k[1]+.02&&q[1]>k[2]-.02&&q[1]<k[3]+.02)&&!(pu>k[0]&&pu<k[1])&&!(pv>k[2]&&pv<k[3]))continue;const su=pv>=k[3],gi=pv<=k[2],qu=Math.max(k[0]-pu,pu-k[1],0),qv=Math.max(pv-k[3],k[2]-pv,0);if((su||gi)&&qv*1.5>=qu)P=su?clip(P,0,-1,-k[3]):clip(P,0,1,k[2]);else P=pu<(k[0]+k[1])/2?clip(P,1,0,k[0]):clip(P,-1,0,-k[1])}
    if(no||P.length<3)continue;
    let A=0,cu=0,cv=0;for(let k=0;k<P.length;k++){const s=P[k],t=P[(k+1)%P.length],x=s[0]*t[1]-t[0]*s[1];A+=x;cu+=(s[0]+t[0])*x;cv+=(s[1]+t[1])*x}
    if(Math.abs(A)<.0016)continue;cu/=3*A;cv/=3*A;
    const rad=Math.sqrt(Math.abs(A)/6.283),k1=1-gap/rad;
    if(fine){const Q=[];for(let k=0;k<P.length;k++){const s=P[k],t=P[(k+1)%P.length];if(Math.hypot(s[0]-t[0],s[1]-t[1])<.02){Q.push([(s[0]+t[0])/2,(s[1]+t[1])/2]);continue}Q.push([s[0]*.8+t[0]*.2,s[1]*.8+t[1]*.2],[s[0]*.2+t[0]*.8,s[1]*.2+t[1]*.8])}P=Q}
    const s=i*131+j*7919+seed*17,r=q=>hsh(s,q,5),tu=(r(1)-.5)*.34,tv=(r(2)-.5)*.34,d=dep*(.55+.75*r(3)),col=pick(pal,r(4),.93+.13*r(5));
    const w=(u,v,e)=>[o[0]+U[0]*u+N[0]*e,o[1]+v,o[2]+U[2]*u+N[2]*e],n=P.length,O=[],I=[],K=[];
    for(let k=0;k<n;k++){const du=(P[k][0]-cu)*k1,dv=(P[k][1]-cv)*k1,t=tu*du+tv*dv;
      K.push(w(cu+du,cv+dv,-.07));O.push(w(cu+du,cv+dv,d*.35+t));I.push(w(cu+du*.8,cv+dv*.8,d+t*1.1+(hsh(s,k,8)-.5)*.014))}
    const c=w(cu+(r(6)-.5)*rad*.7,cv+(r(7)-.5)*rad*.7,d+.004+.014*r(8)),R=w(cu,cv,-.1);
    const g=v=>lerp(.6,1,clamp(v/.28,0,1));const ga=g(cv);
    for(let k=0;k<n;k++){const l=(k+1)%n;if(!M.svelto)M.quad(K[k],K[l],O[l],O[k],R,1,col,.1,.1,.62*ga,.62*ga);M.quad(O[k],O[l],I[l],I[k],R,1,col,.66*ga,.66*ga,ga,ga);M.tri(I[k],I[l],c,R,1,col,ga,ga,ga)}
  }}
const scatola=(M,o,U,N,u0,u1,y0,y1a,y1b,n0,n1,col,m=0,ao=.35)=>{const w=(u,v,e)=>[o[0]+U[0]*u+N[0]*e,o[1]+v,o[2]+U[2]*u+N[2]*e],r=w((u0+u1)/2,(y0+(y1a+y1b)/2)/2,(n0+n1)/2);
  const A=w(u0,y0,n0),B=w(u1,y0,n0),C=w(u1,y1b,n0),D=w(u0,y1a,n0),E=w(u0,y0,n1),F=w(u1,y0,n1),G=w(u1,y1b,n1),H=w(u0,y1a,n1);
  for(const q of[[A,B,C,D],[E,F,G,H],[A,E,H,D],[B,F,G,C],[D,C,G,H]])M.quad(...q,r,m,col,ao,ao,ao,ao)};

// Muro completo: due facce, riempimento, testate squadrate, sassi in cima
function muro(M,o,U,N,len,h,t,{seed=1,h1=h,holes=[],cap=true,testa=[true,true],stile='nuovo',interno=true,fine=true,gr=1,arch='pietra',jit=.62,piatta=1,corsi=1}={}){
  if(len<.15)return;const pal=PAL[stile],nu=stile==='nuovo',Ui=[-U[0],0,-U[2]],Ni=[-N[0],0,-N[2]],e=.34,ta=testa[0]&&len>.8?e:0,tb=testa[1]&&len>.8?e:0;
  if(len<=.8&&!holes.length){let y=0,i=0;const H=Math.min(h,h1);while(y<H-.05){let k=.2+.13*hsh(i,seed,1);if(H-y-k<.12)k=H-y;const Y=y;M.blocco((a,b,c)=>[o[0]+U[0]*(len/2+a)+N[0]*c,o[1]+Y+k/2+b,o[2]+U[2]*(len/2+a)+N[2]*c],len-.01,k-.012,t+.03,.022,.013,seed+i*31,pick(PAL.concio,hsh(i,seed,3),.96+.12*hsh(i,seed,4)),1,1,y?.7:.5);y+=k;i++}return}
  const op=nu?{fine}:{cw:.36*gr,ch:.165*gr*piatta,jit,corsi,drop:corsi>1?.025:.12,dep:.04*gr,fine};
  const oF=[o[0]+N[0]*t/2,o[1],o[2]+N[2]*t/2],oB=[o[0]+U[0]*len-N[0]*t/2,o[1],o[2]+U[2]*len-N[2]*t/2];
  faccia(M,oF,U,N,len,h,h1,{...op,pal,seed,holes,a:ta,b:len-tb});
  if(interno)faccia(M,oB,Ui,Ni,len,h1,h,{...op,pal,seed:seed+77,holes:holes.map(k=>[len-k[1],len-k[0],k[2],k[3]]),a:tb,b:len-ta});
  // riempimento scuro dietro le fughe
  const fill=(a,b,y0,yT)=>b-a>.02&&scatola(M,o,U,N,a,b,y0,yT??lerp(h,h1,a/len)-.02,yT??lerp(h,h1,b/len)-.02,-t/2+.05,t/2-.05,[74,62,52]);
  let u=.02;for(const k of[...holes].sort((a,b)=>a[0]-b[0])){fill(u,k[0],0);fill(k[0],k[1],k[3]);if(k[2]>0)fill(k[0],k[1],0,k[2]);u=k[1]}fill(u,len-.02,0);
  // la cresta vista dall'alto: pietrame, non il buio dell'interno
  if(corsi>1){const w=t/2-.01,q=(u,n,H)=>[o[0]+U[0]*u+N[0]*n,o[1]+H-.012,o[2]+U[2]*u+N[2]*n];M.quad(q(.02,-w,h),q(len-.02,-w,h1),q(len-.02,w,h1),q(.02,w,h),[o[0]+U[0]*len/2,o[1]-9,o[2]+U[2]*len/2],10,[164,154,136],.8,.8,.8,.8)}
  const T=(u,v,n)=>(x,y,z)=>[o[0]+U[0]*(u+x)+N[0]*(n+z),o[1]+v+y,o[2]+U[2]*(u+x)+N[2]*(n+z)];
  const pila=(u,dir,H,s)=>{let y=0,i=0;while(y<H-.06){let k=.2+.13*hsh(i,s,1);if(H-y-k<.12)k=H-y;const l=(i&1?.36:.52)+.07*hsh(i,s,2);M.blocco(T(u+dir*l/2,y+k/2,0),l,k-.012,t+.06,.022,.014,s+i*31,pick(PAL.concio,hsh(i,s,3),.96+.12*hsh(i,s,4)),1,1,y?.7:.5);y+=k;i++}};
  if(ta)pila(0,1,h,seed+5);if(tb)pila(len,-1,h1,seed+9);
  // stipiti e architrave dei fori
  for(const k of holes){const c=(k[0]+k[1])/2;M.blocco(T(c,k[3]+.09,0),k[1]-k[0]+.5,.18,t+.05,.02,arch==='legno'?.003:.012,seed+3,arch==='legno'?TRAVE:[186,176,160],arch==='legno'?MAT.legno:1,1,.6);
    for(const[s,d]of[[k[0],-1],[k[1],1]]){let y=k[2],i=0;while(y<k[3]-.02){const q=Math.min(.3,k[3]-y),l=i&1?.24:.36;M.blocco(T(s+d*l/2,y+q/2,0),l,q-.01,t+.045,.02,.01,seed+i*7+(d>0?50:90),pick(PAL.concio,hsh(i,seed,d+6),1),1,1,.7);y+=q;i++}}}
  if(cap){const st=nu?.3:.42*gr;for(let i=0,x=ta?.5:.12;x<len-(tb?.45:.08);i++){const s=seed*13+i,w=st*(.75+.6*hsh(s,1,2)),y=lerp(h,h1,x/len);
    for(const q of nu?[-1,1]:[0]){const d=nu?t*.3:t*.56;M.sasso([o[0]+U[0]*(x+w*.4)+N[0]*q*t*.27,o[1]+y+.015+.02*hsh(s,q,4),o[2]+U[2]*(x+w*.4)+N[2]*q*t*.27],w*.62,.07+.035*hsh(s,q,5),d,s*3+q,pick(pal,hsh(s,q,6),1.02),1,.45)}x+=w}}
}

const TRAVE=[122,88,60],TUFO=[226,204,158],BLOC=[168,168,162];
// Parete a blocchi sfalsati (blocchetti di cemento o tufi): fori [da,a,sotto,sopra], cima anche inclinata
function blocchi(M,o,U,N,len,h0,h1,t,{holes=[],lb=.5,hb=.2,col=BLOC,seed=1,arch=null}={}){
  const T=(u,v)=>(x,y,z)=>[o[0]+U[0]*(u+x)+N[0]*z,v+y,o[2]+U[2]*(u+x)+N[2]*z],H=Math.max(h0,h1);
  for(let j=0;j*hb<H-.03;j++){const y0=j*hb,ym=y0+hb/2;let iv=[[0,len]];for(const k of holes)if(ym>k[2]&&ym<k[3])iv=iv.flatMap(([a,b])=>[[a,Math.min(b,k[0])],[Math.max(a,k[1]),b]]).filter(q=>q[1]-q[0]>.03);
    for(const[a,b]of iv)for(let i=Math.floor(a/lb)-1;(i+(j&1)*.5)*lb<b;i++){const u=(i+(j&1)*.5)*lb,p=Math.max(a,u),q=Math.min(b,u+lb);if(q-p<.04)continue;const yt=Math.min(y0+hb,lerp(h0,h1,(p+q)/2/len));if(yt-y0<.03)continue;const g=.92+.14*hsh(i,j,seed);
      M.blocco(T((p+q)/2,(y0+yt)/2),q-p-.011,yt-y0-.011,t,.007,.002,seed+i*13+j*97,col.map(c=>Math.min(255,c*g)),MAT.terra,1,j?.92:.62)}}
  if(arch)for(const k of holes)M.blocco(T((k[0]+k[1])/2,k[3]+.09),k[1]-k[0]+.4,.18,t+.03,.012,.003,seed+3,arch==='legno'?TRAVE:arch==='pietra'?[190,180,164]:[176,176,170],arch==='legno'?MAT.legno:MAT.pietra,1,.7)}

// ---------- disposizione: da misure a pezzi (serve anche per la lista materiali) ----------
const LATI=['front','right','back','left'];
function telaio(S,l){const L=S.L/2,P=S.P/2;return{front:{o:[-L,0,P],U:[1,0,0],N:[0,0,1],len:S.L},back:{o:[L,0,-P],U:[-1,0,0],N:[0,0,-1],len:S.L},right:{o:[L,0,P],U:[0,0,-1],N:[1,0,0],len:S.P},left:{o:[-L,0,-P],U:[0,0,1],N:[-1,0,0],len:S.P}}[l]}
function disponi(S){
  const file=(l,p)=>{if(p)return[0,...p.filter(x=>x>.2&&x<l-.2).sort((a,b)=>a-b),l];const n=Math.max(1,Math.ceil(l/S.passo-1e-6));return[...Array(n+1)].map((_,i)=>l*i/n)};
  const px=file(S.L,S.palX),pz=file(S.P,S.palZ),nx=px.length-1,nz=pz.length-1,xs=px.map(x=>x-S.L/2),zs=pz.map(d=>S.P/2-d).reverse();
  const D={nx,nz,px,pz,xs,zs,lati:{},cancello:null,casa:null,varchi:[],cima:S.mh+(S.spian?S.spianH:0)};
  const pali=l=>l==='front'?px:l==='right'?pz:l==='back'?px.map(x=>S.L-x).reverse():pz.map(d=>S.P-d).reverse();
  if(S.casa){const len=telaio(S,S.casaS).len,pi=S.casaW>=len-.05,e=pi?S.mt/2:0,w=pi?len+2*e:S.casaW,s0=pi?-e:(len-w)*S.casaPos/100;D.casa={lato:S.casaS,s0,s1:s0+w,w,d:S.casaD,h:Math.min(S.casaH,S.H-.25)}}
  // cerca lo spazio libero più vicino a quello chiesto
  const posto=(l,w,pos,occ,libero)=>{const len=telaio(S,l).len,pp=pali(l),des=(len-w)*pos/100;let best=null;
    for(const m of libero?[-99]:[.2,.05]){for(let s=.08;s<=len-w-.08+1e-6;s+=.05){if(pp.some(p=>p>s-m&&p<s+w+m)||occ.some(o=>s<o[1]+.12&&s+w>o[0]-.12))continue;if(best==null||Math.abs(s-des)<Math.abs(best-des))best=s}if(best!=null)break}return best};
  const cs=l=>D.casa&&D.casa.lato===l?[[D.casa.s0,D.casa.s1]]:[];
  for(const l of[S.cancS,'left','front','right','back']){const s=posto(l,S.cancW,S.cancPos,cs(l),true);if(s!=null){D.cancello={lato:l,s0:s,s1:s+S.cancW,h:Math.min(S.cancH,S.H-.1),spostato:l!==S.cancS};break}}
  // il muro si mette campata per campata: camp[i] = c'è muro tra il palo i e il palo i+1
  const angolo=(l,fine)=>D.casa?.lato===l&&(fine?D.casa.s1>telaio(S,l).len-.3:D.casa.s0<.3);
  const camp=l=>S.muri[l].slice(0,l==='front'||l==='back'?nx:nz),primo=l=>camp(l)[0],ultimo=l=>camp(l).at(-1);
  for(const l of LATI){const f=telaio(S,l),cp=camp(l),on=cp.some(Boolean),pp=pali(l),occ=[...cs(l)],aperte=[];
    cp.forEach((v,i)=>{if(!v)aperte.push([pp[i]+(i&&cp[i-1]?.14:0),pp[i+1]-(i<cp.length-1&&cp[i+1]?.14:0)])});if(D.cancello?.lato===l)occ.push([D.cancello.s0,D.cancello.s1]);
    if(on)S.varchi.forEach((v,i)=>{if(v.lato!==l)return;const s=posto(l,v.w,v.pos,[...occ,...aperte]);if(s!=null){D.varchi.push({i,lato:l,s0:s,s1:s+v.w,arch:v.arch,porta:v.porta,col:v.col,apre:v.apre,h:S.spian?S.mh-(v.arch==='legno'?.17:.12):S.mh});occ.push([s,s+v.w])}});
    // il muro davanti e dietro gira l'angolo; quelli di lato si fermano contro
    const t=S.mt/2,lun=l==='front'||l==='back',a=lun?(l==='front'?angolo('left',true):angolo('right',true))?0:-t:(ultimo(l==='right'?'front':'back')?t:-t),b=lun?f.len+((l==='front'?angolo('right',false):angolo('left',false))?0:t):f.len+(primo(l==='right'?'back':'front')?-t:t);
    const seg=[];if(on){let u=cp[0]?a:0;const E=cp.at(-1)?b:f.len;for(const o of[...occ,...aperte].sort((x,y)=>x[0]-y[0])){if(o[0]-u>.15)seg.push([u,o[0]]);u=Math.max(u,o[1])}if(E-u>.15)seg.push([u,E])}
    // tratti di rete lungo il lato: [da, a, dal basso, tipo]
    const g=D.cancello?.lato===l?D.cancello:null,c=D.casa?.lato===l?D.casa:null,vr=D.varchi.filter(v=>v.lato===l),hc=c?Math.min(S.H,S.casaT==='trullo'?c.h:c.h+.3):0;
    const X=[...new Set([0,f.len,...(g?[g.s0,g.s1]:[]),...(c?[c.s0,c.s1]:[]),...vr.flatMap(w=>[w.s0,w.s1]),...seg.flat()].map(v=>clamp(v,0,f.len)))].sort((x,y)=>x-y),tratti=[];
    for(let i=0;i<X.length-1;i++){const m=(X[i]+X[i+1])/2,In=o=>o&&m>o.s0&&m<o.s1,mu=vr.some(In)||seg.some(q=>m>q[0]&&m<q[1]);if(X[i+1]-X[i]<.005)continue;tratti.push([X[i],X[i+1],In(c)?hc:In(g)?g.h:mu?D.cima-.02:.02,In(c)?'casa':In(g)?'porta':mu?'muro':'rete'])}
    D.lati[l]={...f,on,seg,varchi:vr.map(v=>[v.s0,v.s1]),camp:cp,tratti,pali:pp}}
  // pannelli sui lati: u = metri da sinistra guardando da fuori; saltano cancello, casetta e muro
  D.pannelli=(S.pannelli||[]).map((p,i)=>{const f=D.lati[p.lato],u=clamp(p.u,0,f.len-.2),l=clamp(p.l,.2,f.len-u),y0=clamp(p.y0,0,S.H-.1),y1=clamp(p.y1,y0+.1,S.H),pezzi=[];for(const[a,b,y]of f.tratti){const A=Math.max(a,u),B=Math.min(b,u+l),Y=Math.max(y0,y<.05?0:y);if(B-A<.03||y1-Y<.05)continue;const q=pezzi.at(-1);if(q&&Math.abs(q[1]-A)<.01&&Math.abs(q[2]-Y)<.01)q[1]=B;else pezzi.push([A,B,Y,y1])}return{...p,i,u,l,y0,y1,pezzi}});
  D.coperture=(S.coperture||[]).map((c,i)=>{const x=clamp(c.x,0,S.L-.3),l=clamp(c.l,.3,S.L-x),z=clamp(c.z,0,S.P-.3),p=clamp(c.p,.3,S.P-z),e=.09;return{...c,i,x,l,z,p,x0:x-S.L/2-(x<.02?e:0),x1:x+l-S.L/2+(x+l>S.L-.02?e:0),z1:S.P/2-z+(z<.02?e:0),z0:S.P/2-z-p-(z+p>S.P-.02?e:0)}});
  // arredi interni: x = metri da sinistra, z = metri dal davanti; restano sempre dentro al recinto e sotto la rete
  const bordo=l=>D.lati[l].on?S.mt/2+.04:.1,bI={x0:bordo('left'),x1:S.L-bordo('right'),z0:bordo('front'),z1:S.P-bordo('back')};D.dentro=bI;
  D.arredi=(S.arredi||[]).map((a,i)=>{const vest=vesti(a.t,a.asp);a={...a,vest,st:T_STAG(a.t),spoglio:vest==='nudo'};const T=ARREDI[a.t],pi=T.g==='p',w=a.w,d=pi?a.w:a.d,h=Math.min(a.h,S.H-(a.t==='posatoio'?1.15:.12)),A=a.r*Math.PI/180,c=Math.abs(Math.cos(A)),s=Math.abs(Math.sin(A)),k=pi?.5:1,hx=(c*w+s*d)/2*k,hz=(s*w+c*d)/2*k;
    const mid=(v,h0,p,q)=>q-p<2*h0?(p+q)/2:clamp(v,p+h0,q-h0),x=mid(a.x,hx,bI.x0,bI.x1),z=mid(a.z,hz,bI.z0,bI.z1);return{...a,i,w,d,h:Math.max(.12,h),x,z,X:x-S.L/2,Z:S.P/2-z,hx,hz,pi,A}});
  D.alberi=(S.alberi||[]).map((a,i)=>{const vest=vesti(a.t,a.asp);a={...a,vest,st:T_STAG(a.t),spoglio:vest==='nudo',fiore:vest==='fiore'};const[hx,hz]=ingombro(a),[X,Z]=spingiFuori(S,D,a.X,a.Z,hx,hz);return{...a,i,X,Z,hx,hz,og:ALBERI_T[a.t].g==='o',tut:ALBERI_T[a.t].g!=='o'&&a.h<3.2&&!['rosmarino','lavanda','corbezzolo','alloro'].includes(a.t)}});
  D.saltati=[];if(D.cancello){const g=D.cancello,f=D.lati[g.lato];g.mont=[g.s0,g.s1].filter(u=>!f.pali.some(p=>Math.abs(p-u)<=.05));for(const p of f.pali)if(p>g.s0+.05&&p<g.s1-.05&&p>.05&&p<f.len-.05)D.saltati.push([f.o[0]+f.U[0]*p,f.o[2]+f.U[2]*p])}
  // muri interni: 't' di traverso (pos = metri da sinistra), 'l' per lungo (pos = metri dal davanti)
  D.interni=(S.interni||[]).map((w,i)=>{const tr=w.dir==='t',len=tr?S.P:S.L,mx=tr?S.L:S.P,pos=clamp(w.pos,.3,mx-.3),H=S.H;
    const f=tr?{o:[-S.L/2+pos,0,S.P/2],U:[0,0,-1],N:[1,0,0],len}:{o:[-S.L/2,0,S.P/2-pos],U:[1,0,0],N:[0,0,1],len};
    const orlo=(l,u)=>D.lati[l].seg.some(q=>u>q[0]&&u<q[1])?S.mt/2-.05:0;
    let a=w.da<=0?(tr?orlo('front',pos):orlo('left',S.P-pos)):w.da/100*len,b=w.a>=100?len-(tr?orlo('back',S.L-pos):orlo('right',pos)):w.a/100*len;if(b-a<.5){a=Math.min(a,len-.6);b=a+.5}
    const rt=w.mat==='rete',ct=w.cord&&(w.mat==='pietra'||w.mat==='tufo')?S.spianH:0,h=rt?H:Math.min(w.h,H-.1-ct),t=rt?.05:w.mat==='legno'?.06:w.sp,arch=rt?'no':w.arch,R={i,tr,pos,mx,f,a,b,h,t,ct,arch,mat:w.mat,sopra:!rt&&w.sopra,pmod:w.pmod,pcol:w.pcol,porta:false,tipo:null,op:0};
    if(w.pass){const pw=Math.min(w.pw,b-a-.3);if(pw>=.4){const lo=a+.15,hi=b-.15-pw,des=lo+(hi-lo)*w.pp/100,q=tr?D.xs:D.zs.map(z=>S.P/2-z),oc=q.some(x=>Math.abs(x-pos)<.25)?(tr?D.zs.map(z=>S.P/2-z):D.xs.map(x=>x+S.L/2)):[];let u=des,best=1e9;
      for(let v=lo;v<=hi+1e-6;v+=.05)if(!oc.some(p=>p>v-.06&&p<v+pw+.06)&&Math.abs(v-des)<best){best=Math.abs(v-des);u=v}
      R.u0=u;R.u1=u+pw;R.porta=w.porta;R.tipo=arch!=='no'&&w.ph<h-.28?'foro':arch!=='no'?'sopra':'aperto';R.op=R.tipo==='foro'?w.ph:R.tipo==='sopra'?(ct?h-(arch==='legno'?.17:.12):h):Math.min(w.ph,H-.12)}}
    return R});
  // parti del recinto: i muri di traverso che lo chiudono da davanti a dietro lo dividono, da sinistra a destra
  {const m=D.interni.filter(w=>w.tr&&w.a<.45&&w.b>S.P-.45).sort((a,b)=>a.pos-b.pos);let x=bI.x0;D.zone=[];for(const w of m){if(w.pos-w.t/2-x>.8){D.zone.push({x0:x,x1:w.pos-w.t/2});x=w.pos+w.t/2}}if(bI.x1-x>.8||!D.zone.length)D.zone.push({x0:x,x1:bI.x1});else D.zone.at(-1).x1=bI.x1}
  return D}

// spianata: una mano di cemento che livella la cima del muro e sfuma sui bordi, senza gradino
function spianata(M,P,a,b,y,h,w,seed){const n=Math.max(2,Math.round((b-a)/.16)),r=(i,k)=>hsh(i,seed,k)-.5,R=P((a+b)/2,-60,0),st=i=>{const u=a+(b-a)*i/n;return[[-w/2+.012+r(i,1)*.045,-.045],[-w/2+.05+r(i,2)*.03,h*.72],[-w*.18,h*(.97+.06*r(i,3))],[w*.18,h*(.97+.06*r(i,4))],[w/2-.05+r(i,5)*.03,h*.72],[w/2-.012+r(i,6)*.045,-.045]].map(([e,q])=>P(u,y+q,e))};
  let p=st(0);const col=i=>{const k=.95+.08*hsh(i>>2,seed,9);return[190*k,187*k,180*k]};for(let i=1;i<=n;i++){const q=st(i),c=col(i);for(let k=0;k<5;k++){const o=k===0||k===4?.72:1;M.quad(p[k],q[k],q[k+1],p[k+1],R,MAT.terra,c,k===0?.5:o,k===0?.5:o,k===4?.5:1,k===4?.5:1)}p=q}
  for(const q of[st(0),st(n)])for(let k=1;k<5;k++)M.tri(q[0],q[k],q[k+1],null,MAT.terra,col(3),.6,.8,.8)}
// tratti continui di muro, varchi compresi
const corse=s=>{const v=[...s.seg,...s.varchi].sort((a,b)=>a[0]-b[0]),o=[];for(const[a,b]of v){const u=o.at(-1);if(u&&a-u[1]<.03)u[1]=Math.max(u[1],b);else o.push([a,b])}return o};
// ---------- pietre del muro ----------
function costruisciMuro(S,D){const M=new Mesh(120000);
  LATI.forEach((l,i)=>{const s=D.lati[l];s.seg.forEach(([a,b],k)=>muro(M,[s.o[0]+s.U[0]*a,0,s.o[2]+s.U[2]*a],s.U,s.N,b-a,S.mh,S.mt,{seed:i*100+k*17+3,cap:!S.spian}));
    if(S.spian)corse(s).forEach(([a,b],k)=>spianata(M,(u,y,e)=>[s.o[0]+s.U[0]*u+s.N[0]*e,y,s.o[2]+s.U[2]*u+s.N[2]*e],a,b,S.mh,S.spianH,S.mt+.05,i*70+k*9+2))});
  for(const v of D.varchi){const s=D.lati[v.lato],c=(v.s0+v.s1)/2,lg=v.arch==='legno';M.blocco((x,y,z)=>[s.o[0]+s.U[0]*(c+x)+s.N[0]*z,(S.spian?S.mh-(lg?.09:.066):S.mh+(lg?.075:.045))+y,s.o[2]+s.U[2]*(c+x)+s.N[2]*z],v.s1-v.s0+.55,lg?.16:.11,S.mt+(lg?-.06:.08),.02,lg?.003:.014,5+v.i,lg?TRAVE:[206,190,166],lg?MAT.legno:1,1,.5)}
  // sassi rimasti a terra lungo il muro
  for(const l of LATI){const s=D.lati[l];if(!s.on)continue;const n=Math.round(s.len*6);for(let i=0;i<n;i++){const k=i+(l.length*97),u=s.len*hsh(k,1,1),q=hsh(k,2,2)<.8?1:-1,e=S.mt/2+.13+hsh(k,3,3)**1.6*.85,r=.04+.11*hsh(k,4,4)**2;if(!s.seg.some(g=>u>g[0]+.1&&u<g[1]-.1))continue;
    if(D.cancello?.lato===l&&u>D.cancello.s0-.2&&u<D.cancello.s1+.2||D.casa?.lato===l&&u>D.casa.s0-.3&&u<D.casa.s1+.3)continue;
    M.sasso([s.o[0]+s.U[0]*u+s.N[0]*e*q,r*.45,s.o[2]+s.U[2]*u+s.N[2]*e*q],r*1.3,r*.8,r,k,pick(PAL.nuovo,hsh(k,5,5),.95),1,.4)}}
  return M}

// rettangolo di rete su un piano verticale f, da a a b
const retta=(net,f,a,b,y0,y1)=>{if(b-a<.02||y1-y0<.02)return;const w=(u,y)=>[f.o[0]+f.U[0]*u,y,f.o[2]+f.U[2]*u],A=w(a,y0),B=w(b,y0),C=w(b,y1),E=w(a,y1);for(const[p,u,v]of[[A,a,y0],[B,b,y0],[C,b,y1],[A,a,y0],[C,b,y1],[E,a,y1]])net.push(...p,u,v)};
const VERNICI={zinco:[[172,180,186],2],verde:[[48,92,66],0],grigio:[[72,75,78],0],ruggine:[[136,82,54],0]};
// Un'anta incernierata in u0 che si apre di ang gradi. dir = verso in cui si stende, verso = 1 fuori, -1 dentro
function anta(M,net,w,{u0,dir,W,y0,y1,ang,verso,mod,col}){const A=ang*Math.PI/180,ca=Math.cos(A),sa=Math.sin(A)*verso,g=(k,y,q=0)=>w(u0+dir*ca*k-sa*q,y,sa*k+dir*ca*q),[c,m]=VERNICI[col]||VERNICI.zinco,r=.019,ym=y0+(y1-y0)*.5,T=(a,b,q=r,k=c,mm=m)=>M.tubo(a,b,q,k,mm,8);
  for(const k of[0,W])T(g(k,y0),g(k,y1));for(const y of[y0,y1])T(g(0,y),g(W,y));if(mod!=='lamiera'&&mod!=='legno')T(g(0,ym),g(W,ym));
  const cz=Math.min(.28,(y1-y0)*.2),ma=y0+Math.min(1,(y1-y0)*.55);for(const y of[y0+cz,y1-cz])T(g(-.03,y-.04),g(-.03,y+.04),Math.min(.024,W*.04),[96,98,100],2);T(g(W-.1,ma,.03),g(W+.02,ma,.03),.011,[60,62,64],2);T(g(W-.1,ma-.06,.055),g(W-.1,ma+.08,.055),.009,[60,62,64],2);
  const tavole=(a,b)=>{const n=Math.max(2,Math.round(W/.13)),p=W/n;for(let i=0;i<n;i++){const k=.88+.22*hsh(i,31,2);M.blocco((x,y,z)=>g((i+.5)*p+x,(a+b)/2+y,.034+z),p-.007,b-a,.024,.004,0,i,[156*k,116*k,78*k],MAT.legno,1,.8)}
    for(const y of[a+.16,b-.16])M.blocco((x,yy,z)=>g(W/2+x,y+yy,.058+z),W-.06,.09,.02,.004,0,2,[126,90,60],MAT.legno);
    if(b-a>1.2){const l=Math.hypot(W-.14,b-a-.5),s=(b-a-.5)/l,t=(W-.14)/l;M.blocco((x,y,z)=>g(W/2+x*t-y*s,(a+b)/2+x*s+y*t,.058+z),l,.085,.02,.004,0,2,[126,90,60],MAT.legno)}},
   maglia=(a,b)=>{for(const[k,y]of[[0,a],[W,a],[W,b],[0,a],[W,b],[0,b]])net.push(...g(k,y),k,y)};
  if(mod==='legno')tavole(y0,y1);else if(mod==='misto'){tavole(y0,ym);maglia(ym,y1)}
  else if(mod==='sbarre'){const n=Math.max(3,Math.round(W/.11));for(let i=1;i<n;i++)T(g(W*i/n,y0),g(W*i/n,y1),.0085)}
  else if(mod==='lamiera'){const n=W<.85?1:Math.round(W/.2),p=W/n;for(let i=0;i<n;i++)M.blocco((x,y,z)=>g((i+.5)*p+x,(y0+y1)/2+y,z),p-(n>1?.012:.004),y1-y0-.02,.022,.006,0,i,c,m,1,.85)}
  else{maglia(y0,y1);T(g(0,y0),g(W,ym),.013)}}
function costruisciCancello(M,net,S,D){const c=D.cancello,s=D.lati[c.lato],H=S.H,r=S.tubo/2000,W=c.s1-c.s0,w=(u,y,e=0)=>[s.o[0]+s.U[0]*u+s.N[0]*e,y,s.o[2]+s.U[2]*u+s.N[2]*e];
  for(const u of c.mont)M.tubo(w(u,-.05),w(u,H),r*.86,ZN,2,12);M.tubo(w(c.s0,c.h),w(c.s1,c.h),r*.8,ZN,2,10);
  const base={y0:.07,y1:c.h-.06,ang:S.apre,verso:S.verso==='dentro'?-1:1,mod:S.cancMod,col:S.cancCol};
  if(S.anteVia);else if(S.ante===2){const L=W/2-.05;anta(M,net,w,{...base,u0:c.s0+.04,dir:1,W:L});anta(M,net,w,{...base,u0:c.s1-.04,dir:-1,W:L})}
  else anta(M,net,w,{...base,u0:S.cern==='dx'?c.s1-.04:c.s0+.04,dir:S.cern==='dx'?-1:1,W:W-.08});
  if(S.pilastri){const ar=S.cancArch!=='no',hp=Math.min(ar?c.h+.05:c.h+.2,H-(ar?.36:.2)),q=.46;
    for(const u of[c.s0-.25,c.s1+.25]){let y=0,i=0;while(y<hp-.05){let k=.21+.1*hsh(i,u*10|0,1);if(hp-y-k<.12)k=hp-y;M.blocco((x,yy,z)=>w(u+x,y+k/2+yy,z),q,k-.01,q,.02,.011,i*7+(u*10|0),pick(PAL.concio,hsh(i,u*10|0,3),1.02),1,1,y?.8:.5);y+=k;i++}
      if(!ar)M.blocco((x,yy,z)=>w(u+x,hp+.045+yy,z),q+.12,.09,q+.12,.02,.008,3,[204,195,178],1,1,.7)}
    if(ar)M.blocco((x,y,z)=>w((c.s0+c.s1)/2+x,hp+.11+y,z),W+1.06,.21,S.cancArch==='legno'?.26:q+.02,.02,S.cancArch==='legno'?.003:.012,8,S.cancArch==='legno'?TRAVE:[198,186,166],S.cancArch==='legno'?MAT.legno:1,1,.65)}}
// solo le ante di cancello e porticine, aperte di k (0 chiuse, 1 spalancate)
function costruisciAnte(S,D,k){const M=new Mesh(16000),net=[],V=q=>{const s=D.lati[q.lato];return(e0)=>(u,y,e=0)=>[s.o[0]+s.U[0]*u+s.N[0]*(e+e0),y,s.o[2]+s.U[2]*u+s.N[2]*(e+e0)]};
  if(D.cancello){const c=D.cancello,w=V(c)(0),W=c.s1-c.s0,b={y0:.07,y1:c.h-.06,ang:k*104,verso:S.verso==='dentro'?-1:1,mod:S.cancMod,col:S.cancCol};if(S.ante===2){const L=W/2-.05;anta(M,net,w,{...b,u0:c.s0+.04,dir:1,W:L});anta(M,net,w,{...b,u0:c.s1-.04,dir:-1,W:L})}else anta(M,net,w,{...b,u0:S.cern==='dx'?c.s1-.04:c.s0+.04,dir:S.cern==='dx'?-1:1,W:W-.08})}
  for(const v of D.varchi)if(v.porta!=='no')anta(M,net,V(v)(S.mt/2-.09),{u0:v.s0+.04,dir:1,W:v.s1-v.s0-.08,y0:.05,y1:v.h-.05,ang:k*108,verso:1,mod:v.porta,col:v.col});return{M,net}}
// Muri interni che dividono le zone
function costruisciZone(S,D){const M=new Mesh(90000),net=[],H=S.H,r=S.tubo/2000;
  for(const z of D.interni){const f=z.f,P=(u,y,e=0)=>[f.o[0]+f.U[0]*u+f.N[0]*e,y,f.o[2]+f.U[2]*u+f.N[2]*e],pass=z.tipo!=null,pezzi=pass&&z.tipo!=='foro'?[[z.a,z.u0],[z.u1,z.b]]:[[z.a,z.b]],sd=300+z.i*41;
    pezzi.forEach(([a,b],n)=>{const l=b-a;if(l<.08)return;const holes=z.tipo==='foro'?[[z.u0-a,z.u1-a,0,z.op]]:[],basso=z.h<=S.mh+.05,lib=[n===1||!(a>0&&a<.5&&basso),(pezzi.length>1&&n===0)||!(b<f.len&&b>f.len-.5&&basso)];
      if(z.mat==='pietra')muro(M,P(a,0),f.U,f.N,l,z.h,z.t,{seed:sd+n,holes,testa:lib,arch:z.arch,cap:!z.ct});
      else if(z.mat==='tufo'){blocchi(M,P(a,0),f.U,f.N,l,z.h,z.h,z.t,{holes,hb:.25,col:TUFO,seed:sd+n,arch:z.arch});}
      else if(z.mat==='legno'){const k=Math.max(1,Math.round(l/.145)),q=l/k;for(let i=0;i<k;i++){const u=a+(i+.5)*q,y=holes.length&&u>z.u0&&u<z.u1?z.op:0,g=.86+.24*hsh(i,sd,1);if(z.h-y>.04)M.blocco((x,yy,e)=>P(u+x,y+(z.h-y)/2+yy,.022+e),q-.007,z.h-y,.028,.004,0,sd+i,[158*g,118*g,80*g],MAT.legno,1,y?1:.72)}
        const st=Math.max(1,Math.round(l/1.6));for(let i=0;i<=st;i++){const u=a+l*i/st;if(!(holes.length&&u>z.u0&&u<z.u1))M.blocco((x,y,e)=>P(clamp(u,a+.045,b-.045)+x,z.h/2+y,-.035+e),.09,z.h,.08,.006,0,5,TRAVE,MAT.legno,1,.7)}
        for(const y of[.25,z.h-.18])for(const[u0,u1]of holes.length&&y<z.op?[[a,z.u0],[z.u1,b]]:[[a,b]])if(u1-u0>.1)M.blocco((x,yy,e)=>P((u0+u1)/2+x,y+yy,-.012+e),u1-u0,.09,.035,.005,0,6,TRAVE,MAT.legno)}
      else{retta(net,f,a,b,.02,H);for(const u of[a,b])M.tubo(P(u,-.05),P(u,H),r*.86,ZN,2,10);M.tubo(P(a,.07),P(b,.07),r*.62,ZN,2,8)}});
    if(z.ct)for(const[a,b]of z.tipo==='aperto'?pezzi:[[z.a,z.b]])if(b-a>.1)spianata(M,P,a,b,z.h,z.ct,z.t+.05,sd+5);
    if(z.mat==='rete'||z.sopra)M.tubo(P(z.a,H),P(z.b,H),r*.9,ZN,2,10);
    if(pass){const c=(z.u0+z.u1)/2,w=z.u1-z.u0,lg=z.arch==='legno'||z.mat==='legno';
      if(z.tipo==='sopra')M.blocco((x,y,e)=>P(c+x,(z.ct?z.h-(lg?.09:.066):z.h+(lg?.08:.055))+y,e),w+.62,lg?.16:.12,z.mat==='legno'?.12:z.t+.07,.02,lg?.003:.013,sd+9,lg?TRAVE:z.mat==='tufo'?[214,194,152]:[206,190,166],lg?MAT.legno:1,1,.5);
      else if(z.tipo==='foro'&&z.mat==='legno')M.blocco((x,y,e)=>P(c+x,z.op+.06+y,.01+e),w+.3,.13,.12,.006,0,sd+9,TRAVE,MAT.legno,1,.7);
      if(z.porta||z.tipo==='aperto'&&z.op>z.h+.05||z.mat==='rete'){for(const u of[z.u0,z.u1])M.tubo(P(u,-.05),P(u,z.op),r*.72,ZN,2,8);if(z.tipo==='aperto')M.tubo(P(z.u0,z.op),P(z.u1,z.op),r*.72,ZN,2,8)}
      if(z.porta)anta(M,net,P,{u0:z.u0+.035,dir:1,W:w-.07,y0:.06,y1:z.op-.05,ang:38,verso:1,mod:z.pmod,col:z.pcol})}
    if(z.mat==='rete'){if(pass)retta(net,f,z.u0,z.u1,z.op,H)}
    else if(z.sopra){const y=z.h+z.ct-.02;if(!pass)retta(net,f,z.a,z.b,y,H);else{retta(net,f,z.a,z.u0,y,H);retta(net,f,z.u0,z.u1,z.tipo==='aperto'?Math.max(z.op,.3):z.ct?y:z.h+.08,H);retta(net,f,z.u1,z.b,y,H)}}}
  return{M,net}}

// ---------- tubi zincati, raccordi, cancello, rete, cannicci ----------
const ZN=[186,193,198];
function costruisciTelaio(S,D){const M=new Mesh(40000),net=[],r=S.tubo/2000,H=S.H,{xs,zs}=D;
  const T=(a,b,q=r,c=ZN,sg=12)=>M.tubo(a,b,q,c,MAT.metallo,sg);
  for(const x of xs)for(const z of zs){if(D.saltati.some(q=>Math.abs(q[0]-x)<.01&&Math.abs(q[1]-z)<.01))continue;T([x,-.05,z],[x,H,z]);T([x,H-.17,z],[x,H-.02,z],r*1.32,[198,203,206]);M.sfera([x,H,z],r*1.45,r*1.45,r*1.45,[202,206,209],MAT.metallo,12,8)}
  const X=S.L/2,Z=S.P/2;
  for(const z of zs){T([-X,H,z],[X,H,z]);for(const x of xs)for(const d of[-1,1])if(Math.abs(x+d*.1)<X)T([x+d*.03,H,z],[x+d*.15,H,z],r*1.3,[198,203,206])}
  for(const x of xs){T([x,H,-Z],[x,H,Z]);for(const z of zs)for(const d of[-1,1])if(Math.abs(z+d*.1)<Z)T([x,H,z+d*.03],[x,H,z+d*.15],r*1.3,[198,203,206])}
  const rect=(f,a,b,y0,y1)=>retta(net,f,a,b,y0,y1);
  for(const l of LATI)for(const[a,b,y,k]of D.lati[l].tratti){rect(D.lati[l],a,b,Math.min(y,H),H);if(k==='rete')bassa(D.lati[l],a,b)}
  function bassa(s,a,b){if(b-a>.1)T([s.o[0]+s.U[0]*a,.07,s.o[2]+s.U[2]*a],[s.o[0]+s.U[0]*b,.07,s.o[2]+s.U[2]*b],r*.62,ZN,8)}
  // rete del tetto
  for(const[p,u,v]of[[[-X,H,-Z],0,0],[[X,H,-Z],S.L,0],[[X,H,Z],S.L,S.P],[[-X,H,-Z],0,0],[[X,H,Z],S.L,S.P],[[-X,H,Z],0,S.P]])net.push(p[0],p[1]+r,p[2],u,v);
  if(D.cancello)costruisciCancello(M,net,S,D);
  // porticine nei varchi, a filo della faccia esterna del muro
  for(const v of D.varchi)if(v.porta!=='no'){const s=D.lati[v.lato],q=S.mt/2-.09,w=(u,y,e=0)=>[s.o[0]+s.U[0]*u+s.N[0]*(e+q),y,s.o[2]+s.U[2]*u+s.N[2]*(e+q)],[c,m]=VERNICI[v.col];
    for(const u of[v.s0+.015,v.s1-.015])T(w(u,0),w(u,v.h-.01),.014,c,8);T(w(v.s0,v.h-.02),w(v.s1,v.h-.02),.014,c,8);if(!S.anteVia)anta(M,net,w,{u0:v.s0+.04,dir:1,W:v.s1-v.s0-.08,y0:.05,y1:v.h-.05,ang:v.apre,verso:1,mod:v.porta,col:v.col})}
  if(S.tiranti)for(const x of[-X,X])for(const z of[-Z,Z])for(const[dx,dz]of[[Math.sign(x)*1.3,0],[0,Math.sign(z)*1.3]])T([x,H*.8,z],[x+dx,0,z+dz],.011,[110,74,56],6);
  return{M,net}}

// Manto di copertura su una falda: s = lungo la gronda, o = dalla parte alta a quella bassa, y(o) = quota
function manto(M,tipo,g0){const{W,U,N,s0,s1,o0,o1,y,nO,nY,R}=g0;
    if(tipo==='coppi'){const q=.19,n=Math.round((s1-s0)/q),m=Math.ceil((o1-o0)/.34),st=(o1-o0)/m;
      for(let i=0;i<n;i++)for(let j=0;j<m;j++){const s=s0+(i+.5)*(s1-s0)/n,a=o0+j*st-.02,b=o0+(j+1)*st+.05,z=i*40+j,kk=.88+.26*hsh(z,1,1),cl=hsh(z,2,2)<.16?[206*kk,178*kk,146*kk]:[194*kk,122*kk,84*kk],r0=.082,r1=.1,la=.034,lb=.062,g=7;
        const P=(k,o,r,e)=>{const A=Math.PI*k/g,cs=-Math.cos(A),sn=Math.sin(A)*.8;return{p:W(s+cs*r,y(o)+e+sn*r*nY,o+sn*r*nO),n:[U[0]*cs+N[0]*sn*nO,sn*nY,U[2]*cs+N[2]*sn*nO]}};
        for(let k=0;k<g;k++){const A=P(k,a,r0,la-.03),B=P(k+1,a,r0,la-.03),C=P(k+1,b,r1,lb-.03),E=P(k,b,r1,lb-.03),Q=(e,ao)=>M.v(...e.p,...e.n,MAT.cotto,cl,ao);
          const ak=k===0?.35:1,al=k===g-1?.35:1;Q(A,ak*.7);Q(B,al*.7);Q(C,al);Q(A,ak*.7);Q(C,al);Q(E,ak);
          const F=P(k,b,r1-.018,lb-.03),G=P(k+1,b,r1-.018,lb-.03);for(const e of[E,C,G,E,G,F])M.v(...e.p,N[0],0,N[2],MAT.cotto,cl,.8)}}
    }else if(tipo==='coib'){ // pannelli coibentati: lamiera grecata chiara, schiuma visibile in testa
      const e=.05,cl=[222,224,222],Q=(s,o,q)=>W(s,y(o)+q,o),fc=(A,B,C,E,m,c,k=1)=>M.quad(A,B,C,E,R,m,c,k,k,k,k);
      fc(Q(s0,o0,e),Q(s1,o0,e),Q(s1,o1,e),Q(s0,o1,e),0,cl);for(const[sa,oa,sb,ob]of[[s0,o1,s1,o1],[s0,o0,s1,o0],[s0,o0,s0,o1],[s1,o0,s1,o1]]){fc(Q(sa,oa,0),Q(sb,ob,0),Q(sb,ob,e),Q(sa,oa,e),0,[214,192,132],.9)}
      const n=Math.max(2,Math.round((s1-s0)/.25)),p=(s1-s0)/n;for(let i=0;i<=n;i++){const s=clamp(s0+i*p,s0+.04,s1-.04),b=.036,a=.016,h=e+.036,G=W(s,y((o0+o1)/2)+e-.2,(o0+o1)/2),fq=(A,B,C,E)=>M.quad(A,B,C,E,G,0,i%4===0?[206,208,206]:cl);
        fq(Q(s-a,o0,h),Q(s+a,o0,h),Q(s+a,o1,h),Q(s-a,o1,h));fq(Q(s-b,o0,e),Q(s-a,o0,h),Q(s-a,o1,h),Q(s-b,o1,e));fq(Q(s+b,o0,e),Q(s+a,o0,h),Q(s+a,o1,h),Q(s+b,o1,e));for(const o of[o0,o1])fq(Q(s-b,o,e),Q(s+b,o,e),Q(s+a,o,h),Q(s-a,o,h))}
    }else{const n=Math.round((s1-s0)/.02),cl=g0.cl;let pr=null;for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n,A=(s-s0)/.085*6.283,e=.03+Math.sin(A)*.013,g=-Math.cos(A)*.7,k=Math.hypot(g,1),nn=[(U[0]*g+N[0]*nO)/k,nY/k,(U[2]*g+N[2]*nO)/k],c0={a:W(s,y(o0)+e,o0),b:W(s,y(o1)+e,o1),n:nn};
      if(pr)for(const[e,q]of[[pr.a,pr.n],[c0.a,c0.n],[c0.b,c0.n],[pr.a,pr.n],[c0.b,c0.n],[pr.b,pr.n]])M.v(...e,...q,MAT.metallo,cl);pr=c0}}}
const TINTE={zinco:[168,175,180],verde:[74,100,76],rosso:[142,66,48],grigio:[96,99,101],sabbia:[206,190,156],nero:[52,54,56],chiara:[222,230,226],gialla:[228,212,138]},VRES={chiara:[216,226,220],verde:[150,190,120],gialla:[232,212,130]};
// lastra ondulata in un riquadro qualsiasi: P(u,v,e) = lungo, in alto, sporgenza. Va nella maglia oppure tra i vetri
function ondulata(P,len,h,passo,amp,M,col,vetro,al){const O=P(0,0,0),d=(a,b)=>{const v=P(a,0,b).map((x,i)=>x-O[i]),l=Math.hypot(...v);return v.map(x=>x/l)},U=d(1,0),N=d(0,1),n=Math.max(2,Math.ceil(len/passo*7)),k=6.283/passo,s=u=>{const e=Math.sin(u*k)*amp,g=-Math.cos(u*k)*amp*k,l=Math.hypot(g,1);return{a:P(u,0,e),b:P(u,h,e),n:U.map((x,i)=>(x*g+N[i])/l)}};let p=s(0);
  for(let i=1;i<=n;i++){const q=s(len*i/n);for(const[v,m]of[[p.a,p.n],[q.a,q.n],[q.b,q.n],[p.a,p.n],[q.b,q.n],[p.b,p.n]])vetro?vetro.push(...v,.05,.05,col[0]/255,col[1]/255,col[2]/255,al):M.v(...v,...m,MAT.metallo,col);p=q}}
const vetrata=(vetro,A,B,C,E,l,h,col,al)=>{for(const[p,u,v]of[[A,0,0],[B,l,0],[C,l,h],[A,0,0],[C,l,h],[E,0,h]])vetro.push(...p,u,v,col[0]/255,col[1]/255,col[2]/255,al)};
// Coperture della voliera: rettangoli sopra la rete, ognuno col suo materiale
function costruisciCoperture(S,D){const M=new Mesh(60000),vetro=[],H=S.H,r=S.tubo/2000;
  for(const c of D.coperture){const dep=c.z1-c.z0,len=c.x1-c.x0,rise=c.pend/100*dep,av=c.verso==='davanti',base=H+r+.012+c.i*.003,y=o=>base+rise*(1-o/dep),W=(a,b,o)=>[c.x0+a,b,av?c.z0+o:c.z1-o],U=[1,0,0],N=[0,0,av?1:-1],sl=-rise/dep,ln=Math.hypot(1,sl),nY=1/ln,nO=-sl/ln,R=W(len/2,-30,dep/2),col=TINTE[c.col]||TINTE.zinco,Q=(a,o,e)=>W(a,y(o)+e,o);
    // rompitratta e montantini quando la falda è inclinata
    if(rise>.05){const n=Math.max(1,Math.ceil(len/2));for(let i=0;i<=n;i++){const a=clamp(len*i/n,.04,len-.04);for(const o of dep>2.6?[.05,dep/2]:[.05])M.tubo(W(a,H,o),W(a,y(o)-.01,o),r*.7,ZN,2,8);M.tubo(W(a,y(0)-.022,0),W(a,y(dep)-.022,dep),r*.6,ZN,2,8)}}
    const lastra=(m,cl,h,ao=1)=>{M.quad(Q(0,0,h),Q(len,0,h),Q(len,dep,h),Q(0,dep,h),R,m,cl,ao,ao,ao,ao);M.quad(Q(0,0,0),Q(len,0,0),Q(len,dep,0),Q(0,dep,0),W(len/2,99,dep/2),m,cl,.55,.55,.55,.55)},bordo=(h,cl,m=3)=>{for(const[a,o,b,p]of[[0,0,len,0],[0,dep,len,dep],[0,0,0,dep],[len,0,len,dep]])M.quad(Q(a,o,0),Q(b,p,0),Q(b,p,h),Q(a,o,h),W(len/2,y(dep/2),dep/2),m,cl)};
    if(c.mat==='canne'){lastra(MAT.canne,[206,178,128],.026);bordo(.026,[190,162,114]);for(let o=.35;o<dep;o+=1.1)M.tubo(Q(0,o,.032),Q(len,o,.032),.0045,[120,104,82],0,5)}
    else if(c.mat==='telo'){M.quad(Q(0,0,.004),Q(len,0,.004),Q(len,dep,.004),Q(0,dep,.004),R,MAT.telo,col);for(const[a,o,b,p]of[[0,0,len,0],[0,dep,len,dep],[0,0,0,dep],[len,0,len,dep]])M.tubo(Q(a,o,.006),Q(b,p,.006),.009,col.map(x=>x*.8),0,5)}
    else if(c.mat==='poli'){const A=Q(0,0,.012),B=Q(len,0,.012),C=Q(len,dep,.012),E=Q(0,dep,.012);vetrata(vetro,A,B,C,E,len,dep,[206,220,226],.26);const n=Math.max(1,Math.round(len/1.05));for(let i=0;i<=n;i++){const a=clamp(len*i/n,.02,len-.02);M.blocco((x,yy,z)=>Q(a+x,dep/2+z,.022+yy),.05,.018,dep,.004,0,3,[206,210,212],MAT.metallo)}for(const o of[0,dep])M.blocco((x,yy,z)=>Q(len/2+x,o+z,.014+yy),len,.024,.02,.004,0,3,[206,210,212],MAT.metallo)}
    else if(c.mat==='vres')ondulata((u,v,e)=>Q(u,v,.022+e),len,dep,.076,.012,null,VRES[c.col]||VRES.chiara,vetro,.62);
    else if(c.mat==='tavole'){const n=Math.max(1,Math.round(dep/.15)),p=dep/n;for(let i=0;i<n;i++){const k=.86+.24*hsh(i,c.i,6);M.blocco((x,yy,z)=>Q(len/2+x,(i+.5)*p+z,.014+yy),len,.024,p-.007,.004,0,i,[158*k,118*k,80*k],MAT.legno,1,.7)}}
    else{const s0=0,s1=len;if(c.mat==='coppi'){lastra(3,[150,112,76],.012);bordo(.012,[134,98,66])}else if(c.mat==='lamiera')M.quad(Q(0,0,.012),Q(len,0,.012),Q(len,dep,.012),Q(0,dep,.012),W(len/2,99,dep/2),2,col.map(x=>x*.85),.6,.6,.6,.6);
      manto(M,c.mat,{W,U,N,s0,s1,o0:0,o1:dep,y:o=>y(o)+(c.mat==='coppi'?.03:0),nO,nY,R,cl:col})}}
  return{M,vetro}}

// Pannelli montati fuori dalla rete, sui lati della voliera
function costruisciLati(S,D){const M=new Mesh(60000),vetro=[],r=S.tubo/2000;for(const p of D.pannelli){const f=D.lati[p.lato],e0=r+.012+p.i*.004,col=TINTE[p.col]||TINTE.zinco;for(const[a,b,y0,y1]of p.pezzi){const l=b-a,h=y1-y0,P=(u,v,e=0)=>[f.o[0]+f.U[0]*(a+u)+f.N[0]*(e0+e),y0+v,f.o[2]+f.U[2]*(a+u)+f.N[2]*(e0+e)],B=(u,v,e,x,y,z,s,c,m,k=1)=>M.blocco((i,j,q)=>P(u+i,v+j,e+q),x,y,z,.004,0,s,c,m,1,k),R=P(l/2,h/2,.011);
    const facce=(m,c,t)=>{M.quad(P(0,0,t),P(l,0,t),P(l,h,t),P(0,h,t),R,m,c);M.quad(P(0,0,0),P(l,0,0),P(l,h,0),P(0,h,0),R,m,c,.8,.8,.8,.8)};
    if(p.mat==='canne'){facce(MAT.canne,[206,178,128],.022);const n=Math.max(1,Math.round(h/.45));for(let i=0;i<=n;i++){const v=clamp(h*i/n,.03,h-.03);M.tubo(P(0,v,.027),P(l,v,.027),.0045,[120,104,82],0,5)}}
    else if(p.mat==='telo'){M.quad(P(0,0,.004),P(l,0,.004),P(l,h,.004),P(0,h,.004),P(l/2,h/2,-1),MAT.telo,col);for(const[u,v,s,t]of[[0,0,l,0],[0,h,l,h],[0,0,0,h],[l,0,l,h]])M.tubo(P(u,v,.006),P(s,t,.006),.009,col.map(x=>x*.8),0,5)}
    else if(p.mat==='vres')ondulata((u,v,e)=>P(u,v,.016+e),l,h,.076,.012,null,VRES[p.col]||VRES.chiara,vetro,.62);
    else if(p.mat==='lamiera')ondulata((u,v,e)=>P(u,v,.016+e),l,h,.085,.012,M,col);
    else if(p.mat==='poli'){vetrata(vetro,P(0,0,.01),P(l,0,.01),P(l,h,.01),P(0,h,.01),l,h,[206,220,226],.26);const n=Math.max(1,Math.round(l/1.05));for(let i=0;i<=n;i++)B(clamp(l*i/n,.02,l-.02),h/2,.016,.045,h,.016,3,[206,210,212],MAT.metallo);for(const v of[.012,h-.012])B(l/2,v,.014,l,.024,.02,3,[206,210,212],MAT.metallo)}
    else if(p.mat==='coib'){B(l/2,h/2,.026,l,h,.05,3,[222,224,222],0,.9);const n=Math.max(1,Math.round(l/.25));for(let i=0;i<=n;i++)B(clamp(l*i/n,.03,l-.03),h/2,.064,.045,h,.026,4,i%4?[226,228,226]:[206,208,206],0,.9)}
    else if(p.mat==='tavole'){const n=Math.max(1,Math.round(l/.145)),q=l/n;for(let i=0;i<n;i++){const k=.86+.24*hsh(i,p.i,6);B((i+.5)*q,h/2,.03,q-.008,h,.022,i,[158*k,118*k,80*k],MAT.legno,.72)}for(const v of h>1.2?[.18,h/2,h-.18]:[.12,h-.12])B(l/2,v,.008,l,.07,.02,2,TRAVE,MAT.legno)}
    else if(p.mat==='verde'){const n=Math.min(9000,Math.round(l*h*330));for(let i=0;i<n;i++){const u=hsh(i,p.i,1)*l,v=hsh(i,p.i,2)*h,e=.01+.09*hsh(i,p.i,3),A=hsh(i,p.i,4)*6.283,s=.05+.05*hsh(i,p.i,5),k=.72+.5*hsh(i,p.i,6),c=hsh(i,p.i,7)<.7?[70*k,104*k,48*k]:[98*k,130*k,60*k],w=(x,y)=>P(u+Math.cos(A)*x-Math.sin(A)*y,Math.max(0,v+Math.sin(A)*x+Math.cos(A)*y-.02),e+.02*x/s);M.quad(P(u,v,e-.005),w(s*.5,s*.42),w(s,0),w(s*.5,-s*.42),null,MAT.foglia,c,.7,1,1,1)}}}}
  return{M,vetro}}

// ---------- casetta ----------
function costruisciCasa(S,D){const M=new Mesh(90000),c=D.casa;if(!c)return M;
  const f=telaio(S,c.lato),{U,N}=f,rise=S.casaT==='trullo'?0:.45,t=S.casaT==='legno'?.05:S.casaT==='blocchetti'?.2:.36,w=c.w,d=c.d,h=c.h,hA=h+rise*.66,hB=hA-rise;
  const W=(s,y,o)=>[f.o[0]+U[0]*(c.s0+s)+N[0]*o,y,f.o[2]+U[2]*(c.s0+s)+N[2]*o],Ui=[-U[0],0,-U[2]],Ni=[-N[0],0,-N[2]];
  const pf=!S.casaPorta?'':c.lato==='left'?'w':c.lato==='right'?'0':'o',lE=pf==='o'?w:d,hE=pf==='o'?hB:(hA+hB)/2-rise*.42/d,mE=Math.min(.42,lE/2-t-.1),est=[lE/2-mE,lE/2+mE,0,Math.min(1.8,hE-.28)],E=(a,y,n)=>pf==='o'?W(a,y,d+n):pf==='w'?W(w+n,y,a):W(-n,y,a),inn=[w/2-.36,w/2+.36,0,Math.min(1.25,hA-.5)];
  if(S.casaT==='blocchetti'){const op={arch:'cemento'},hs=hA-rise*t/d,hd=hB+rise*t/d;
    blocchi(M,W(0,0,d-t/2),U,N,w,hB,hB,t,{...op,seed:501,holes:pf==='o'?[est]:[]});blocchi(M,W(w,0,t/2),Ui,Ni,w,hA,hA,t,{...op,seed:533,holes:[inn]});
    blocchi(M,W(t/2,0,t),N,Ui,d-2*t,hs,hd,t,{...op,seed:571,holes:pf==='0'?[[est[0]-t,est[1]-t,0,est[3]]]:[]});blocchi(M,W(w-t/2,0,d-t),Ni,U,d-2*t,hd,hs,t,{...op,seed:599,holes:pf==='w'?[[d-t-est[1],d-t-est[0],0,est[3]]]:[]});
  }else if(S.casaT!=='legno'){const st=S.casaT==='trullo'?'antico':'antico';
    muro(M,W(0,0,d-t/2),U,N,w,hB,t,{seed:501,holes:pf==='o'?[est]:[],cap:false,stile:st});
    muro(M,W(w,0,t/2),Ui,Ni,w,hA,t,{seed:533,holes:[inn],cap:false,stile:st});
    muro(M,W(t/2,0,t),N,Ui,d-2*t,hA-rise*t/d,t,{seed:571,holes:pf==='0'?[[est[0]-t,est[1]-t,0,est[3]]]:[],h1:hB+rise*t/d,cap:false,stile:st,testa:[false,false]});
    muro(M,W(w-t/2,0,d-t),Ni,U,d-2*t,hB+rise*t/d,t,{seed:599,holes:pf==='w'?[[d-t-est[1],d-t-est[0],0,est[3]]]:[],h1:hA-rise*t/d,cap:false,stile:st,testa:[false,false]});
  }else{const br=i=>{const k=.86+.24*hsh(i,3,1);return[158*k,118*k,80*k]};
    const parete=(O,A,B,len,ha,hb,ho,sd)=>{const n=Math.max(1,Math.round(len/.145)),q=len/n;for(let i=0;i<n;i++){const u=(i+.5)*q,hh=lerp(ha,hb,u/len);let y=0;if(ho&&u>ho[0]&&u<ho[1])y=ho[3];if(hh-y<.03)continue;
      M.blocco((x,yy,z)=>[O[0]+A[0]*(u+x)+B[0]*z,y+(hh-y)/2+yy,O[2]+A[2]*(u+x)+B[2]*z],q-.007,hh-y,.03,.004,0,sd+i,br(sd+i),MAT.legno,1,.72)}};
    parete(W(0,0,d-.02),U,N,w,hB,hB,pf==='o'?est:null,10);parete(W(w,0,.02),Ui,Ni,w,hA,hA,inn,60);parete(W(.02,0,0),N,Ui,d,hA,hB,pf==='0'?est:null,110);parete(W(w-.02,0,d),Ni,U,d,hB,hA,pf==='w'?[d-est[1],d-est[0],0,est[3]]:null,160);
    for(const[s,o,hh]of[[0,0,hA],[w,0,hA],[0,d,hB],[w,d,hB]])M.blocco((x,y,z)=>W(s+x,hh/2+y,o+z),.1,hh,.1,.008,0,7,[126,90,60],MAT.legno,1,.7);
    for(const[k,F,m]of[...(pf?[[est,E,lE]]:[]),[inn,(a,y,n)=>W(a,y,-n),w]]){for(const a of[k[0],k[1]])M.blocco((x,y,z)=>F(a+x,k[3]/2+y,.005+z),.07,k[3],.07,.006,0,3,[120,86,58],MAT.legno);M.blocco((x,y,z)=>F(m/2+x,k[3]+y,.005+z),k[1]-k[0]+.16,.08,.08,.006,0,4,[120,86,58],MAT.legno)}}
  // porta esterna in tavole, verde salvia
  if(pf){const n=6,q=(est[1]-est[0]-.05)/n,H=est[3]-.05;for(let i=0;i<n;i++){const k=.94+.12*hsh(i,9,9);M.blocco((x,y,z)=>E(est[0]+.025+(i+.5)*q+x,.03+H/2+y,-.07+z),q-.005,H,.03,.004,0,i,[112*k,128*k,106*k],MAT.legno)}
   for(const y of[.35,H-.3])M.blocco((x,yy,z)=>E(lE/2+x,y+yy,-.045+z),q*n-.06,.1,.024,.004,0,3,[100,116,95],MAT.legno);M.tubo(E(est[1]-.13,.95,-.03),E(est[1]-.13,1.08,-.03),.011,[52,50,48],MAT.metallo,6)}
  if(S.casaT==='trullo'){ // cono di chiancarelle
    M.blocco((x,y,z)=>W(w/2+x,h+.04+y,d/2+z),w+.12,.1,d+.12,.02,0,2,[178,172,162],1);
    const a=w/2-.02,b=d/2-.02,HH=Math.min(w,d)*.62+.35,n=Math.round(HH/.095);
    for(let i=0;i<n;i++){const k=i/n,q=(1-k)**.92*.97+.03,ra=a*q,rb=b*q,m=Math.max(5,Math.round(6.283*(ra+rb)/2/.23)),y=h+.14+HH*k;
      for(let j=0;j<m;j++){const A=(j+(i&1)*.5+.18*hsh(i,j,1))/m*6.283,cs=Math.cos(A),sn=Math.sin(A),px=cs*ra,pz=sn*rb,l=6.283*(ra+rb)/2/m,s=i*50+j;
        M.blocco((x,yy,z)=>W(w/2+px-sn*x+cs*z,y+yy-z*.12,d/2+pz+cs*x+sn*z),l*.98,.088,.17+.03*hsh(s,1,1),.012,.008,s,pick(PAL.antico,hsh(s,2,2),.95+.12*hsh(s,3,3)),1,1,.45)}}
    M.tubo(W(w/2,h+HH*.5,d/2),W(w/2,h+HH+.1,d/2),Math.min(a,b)*.5,[60,54,48],0,10,.03,.3);
    const p=h+HH+.16;M.tubo(W(w/2,p-.12,d/2),W(w/2,p+.12,d/2),.13,[240,237,230],0,14,.06);M.sfera(W(w/2,p+.22,d/2),.12,.12,.12,[244,241,235],0,14,10);
  }else{const s0=-.18,s1=w+.18,o0=-.06,o1=d+.26,sl=-rise/d,y=o=>hA+.06+sl*o,ln=Math.hypot(1,sl),nY=1/ln,nO=-sl/ln;
    // travetti e tavolato
    for(let s=.12;s<w;s+=(w-.24)/Math.max(1,Math.round(w/.6)))M.blocco((x,yy,z)=>W(s+x,y((o0+o1)/2+z)-.055+yy,(o0+o1)/2+z),.07,.09,o1-o0-.04,.005,0,3,[134,98,66],MAT.legno);
    const R=W(w/2,0,d/2);for(const[e,m]of[[0,3],[-.022,3]]){const a=W(s0,y(o0)+e,o0),b=W(s1,y(o0)+e,o0),g=W(s1,y(o1)+e,o1),k=W(s0,y(o1)+e,o1);M.quad(a,b,g,k,e?W(w/2,9,d/2):R,m,[150,112,76],.8,.8,.8,.8)}
    manto(M,S.tetto,{W,U,N,s0,s1,o0,o1,y,nO,nY,R,cl:[148,156,150]})}
  return M}

// ---------- alberi, posatoi, pavoni ----------
function ramo(M,p,d,l,r,n,R,col,o){const s=n>2?3:2;let a=p,q=[...d];
  for(let i=0;i<s;i++){q=q.map(x=>x+(R()-.5)*o.storto);q[1]+=o.su;const k=Math.hypot(...q);q=q.map(x=>x/k);const b=a.map((x,j)=>x+q[j]*l/s);M.tubo(a,b,lerp(r,r*.62,i/s),col,r>.022?27:MAT.legno,n>2?9:4,lerp(r,r*.62,(i+1)/s));a=b}
  if(n<=0){o.foglia?.(M,a,q,R);return}
  const k=n>3?o.primi:2+(R()<.45);for(let i=0;i<k;i++){const A=6.283*(i/k+R()*.25),e=o.apri*(.6+.7*R()),u=[Math.cos(A)*e+q[0]*.75,q[1]*.72+.1,Math.sin(A)*e+q[2]*.75],m=Math.hypot(...u);ramo(M,a,u.map(x=>x/m),l*(.66+.2*R()),r*.6,n-1,R,col,o)}
  if(o.foglia&&n<3)o.foglia(M,a,q,R)}
// ---------- arredi interni ----------
// g: p = pianta, a = animali, o = altro. w,d,h = misure di partenza; l = limiti dei cursori [min,max] per w,d,h
const DISTAG=['corbezzolo','rosmarino','lavanda'],T_STAG=t=>CADE.includes(t)||DISTAG.includes(t)?STAG:'';
const ARREDI={corbezzolo:{n:'Corbezzolo',g:'p',w:1.5,h:1.9,l:{w:[.5,4],h:[.5,4.3]}},rosmarino:{n:'Rosmarino',g:'p',w:1,h:.8,l:{w:[.4,3],h:[.3,1.8]}},gelso:{n:'Gelso',g:'p',w:2.8,h:2.9,l:{w:[1,6],h:[1.2,4.3]}},olivo:{n:'Olivo',g:'p',w:2,h:2.5,l:{w:[.8,5],h:[1,4.3]}},alloro:{n:'Alloro',g:'p',w:1.1,h:2,l:{w:[.4,3],h:[.5,4.3]}},lavanda:{n:'Lavanda',g:'p',w:.7,h:.6,l:{w:[.3,1.6],h:[.3,1]}},
 galline:{n:'Casetta galline',g:'a',w:2,d:1,h:1.35,l:{w:[.8,4],d:[.6,2.5],h:[.8,2.4]}},cuccia:{n:'Cuccia',g:'a',w:1.15,d:1,h:1.05,l:{w:[.6,2],d:[.6,2],h:[.6,1.6]}},ciotole:{n:'Ciotole',g:'a',w:.62,d:.27,h:.1,l:{w:[.4,1],d:[.18,.4],h:[.06,.16]}},posatoio:{n:'Posatoio',g:'a',w:2.6,d:.8,h:1.1,l:{w:[.8,5],d:[.3,1.6],h:[.3,2.2]}},mangiatoia:{n:'Mangiatoia',g:'a',w:1,d:.32,h:.34,l:{w:[.4,2.5],d:[.2,.6],h:[.15,.9]}},abbeveratoio:{n:'Abbeveratoio',g:'a',w:.38,d:.38,h:.46,l:{w:[.2,.8],h:[.25,.9]}},pila:{n:'Pila in pietra',g:'a',w:.95,d:.5,h:.4,l:{w:[.4,2.5],d:[.3,1.2],h:[.2,.9]}},nido:{n:'Nido',g:'a',w:.9,d:.45,h:.5,l:{w:[.4,2],d:[.3,.8],h:[.3,1]}},sabbia:{n:'Bagno di sabbia',g:'a',w:1.3,d:.9,h:.18,l:{w:[.5,3],d:[.5,3],h:[.1,.4]}},
 masso:{n:'Masso',g:'o',w:.9,d:.7,h:.5,l:{w:[.3,2],d:[.3,2],h:[.2,1.4]}},tronco:{n:'Tronco',g:'o',w:1.8,d:.36,h:.36,l:{w:[.5,4],h:[.15,.7]}},paglia:{n:'Balla di paglia',g:'o',w:.95,d:.48,h:.42,l:{w:[.5,1.6],d:[.3,1.2],h:[.3,1.2]}}};
// chioma fitta: foglie orientate verso fuori su un ellissoide, con un cuore scuro
function chioma(M,c,rx,ry,rz,n,l,cols,R,{cuore=[62,80,48],alza=.25,extra}={}){n=Math.round(n*3.1);M.sfera(c,rx*.40,ry*.40,rz*.40,cuore.map(v=>v*.8),MAT.foglia,10,7,.6);
  for(let i=0;i<n;i++){const A=R()*6.283,b=R()*2-1,s=Math.sqrt(1-b*b),k=.40+.65*Math.sqrt(R()),d=[Math.cos(A)*s,b,Math.sin(A)*s],p=[c[0]+d[0]*rx*k,c[1]+d[1]*ry*k,c[2]+d[2]*rz*k];if(p[1]<.02)continue;const q=l*(.8+.7*R()),u=[d[0]+(R()-.5)*1.3,d[1]*.6+alza+(R()-.5)*.9,d[2]+(R()-.5)*1.3],m=Math.hypot(...u)||1,t=[-u[2]/m,(R()-.5)*.6,u[0]/m],w=q*.24,e=p.map((x,j)=>x+u[j]/m*q),h=p.map((x,j)=>x+u[j]/m*q*.5),g=.74+R()*.5,cl=cols[R()*cols.length|0].map(x=>Math.min(255,x*g)),ao=.55+.45*clamp((p[1]-c[1])/ry*.5+.6,0,1);
    const n0=[d[0]/rx*ry*.9+(R()-.5)*.55,d[1]+.12+(R()-.5)*.55,d[2]/rz*ry*.9+(R()-.5)*.55],nl=Math.hypot(...n0)||1,n1=n0.map(x=>x/nl),h1=h.map((x,j)=>x+t[j]*w),h2=h.map((x,j)=>x-t[j]*w),oa=ao*clamp(.30+.72*(k-.45),.5,1);for(const[v,o]of[[p,oa*.8],[h1,oa],[e,oa*1.15],[p,oa*.8],[e,oa*1.15],[h2,oa]])M.v(v[0],v[1],v[2],n1[0],n1[1],n1[2],MAT.foglia,cl,Math.min(1,o));if(extra)extra(p,d,R)}}
const FA={corbezzolo(M,a,R){const w=a.w/2,h=a.h;for(let i=0;i<4;i++){const A=i*1.6+R(),q=.10+w*.16;M.tubo([Math.cos(A)*.05,0,Math.sin(A)*.05],[Math.cos(A)*q,h*.45,Math.sin(A)*q],.028+w*.012,[132,84,62],3,6,.018)}
   const fr=STAG==='autunno'||STAG==='inverno'?1:0,f=(p,d,R)=>{const r=R()/Math.max(fr,.001);if(r<.035){const k=[p[0]+d[0]*.05,p[1]-.03,p[2]+d[2]*.05];M.sfera(k,.017,.017,.017,R()<.6?[206,52,34]:[238,168,46],0,6,5)}else if(r<.05)M.sfera([p[0]+d[0]*.04,p[1]+.02,p[2]+d[2]*.04],.014,.02,.014,[240,234,218],0,5,4)};
   const c=[[52,84,46],[66,100,52],[44,72,42],[86,116,60]];for(const[x,y,z,k]of[[0,.64,0,1],[.32,.52,.2,.72],[-.3,.5,-.18,.74],[.05,.48,-.32,.7],[-.1,.42,.34,.66]])chioma(M,[x*w,y*h,z*w],w*.66*k,h*.36*k,w*.66*k,Math.round(420*k*clamp(w*h,.5,3)),.085,c,R,{extra:f})},
 rosmarino(M,a,R){cespo(M,a,R,[[122,136,112],[86,104,74],[100,118,88]],[150,160,206],STAG==='primavera'?.10:STAG==='inverno'?.05:.02)},
 lavanda(M,a,R){const w=a.w/2,h=a.h;M.sfera([0,h*.22,0],w*.7,h*.28,w*.7,[96,108,88],0,10,7,.6);for(let i=0;i<300*clamp(a.w*2,.6,2.4);i++){const A=R()*6.283,q=Math.sqrt(R()),e=[Math.cos(A)*q*w,h*(.72+.28*R())*(1-q*q*.35),Math.sin(A)*q*w],p=[Math.cos(A)*q*w*.45,.03,Math.sin(A)*q*w*.45],B=R()*3.1,x=Math.cos(B)*.004,z=Math.sin(B)*.004,g=.8+R()*.4;M.tri([p[0]-x,p[1],p[2]-z],[p[0]+x,p[1],p[2]+z],e,null,7,[118*g,132*g,104*g],.5,.5,1);
   if(R()<.62){const s=.05+R()*.05;for(const b of[B,B+1.6]){const X=Math.cos(b)*.011,Z=Math.sin(b)*.011;M.quad([e[0]-X,e[1]-s*.3,e[2]-Z],[e[0]+X,e[1]-s*.3,e[2]+Z],[e[0]+X*.6,e[1]+s*.7,e[2]+Z*.6],[e[0]-X*.6,e[1]+s*.7,e[2]-Z*.6],null,7,STAG==='estate'?[132*g,92*g,186*g]:STAG==='primavera'?[126*g,112*g,150*g]:[142*g,132*g,116*g])}}}},
 alloro(M,a,R){const w=a.w/2,h=a.h,c=[[58,88,46],[74,104,54],[50,76,42]];M.tubo([0,0,0],[0,h*.4,0],.035,[96,84,70],3,7);chioma(M,[0,h*.36,0],w,h*.34,w,Math.round(620*clamp(w*h,.4,2.4)),.095,c,R);chioma(M,[0,h*.66,0],w*.8,h*.34,w*.8,Math.round(480*clamp(w*h,.4,2.4)),.095,c,R,{alza:.5})},
 gelso(M,a,R){const w=a.w/2,h=a.h,T=new Mesh(20000),pal=tinteF('gelso'),fg=a.spoglio?null:(M,p,q,R)=>{for(let i=0;i<9;i++){const A=R()*6.283,u=[Math.cos(A),-.35+R()*.6,Math.sin(A)],l=.15+R()*.09,o=p.map((x,j)=>x+(R()-.5)*.34),e=o.map((x,j)=>x+u[j]*l),m=o.map((x,j)=>x+u[j]*l*.45),t=[-u[2]*l*.42,.02,u[0]*l*.42],g=.8+R()*.4,c=pal[R()*pal.length|0].map(x=>Math.min(255,x*g));M.quad(o,m.map((x,j)=>x+t[j]),e,m.map((x,j)=>x-t[j]),null,7,c,.8,1,1,1)}};
   ramo(T,[0,0,0],[.02,1,.03],1,.095,4,rngOf(61),[112,96,80],{storto:.2,su:.02,apri:.95,primi:5,foglia:fg});let top=0,r=0;for(let i=0;i<T.n;i++){top=Math.max(top,T.p[i*3+1]);r=Math.max(r,Math.hypot(T.p[i*3],T.p[i*3+2]))}gonfia(T);riporta(M,T,w/r,h/top)},
 olivo(M,a,R){const w=a.w/2,h=a.h,c=[[126,138,104],[104,118,84],[146,156,126],[92,106,78]];let p=[0,0,0];for(let i=0;i<4;i++){const q=[p[0]+(R()-.5)*.16,h*.13*(i+1),p[2]+(R()-.5)*.16];M.tubo(p,q,.12-.018*i,[126,116,102],3,9,.105-.018*i);p=q}for(let i=0;i<4;i++){const A=i*1.57+.4;M.tubo(p,[Math.cos(A)*w*.5,h*.72,Math.sin(A)*w*.5],.045,[126,116,102],3,6,.02)}
   for(const[x,y,z,k]of[[0,.82,0,.9],[.42,.68,.1,.8],[-.4,.7,.2,.8],[.05,.66,-.44,.78],[-.05,.62,.46,.74]])chioma(M,[x*w,y*h,z*w],w*.6*k,h*.24*k,w*.6*k,Math.round(430*k*clamp(w*h*.6,.5,2.4)),.075,c,R,{cuore:[88,98,72]})},
 galline(M,a,R,net){const{w,d,h}=a,L=[176,128,82],S=[232,226,212],V=[84,100,82],b=(x0,y0,z0,x1,y1,z1,c,k=1)=>M.cassa(x0,y0,z0,x1,y1,z1,c.map(v=>v*k),3),c=clamp(w*.45,.5,1.4),xc=-w/2+c,p=Math.min(.42,h*.32),hm=h*.74,q=.045;
   // casa rialzata: pavimento, tavole, cornici chiare
   for(const x of[-w/2,xc-q])for(const z of[-d/2,d/2-q])b(x,0,z,x+q,hm,z+q,S);b(-w/2,p,-d/2,xc,p+.03,d/2,L,.8);const n=Math.max(3,Math.round(c/.11));
   for(const z of[-d/2+.006,d/2-.026])for(let i=0;i<n;i++){const x=-w/2+q+(c-2*q)*i/n;b(x+.002,p+.02,z,x+(c-2*q)/n-.003,hm,z+.02,L,.86+.22*R())}
   const m=Math.max(3,Math.round(d/.11)),pz=Math.min(.17,d*.2);for(const x of[-w/2+.006,xc-.026])for(let i=0;i<m;i++){const z=-d/2+q+(d-2*q)*i/m,z1=z+(d-2*q)/m,u=(z+z1)/2,k=.86+.22*R();const foro=x>-w/2+.1&&Math.abs(u)<pz;b(x,foro?p+.36:p+.02,z+.002,x+.02,hm+(1-Math.abs(u)/(d/2))*(h-hm)*.92,z1-.003,L,k)}
   // sportellone davanti e rampa
   b(-w/2+c*.25,p+.1,d/2,-w/2+c*.75,hm-.08,d/2+.018,V);b(-w/2+c*.68,p+.3,d/2+.018,-w/2+c*.7,p+.4,d/2+.03,[60,60,58]);
   {const l=Math.min(w-c-.08,p*1.9),A=Math.atan2(p,l),g=Math.hypot(p,l);M.blocco((x,y,z)=>[xc+l/2+x*Math.cos(A)+y*Math.sin(A),p/2+.012-x*Math.sin(A)+y*Math.cos(A),z],g,.02,.24,.004,0,1,L);for(let i=1;i<7;i++){const t=i/7;b(xc+l*t-.008,p*(1-t)+.02,-.11,xc+l*t+.008,p*(1-t)+.038,.11,S)}}
   // nido che sporge a sinistra
   if(c>.55){b(-w/2-.26,p+.02,-d*.3,-w/2,p+.3,d*.3,L,.95);M.blocco((x,y,z)=>[-w/2-.13+x,p+.33+y+x*.28,z],.32,.022,d*.6+.06,.004,0,2,V,3)}
   // recinto con rete
   for(const z of[-d/2,d/2-q]){b(xc,0,z,w/2,q,z+q,S);b(xc,hm-q,z,w/2,hm,z+q,S)}for(const z of[-d/2,d/2-q])b(w/2-q,0,z,w/2,hm,z+q,S);b(w/2-q,0,-d/2,w/2,q,d/2,S);b(w/2-q,hm-q,-d/2,w/2,hm,d/2,S);if(w-c>1.1)for(const z of[-d/2,d/2-q])b((xc+w/2)/2-q/2,0,z,(xc+w/2)/2+q/2,hm,z+q,S);
   const Rt=(A,B,C,E,u,v)=>{for(const[P,s,t]of[[A,0,0],[B,u,0],[C,u,v],[A,0,0],[C,u,v],[E,0,v]])net.push(...P,s*2,t*2)};for(const z of[-d/2+.02,d/2-.02])Rt([xc,0,z],[w/2,0,z],[w/2,hm,z],[xc,hm,z],w/2-xc,hm);Rt([w/2-.02,0,-d/2],[w/2-.02,0,d/2],[w/2-.02,hm,d/2],[w/2-.02,hm,-d/2],d,hm);M.tri([w/2-.02,hm,-d/2],[w/2-.02,hm,d/2],[w/2-.02,h-.03,0],null,3,L);
   // tetto a due falde con guaina verde a scaglie
   for(const s of[-1,1]){const sp=.07,D=d/2+sp,yy=hm-(h-hm)*sp/(d/2),l=Math.hypot(D,h-yy),A=Math.atan2(h-yy,D),k=Math.max(3,Math.round(l/.14));M.blocco((x,y,z)=>[x,(h+yy)/2+y*Math.cos(A)-z*Math.sin(A),s*(D/2+z*Math.cos(A)+y*Math.sin(A))],w+.14,.022,l,.004,0,3,[150,110,74],3,1,.6);
     for(let i=0;i<k;i++){const t=(i+.5)/k,g=.9+.2*hsh(i,s+2,3);M.blocco((x,y,z)=>[x,h-(h-yy)*t+.022+y*Math.cos(A)-z*Math.sin(A)+.004,s*(D*t+z*Math.cos(A)+y*Math.sin(A))],w+.16,.012,l/k+.012,.003,0,i,[74*g,92*g,72*g],8)}}
   M.blocco((x,y,z)=>[x,h+.034+y,z],w+.17,.022,.1,.006,0,3,[66,82,64],8)},
 cuccia(M,a,R){const{w,d,h}=a,L=[178,134,90],b=(x0,y0,z0,x1,y1,z1,c=L,k=1)=>M.cassa(x0,y0,z0,x1,y1,z1,c.map(v=>v*k),3,.95,x0*50+y0*90|0),p=.07,hm=h*.64,o=clamp(w*.24,.17,.34),oh=Math.min(hm-.03,p+.62),B=[222,212,192];
   for(const x of[-w/2+.04,w/2-.12])b(x,0,-d/2+.04,x+.08,p,d/2-.04,[96,74,54]);b(-w/2,p,-d/2,w/2,p+.03,d/2,L,.7);b(-w/2+.05,p+.03,-d/2+.05,w/2-.05,p+.075,d/2-.05,[150,120,84],.9);
   const n=Math.max(4,Math.round((h-p)/.12));for(let i=0;i<n;i++){const y0=p+.03+(h-p-.05)*i/n,y1=p+.03+(h-p-.05)*(i+1)/n-.004,q=y=>y<hm?w/2:Math.max(.02,w/2*(h-y)/(h-hm)),u=q(y1),k=()=>.86+.24*R();b(-u,y0,-d/2,u,y1,-d/2+.022,L,k());if(y0<oh-.02){b(-u,y0,d/2-.022,-o,y1,d/2,L,k());b(o,y0,d/2-.022,u,y1,d/2,L,k())}else b(-u,y0,d/2-.022,u,y1,d/2,L,k());if(y1<=hm+.03)for(const s of[-1,1])b(s*w/2-(s>0?.022:0),y0,-d/2+.02,s*w/2+(s<0?.022:0),Math.min(y1,hm),d/2-.02,L,k())}
   for(const s of[-1,1])M.tri([-w/2,hm-.01,s*(d/2-.012)],[w/2,hm-.01,s*(d/2-.012)],[0,h,s*(d/2-.012)],[0,h*.8,0],3,L,.8,.8,.8);
   for(const s of[-1,1])b(s*o-.022,p+.03,d/2,s*o+.022,oh+.02,d/2+.014,B);b(-o-.022,oh,d/2,o+.022,oh+.045,d/2+.014,B);b(-o,p+.03,-d/2+.03,o,oh,-d/2+.032,[46,36,28]);
   for(const s of[-1,1]){const sp=.09,D=w/2+sp,yy=hm-(h-hm)*sp/(w/2),l=Math.hypot(D,h-yy),A=Math.atan2(h-yy,D),ca=Math.cos(A),sa=Math.sin(A),m=Math.max(4,Math.round(l/.13));M.blocco((x,y,z)=>[s*(D/2+x*ca+y*sa),(h+yy)/2+.012+y*ca-x*sa,z],l,.022,d+.16,.004,0,3,[140,102,70],3,1,.6);
     for(let i=0;i<m;i++){const t=(i+.5)/m,g=.88+.22*hsh(i,s+2,3);M.blocco((x,y,z)=>[s*(D*t+x*ca+y*sa),h-(h-yy)*t+.034+y*ca-x*sa,z],l/m+.014,.013,d+.18,.003,0,i,[124*g,78*g,58*g],8)}}M.blocco((x,y,z)=>[x,h+.044+y,z],.1,.024,d+.19,.006,0,3,[112,70,52],8)},
 ciotole(M,a,R){const r=a.d/2,h=a.h,x=a.w/2-r;for(const s of[-1,1]){M.tubo([s*x,0,0],[s*x,h,0],r,[186,192,196],2,24,r*.86);M.tubo([s*x,h-.004,0],[s*x,h+.004,0],r*.9,[208,213,216],2,24);M.tubo([s*x,h*.72,0],[s*x,h+.005,0],r*.78,s<0?[104,140,156]:[120,84,54],s<0?2:8,24)}for(let i=0;i<70;i++){const A=R()*6.28,q=Math.sqrt(R())*r*.7;M.sfera([x+Math.cos(A)*q,h+.006+.006*R(),Math.sin(A)*q],.008,.006,.008,[146+30*R(),100+18*R(),62],0,5,4)}},
 posatoio(M,a){const{w,d,h}=a,c=[136,112,88],x=w/2-.2,z0=-d/2,z1=d/2,b=h*.6;for(const s of[-x,x]){M.tubo([s,0,z0],[s,h,z0],.052,c,3,9,.045);M.tubo([s,0,z1],[s,b,z1],.048,c,3,9,.042);M.tubo([s,h-.06,z0],[s,b-.08,z1],.028,c,3,7)}M.tubo([-w/2,h,z0],[w/2,h+.015,z0],.042,[156,130,102],3,9,.036);M.tubo([-w/2,b,z1],[w/2,b-.01,z1],.042,[150,124,98],3,9,.036)},
 mangiatoia(M,a,R){const{w,d,h}=a,y=h*.45,c=[176,182,186];for(const s of[-w/2+.05,w/2-.05]){M.tubo([s,0,-d/2],[s,h,d*.12],.014,[120,124,126],2,7);M.tubo([s,0,d/2],[s,h,-d*.12],.014,[120,124,126],2,7)}
   const n=8,P=(i,x,r=1)=>{const A=Math.PI*(i/n);return[x,h*.86-Math.sin(A)*(h*.5)*r,-Math.cos(A)*d*.5*r]};for(let i=0;i<n;i++){M.quad(P(i,-w/2),P(i,w/2),P(i+1,w/2),P(i+1,-w/2),[0,h*3,0],2,c,.9,.9,.9,.9);M.quad(P(i,-w/2,.93),P(i,w/2,.93),P(i+1,w/2,.93),P(i+1,-w/2,.93),[0,-9,0],2,c,.6,.6,.6,.6);for(const s of[-1,1])M.tri(P(i,s*w/2),P(i+1,s*w/2),[s*w/2,h*.86,0],[0,h*.6,0],2,c)}
   if(!a.vuota)M.quad([-w/2+.01,h*.70,-d*.40],[w/2-.01,h*.70,-d*.40],[w/2-.01,h*.70,d*.40],[-w/2+.01,h*.70,d*.40],[0,-9,0],8,[214,172,92]);for(let i=0;i<(a.vuota?0:60*w);i++)M.sfera([(R()-.5)*w*.94,h*.705,(R()-.5)*d*.7],.009,.006,.007,R()<.7?[226,184,98]:[190,140,70],0,5,4);M.tubo([-w/2-.02,h*.98,0],[w/2+.02,h*.98,0],.013,[150,116,78],3,7)},
 abbeveratoio(M,a){const r=a.w/2,h=a.h;M.tubo([0,0,0],[0,.035,0],r,[178,58,44],0,20,r);M.tubo([0,.03,0],[0,.07,0],r,[196,70,52],0,20,r*1.02);M.tubo([0,.071,0],[0,.073,0],r*.96,[96,130,148],2,20);M.tubo([0,.05,0],[0,h*.84,0],r*.74,[186,192,196],2,20,r*.72);M.sfera([0,h*.84,0],r*.72,h*.12,r*.72,[186,192,196],2,20,8);M.tubo([0,h*.94,0],[0,h,0],.02,[120,124,126],2,8);for(const y of[.3,.62])M.tubo([0,h*y,0],[0,h*y+.012,0],r*.76,[160,166,170],2,20)},
 pila(M,a){const{w,d,h}=a,t=Math.min(.09,d*.2),c=[190,182,168],f=(x,y,z,X,Y,Z,s)=>M.blocco((i,j,k)=>[x+i,y+j,z+k],X,Y,Z,.018,.01,s,c,1,1,.65);f(0,h*.2,0,w,h*.4,d,3);f(0,h*.66,-d/2+t/2,w,h*.68,t,4);f(0,h*.66,d/2-t/2,w,h*.68,t,5);f(-w/2+t/2,h*.66,0,t,h*.68,d,6);f(w/2-t/2,h*.66,0,t,h*.68,d,7);M.quad([-w/2+t,h*.84,-d/2+t],[w/2-t,h*.84,-d/2+t],[w/2-t,h*.84,d/2-t],[-w/2+t,h*.84,d/2-t],[0,-9,0],2,[84,116,130])},
 nido(M,a,R){const{w,d,h}=a,n=Math.max(1,Math.round(w/.42)),L=[172,128,84],b=(...v)=>M.cassa(...v,3);b(-w/2,.06,-d/2,w/2,.09,d/2,L);b(-w/2,.09,-d/2,w/2,h,-d/2+.02,L);for(let i=0;i<=n;i++){const x=clamp(-w/2+w*i/n,-w/2+.01,w/2-.01);b(x-.01,0,-d/2,x+.01,h*.92,d/2,L)}b(-w/2,.09,d/2-.02,w/2,.09+h*.2,d/2,L);M.blocco((x,y,z)=>[x,h*.97+y-z*.16,z],w+.08,.022,d+.1,.004,0,2,[84,100,82],3);for(let i=0;i<n;i++)paglie(M,-w/2+w*(i+.5)/n,.13,0,w/n*.4,d*.36,70,R)},
 sabbia(M,a,R){const{w,d,h}=a,c=[146,108,74];for(const z of[-d/2,d/2])M.tubo([-w/2-.05,h*.5,z],[w/2+.05,h*.5,z],h*.5,c,3,9);for(const x of[-w/2,w/2])M.tubo([x,h*.5,-d/2],[x,h*.5,d/2],h*.5,c,3,9);const n=10,m=8,P=(i,j)=>[-w/2+w*i/n,h*.62+.045*(hsh(i,j,5)-.5)-.05*Math.exp(-((i/n-.45)**2+(j/m-.5)**2)*14),-d/2+d*j/m];for(let i=0;i<n;i++)for(let j=0;j<m;j++)M.quad(P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1),[0,-9,0],8,[222,202,162])},
 masso(M,a){M.roccia([0,a.h*.36,0],a.w*.62,a.h*.72,a.d*.62,(a.i||0)*7+3,[196,188,174],1,.45,2)},
 tronco(M,a){const r=a.h/2;M.tubo([-a.w/2,r*.94,0],[a.w/2,r*.9,.04],r,[116,96,78],3,14,r*.88);for(const[s,x]of[[-1,-a.w/2],[1,a.w/2]])M.tubo([x,r*.93,s>0?.04:0],[x+s*.004,r*.93,s>0?.04:0],r*.9,[196,164,122],3,14);M.tubo([a.w*.12,r,0],[a.w*.2,r*2.3,.12],r*.28,[116,96,78],3,7,r*.2)},
 paglia(M,a,R){const{w,d,h}=a;M.blocco((x,y,z)=>[x,h/2+y,z],w,h,d,.03,.008,5,[212,180,108],8,1,.6);for(let i=0;i<520*clamp(w*h*2.4,.5,3);i++){const f=R()*5|0,u=R()-.5,v=R()-.5,o=.004+R()*.012,p=f===0?[u*w,h+o,v*d]:f===1?[u*w,h*(v+.5),d/2+o]:f===2?[u*w,h*(v+.5),-d/2-o]:f===3?[w/2+o,h*(u+.5),v*d]:[-w/2-o,h*(u+.5),v*d],A=R()*6.28,l=.05+R()*.07,g=.85+R()*.3,q=f===0?[Math.cos(A)*l,.004,Math.sin(A)*l]:f<3?[Math.cos(A)*l,Math.sin(A)*l,0]:[0,Math.sin(A)*l,Math.cos(A)*l],e=p.map((x,j)=>x+q[j]);M.tri(p,e,[e[0]+.004,e[1]+.006,e[2]+.004],null,7,[Math.min(255,226*g),194*g,122*g])}for(const x of[-w*.24,w*.24]){for(const z of[-1,1])M.tubo([x,0,z*(d/2+.008)],[x,h+.004,z*(d/2+.008)],.005,[196,84,52],0,4);M.tubo([x,h+.008,-d/2],[x,h+.008,d/2],.005,[196,84,52],0,4)}}};
function cespo(M,a,R,cols,fiore,pf=.05){const w=a.w/2,h=a.h;M.sfera([0,h*.36,0],w*.8,h*.46,w*.8,[52,60,44],0,12,8,.55);for(let k=0;k<Math.round(1500*clamp(a.w*a.h,.25,2.6));k++){const A=R()*6.283,v=R()**.75,s=Math.sqrt(1-v*v*.96),d=[Math.cos(A)*s,v,Math.sin(A)*s],q=.72+.24*R(),p=[d[0]*w*q,h*.1+d[1]*h*.72,d[2]*w*q],l=.09+R()*.13,u=[d[0]*.55+(R()-.5)*.35,.75+R()*.4,d[2]*.55+(R()-.5)*.35],m=Math.hypot(...u),e=p.map((x,j)=>x+u[j]/m*l),g=.76+R()*.45,c=R()<pf?fiore:cols[R()*cols.length|0].map(x=>x*g),B=R()*3.14;for(const b of[B,B+1.57]){const X=Math.cos(b)*.016,Z=Math.sin(b)*.016;M.tri([p[0]-X,p[1],p[2]-Z],[p[0]+X,p[1],p[2]+Z],e,null,7,c,.55,.55,1)}}}
function paglie(M,x,y,z,rx,rz,n,R){for(let i=0;i<n;i++){const A=R()*6.28,q=Math.sqrt(R()),p=[x+Math.cos(A)*q*rx,y+R()*.03,z+Math.sin(A)*q*rz],B=R()*6.28,l=.05+R()*.06,g=.85+R()*.3;M.tri(p,[p[0]+Math.cos(B)*l,p[1]+R()*.02,p[2]+Math.sin(B)*l],[p[0]+Math.cos(B)*l,p[1]+.007,p[2]+Math.sin(B)*l+.006],null,7,[Math.min(255,222*g),188*g,116*g])}}
const riporta=(M,T,kr,ky)=>{for(let j=0;j<T.n;j++){const q=j*4;M.v(T.p[j*3]*kr,T.p[j*3+1]*ky,T.p[j*3+2]*kr,T.q[q]/127,T.q[q+1]/127,T.q[q+2]/127,T.q[q+3],[T.c[q],T.c[q+1],T.c[q+2]],T.c[q+3]/255)}};
// ---------- cane da pastore maremmano ----------
// il corpo e' un volume morbido unico (somma di ellissoidi e coni), poi si copre di ciuffi di pelo. Muso verso +x
const MOD_ARR={};
function posaArredi(M,net,L){
  for(const a of L){const k=[a.t,a.w,a.d,a.h,a.vest,a.st,a.t==='masso'?a.i:0,a.vuota?1:0].join();let m=MOD_ARR[k];if(!m){if(Object.keys(MOD_ARR).length>60)for(const q in MOD_ARR)delete MOD_ARR[q];const T=new Mesh(9000),n=[];FA[a.t](T,a,rngOf(17+a.t.length*31),n);m=MOD_ARR[k]={T,n}}
    const c=Math.cos(a.A),s=Math.sin(a.A),T=m.T;for(let j=0;j<T.n;j++){const q=j*4,x=T.p[j*3],z=T.p[j*3+2],u=T.q[q]/127,v=T.q[q+2]/127;M.v(a.X+x*c+z*s,T.p[j*3+1],a.Z-x*s+z*c,u*c+v*s,T.q[q+1]/127,-u*s+v*c,T.q[q+3],[T.c[q],T.c[q+1],T.c[q+2]],T.c[q+3]/255)}
    for(let j=0;j<m.n.length;j+=5){const x=m.n[j],z=m.n[j+2];net.push(a.X+x*c+z*s,m.n[j+1],a.Z-x*s+z*c,m.n[j+3],m.n[j+4])}}}
const costruisciSciolti=L=>{const M=new Mesh(20000),net=[];posaArredi(M,net,L);return{M,net}};
// animali del progetto: [quanti, specie, zona della specie, nome, plurale, massimo]. Zone: -1 fuori, 0 ovunque dentro, 1 prima parte, 2 seconda...
const SPECIE_P=[['cani','cane','zCane','Maremmano','Maremmani',2],['cagnolini','cagnolino','zCag','Cagnolino','Cagnolini',2],['galline','gallina','zGal','Gallina','Galline',8],['pavoni','pavone','zPav','Pavone','Pavoni',4],['tacchini','tacchino','zTac','Tacchino','Tacchini',4],['oche','oca','zOca','Oca','Oche',6],['faraone','faraona','zFar','Faraona','Faraone',6]];
const zonaB=(S,k,i)=>{const v=S.dove?.[k]?.[i];return Array.isArray(v)?-1:v??S[SPECIE_P.find(q=>q[0]===k)[2]]??-1};
function costruisciArredo(S,D){const M=new Mesh(90000),net=[],cani=[],bestie=[],X=S.L/2,Z=S.P/2;
  posaArredi(M,net,D.arredi);
  // animali: cercano un posto libero, con testa e coda sempre dentro la rete
  const B=D.dentro,b={x0:B.x0-X+.22,x1:B.x1-X-.22,z0:Z-B.z1+.22,z1:Z-B.z0-.22},gia=[],parte=n=>{const q=n>0&&D.zone.length>1?D.zone[Math.min(n,D.zone.length)-1]:null;return q?{...b,x0:q.x0-X+.16,x1:q.x1-X-.16}:b};const chi=(key,i)=>({key,i,zona:zonaB(S,key,i)});let zp;
  const sgombro=(x,z,r)=>{if(x<b.x0+r||x>b.x1-r||z<b.z0+r||z>b.z1-r)return false;for(const a of D.arredi){const q=a.pi&&a.h>1.5&&a.t!=='alloro'&&a.t!=='corbezzolo'?.35:1,dx=x-a.X,dz=z-a.Z,c=Math.cos(a.A),s=Math.sin(a.A),u=dx*c-dz*s,v=dx*s+dz*c;if(Math.abs(u)<a.w/2*q+r&&Math.abs(v)<a.d/2*q+r)return false}
    for(const w of D.interni){const u=(x-w.f.o[0])*w.f.U[0]+(z-w.f.o[2])*w.f.U[2],v=(x-w.f.o[0])*w.f.N[0]+(z-w.f.o[2])*w.f.N[2];if(Math.abs(v)<w.t/2+r+.05&&u>w.a-r&&u<w.b+r)return false}return true},libero=(x,z,r)=>sgombro(x,z,r)&&!gia.some(g=>Math.hypot(g[0]-x,g[1]-z)<g[2]+r+.12);const dentro=(z,r=.16)=>(x,y)=>x>z.x0+r&&x<z.x1-r&&y>z.z0+r&&y<z.z1-r&&sgombro(x,y,.10);
  const metti=(k,punti,fa,q)=>{for(let i=0;i<520;i++){const m=i<300?1:.62,x=lerp(q.x0,q.x1,hsh(i,k,1)),z=lerp(q.z0,q.z1,hsh(i,k,2)),y=hsh(i,k,3)*6.283,c=Math.cos(y),s=Math.sin(y),P=punti.map(([d,r])=>[x+d*c,z-d*s,r*m]);if(P.every(p=>p[0]>q.x0+p[2]*.6&&p[0]<q.x1-p[2]*.6&&libero(...p))){fa(x,z,y);gia.push(...P);return true}}return false};
  for(let i=0;i<S.cani;i++){const gi=S.posaCane==='giu',c=chi('cani',i),zc=parte(c.zona);if(c.zona<0)continue;metti(600+i*13+(gi?5:0),gi?[[.62,.16],[.2,.27],[-.25,.27],[-.62,.16]]:[[.6,.16],[.25,.24],[-.2,.24],[-.5,.14]],(x,z,y)=>{bestie.push({...c,k:'cane',x,z,yaw:y,fa:gi?'dorme':'',da:9,stretto:true,ok:dentro(zc,.3)});cani.push([x,z])},zc)}
  const usati=new Set;
  for(let i=0;i<S.pavoni;i++){const cc=chi('pavoni',i);if(cc.zona<0)continue;zp=parte(cc.zona);const ms=i<2,sc=ms?.96:.84,pa=D.arredi.find(a=>a.t==='posatoio'&&!usati.has(a)&&a.h+1.06<S.H&&a.X>zp.x0-.3&&a.X<zp.x1+.3),p=pa&&[pa,pa.w>2.4?.28:.1];if(pa)usati.add(pa);
    // sul posatoio sta di traverso alla pertica solo se la coda resta dentro
    if(p){const[a,q]=p,c=Math.cos(a.A),s=Math.sin(a.A),x=a.X+q*a.w*c-a.d/2*s,z=a.Z-q*a.w*s-a.d/2*c;let ok=null;for(const y of[a.A+.12,a.A+Math.PI-.12]){const f=[Math.cos(y),-Math.sin(y)],P=[[.42,.05],[-.75,.05],[ms?-1.32:-.5,.05]].map(([d])=>[x+f[0]*d*sc,z+f[1]*d*sc]);if(P.every(v=>v[0]>zp.x0-.06&&v[0]<zp.x1+.06&&v[1]>b.z0-.12&&v[1]<b.z1+.12)){ok=y;break}}if(ok!=null){bestie.push({...cc,k:ms?'pavone':'pavona',x,z,y:a.h+.10,yaw:ok,fa:'sta',fermo:true,sc,ok:()=>false});continue}}
    metti(40+i*7,ms?[[.32,.14],[0,.2],[-.62,.2],[-1.2,.16]]:[[.28,.12],[0,.18],[-.38,.12]],(x,z,y)=>bestie.push({...cc,k:ms?'pavone':'pavona',x,z,yaw:y,sc,ok:dentro(zp)}),zp)}
  for(const[key,k,r,v]of[['galline','gallina',.2,i=>[0,1,3,2,4][i%5]],['tacchini','tacchino',.26,i=>i%2],['oche','oca',.22,i=>i%3===2?1:0],['faraone','faraona',.18,()=>0],['cagnolini','cagnolino',.24,()=>0]])for(let i=0;i<(S[key]||0);i++){const c=chi(key,i),q=parte(c.zona);if(c.zona<0)continue;metti(200+key.length*61+i*11,[[0,r]],(x,z,y)=>bestie.push({...c,k,v:v(i),x,z,yaw:y,fa:i%3===1&&k!=='cagnolino'?'becca':'',da:.16,stretto:true,ok:dentro(q,Math.min(.2,r))}),q)}
  return{M,net,cani,posti:gia,bestie}}

// ---------- la campagna intorno, presa dalla mappa ----------
// Misure lette dalla foto aerea (scala 10 m). Origine = centro del recinto; +x = ovest, -x = casa, +z = piazzale (nord), -z = muro col leccio (sud)
// Ci sono: piazzale verde, noce, fico, seminato, leccio, i due cancelli, tratturo, lilla', rosmarino, casa, trulli, giardino e orto
// [x, z, altezza, tipo, larghezza?]  tipi: 0 fragno, 1 spoglio, 2 sempreverde, 3 misto, 4 leccio
const ALBERI=[[-16.4,-34.7,15.2,4,14.6],[55.6,-24.7,5.2,0],[49.4,-24.1,2.6,1],[43.6,-22.7,6.4,0],[40.2,-19.6,3.6,1],[22.7,1.2,2.9,4],[18.2,-2.2,1.1,2],
 ...[31.2,35.4,39.8,45.6].map(z=>[-9.6,z,1.5,1]),[15.5,53,5.4,3],[11.8,58.5,2.4,2],[6.8,57.5,4,3],[.6,55.5,6.4,2],[78,48,8.5,4],[68.5,-7,4.2,2],[64.5,-26,2.4,3],[62,-17,1.6,2],[63.5,-12,1.8,3],[26.5,24,1.8,2],[26,16,1.2,3],
 [-19.9,-14,1.3,3],[-19.7,-6.4,1.1,3],[-76,-27,12,0,15],[-64,-44,8,0],[-58,-20,3,3],[-19.6,-28.9,4.3,2],[-10.2,-29,4.3,2],[-27,53,3.8,2],[-60,30,9,4],[-62,44,8.5,2],[-64,18,8,4],[-28,70,6,4],[-34,69,6,2],[-31,81,5,2],[-19,76,6,4],[-15,80,5.4,2]];
function alberiTutti(){const R=rngOf(5),A=ALBERI.map(([x,z,h,t,w])=>[x,z,w||h*1.15,h*(R()<.5?-1:1),t]),add=(x,z,h,t)=>A.push([x,z,h*(t===1?1.05:1.15),h*(R()<.5?-1:1),t]);
  for(let z=-40;z>-94;z-=4.6){add(-30.5+R()*2,z+R()*2,4.4+R()*2,R()<.6?2:3);if(R()<.6)add(-19.5,z+R()*3,1.6+R()*1.4,2)}
  for(let i=0;i<13;i++){const k=i/12;add(-12+56*k+R()*3,82+27*k+R()*3,4.6+R()*3,[2,3,0][R()*3|0])}
  for(let i=0;i<190;i++){const a=i/190*6.283+R()*.02,d=112+R()*46,r=R();add(12+Math.cos(a)*d*1.05,Math.sin(a)*d,5.5+R()*4,r<.34?0:r<.46?1:r<.74?2:r<.86?5:3)}
  for(const[x,z,w,h,t]of[[-27.7,-1.2,2.6,2.7,1],[-27.6,-4.2,2.4,2.5,1],[-23.2,-9.4,3.8,3.6,1],[-25.6,-13.4,2.4,2.3,1],[-25.6,-17.6,2.2,2.2,1],[-58,4,7,8,2],[-57,-8,6,7,4],[23.4,-9.2,2.6,2.5,5],[33.4,-24.6,3.4,3.6,1],[12.6,-24.8,2,2.6,1],[55,-26,3.4,3.4,1],[80,8,6,5.4,0],[82,22,7,6,0],[84,40,6,5,3],[9,46.8,3,2.6,3],[33,46,2.6,2.4,1]])A.push([x,z,w,h*(R()<.5?-1:1),t]);
  return A}
// gli alberi disegnati come sagome: quelli dentro i muri hanno un nome e si possono tagliare come gli altri
const idP=(k,x,z)=>k+Math.round(x*10)+'_'+Math.round(z*10),FUORI=[];
function sagomeQui(A){FUORI.length=0;for(const a of A){const[x,z,w,h_,t]=a,h=Math.abs(h_);if(MAPPA.confine(x,z)<.25||x<-28.5){if(h>1.8&&MAPPA.confine(x,z)>-60)FUORI.push([x,z,w,h]);continue}
  const id=a[5]=idP('q',x,z);NATURA.set(id,{id,t:h>1.55?'albero':'cespuglio',nome:h>1.55?['Fragno','Albero spoglio','Albero','Alberello','Leccio','Ulivo'][t]:null,sg:t,x,z,h:h*.55,r:h>1.55?.5:.45,n:Math.max(1,Math.round(h*1.5)),H:h,R:w*.40,M:null,i0:0,i1:0})}return A}
// altezza del terreno: gradone di roccia in fondo al piazzale, salita verso il muro a ovest (stessa formula nella scena)
const liscio=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
// bordo del seminato verso il muro a sud: tra il muro e il campo resta la strada d'erba con gli alberi. Quanto e' larga, punto per punto
const BORDO=(()=>{const K=[[-14,13],[-12,10.5],[-10,8],[-8,6.3],[-6,5.3],[-3,4.85],[0,4.8],[3,4.75],[5,5.05],[7,5.35],[9,5.35],[11,5.75],[13,6.5],[15,7],[17,8.3],[19,9.1],[20.4,8.9],[21.6,7.6],[23,6.5],[25,6.6],[27.5,7.5],[29,7.5],[31,6.7],[34,6.2],[36,6.9],[38,8.6],[40,9.8],[41.6,9.3],[43,7.7],[45,6.4],[49,6],[55,5.7],[60,5.3],[66,5.2]];return Array.from({length:41},(_,i)=>{const x=-14+i*2;let j=0;while(j<K.length-2&&K[j+1][0]<x)j++;const[a,b]=[K[j],K[j+1]];return Math.round((lerp(a[1],b[1],clamp((x-a[0])/(b[0]-a[0]),0,1))+.10*Math.sin(i*2.3))*1000)/1000})})();
const bordoC=x=>{const t=clamp((x+14)/2,0,39.999),i=Math.floor(t),f=t-i,B=k=>BORDO[clamp(k,0,40)],a=B(i-1),b=B(i),c=B(i+1),d=B(i+2);return-26.65-(Math.max(-11.9,x)+11.9)*.02198+b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))};
const altSuolo=(x,z)=>{const w=lerp(.3,16,liscio(50,54,z)),a=liscio(28.95,29.35,z)*liscio(-10.9,-10.9+w,x),r=liscio(4,34,z);return 1.65*lerp(a,r,liscio(25,33,x))*(1-liscio(60,105,z))*(1-liscio(85,130,x))};
function macerie(M,A,B,larg,n,s,q0=.07,q1=.17){for(let i=0;i<n;i++){const u=hsh(i,s,1),e=(hsh(i,s,2)+hsh(i,s,3)-1)*larg,r=q0+(q1-q0)*hsh(i,s,4)**1.6,l=Math.hypot(B[0]-A[0],B[1]-A[1]),nx=-(B[1]-A[1])/l,nz=(B[0]-A[0])/l;M.sasso([A[0]+(B[0]-A[0])*u+nx*e,r*.4+Math.max(0,.34-Math.abs(e)*.7)*hsh(i,s,6),A[1]+(B[1]-A[1])*u+nz*e],r*1.35,r*.85,r,s*50+i,pick(PAL.nuovo,hsh(i,s,5),.93),1,.4)}}
// rumore morbido per roccia e pietre
const rum=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return lerp(lerp(hsh(i,j,s),hsh(i+1,j,s),f),lerp(hsh(i,j+1,s),hsh(i+1,j+1,s),f),g)};
const PALI_L=[62,54,50];
// parete di roccia viva: P(u) = piede, N(u) = verso fuori, piede e cima seguono il terreno
function roccia(M,A,B,N,seed,dietro=.75,k=1){const l=Math.hypot(B[0]-A[0],B[1]-A[1]),nu=Math.round(l/.17),nv=13,G=[];
  for(let i=0;i<=nu;i++){const u=i/nu*l,x=A[0]+(B[0]-A[0])*i/nu,z=A[1]+(B[1]-A[1])*i/nu,y0=altSuolo(x+N[0]*.5,z+N[1]*.5)-.12,y1=altSuolo(x-N[0]*dietro,z-N[1]*dietro)*k+.03+.16*(rum(u*.6,3,seed)-.4),g=[];
    for(let j=0;j<=nv+2;j++){if(j>nv){const e=(j-nv)/2;g.push([x-N[0]*dietro*e,Math.max(y1-.03*(j-nv),altSuolo(x-N[0]*dietro*e,z-N[1]*dietro*e)-.04),z-N[1]*dietro*e]);continue}
      const v=j/nv,y=lerp(y0,y1,v),st=Math.floor(y*3.1+rum(u*.35,1,seed+4)*1.6),d=.42*rum(u*.45,y*.8,seed)+.34*rum(u*1.3,y*1.9,seed+1)+.20*rum(u*3.4,y*4.4,seed+2)+.16*hsh(st,Math.floor(u*.8+.7*st),seed)+.30*(1-v)**3-.10*v**6-.10;g.push([x+N[0]*d,y+.03*(rum(u*4,y*4,seed+3)-.5),z+N[1]*d,clamp((d-.12)*1.55,0,1)])}G.push(g)}
  const no=(i,j)=>{const a=G[Math.max(0,i-1)][j],b=G[Math.min(nu,i+1)][j],c=G[i][Math.max(0,j-1)],d=G[i][Math.min(nv+2,j+1)],p=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],q=[d[0]-c[0],d[1]-c[1],d[2]-c[2]];let n=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];const m=Math.hypot(...n)||1;let s=(n[0]*N[0]+n[2]*N[1]+n[1]*.6)<0?-1:1;return n.map(v=>v/m*s)};
  const c=(i,j)=>{const u=i*.17,y=G[i][j][1],t=rum(u*.5,y*.9,seed+7),g=.80+.34*rum(u*3,y*4,seed+8),a=[228,212,184],b=[216,170,122],q=smooth3(t);return[lerp(a[0],b[0],q)*g,lerp(a[1],b[1],q)*g,lerp(a[2],b[2],q)*g]},smooth3=t=>liscio(.48,.72,t);
  const e=(i,j)=>{const p=G[i][j],n=no(i,j);M.v(p[0],p[1],p[2],n[0],n[1],n[2],10,c(i,j),j>nv?.95:(.34+.66*(p[3]??1))*(.62+.38*Math.min(1,j/4)))};
  for(let i=0;i<nu;i++)for(let j=0;j<nv+2;j++){e(i,j);e(i+1,j);e(i+1,j+1);e(i,j);e(i+1,j+1);e(i,j+1)}}
// tetto di trullo a chiancarelle: giri di lastre sottili che sporgono una sull'altra
function chiancole(M,x,z,r,b,h,{tondo=0,punta=true,n=26,col=[112,105,97],seme=1,tronco=0}={}){const seg=Math.round(20+r*7),R=t=>r*(tondo?Math.pow(Math.max(0,1-Math.pow(t,1.55)),.86)*(1-tondo*.12*t):Math.pow(1-t,.94)*(1+.07*Math.sin(t*3.1))),T=1-tronco;
  for(let i=0;i<n;i++){const t0=i/n*T,t1=(i+1)/n*T,ra=R(t0),rb=R(t1),y0=b+h*t0,y1=b+h*t1,dy=y1-y0;
    for(let k=0;k<seg;k++){const w=q=>(q+.5*(i&1)+(hsh(i,q%seg,seme+3)-.5)*.35)/seg*6.28318,a=w(k),c=w(k+1),j=hsh(i,k,seme),o=ra+.045+.05*j,yy=y0-.02*hsh(i,k,seme+1),g=.70+.44*hsh(i,k,seme+2),lk=hsh(i,k,seme+5)>.86?1.28:1,C=[col[0]*g*lk,col[1]*g*lk,col[2]*g*lk],ca=Math.cos(a),sa=Math.sin(a),cc=Math.cos(c),sc=Math.sin(c),m=(a+c)/2,nx=Math.cos(m),nz=Math.sin(m),s=dy/(o-rb+.25),l=Math.hypot(1,s);
      const p=(R,y,A,B)=>[x+A*R,y,z+B*R],f=(q,n,ao)=>q.forEach((v,i)=>M.v(...v,...n,1,C,ao[i]));const A=p(o,yy,ca,sa),B=p(o,yy,cc,sc),D=p(o-.012,yy+dy*.62,cc,sc),E=p(o-.012,yy+dy*.62,ca,sa),F=p(rb+.03,y1+.01,cc,sc),H=p(rb+.03,y1+.01,ca,sa);
      f([A,B,D,A,D,E],[nx,.12,nz],[.42,.42,1,.42,1,1]);const nn=[nx*.62,.78,nz*.62];f([E,D,F,E,F,H],nn,[1,1,.5,1,.5,.5])}}
  const rt=R(T),yt=b+h*T;if(punta){const q=[232,228,218];M.tubo([x,yt-.16,z],[x,yt+.42,z],Math.max(.24,rt+.13),q,11,20,.085);M.tubo([x,yt+.40,z],[x,yt+.60,z],.075,q,11,14,.17);M.tubo([x,yt+.60,z],[x,yt+.655,z],.17,q,11,14,.15)}else M.sfera([x,yt-.05,z],rt+.05,.22,rt+.05,col.map(v=>v*1.2),1,16,6)}
// corpo del trullo in pietra a giri, un po' svasato
function tamburo(M,x,z,r0,r1,h,seme,col=[150,142,130]){const n=Math.round(h/.23),seg=Math.round(r0*11);for(let i=0;i<n;i++){const y0=i/n*h,y1=(i+1)/n*h,r=lerp(r0,r1,i/n);for(let k=0;k<seg;k++){const w=q=>(q+(i&1)*.5+(hsh(i,q%seg,seme)-.5)*.4)/seg*6.28318,a=w(k),c=w(k+1),o=r+.05*hsh(i,k,seme+1),g=.72+.42*hsh(i,k,seme+2),C=col.map(v=>v*g),p=(R,y,A)=>[x+Math.cos(A)*R,y,z+Math.sin(A)*R],m=(a+c)/2,N=[Math.cos(m),.08,Math.sin(m)],f=(q,ao)=>q.forEach((v,i)=>M.v(...v,...N,1,C,ao[i]));f([p(o,y0+.008,a),p(o,y0+.008,c),p(o,y1-.008,c),p(o,y0+.008,a),p(o,y1-.008,c),p(o,y1-.008,a)],[.6,.6,1,.6,1,1])}}M.tubo([x,0,z],[x,h,z],r0-.05,[62,56,50],0,24,r1-.05,.5)}
const cavo=(M,A,B,g,r=.016,c=[54,54,56])=>{let a=A;for(let i=1;i<=12;i++){const t=i/12,b=[lerp(A[0],B[0],t),lerp(A[1],B[1],t)-g*4*t*(1-t),lerp(A[2],B[2],t)];M.tubo(a,b,r,c,0,4);a=b}};
const paloLuce=(M,x,z,h,r=.14,c=[176,174,168])=>{const y=altSuolo(x,z);M.tubo([x,y-.1,z],[x,y+h,z],r,c,4,10,r*.7);return[x,y+h-.15,z]};
const pensile=(M,x,y,z,l=1.2)=>{for(const d of[-l/2,l/2])M.tubo([x+d,y,z],[x+d,y+.16,z],.03,[92,74,60],0,6,.02)};
// cose della campagna che nel gioco si possono togliere: ognuna ha un nome e il suo pezzo di modello
const TOLTI=new Set,NATURA=new Map;const nat=(M,id,t,x,z,h,r,f,o)=>{const i0=M.n;f();NATURA.set(id,{id,t,x,z,h,r,...o,M,i0,i1:M.n})};
// il gruppo si costruisce una volta; chi manca si salta copiando
const NAT_C={};function naturale(g,k,f){let c=NAT_C[g];if(!c||c.k!==k)c=NAT_C[g]={k,M:f()};const M=c.M,V=[...NATURA.values()].filter(q=>q.M===M&&TOLTI.has(q.id)).sort((a,b)=>a.i0-b.i0);if(!V.length)return M;const T=new Mesh(M.n);let i=0;const co=(a,b)=>{if(b<=a)return;T.p.set(M.p.subarray(a*3,b*3),T.n*3);T.q.set(M.q.subarray(a*4,b*4),T.n*4);T.c.set(M.c.subarray(a*4,b*4),T.n*4);T.n+=b-a};for(const q of V){co(i,q.i0);i=q.i1}co(i,M.n);return T}
// mucchi di pietre: si tolgono a bracciate, un metro alla volta
function mucchi(M,A,B,larg,n,s,q0=.07,q1=.17){const l=Math.hypot(B[0]-A[0],B[1]-A[1]),nx=-(B[1]-A[1])/l,nz=(B[0]-A[0])/l,k=Math.max(1,Math.round(l/.9)),G=Array.from({length:k},()=>[]);for(let i=0;i<n;i++)G[Math.min(k-1,hsh(i,s,1)*k|0)].push(i);
  G.forEach((g,c)=>{const u=(c+.5)/k,cx=A[0]+(B[0]-A[0])*u,cz=A[1]+(B[1]-A[1])*u;if(g.length)nat(M,'p'+s+'.'+c,'pietre',cx,cz,.35,Math.max(.55,larg*.55),()=>{for(const i of g){const u=hsh(i,s,1),e=(hsh(i,s,2)+hsh(i,s,3)-1)*larg,r=q0+(q1-q0)*hsh(i,s,4)**1.6;const x=A[0]+(B[0]-A[0])*u+nx*e,z=A[1]+(B[1]-A[1])*u+nz*e;M.roccia([x,altSuolo(x,z)*(s===63?1:0)+r*.36+Math.max(0,.34-Math.abs(e)*.7)*hsh(i,s,6),z],r*1.35,r*.85,r,s*50+i,pick(PAL.nuovo,hsh(i,s,5),.93),1,.4)}},{n:Math.max(1,Math.round(g.length*.8))})})}
function costruisciCampagna(){const M=new Mesh(1300000),net=[];M.lo=true;
  // muro lungo a tratti: ogni tratto parte dalla quota del terreno
  const lungo=(A,B,h,t,o={})=>{const L=Math.hypot(B[0]-A[0],B[1]-A[1]),U=[(B[0]-A[0])/L,0,(B[1]-A[1])/L],y=u=>altSuolo(A[0]+U[0]*u,A[1]+U[2]*u),piano=o.piano||(Math.abs(y(0)-y(L))<.04&&Math.abs(y(L/2)-y(0))<.04),n=piano?1:Math.ceil(L/9),te=o.testa||[false,false],{piano:_,...k}=o;
    for(let i=0;i<n;i++){const a=L*i/n,b=L*(i+1)/n,ya=y(a),yb=y(b),y0=Math.min(ya,yb)-.05;M.svelto=true;muro(M,[A[0]+U[0]*a,y0,A[1]+U[2]*a],U,[-U[2],0,U[0]],b-a,h+ya-y0,t,{stile:'antico',interno:false,fine:false,jit:.55,corsi:5,...k,h1:h+yb-y0,testa:[i===0&&te[0],i===n-1&&te[1]],seed:(o.seed||1)+i*3});M.svelto=false}};
  // muri alti di confine: a sud grigio con l'edera, a ovest e a nord pietra chiara
  lungo([-11.9,-27],[42.7,-28.2],2.4,.7,{seed:900,testa:[true,false]});lungo([42.6,-28.2],[62.7,-30.8],2.4,.7,{seed:910,gr:1.7});
  lungo([62.7,-30.8],[77.7,53.5],2.1,.7,{seed:930,gr:1.8,stile:'chiaro'});lungo([77.7,53.5],[-11.6,49.45],2.2,.75,{seed:940,gr:1.6,stile:'chiaro',testa:[false,true]});lungo([-22,-27],[-17.8,-27],2.4,.7,{seed:960,testa:[false,true]});
  lungo([-18,49.7],[-27.4,49.4],3,.75,{seed:965,gr:1.3,stile:'chiaro',testa:[true,false]});
  // muretto del giardino: pietra chiara, cappello in cemento, pali di legno e rete
  const gia=(z0,z1,s)=>{const l=z0-z1;muro(M,[-18.6,0,z0],[0,0,-1],[1,0,0],l,.78,.42,{stile:'nuovo',seed:s,cap:false,testa:[true,true]});muro(M,[-18.6,0,z1],[0,0,1],[-1,0,0],l,.78,.36,{stile:'nuovo',seed:s+5,cap:false,testa:[false,false],interno:false,fine:false});
    M.cassa(-18.87,.77,z1,-18.33,.86,z0,[182,178,168],4,1,s);const n=Math.round(l/2.5);let p=null;for(let i=0;i<=n;i++){const z=lerp(z0-.12,z1+.12,i/n),x=-18.72+.03*(hsh(i,s,1)-.5),q=.05*(hsh(i,s,2)-.5);M.tubo([x,.5,z],[x+q,2.02+.1*hsh(i,s,3),z+q],.046,[124,94,72],3,8,.04);if(p)for(const y of[.92,1.45,1.95])M.tubo([p[0],y,p[1]],[x,y,z],.004,[46,92,64],0,3);p=[x,z]}
    const f={o:[-18.69,0,z0],U:[0,0,-1]};retta(net,f,.1,l-.1,.9,1.95)};
  gia(48.6,27.6,970);gia(24.6,16.6,978);
  for(const[z,d]of[[27.45,1],[24.75,-1]]){M.tubo([-18.6,-.1,z],[-18.62,2.05,z],.07,[126,94,70],3,9,.06);M.tubo([-18.66,1.6,z],[-18.7,.85,z+d*1.1],.022,[52,98,76],2,6)}
  // muretto vecchio con l'edera verso sud
  lungo([-18.6,-3],[-18.6,-20],.85,.5,{seed:980,gr:.95,interno:true,testa:[true,true]});
  // gradone di roccia in fondo al piazzale e sponda lungo il tratturo
  roccia(M,[-10.7,28.95],[31.5,28.95],[0,-1],21);roccia(M,[-10.72,48.8],[-10.72,28.8],[-1,0],37,.9);
  M.blocco((a,b,c)=>[13.4+a,1.84+b,30.1+c],3.1,.46,.55,.03,.012,77,[222,210,190],1,1,.7);
  // cancello a nord: due ante zincate di tubo
  {const z=49.35,c=[178,184,188],t=(a,b,r=.022)=>M.tubo(a,b,r,c,2,7);M.blocco((a,b,q)=>[-17.72+a,.52+b,z+q],.5,1.04,.5,.02,.01,4,[206,194,172],1,1,.7);M.blocco((a,b,q)=>[-17.72+a,1.09+b,z+q],.62,.1,.62,.02,.01,6,[196,188,172],4);t([-11.95,0,z],[-11.95,1.5,z],.035);
    for(const[a,b]of[[-17.4,-14.72],[-14.66,-12]]){for(const x of[a,b])t([x,.12,z],[x,1.42,z],.026);for(const y of[.14,.56,.98,1.4])t([a,y,z],[b,y,z],y>1.3||y<.2?.026:.016);t([(a+b)/2,.14,z],[(a+b)/2,1.4,z],.016)}}
  // casa, trulli, scala, tetto, giardino e corte: in cortile.js
  cortile(M,net,{lungo});
  // giardino: lampioni a palla, vasi, fioriera e forno
  for(const[z,x]of[[41,-19.2],[34.2,-19.25],[28.6,-20.6],[20.8,-20.4]]){M.tubo([x,0,z],[x,1.5,z],.035,[38,46,42],0,8,.028);M.sfera([x,1.66,z],.17,.17,.17,[246,246,242],0,14,10)}
  for(const[z,x,s]of[[29.6,-19.2,1],[28.9,-19.35,.8],[28.1,-19.2,1.1]])M.tubo([x,.55,z],[x,.55+.32*s,z],.13*s,[184,104,72],4,14,.19*s);M.cassa(-19.55,0,27.8,-18.95,.55,29.9,[176,168,152],4);
  M.blocco((a,b,c)=>[-18+a*(1+b*.5),.28+b,36.6+c*(1+b*.5)],.62,.56,.62,.02,.01,3,[206,196,174],1,1,.7);
  // pali e fili della luce
  const L=[112,97,82];M.tubo([-19.3,-.1,16.3],[-19.36,7.7,16.3],.15,L,3,10,.105);M.tubo([-22.15,-.1,17.05],[-19.45,6.3,16.35],.11,L,27,9,.08);M.blocco((a,b,c)=>[-20.05+a,4.45+b,16.42+c],1.7,.13,.10,.01,.01,3,[150,138,120],3);
  for(let i=0;i<34;i++){const y=1+5*hsh(i,2,1),a=hsh(i,2,2)*6.28,r=.12+.35*hsh(i,2,3);M.tubo([-19.34+Math.cos(a)*.12,y+.7,16.3+Math.sin(a)*.12],[-19.34+Math.cos(a)*r,y-.5*hsh(i,2,4),16.3+Math.sin(a)*r],.005,[122,96,84],3,3,.003)}
  const p0=[-19.36,7.5,16.3],p1=paloLuce(M,-18.3,47.6,8.6),p2=paloLuce(M,-21,-29.6,8.2),p3=[-28.4,6.5,41.5];for(const d of[-.14,.14]){cavo(M,[p0[0]+d,p0[1],p0[2]],[p1[0]+d,p1[1],p1[2]],.6);cavo(M,[p0[0]+d,p0[1],p0[2]],[p2[0]+d,p2[1],p2[2]],.9)}cavo(M,p1,p3,.25);
  {let q=null;for(const[x,z]of[[74,-46],[83,-8],[89,32],[95,72]]){const p=paloLuce(M,x,z,8);if(q)for(const d of[-.3,.3])cavo(M,[q[0]+d,q[1],q[2]],[p[0]+d,p[1],p[2]],.7,.014);q=p}q=null;for(const[x,z]of[[-60,-60],[-14,-58],[30,-57],[74,-46]]){const p=paloLuce(M,x,z,8);if(q)cavo(M,q,p,.7,.014);q=p}}
  // lontano: casa bianca, trulli e la palla bianca all'orizzonte
  const ed2=(x0,z0,x1,z1,h,w,t)=>{M.cassa(x0,0,z0,x1,h,z1,w,0);M.cassa(x0-.12,h,z0-.12,x1+.12,h+.22,z1+.12,t,8)};
  ed2(-3,-92,14,-84,4.6,[240,240,236],[246,246,243]);for(const x of[-.6,2.6,8.4,11.6])M.cassa(x-.5,1.2,-84.06,x+.5,2.6,-83.94,[86,104,98],0);M.cassa(4.8,0,-84.06,6,2.4,-83.94,[104,78,56],0);M.cassa(7,4.8,-89,8.2,6,-88,[236,234,228],0);
  for(const[x,z,r,h]of[[42,-98,3,5],[47,-101,3.4,6],[37.5,-100,2.4,3.8]]){M.tubo([x,0,z],[x,3,z],r*.9,[214,208,198],1,18);chiancole(M,x,z,r,3,h,{n:16,seme:x|0})}
  M.tubo([232,0,-88],[232,9,-88],1.1,[214,216,218],0,14,.9);M.sfera([232,11.6,-88],3.5,3.5,3.5,[250,250,250],0,22,16);
  return{M,net}}
// tutte le pietre che si possono spostare
function costruisciSassi(){const M=new Mesh(260000);mucchi(M,[-13.5,-19.6],[-13.5,-9.6],.8,210,61);mucchi(M,[25.6,11],[27,28],2.4,190,63,.08,.26);mucchi(M,[-9.5,28.1],[26,28.2],.7,90,62,.05,.13);mucchi(M,[-11.6,29.4],[-11.5,48.6],.75,170,67,.07,.24);
  const bianchi=[[-8.7,27.7,.5],[-6.9,28.0,.36],[-5.6,27.5,.42],[-3.7,27.9,.33],[-1.9,27.7,.46],[-.9,28.1,.3],[1.4,27.8,.35],[-10.3,27.2,.62],[-9.6,26.5,.45],[-11.4,27.4,.5]];
  const masso=(x,z,s,k,sx=1.1,sy=.8,sz=.9)=>{const nu=24,nv=14,P=(i,j)=>{const a=(i%nu)/nu*6.28318,b=j/nv*3.14159,p=[Math.cos(a)*Math.sin(b),Math.cos(b),Math.sin(a)*Math.sin(b)],[X,Y,Z]=p,f=rum(X*4+Z*3.1+20,Y*4.6+Z*2+9,k+5),bu=liscio(.66,.80,f),r=.62+.42*rum(X*1.6+Y*.9+7,Z*1.6-Y*1.1+5,k)+.24*rum(Z*3.2+4,X*2.9-Y*2.6+8,k+1)+.10*rum(X*8+3,Z*7+Y*7+11,k+2)-.20*bu;return[x+X*r*s*sx,s*.40*sy+Y*r*s*sy,z+Z*r*s*sz,1-.62*bu]},
      e=(i,j)=>{const p=P(i,j),a=P(i+nu-1,j),b=P(i+1,j),c=P(i,Math.max(0,j-1)),d=P(i,Math.min(nv,j+1)),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-c[0],d[1]-c[1],d[2]-c[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1,s=(n[0]*(p[0]-x)+n[1]*(p[1]-.1)+n[2]*(p[2]-z))<0?-1:1;const g=.90+.16*rum(i*.7,j*.7,k+9);M.v(p[0],p[1],p[2],n[0]/l*s,n[1]/l*s,n[2]/l*s,1,[222*g,216*g,204*g],p[3]*(.5+.5*clamp(p[1]/(s*.5),0,1)))};
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){e(i,j);e(i+1,j);e(i+1,j+1);e(i,j);e(i+1,j+1);e(i,j+1)}};
  const carso=(x,z,s,k)=>{if(s>.32){masso(x,z,s*.92,k,1+.3*hsh(k,1,4),.72+.3*hsh(k,1,5),.8+.3*hsh(k,1,6));return}const g=.86+.16*hsh(k,2,2);M.roccia([x,s*.42,z],s*1.02,s*(.75+.3*hsh(k,1,1)),s*.85,k,[214*g,208*g,196*g],1,.4,1);if(s>.24)for(let i=0;i<1;i++)M.roccia([x+(hsh(k,i,3)-.5)*s*1.3,s*(.3+.7*hsh(k,i,4)),z+(hsh(k,i,5)-.5)*s*1.3],s*.42,s*.4,s*.4,k*7+i,[206*g,200*g,188*g],1,.55)};
  [[20.6,27.4,.46],[22.3,27.8,.34],[18.4,28,.3]].forEach(([x,z,s],i)=>nat(M,'s'+i,'masso',x,z,s*.7,s*1.1,()=>M.roccia([x,s*.35,z],s*1.3,s*.7,s*.9,x*17|0,[196,174,146],1,.45,2),{n:Math.round(s*10)}));
  bianchi.forEach(([x,z,s],i)=>nat(M,'b'+i,'masso',x,z,s*.8,s*1.1,()=>masso(x,z,s*1.1,x*31|0,1.2,.85,.9),{n:Math.round(s*12)}));
  [[19,-.6,1.25,1.1,.8,.62],[20.3,.3,1.1,.85,.9,.58],[18.1,.4,1,1.2,.8,.42],[21.2,-1,1.2,.8,1,.46],[22.2,-.3,.8,1.5,.8,.40]].forEach(([x,z,a,b,c,s],i)=>nat(M,'m'+i,'masso',x,z,s*1.0,s*1.15,()=>masso(x,z,s,x*10|0,a,b,c),{n:Math.round(s*14)}));
  for(let i=0;i<37;i++){const z=31.5+i*.43;for(const[x,k,e]of[[-19.72+.12*(hsh(i,8,1)-.5),i+500,.17+.16*hsh(i,8,2)],[-23.42+.14*(hsh(i,9,1)-.5),i+600,.15+.16*hsh(i,9,2)]])nat(M,'k'+k,'masso',x,z,e*.8,e*1.1,()=>carso(x,z,e,k),{n:1})}
  for(const[x,z,e,k]of[[-21.3,43.1,.42,701],[-20.9,43.2,.34,702],[-20.1,30.3,.62,703],[-19.7,29.7,.4,704],[-23.3,30.6,.58,705],[-23.1,31.3,.4,706],[-22.9,29.9,.36,707]])nat(M,'k'+k,'masso',x,z,e*.8,e*1.1,()=>carso(x,z,e,k),{n:Math.round(e*12)});
  nat(M,'cat','catasta',14.6,25.6,1.0,1.1,()=>{
  // catasta di pietre piatte con il bancale
  for(let i=0,y=0;i<7;i++){const h=.14+.07*hsh(i,5,1);for(let k=0;k<3;k++){const w=.44+.1*hsh(i,k,2);M.blocco((a,b,c)=>[14.45+k*.52+a+(i&1)*.12,y+h/2+b,25.5+c+.08*(hsh(i,k,4)-.5)],w,h-.012,.86-.1*hsh(i,k,3),.025,.02,i*7+k,pick(PAL.nuovo,hsh(i,k,5),1.02),1,1,.55)}y+=h}
  for(let i=0;i<7;i++)M.blocco((a,b,c)=>[13.0+a*.96,.16+a*.12+b,25+i*.17+c],1.25,.022,.1,.003,.003,i,[142,122,100],3);for(const q of[-.5,0,.5])M.blocco((a,b,c)=>[13+q+a,.08+q*.12+b,25.5+c],.09,.1,1.1,.003,.003,3,[126,106,86],3);
  },{n:26});return M}
// verde che segue la stagione: finocchi selvatici, agave, edera, ciuffi sul gradone, piante del giardino
function costruisciVerde(){const M=new Mesh(560000),R=rngOf(733),sec=STAG==='estate',pr=STAG==='primavera',au=STAG==='autunno',nz=(a,k=1)=>a.map(v=>Math.min(255,v*k));
  // finocchio selvatico: steli sottili e piume verdi, d'estate secco con le ombrelle
  const verdi=sec?[[176,152,96],[150,136,82],[120,122,66]]:pr?[[84,116,48],[104,136,56],[70,100,44]]:[[62,92,44],[78,108,48],[52,78,38]];
  const ferula=(x,z,h)=>{const y=altSuolo(x,z),V=(p,d,l,w,c,a)=>{const B=R()*6.283,o=[Math.cos(B)*w,w*.5,Math.sin(B)*w];M.tri([p[0]-o[0],p[1],p[2]-o[2]],[p[0]+o[0],p[1]+o[1],p[2]+o[2]],[p[0]+d[0]*l,p[1]+d[1]*l,p[2]+d[2]*l],null,7,c,a*.8,a*.8,1)};
    // cuscino di piume: un cuore scuro e tantissimi fili sottili che si aprono e ricadono
    if(!sec)for(let i=0;i<Math.round(3+h*2.5);i++){const A=i*2.39996+R(),q=i?h*(.26+.22*R()):0,r=h*(.20+.10*R()),cx=x+Math.cos(A)*q,cz=z+Math.sin(A)*q,cy=y+r*(.62+.5*R())+(i?0:h*.12);
      for(let k=0;k<Math.round(150+h*80);k++){const B=R()*6.283,v=R()*1.35-.35,u=Math.sqrt(Math.max(0,1-v*v)),f=.12+.86*Math.sqrt(R()),n=[Math.cos(B)*u,v,Math.sin(B)*u],p=[cx+n[0]*r*f,cy+n[1]*r*.80*f,cz+n[2]*r*f],l=r*(.30+.42*R());V(p,[n[0]*.9+(R()-.5)*.7,n[1]*.8-.25+(R()-.5)*.5,n[2]*.9+(R()-.5)*.7],l,.0078,nz(verdi[R()*3|0],(.62+R()*.45)*(.62+.62*f)*(1+.22*v)),.42+.55*clamp((f-.3)*1.1+v*.3,0,1))}}
    for(let i=0;i<(sec?Math.round(9+h*9):5);i++){const A=i*2.39996+R()*.7,l=h*(.60+R()*.50),q=sec?.3+R()*.5:.55+R()*.75,b=[x+Math.cos(A)*.08*R(),y,z+Math.sin(A)*.08*R()],m=[x+Math.cos(A)*l*q*.42,y+l*.55,z+Math.sin(A)*l*q*.42],e=[x+Math.cos(A)*l*q,y+l*(sec?1-.35*q:.86-.42*q),z+Math.sin(A)*l*q],c=verdi[R()*3|0];M.tubo(b,m,.007,nz(c,.8),7,3,.005);M.tubo(m,e,.005,c,7,3,.002);
      for(let k=0;k<(sec?14:26);k++){const t=.12+.88*Math.sqrt(R()),p=t<.5?b.map((v,j)=>lerp(v,m[j],t*2)):m.map((v,j)=>lerp(v,e[j],t*2-1)),B=A+(R()-.5)*2.8,s=(.08+.13*R())*(.6+.5*h),u=-.25+R()*.95;V(p,[Math.cos(B),u,Math.sin(B)],s,.0065,nz(verdi[R()*3|0],(.62+R()*.5)*(.72+.42*t)),.45+.55*t)}
      if(sec)for(let k=0;k<16;k++){const B=k/16*6.283,s=.05+.03*R();V(e,[Math.cos(B)*s,.05,Math.sin(B)*s],1,.006,nz([196,172,110],.8+R()*.4),1)}}};
  const kh=sec?1.25:au?.62:pr?1.1:.8;for(const[x,z]of[[5.2,27.2,1.1],[17.2,25.6,1],[17.9,27.3,1.2],[12.2,26.9,.8],[-4.6,26.6,.9],[-9.9,25.2,1.2],[10.4,19.6,.8],[2.3,21.5,.6],[18.5,18.2,.8],[22.6,21,.9],[21.4,13.6,.7],[-6.8,18.8,.7],[14.6,14.4,.55],[7.6,30.4,1],[19.8,30.6,1.1],[23.6,31.2,.9],[28.6,24,1],[33,17,.9],[37,9,.8],[30.6,6.4,.9],[25.4,8.6,.8],[41,20,.9],[-15.6,21,.5],[36.4,-6,.8],[-7.6,-25.5,1.1],[-6.1,-25.9,1],[-4.5,-25.3,1.2],[-3.1,-25.9,.9],[-1.4,-25.4,1.1],[.6,-26,.9],[2.7,-25.2,1],[-6.9,-23.3,1.1],[-5.3,-24,.9],[-4.5,-22.7,1.2],[-3.4,-23.5,1],[-2.1,-22.8,.9],[-9.5,-22.6,1.1],[-8.4,-21.4,1.2],[-7.3,-22.1,.9],[.2,-24.1,.8],[3.5,-23.4,.8],[8.8,-24.6,1.1],[9.7,-23.7,1.2],[10.6,-24.4,1],[11.6,-23.3,.8],[13.2,-25.3,.8],[15.8,-24,.8],[21.8,-24.8,.7]].entries())nat(M,'f'+x,'finocchio',z[0],z[1],z[2]*kh*.7,.6,()=>ferula(z[0],z[1],z[2]*kh));
  // ciuffi d'erba che scendono dal gradone
  const er=sec?[[186,164,108],[164,146,92]]:pr?[[104,134,52],[82,114,42]]:[[86,110,46],[70,94,40]];for(let i=0;i<900;i++){const u=hsh(i,1,51),la=i%3===0,x=la?-10.75:lerp(-10.4,31,u),z=la?lerp(29.3,48.6,u):28.88;if(rum(u*(la?20:42)*.8,2,9)<.42)continue;const y=altSuolo(la?-10:x,la?z:29.6)-.02,n=la?[-1,0]:[0,-1];for(let k=0;k<4;k++){const a=(R()-.5)*1.6,l=.12+R()*.22,s=(R()-.5)*.3,p=[x+(la?0:s)-n[0]*.1*R(),y,z+(la?s:0)-n[1]*.1*R()],q=[p[0]+(n[0]+(la?0:a*.5))*l*.6,y+l*(.7-R()*.9),p[2]+(n[1]+(la?a*.5:0))*l*.6],w=la?[0,0,.008]:[.008,0,0];M.tri(p.map((v,j)=>v-w[j]),p.map((v,j)=>v+w[j]),q,null,7,nz(er[k&1],.8+R()*.4),.7,.7,1)}}
  // agave all'angolo
  const agave=(x,z,s)=>{const y=altSuolo(x,z);for(let i=0;i<30;i++){const A=i*2.39996,t=i/30,el=lerp(.25,1.35,t),l=s*(1.25-.35*t),c=nz([132,158,148],.82+R()*.3),d=[Math.cos(A),Math.sin(A)],P=k=>{const u=k/5,r=l*u,h=Math.sin(el)*r-.16*l*u*u*(1-t);return[x+d[0]*Math.cos(el)*r,y+.05+h,z+d[1]*Math.cos(el)*r]},W=k=>s*.105*Math.sin(Math.PI*Math.min(1,.18+.82*k/5))**.8*(k===5?0:1);for(let k=0;k<5;k++){const a=P(k),b=P(k+1),wa=W(k),wb=W(k+1),o=[-d[1],d[0]],f=.035*s;for(const q of[-1,1])M.quad([a[0],a[1]-f,a[2]],[a[0]+o[0]*wa*q,a[1],a[2]+o[1]*wa*q],[b[0]+o[0]*wb*q,b[1],b[2]+o[1]*wb*q],[b[0],b[1]-f*(k<4?1:0),b[2]],[x,y+9,z],0,q>0?c:nz(c,.9),.55+.09*k,.55+.09*k,.64+.09*k,.64+.09*k)}}};[[25.6,28.3,1.15],[24.4,27.6,.6]].forEach(([x,z,q],i)=>nat(M,'a'+i,'agave',x,z,q*.6,q*.9,()=>agave(x,z,q)));agave(-17.95,36.6,.5);
  // edera: grappoli di foglie sui muri vecchi
  const ed=(A,U,N,w,y0,h,s,de=1,cl)=>{for(let i=0;i<w*h*430*de;i++){const u=(hsh(i,s,1)-.5)*w*(1-.45*hsh(i,s,7)),py=y0+hsh(i,s,2)*h,k=.6+.6*hsh(i,s,3),q=.035+.035*hsh(i,s,4),e=.03+.13*hsh(i,s,5),r=hsh(i,s,6)*6.28,p=[A[0]+U[0]*u+N[0]*e,py,A[1]+U[1]*u+N[1]*e],f=(a,g)=>[p[0]+U[0]*Math.cos(a)*q+N[0]*g,py+Math.sin(a)*q,p[2]+U[1]*Math.cos(a)*q+N[1]*g];const g_=cl?cl[hsh(i,s,8)*cl.length|0]:[62,84,46];M.quad(p,f(r,.04),f(r+.75,.07),f(r+1.5,.04),null,7,[g_[0]*k,g_[1]*k,g_[2]*k],.7,1,1,1)}};
  const sud=(x,y0,w,h,s)=>ed([x,-26.63-(x+11.9)*.022],[1,0],[0,1],w,y0,h,s);sud(13,.5,1.1,2,1);sud(-7,0,1.6,1.3,2);sud(1.5,.2,1.2,1.5,3);sud(24,0,2.4,1.2,4);sud(18,0,1.8,.9,5);sud(6,.1,.9,1,6);sud(33,.8,2.2,1.9,7);
  for(const[z,w,h]of[[-4.6,2.2,1.05],[-9.6,1.8,.9],[-15,2.4,1.1]])ed([-18.34,z],[0,1],[1,0],w,0,h,80+z*3|0);
  // alloro alto davanti alla casa, cespuglio al palo, cespuglio grigio e albero tondo in fondo all'orto
  const scu=[[44,62,38],[56,76,44],[36,52,32],[70,90,54]],tondo=(x,z,h,L,cols,cu,l=.10,de=1)=>{const T=new Mesh(60000);M.tubo([x,0,z],[x+.03,h*.45,z],.05*h*.45,[92,82,70],27,10,.03*h*.4);for(const[a,b,c,rx,ry]of L)chioma(M,[x+a,b,z+c],rx,ry,rx,Math.round((200+950*rx*ry)*de),l*1.6,cols,R,{cuore:cu,alza:.05})};
  const T_=(id,n,x,z,h,...a)=>nat(M,id,n,x,z,h*.55,Math.max(.5,h*.3),()=>tondo(x,z,h,...a),{n:Math.max(1,Math.round(h*1.5))});T_('t0','albero',-23.4,23.55,4.9,[[0,3.9,0,.85,.95],[.25,3,.3,1,.95],[-.25,3,-.3,1,.95],[.1,2.1,-.35,1,.8],[-.1,2,.4,1,.8],[0,4.55,.05,.5,.55]],scu,[44,58,36]);T_('t1','cespuglio',-19.45,18.5,1.2,[[0,.62,0,.62,.55],[.2,.5,.4,.45,.42]],[[98,122,62],[122,140,66],[80,104,52]],[80,98,54],.07);
  T_('t2','albero',-21.4,46.2,2.7,[[0,1.75,0,.95,.72],[.4,1.5,.35,.75,.6],[-.45,1.5,-.2,.75,.6],[0,2.25,0,.6,.45]],[[62,88,48],[78,106,56],[50,72,40]],[56,78,44],.085);T_('t3','cespuglio',-19.35,45.3,1.6,[[0,.95,0,.55,.7],[.1,.6,.35,.45,.5]],[[146,156,138],[126,140,120],[164,172,152]],[112,124,104],.07);
  // alberi da frutto dell'orto e ciuffi lungo il muretto
  verdeCortile(M,R,nz,ed,T_,{sec,pr,au});
  {const L=[['mandorlo',2.7,3.1,-23.5,42.2],['melograno',1.6,2.7,-23.5,38.5],['melograno',3.0,3.5,-23.4,33.4],['mandorlo',3.0,3.6,-23.35,28.75],['fico',4.2,3.1,-24.15,20.15],['yucca',1.7,1.9,-25.5,-9.9],['yucca',1.4,1.5,-25.6,-11.6],['agave',1.5,1.0,-25.4,-12.8],['yucca',2.2,3.1,-46.4,23.9]].map(([t,w,h,X,Z],i)=>{const vest=vesti(t);return{t,w,h,X,Z,i:i+70,vest,st:T_STAG(t),spoglio:vest==='nudo',fiore:vest==='fiore',og:false,tut:false}});for(const a of L)nat(M,'g'+a.i,a.h>1.2&&a.t!=='yucca'?'albero':'cespuglio',a.X,a.Z,a.h*.55,Math.max(.4,a.w*.2),()=>{const T=costruisciAlberi([a]);for(let j=0;j<T.n;j++){const k=j*4;M.v(T.p[j*3],T.p[j*3+1],T.p[j*3+2],T.q[k]/127,T.q[k+1]/127,T.q[k+2]/127,T.q[k+3],[T.c[k],T.c[k+1],T.c[k+2]],T.c[k+3]/255)}},{n:Math.max(1,Math.round(a.h*1.5)),nome:ALBERI_T[a.t]?.n,H:a.h,R:a.w*.45})}
  for(let i=0;i<10;i++){const z=31.8+i*1.35+R()*.4,x=-19.16;for(let k=0;k<46;k++){const A=R()*6.283,l=.2+R()*.24,q=.4+R()*.6,b=[x+(R()-.5)*.14,0,z+(R()-.5)*.24],e=[b[0]+Math.cos(A)*l*q,l*(1-q*.35),b[2]+Math.sin(A)*l*q],w=[-Math.sin(A)*.012,0,Math.cos(A)*.012],c=nz(sec?[146,150,82]:[86,132,52],.75+R()*.5),h=b.map((v,j)=>lerp(v,e[j],.55)+(j===1?.05:0));M.quad(b,b.map((v,j)=>v+w[j]),h.map((v,j)=>v+w[j]),h,null,7,c,.45,.45,1,1);M.tri(h,h.map((v,j)=>v+w[j]),e,null,7,c)}}
  for(const[z,w,h]of[[42.6,2.2,.6],[36.6,1.6,.5],[31.6,1.6,.5]])ed([-24.17,z],[0,1],[1,0],w,.05,h,140+z|0);
  // piante nei vasi e un cespo di erba alta davanti ai trulli
  for(const[z,x,y,s]of[[29.6,-19.2,.86,1],[28.9,-19.35,.8,.8],[28.1,-19.2,.9,1.1]])for(let i=0;i<70;i++){const A=R()*6.283,l=s*(.16+R()*.26),e=[x+Math.cos(A)*l*.6,y+l,z+Math.sin(A)*l*.6],w=.02;M.quad([x,y,z],[lerp(x,e[0],.6)-Math.sin(A)*w,lerp(y,e[1],.6),lerp(z,e[2],.6)+Math.cos(A)*w],e,[lerp(x,e[0],.6)+Math.sin(A)*w,lerp(y,e[1],.6),lerp(z,e[2],.6)-Math.cos(A)*w],null,7,nz([84,112,56],.8+R()*.5),.6,1,1,1)}
  for(const[x,z,h]of[[-19.3,-9.6,.9]])nat(M,'e'+(x*-10|0),'cespuglio',x,z,h*.6,.6,()=>{for(let i=0;i<150;i++){const A=R()*6.283,l=h*(.6+R()*.5),q=.2+R()*.5,p=[x+Math.cos(A)*.1,0,z+Math.sin(A)*.1],m=[x+Math.cos(A)*l*q*.4,l*.7,z+Math.sin(A)*l*q*.4],e=[x+Math.cos(A)*l*q,l*(1-q*.4),z+Math.sin(A)*l*q],w=[-Math.sin(A)*.009,0,Math.cos(A)*.009],c=nz(sec?[190,170,118]:[142,152,92],.75+R()*.5);M.quad(p,p.map((v,j)=>v+w[j]),m.map((v,j)=>v+w[j]),m,null,7,c,.5,.5,1,1);M.tri(m,m.map((v,j)=>v+w[j]),e,null,7,c)}},{n:1});
  return M}
// noce grande, noci lungo il muro e fico: seguono la stagione
function costruisciNoci(){const M=new Mesh(120000),nudo=STAG==='inverno',chiaro=[172,162,148];
  const g=(x,z,h,s,...a)=>nat(M,'n'+s,t_(a),x,z,1.4,.75,()=>g_(x,z,h,s,...a),{n:Math.round(h*9),alb:a[2]}),t_=a=>a[2],g_=(x,z,h,s,c,o,t,k)=>{const y0=altSuolo(x,z),T=new Mesh(60000),pal=tinteF(t),fg=nudo?null:(M,p,q,R)=>{for(let i=0;i<(STAG==='autunno'?10:16);i++){const A=R()*6.283,u=[Math.cos(A),-.5+R()*.7,Math.sin(A)],l=k*(.7+R()*.6),b=p.map(v=>v+(R()-.5)*k*3),e=b.map((v,j)=>v+u[j]*l),m=b.map((v,j)=>v+u[j]*l*.45),w=[-u[2]*l*.4,.02,u[0]*l*.4],f=.78+R()*.42,q=pal[R()*pal.length|0].map(v=>Math.min(255,v*f));M.quad(b,m.map((v,j)=>v+w[j]),e,m.map((v,j)=>v-w[j]),null,7,q,.8,1,1,1)}};
    ramo(T,[0,0,0],[.05,1,.05],h,o.r,o.n,rngOf(s),c,{...o,foglia:fg});if(!nudo)gonfia(T);for(let i=0;i<T.n;i++){const j=i*4;M.v(T.p[i*3]+x,T.p[i*3+1]+y0,T.p[i*3+2]+z,T.q[j]/127,T.q[j+1]/127,T.q[j+2]/127,T.q[j+3],[T.c[j],T.c[j+1],T.c[j+2]],T.c[j+3]/255)}};const fo=(x,z,h,s,t)=>{if((STAG==='autunno'||nudo)&&altSuolo(x,z)<.05)nat(M,'l'+s,'foglie',x,z,.05,h*2.2,()=>foglieTerra(M,x,z,h*2.6,nudo?260:900,t,s))};
  g(28.4,.9,1.75,53,chiaro,{r:.2,n:6,storto:.26,su:.05,apri:.8,primi:4},'noce',.14);g(28.4,-21.6,1.3,71,chiaro,{r:.12,n:5,storto:.28,su:.05,apri:.75,primi:3},'noce',.15);g(6.4,-22.6,1.35,67,chiaro,{r:.13,n:5,storto:.3,su:.05,apri:.78,primi:3},'noce',.15);g(15.3,39,1.2,44,[150,142,130],{r:.17,n:5,storto:.36,su:.03,apri:1,primi:4},'fico',.19);// la fila lungo la strada d'erba: alberello giovane con le foglie secche, uno sottile, il tronco vecchio capitozzato e l'ultimo, dove il campo gira
  g(5.5,-23.2,.95,101,[104,88,76],{r:.045,n:3,storto:.22,su:.10,apri:.5,primi:3},'fragno',.10);g(14.6,-22.4,1.15,103,[150,138,122],{r:.07,n:4,storto:.3,su:.05,apri:.7,primi:3},'noce',.13);g(18.7,-22.5,1.15,105,[112,98,84],{r:.26,n:4,storto:.45,su:.04,apri:1,primi:5},'fragno',.12);g(19.4,-19.7,1.0,107,[158,142,122],{r:.15,n:4,storto:.45,su:.02,apri:1.05,primi:5},'noce',.13);
  if(nudo||STAG==='autunno')for(const[x,z,y0,y1,q,n]of[[5.5,-23.2,.85,2.1,.42,170],[18.7,-22.5,1.5,2.9,1.0,150]]){const R=rngOf(x*10|0);for(let i=0;i<n;i++){const A=R()*6.283,r=q*Math.sqrt(R()),p=[x+Math.cos(A)*r,lerp(y0,y1,R()),z+Math.sin(A)*r],B=R()*6.283,s=.035+.035*R(),f=.7+.5*R();M.quad(p,[p[0]+Math.cos(B)*s,p[1]-s*.4,p[2]+Math.sin(B)*s],[p[0]+Math.cos(B+.5)*s*1.3,p[1]-s*1.5,p[2]+Math.sin(B+.5)*s*1.3],[p[0]+Math.cos(B+1)*s*.6,p[1]-s*1.1,p[2]+Math.sin(B+1)*s*.6],null,7,[152*f,88*f,54*f],.8,1,1,1)}}
  fo(28.4,.9,1.75,53,'noce');fo(28.4,-21.6,1.3,71,'noce');fo(6.4,-22.6,1.35,67,'noce');return M}
// Alberi lontani: modelli veri dentro una scatola 1 x 1, poi fotografati di lato. 0 fragno, 1 noce, 2 sempreverde, 3 macchia, 4 leccio grande, 5 ulivo
function modelloSagoma(i,stag){const M=new Mesh(120000),R=rngOf(400+i),nudo=stag==='inverno',C=[0,.58,0];
  const foglie=(lobi,n,s,cols,cen=C)=>{const tot=lobi.reduce((a,l)=>a+l[3]*l[4],0);for(const l of lobi){const k=Math.round(n*l[3]*l[4]/tot);for(let j=0;j<k;j++){const A=R()*6.283,b=R()*2-1,r=Math.sqrt(1-b*b),d=[Math.cos(A)*r,b,Math.sin(A)*r],f=.62+.42*Math.sqrt(R()),p=[l[0]+d[0]*l[3]*f,l[1]+d[1]*l[4]*f,l[2]+d[2]*l[5]*f];let ao=.35+.65*clamp((f-.6)*2.6,0,1);ao*=.62+.38*clamp(d[1]*.7+.6,0,1);
      for(const o of lobi)if(o!==l){const e=Math.hypot((p[0]-o[0])/o[3],(p[1]-o[1])/o[4],(p[2]-o[2])/o[5]);if(e<.9)ao*=.5+.55*e}
      let a=[d[0]*.85+(p[0]-cen[0])*.9+(R()-.5)*.8,d[1]*.85+(p[1]-cen[1])*.9+(R()-.5)*.8,d[2]*.85+(p[2]-cen[2])*.9+(R()-.5)*.8],m=Math.hypot(...a)||1;a=a.map(v=>v/m);const B=R()*6.283,q=s*(.6+R()*.8),u=[Math.cos(B)*q,Math.sin(B)*q],w=[-Math.sin(B)*q*.5,Math.cos(B)*q*.5],g=.74+R()*.5,c=cols[R()*cols.length|0].map(v=>Math.min(255,v*g));
      for(const[x,y]of[[-1,0],[0,1],[1,0],[-1,0],[1,0],[0,-1]])M.v(clamp(p[0]+u[0]*x+w[0]*y,-.495,.495),clamp(p[1]+u[1]*x+w[1]*y,0,.995),p[2],a[0],a[1],a[2],7,c,ao)}}};
  // ogni palla di chioma si rompe in tanti ciuffi piu' piccoli, con buchi di cielo in mezzo
  const ciuffi=(L,n,k)=>L.flatMap(l=>[...Array(n)].map(()=>{const A=R()*6.283,b=R()*1.75-.75,r=Math.sqrt(Math.max(0,1-b*b)),q=k*(.75+R()*.55);return[l[0]+Math.cos(A)*r*l[3]*.78,l[1]+b*l[4]*.78,l[2]+Math.sin(A)*r*l[5]*.78,l[3]*q,l[4]*q*.9,l[5]*q]})).concat(L.map(l=>[l[0],l[1],l[2],l[3]*.7,l[4]*.7,l[5]*.7]));
  const scheletro=(seme,n,col,o,fg)=>{const T=new Mesh(60000);ramo(T,[0,0,0],[.03,1,.02],1,o.r,n,rngOf(seme),col,{...o,foglia:fg});let top=0,r=0;for(let k=0;k<T.n;k++){top=Math.max(top,T.p[k*3+1]);r=Math.max(r,Math.abs(T.p[k*3]))}if(fg)gonfia(T,.72);const a=.485/r,b=.985/top;for(let k=0;k<T.n;k++){const q=k*4;M.v(T.p[k*3]*a,T.p[k*3+1]*b,clamp(T.p[k*3+2]*a,-.6,.6),T.q[q]/127,T.q[q+1]/127,T.q[q+2]/127,3,[T.c[q],T.c[q+1],T.c[q+2]],T.c[q+3]/255)}};
  const fr=(cols,n,l)=>(M,p,q,R)=>{for(let k=0;k<n;k++){const A=R()*6.283,s=l*(.6+R()*.8),b=p.map(v=>v+(R()-.5)*l*4.2),u=[Math.cos(A)*s,(R()-.4)*s,Math.sin(A)*s],w=[-u[2]*.5,s*.25,u[0]*.5],g=.74+R()*.5,c=cols[R()*cols.length|0].map(v=>Math.min(255,v*g));M.quad(b.map((v,j)=>v-u[j]),b.map((v,j)=>v+w[j]),b.map((v,j)=>v+u[j]),b.map((v,j)=>v-w[j]),null,7,c,.8,1,1,1)}};
  const P=t=>(FOGLIE[t]?.[stag])||TINTE_F[stag]||TINTE_F.autunno,sv=[[62,82,46],[78,98,54],[48,66,40],[94,110,66]];
  if(i===0)scheletro(33,6,[112,102,92],{r:.085,storto:.26,su:.06,apri:.72,primi:4},nudo?fr([[150,104,64],[132,90,56]],1,.05):fr(P('quercia'),stag==='autunno'?10:15,.085));
  else if(i===1)scheletro(53,6,[164,156,146],{r:.08,storto:.24,su:.05,apri:.8,primi:4},nudo?null:fr(P('noce'),stag==='autunno'?6:11,.09));
  else if(i===3){scheletro(72,5,[126,114,102],{r:.06,storto:.3,su:.08,apri:.8,primi:5},nudo?null:fr(P('mandorlo'),12,.10));foglie([[-.2,.2,.1,.27,.2,.25],[.22,.17,.1,.26,.17,.25],[.02,.28,-.05,.3,.24,.25]],9000,.016,sv)}
  else if(i===2){M.tubo([0,0,0],[.02,.4,0],.035,[96,86,76],3,8,.02);foglie(ciuffi([[0,.72,0,.29,.22,.3],[-.24,.5,.08,.22,.2,.25],[.25,.54,.04,.21,.19,.25],[.04,.42,.2,.26,.18,.2],[-.06,.28,.02,.3,.18,.3],[.2,.27,.08,.22,.16,.22]],8,.42),26000,.0125,sv)}
  else if(i===4){M.tubo([0,0,0],[.01,.3,0],.03,[88,80,72],3,10,.024);for(const x of[-.26,-.1,.12,.27])M.tubo([.01,.22,0],[x,.5,.05],.016,[88,80,72],3,7,.007);foglie(ciuffi([[0,.74,0,.24,.23,.3],[-.2,.68,.05,.2,.21,.28],[.21,.69,.02,.2,.21,.28],[-.34,.52,.05,.145,.19,.24],[.35,.53,.04,.14,.19,.24],[-.12,.5,.24,.2,.19,.2],[.14,.49,.25,.2,.19,.2],[-.39,.38,.1,.1,.13,.2],[.40,.4,.1,.09,.13,.2],[-.24,.36,.2,.15,.13,.2],[.26,.37,.2,.15,.13,.2],[.0,.38,.3,.15,.12,.16]].map(l=>[l[0]*.96,l[1]*.96,l[2],l[3]*.92,l[4]*.9,l[5]]),11,.40),60000,.0075,[[58,74,44],[72,90,50],[44,58,36],[88,102,60]])}
  else{let p=[0,0,0];for(let k=0;k<4;k++){const q=[p[0]+(R()-.5)*.07,.1*(k+1),0];M.tubo(p,q,.05-.006*k,[132,122,108],3,9,.045-.006*k);p=q}for(const x of[-.25,-.08,.12,.27])M.tubo(p,[x,.68,.03],.018,[132,122,108],3,6,.006);foglie(ciuffi([[0,.78,0,.25,.17,.26],[-.25,.66,.04,.2,.17,.24],[.26,.67,.04,.19,.16,.24],[-.12,.52,.16,.22,.15,.2],[.15,.5,.16,.22,.14,.2]],7,.44),24000,.0115,[[132,144,112],[108,122,90],[152,162,134],[92,106,80]])}
  return M}
// Com'è oggi: pali davanti, scavo con i fili arancioni dove il muro manca, recinto in blocchetti
function costruisciOggi(S,D){const M=new Mesh(30000),r=S.tubo/2000,H=S.H,f=D.lati.front,fosse=[];
  const w=(s,u,y,e=0)=>[s.o[0]+s.U[0]*u+s.N[0]*e,y,s.o[2]+s.U[2]*u+s.N[2]*e];
  for(const u of f.pali){M.tubo(w(f,u,-.05),w(f,u,H),r,ZN,2,12);M.sfera(w(f,u,H),r*1.45,r*1.45,r*1.45,[202,206,209],2,12,8)}M.tubo(w(f,0,H),w(f,f.len,H),r,ZN,2,12);
  for(const l of LATI){const s=D.lati[l];let a=null;const n=s.camp.length;for(let i=0;i<=n;i++){const v=i<n&&s.camp[i]===1;if(v&&a==null)a=s.pali[i];if(!v&&a!=null){let b=s.pali[i];if(D.casa?.lato===l){if(D.casa.s0<a+.6)a=Math.max(a,D.casa.s1);else b=Math.min(b,D.casa.s0)}if(b-a>.4)fosse.push([s,a,b]);a=null}}}
  const L=S.mt/2+.14;for(const[s,a,b]of fosse){const k=Math.ceil((b-a)/.4),ny=5,P=(i,j)=>{const u=a+(b-a)*i/k,t=j/ny*2-1,q=hsh(i,j,a*10|0);return w(s,u+(q-.5)*.08,.012+.05*Math.abs(t)**3+.02*q,t*(L+.05*hsh(j,i,3)))};
    for(let i=0;i<k;i++)for(let j=0;j<ny;j++)M.quad(P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1),w(s,(a+b)/2,-9),MAT.terra,[92,62,42],.75,.75,.75,.75);
    for(let i=0;i<(b-a)*9;i++){const u=lerp(a,b,hsh(i,s.len*7|0,1)),q=hsh(i,s.len*7|0,2)<.75?1:-1,z=.05+.09*hsh(i,4,3);M.sasso(w(s,u,z*.2,q*(L+.1+.35*hsh(i,5,4))),z*1.6,z*.6,z*1.2,i+900,hsh(i,6,5)<.7?[98,68,46]:pick(PAL.nuovo,hsh(i,7,6),.95),1,.5)}
    for(const e of[-L,L]){M.tubo(w(s,a,.2,e),w(s,b,.2,e),.004,[240,132,40],0,4);for(const u of[a,b])M.tubo(w(s,u,0,e),w(s,u,.3,e),.011,[92,70,54],3,5)}}
  return{M,fosse:fosse.map(([s,a,b])=>[s,a,b,-L-.1,L+.1])}}

// Siepe di lillà intorno al pozzo nero: spoglia d'inverno, fiorita in primavera
function costruisciSiepe(cx,cz,x0){const M=new Mesh(60000),R=rngOf(321);if(x0<15)mucchi(M,[x0,0],[16,-.2],1,Math.round((16-x0)*34),64,.07,.2);
  M.blocco((x,y,z)=>[cx+x,.07+y,cz+z],3.2,.16,2.7,.02,.012,3,[172,164,150],4);M.blocco((x,y,z)=>[cx+x,.18+y,cz+z],.7,.07,.7,.015,.003,4,[142,140,134],8);
  for(let k=0;k<17;k++){const A=k/17*6.283+(R()-.5)*.14,r=2.2+(R()-.5)*.35,bx=cx+Math.cos(A)*r*1.15,bz=cz+Math.sin(A)*r,n0=M.n;
    for(let i=0;i<30;i++){const B=R()*6.283,q=R()*.34,o=.12+R()*.42,h=1.35+R()*1.05,g=.8+R()*.4,c=[122*g,103*g,82*g],a=[bx+Math.cos(B)*q,0,bz+Math.sin(B)*q],m=[a[0]+Math.cos(B)*o*.35+(R()-.5)*.1,h*.55,a[2]+Math.sin(B)*o*.35+(R()-.5)*.1],e=[a[0]+Math.cos(B)*o+(R()-.5)*.16,h,a[2]+Math.sin(B)*o+(R()-.5)*.16];
      M.tubo(a,m,.011,c,3,3,.008);M.tubo(m,e,.008,c,3,3,.003);for(let j=0;j<2;j++){const t=.2+R()*.7,p=m.map((v,n)=>lerp(v,e[n],t)),D=R()*6.283;M.tubo(p,[p[0]+Math.cos(D)*.18,p[1]+.2+R()*.12,p[2]+Math.sin(D)*.18],.004,c,3,3,.002)}
      if(STAG!=='inverno'){const pl=STAG==='autunno'?[[176,166,70],[150,146,62],[192,160,70]]:STAG==='primavera'?[[116,152,66],[134,168,80]]:[[82,118,54],[96,132,62]];for(let j=0;j<(STAG==='autunno'?6:13);j++){const t=.25+R()*.8,p=m.map((v,n)=>lerp(v,e[n],t)+(R()-.5)*.2),D=R()*6.283,l=.05+R()*.05,g=.78+R()*.4,q=pl[R()*pl.length|0].map(v=>v*g),n=[p[0]-cx,(p[1]-.7)*1.4,p[2]-cz],k=Math.hypot(...n)||1,u=[Math.cos(D)*l,(R()-.5)*l,Math.sin(D)*l],w=[-Math.sin(D)*l*.42,l*.2,Math.cos(D)*l*.42],P=(a,b)=>p.map((v,i)=>v+u[i]*a+w[i]*b);for(const v of[P(-1,0),P(0,1),P(1,0),P(-1,0),P(1,0),P(0,-1)])M.v(...v,n[0]/k,n[1]/k,n[2]/k,7,q,.6+.4*t)}
       if(STAG==='primavera'&&R()<.55)for(let j=0;j<26;j++){const t=j/26,a=R()*6.283,q=(1-t)*.055+.008,p=[e[0]+Math.cos(a)*q,e[1]-.03+t*.2,e[2]+Math.sin(a)*q],o=.013+R()*.008,g=.86+R()*.2;M.quad([p[0]-o,p[1]-o,p[2]],[p[0]+o*.3,p[1]-o,p[2]+o],[p[0]+o,p[1]+o,p[2]],[p[0]-o*.3,p[1]+o,p[2]-o],[e[0],p[1],e[2]],7,[178*g,142*g,204*g])}}}
    for(let i=0;i<16;i++){const B=R()*6.283,q=R()*.5,p=[bx+Math.cos(B)*q,.05+R()*.35,bz+Math.sin(B)*q],D=R()*6.283,s=.06+R()*.06,g=.7+R()*.5;M.tri(p,[p[0]+Math.cos(D)*s,p[1]+s,p[2]+Math.sin(D)*s],[p[0]+Math.cos(D+1.1)*s,p[1]+s*.8,p[2]+Math.sin(D+1.1)*s],null,7,[74*g,98*g,46*g],.7,1,1)}
    NATURA.set('sp'+k,{id:'sp'+k,t:'siepe',x:bx,z:bz,h:1.8,r:.5,n:1,H:2.1,R:.6,M,i0:n0,i1:M.n})}
  return M}

// Rosmarino grande in fondo alla casetta: xr = lato verso la casetta, lun = larghezza, h = altezza
function costruisciRosmarino(xr,lun,h){const M=new Mesh(60000),R=rngOf(808),n=Math.max(4,Math.round(lun/.5));
  muro(M,[xr-1.62,0,lun/2+.12],[1,0,0],[0,0,1],1.5,.46,.3,{stile:'antico',seed:311,interno:false,testa:[true,false]});muro(M,[xr-1.62,0,-lun/2],[0,0,1],[-1,0,0],lun+.1,.42,.3,{stile:'antico',seed:317,interno:false,testa:[false,false]});
  const r0=M.n;
  for(let i=0;i<n;i++){const z=((i+.5)/n-.5)*lun*.9+(R()-.5)*.14,x=xr-.8+(R()-.5)*.3,b=1-Math.abs((i+.5)/n-.5)*.55,ry=h*(.80+.2*R())*b,rx=.62+.16*R(),rz=lun/n*.95+.12;M.sfera([x,ry*.40,z],rx*.80,ry*.50,rz*.82,[50,58,42],0,12,8,.55);
    const pf=STAG==='primavera'?.13:STAG==='inverno'?.06:.02;for(let k=0;k<430;k++){const A=R()*6.283,v=R()**.75,s=Math.sqrt(1-v*v*.96),d=[Math.cos(A)*s,v,Math.sin(A)*s],p=[x+d[0]*rx*(.72+.2*R()),ry*.12+d[1]*ry*.72,z+d[2]*rz*(.78+.2*R())],l=.13+R()*.17,u=[d[0]*.55+(R()-.5)*.35,.75+R()*.4,d[2]*.55+(R()-.5)*.35],m=Math.hypot(...u),e=p.map((q,j)=>q+u[j]/m*l),g=.72+R()*.5,c=R()<pf?[150,160,206]:R()<.35?[122*g,136*g,112*g]:[86*g,104*g,74*g],B=R()*3.14;
      for(const a of[B,B+1.57]){const w=.02,X=Math.cos(a)*w,Z=Math.sin(a)*w;M.tri([p[0]-X,p[1],p[2]-Z],[p[0]+X,p[1],p[2]+Z],e,null,7,c,.55,.55,1)}
      const f=p.map((q,j)=>lerp(q,e[j],.45)),X=Math.cos(B)*.045,Z=Math.sin(B)*.045;M.tri(f,[f[0]+X,f[1]+.035,f[2]+Z],[f[0]+X*.4,f[1]+.055,f[2]+Z*.4],null,7,c,.7,1,1);M.tri(f,[f[0]-X,f[1]+.035,f[2]-Z],[f[0]-X*.4,f[1]+.055,f[2]-Z*.4],null,7,c,.7,1,1)}}
  NATURA.set('r0',{id:'r0',t:'cespuglio',nome:'Rosmarino',x:xr-.8,z:0,h:h,r:.8,n:2,H:h,R:Math.max(.8,lun*.4),M,i0:r0,i1:M.n});
  // le due palme spelacchiate all'angolo della casetta e il masso davanti
  const palma=(x,z,H,r)=>{const n=Math.round(H/.075);for(let i=0;i<n;i++){const y=i*H/n,q=r*(1+.10*Math.sin(i*1.9)),dx=.10*Math.sin(y*1.1),g=.72+.42*hsh(i,3,77);M.tubo([x+dx,y,z],[x+dx,y+H/n*1.25,z],q*.86,[104*g,84*g,68*g],3,9,q*1.10);for(let k=0;k<5;k++){const a=k*1.2566+i*.9,c=Math.cos(a),s=Math.sin(a);M.tri([x+dx+c*q,y,z+s*q],[x+dx+c*(q+.055),y+.075,z+s*(q+.055)],[x+dx+c*q-s*.05,y+.03,z+s*q+c*.05],[x,y,z],3,[126*g,102*g,82*g],.8,1,.8)}}return[x+.10*Math.sin(H*1.1),H,z]};
  const zp=lun/2+.42,r1=M.n;palma(xr+.08,zp+.05,1.05,.15);const r2=M.n;NATURA.set('r1',{id:'r1',t:'albero',nome:'Palma bassa',x:xr+.08,z:zp+.05,h:1,r:.4,n:1,H:1.05,R:.3,M,i0:r1,i1:r2});const t=palma(xr+.62,zp,2.75,.155);for(let i=0;i<14;i++){const A=i*2.4,el=.5+.9*R(),l=.32+.2*R(),e=[t[0]+Math.cos(A)*Math.cos(el)*l,t[1]+Math.sin(el)*l,t[2]+Math.sin(A)*Math.cos(el)*l],u=[Math.cos(A),Math.sin(A)],g=.75+.5*R();M.tubo(t,e,.007,[120,128,84],7,3,.005);for(let k=0;k<9;k++){const a=(k/8-.5)*2.4,r=.22,f=[e[0]+(u[0]*Math.cos(a)-u[1]*Math.sin(a))*r,e[1]+r*.45*Math.cos(a),e[2]+(u[1]*Math.cos(a)+u[0]*Math.sin(a))*r],w=.012;M.tri([e[0]-u[1]*w,e[1],e[2]+u[0]*w],[e[0]+u[1]*w,e[1],e[2]-u[0]*w],f,null,7,[92*g,118*g,66*g],.8,.8,1)}}
  NATURA.set('r2',{id:'r2',t:'albero',nome:'Palma',x:xr+.62,z:zp,h:1.6,r:.45,n:4,H:3,R:.6,M,i0:r2,i1:M.n});
  M.roccia([xr-.75,.30,zp+.75],.62,.44,.50,1207,[186,172,150],1,.4,2);
  return M}

// ---------- alberi fuori dal recinto, uno per uno ----------
// posizione X,Z in metri dal centro del recinto: Z positiva = davanti, negativa = dietro. ca = perde le foglie, fi = si può vedere in fiore
const ALBERI_T={mimosa:{n:'Mimosa',w:2.2,h:2.6,fi:1},olivo:{n:'Ulivo',w:2,h:2.6},betulla:{n:'Betulla',w:1.8,h:4,ca:1},leccio:{n:'Leccio',w:3.5,h:4.5},quercia:{n:'Fragno',w:3.5,h:4.5,ca:1},noce:{n:'Noce',w:3.5,h:4.5,ca:1},fico:{n:'Fico',w:3,h:2.8,ca:1},mandorlo:{n:'Mandorlo',w:2.8,h:3.2,ca:1,fi:1},melograno:{n:'Melograno',w:2,h:2.4,ca:1},limone:{n:'Limone',w:1.8,h:2.2},gelso:{n:'Gelso',w:3.4,h:3.6,ca:1},cipresso:{n:'Cipresso',w:1,h:5},alloro:{n:'Alloro',w:1.3,h:2.4},corbezzolo:{n:'Corbezzolo',w:1.8,h:2.3},rosmarino:{n:'Rosmarino',w:1.1,h:.9},lavanda:{n:'Lavanda',w:.8,h:.6},
 // cose per lo spazio esterno: hanno anche larghezza d e rotazione
 chianche:{g:'o',n:'Pavimento di chianche',w:3.5,d:3,h:.05,l:{w:[.5,14],d:[.5,14]}},vialetto:{g:'o',n:'Vialetto in pietra',w:6,d:1.2,h:.05,l:{w:[.5,20],d:[.4,3]}},ghiaia:{g:'o',n:'Ghiaia',w:4,d:3,h:.03,l:{w:[.5,16],d:[.5,16]}},pergola:{g:'o',n:'Pergola',w:3.5,d:3,h:2.5,l:{w:[1.5,8],d:[1.5,6],h:[2,3.6]}},tavolo:{g:'o',n:'Tavolo con panche',w:1.9,d:1.7,h:.76,l:{w:[1,3.5],d:[1.2,2.4],h:[.6,.95]}},panca:{g:'o',n:'Panca in pietra',w:1.5,d:.42,h:.45,l:{w:[.6,3],d:[.3,.7],h:[.3,.6]}},pozzo:{g:'o',n:'Pozzo',w:1.4,d:1.4,h:.85,l:{w:[.8,2.4],h:[.5,1.2]}},vaso:{g:'o',n:'Vaso con pianta',w:.6,d:.6,h:1.1,l:{w:[.3,1.4],h:[.4,2.4]}},lampione:{g:'o',n:'Lampione',w:.3,d:.3,h:2.4,l:{h:[.5,4]}},pila:{g:'o',n:'Pila in pietra',w:1.1,d:.55,h:.45,l:{w:[.4,2.5],d:[.3,1.2],h:[.2,.9]}},masso:{g:'o',n:'Masso',w:1,d:.8,h:.6,l:{w:[.3,3],d:[.3,3],h:[.2,2]}},tronco:{g:'o',n:'Tronco',w:2,d:.4,h:.4,l:{w:[.5,5],h:[.15,.9]}}};
// tiene gli alberi fuori dal recinto e dalla casetta: chi ci finisce dentro esce dal lato più vicino
function spingiFuori(S,D,X,Z,m=.35,n=m){const t=S.mt/2,q=[[-S.L/2-t,S.L/2+t,-S.P/2-t,S.P/2+t]],c=D.casa;if(c){const f=D.lati[c.lato],P=[[c.s0,0],[c.s1,0],[c.s0,c.d],[c.s1,c.d]].map(([u,e])=>[f.o[0]+f.U[0]*u+f.N[0]*e,f.o[2]+f.U[2]*u+f.N[2]*e]);q.push([Math.min(...P.map(p=>p[0])),Math.max(...P.map(p=>p[0])),Math.min(...P.map(p=>p[1])),Math.max(...P.map(p=>p[1]))])}
  const dentro=(x,z)=>q.some(([a,b,e,g])=>x>a-m+1e-6&&x<b+m-1e-6&&z>e-n+1e-6&&z<g+n-1e-6);if(!dentro(X,Z))return[X,Z];
  const xs=q.flatMap(([a,b])=>[a-m,b+m]),zs=q.flatMap(([,,e,g])=>[e-n,g+n]),P=[...xs.map(x=>[x,Z]),...zs.map(z=>[X,z]),...xs.flatMap(x=>zs.map(z=>[x,z]))].filter(p=>!dentro(...p));
  return P.reduce((u,p)=>Math.hypot(p[0]-X,p[1]-Z)<Math.hypot(u[0]-X,u[1]-Z)?p:u,P[0])}
// ingombro: gli alberi contano solo il tronco, il resto la sua misura girata
const ingombro=a=>{if(ALBERI_T[a.t].g!=='o')return[.35,.35];const A=(a.r||0)*Math.PI/180,c=Math.abs(Math.cos(A)),s=Math.abs(Math.sin(A));return[(c*a.w+s*a.d)/2+.04,(s*a.w+c*a.d)/2+.04]};
// alberi che perdono le foglie: tronco e rami, foglie o fiori solo se richiesti
const CADUCHI={betulla:{c:[222,218,208],r:[120,92,78],f:[[122,150,62],[148,166,74],[104,134,56]],l:.075,n:8,o:{storto:.14,su:.16,apri:.42,primi:3},tr:.05,seme:91},quercia:{c:[104,92,80],f:[[150,96,54],[128,84,50],[168,116,62]],v:[[72,104,46],[90,120,54]],l:.12,n:9,o:{storto:.3,su:.03,apri:.85,primi:4},tr:.11,seme:33},noce:{c:[168,158,144],f:[[92,132,52],[110,146,60],[80,116,48]],l:.17,n:8,o:{storto:.24,su:.05,apri:.78,primi:4},tr:.1,seme:53},fico:{c:[158,150,138],f:[[78,118,48],[96,134,56]],l:.2,n:7,o:{storto:.36,su:.03,apri:1,primi:4},tr:.1,seme:44},mandorlo:{c:[92,76,66],f:[[104,136,62],[122,150,70]],l:.09,n:9,o:{storto:.28,su:.04,apri:.85,primi:4},tr:.08,seme:72},melograno:{c:[134,114,94],f:[[88,126,48],[110,142,54]],l:.07,n:12,o:{storto:.34,su:.06,apri:.8,primi:4},tr:.045,seme:19}};
function caduco(tipo,M,a){const C=CADUCHI[tipo],T=new Mesh(24000),fg=(M,p,q,R)=>{if(a.fiore){for(let i=0;i<9;i++){const o=p.map(x=>x+(R()-.5)*.3),r=.022+R()*.016,A=R()*6.28,g=.92+R()*.08;for(const b of[A,A+1.57]){const X=Math.cos(b)*r,Z=Math.sin(b)*r;M.quad([o[0]-X,o[1]-r*.6,o[2]-Z],[o[0]+X,o[1]-r*.6,o[2]+Z],[o[0]+X,o[1]+r*.8,o[2]+Z],[o[0]-X,o[1]+r*.8,o[2]-Z],null,7,[250*g,226*g,230*g],1,1,1,1)}}return}
    if(a.vest==='nudo'){if(tipo==='quercia'&&R()<.05){}else return}const k=a.vest==='secche'||a.vest==='nudo'?C.f:tinteF(tipo),nf=a.vest==='nudo'?2:Math.round(C.n*1.25*(a.vest==='secche'?.7:STAG==='autunno'?.72:1));for(let i=0;i<nf;i++){const A=R()*6.283,u=[Math.cos(A),-.4+R()*.7,Math.sin(A)],l=C.l*(.75+R()*.5),o=p.map(x=>x+(R()-.5)*.36),e=o.map((x,j)=>x+u[j]*l),m=o.map((x,j)=>x+u[j]*l*.45),t=[-u[2]*l*.36,.02,u[0]*l*.36],g=.8+R()*.4,c=k[R()*k.length|0].map(x=>Math.min(255,x*g));M.quad(o,m.map((x,j)=>x+t[j]),e,m.map((x,j)=>x-t[j]),null,7,c,.8,1,1,1)}};
  ramo(T,[0,0,0],[.02,1,.02],tipo==='betulla'?1.5:1.05,C.tr,5,rngOf(C.seme),C.c,{...C.o,foglia:fg});let top=0,r=0;for(let i=0;i<T.n;i++){top=Math.max(top,T.p[i*3+1]);r=Math.max(r,Math.hypot(T.p[i*3],T.p[i*3+2]))}if(!a.spoglio)gonfia(T);const kr=a.w/2/r,ky=a.h/top;
  if(tipo==='betulla')for(let i=0;i<T.n;i++)if(T.q[i*4+3]===3){const y=T.p[i*3+1]/top;if(Math.hypot(T.p[i*3],T.p[i*3+2])>.22+y*.1||y>.62)for(let j=0;j<3;j++)T.c[i*4+j]=C.r[j]}riporta(M,T,kr,ky);
  if(tipo==='betulla')for(let i=0;i<16;i++){const y=a.h*(.05+.5*i/16+.02*hsh(i,2,2)),A=hsh(i,1,1)*6.28,q=C.tr*Math.min(kr,ky)*(1-.45*y/a.h)*1.04,u=.02*ky*y;M.blocco((x,yy,z)=>[u+Math.cos(A)*q-Math.sin(A)*x+Math.cos(A)*z,y+yy,u+Math.sin(A)*q+Math.cos(A)*x+Math.sin(A)*z],q*1.2,.010+.012*hsh(i,3,3),.004,.001,0,i,[48,44,42],0)}
  if(tipo==='melograno'&&a.vest==='foglie'&&(STAG==='autunno'||STAG==='estate'))for(let i=0;i<14;i++){const A=hsh(i,4,4)*6.28,q=a.w*.32*Math.sqrt(hsh(i,5,5));{const r=STAG==='estate'?.022:.045;M.sfera([Math.cos(A)*q,a.h*(.45+.35*hsh(i,6,6)),Math.sin(A)*q],r,r*.96,r,STAG==='estate'?[232,84,34]:[190,58,44],0,8,6)}}}
for(const t in CADUCHI)FA[t]=(M,a)=>caduco(t,M,a);
Object.assign(FA,{mimosa(M,a){const T=modelloMimosa((a.w*20+a.h*10|0)%3,a.vest==='fiore');riporta(M,T,a.w/2/T.rag,a.h/T.top)},
 leccio(M,a,R){const w=a.w/2,h=a.h,c=[[56,72,44],[70,86,52],[44,58,38],[86,100,62]];M.tubo([0,0,0],[.03,h*.42,0],.045*h*.55,[82,74,66],3,9,.03*h*.5);for(let i=0;i<5;i++){const A=i*1.26;M.tubo([.02,h*.32,0],[Math.cos(A)*w*.5,h*.62,Math.sin(A)*w*.5],.016*h,[82,74,66],3,6,.008*h)}for(const[x,y,z,k]of[[0,.76,0,1],[.48,.62,.12,.82],[-.46,.64,.2,.84],[.08,.6,-.5,.8],[-.1,.58,.52,.8],[.3,.8,-.24,.66],[-.28,.82,-.2,.66]])chioma(M,[x*w,y*h,z*w],w*.56*k,h*.23*k,w*.56*k,Math.round(520*k*clamp(w*.6,.6,1.9)),.1+.012*w,c,R,{cuore:[44,54,36]})},
 cipresso(M,a,R){const w=a.w/2,h=a.h,c=[[52,76,46],[64,88,52],[42,62,40]];M.tubo([0,0,0],[0,h*.12,0],.05,[104,88,72],3,7);for(let i=0;i<6;i++){const t=(i+.5)/6,k=Math.sin(Math.PI*Math.min(1,.2+t*.8))**.7;chioma(M,[0,h*(.07+.9*t),0],w*k,h*.12,w*k,Math.round(300*clamp(h/4,.6,2)),.1,c,R,{alza:1.5,cuore:[42,58,38]})}},
 limone(M,a,R){const w=a.w/2,h=a.h,c=[[70,116,48],[88,134,56],[58,98,44]];M.tubo([0,0,0],[0,h*.4,0],.04,[120,108,90],3,7,.032);const f=(p,d,R)=>{if(R()<.03)M.sfera([p[0]+d[0]*.05,p[1]-.05,p[2]+d[2]*.05],.032,.042,.032,[244,212,60],0,8,6)};for(const[x,y,z,k]of[[0,.72,0,1],[.36,.6,.1,.76],[-.34,.62,.14,.78],[.04,.58,-.38,.74]])chioma(M,[x*w,y*h,z*w],w*.64*k,h*.25*k,w*.64*k,Math.round(430*k*clamp(w*h*.7,.5,2.2)),.085,c,R,{extra:f})}});
Object.assign(FA,{chianche(M,a,R){const{w,d}=a;let z=-d/2,j=0;while(z<d/2-.05){let q=.34+.2*R();if(d/2-z-q<.2)q=d/2-z;let x=-w/2;while(x<w/2-.03){let p=.36+.42*R();if(w/2-x-p<.24)p=w/2-x;const k=.92+.14*R(),c=R()<.2?[196,184,164]:R()<.5?[216,205,184]:[206,196,178],y=.022+.008*R();M.blocco((i,u,v)=>[x+p/2+i,y+u,z+q/2+v],p-.018,.05,q-.018,.012,.007,j++*7+3,c.map(v=>v*k),1,1,.8);x+=p}z+=q}},
 vialetto(M,a,R){FA.chianche(M,a,R)},
 ghiaia(M,a,R){const{w,d}=a,n=Math.max(2,Math.round(w/.4)),m=Math.max(2,Math.round(d/.4)),P=(i,j)=>[-w/2+w*i/n+(i===0||i===n?(hsh(j,1,2)-.5)*.14:0),i===0||i===n||j===0||j===m?.004:.018+.014*hsh(i,j,3),-d/2+d*j/m+(j===0||j===m?(hsh(i,2,2)-.5)*.14:0)];for(let i=0;i<n;i++)for(let j=0;j<m;j++)M.quad(P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1),[0,-9,0],8,[208,200,184]);for(let i=0;i<Math.min(1100,130*w*d);i++){const r=.012+.016*R(),k=.8+.3*R(),c=R()<.3?[190,170,148]:[214,208,196];M.sfera([(R()-.5)*w,.022,(R()-.5)*d],r*1.3,r*.7,r,c.map(v=>Math.min(255,v*k)),1,5,3)}},
 pergola(M,a,R){const{w,d,h}=a,c=[140,104,72],x=w/2-.12,z=d/2-.12,L=(X,Y,Z,sx,sy,sz,k=1)=>M.blocco((i,j,l)=>[X+i,Y+j,Z+l],sx,sy,sz,.008,.001,5,c.map(v=>v*k),3,1,.75);for(const s of[-x,x])for(const t of[-z,z]){L(s,h/2,t,.13,h,.13);{const q=-Math.sign(s);M.tubo([s,h-.55,t],[s+q*.5,h,t],.032,c,3,6)}}for(const t of[-z,z])L(0,h+.07,t,w+.3,.15,.08,.95);const n=Math.max(2,Math.round(w/.5));for(let i=0;i<=n;i++)L(-x+2*x*i/n,h+.2,0,.06,.12,d+.35,1.04);
   const A=[-w/2-.1,h+.275,-d/2-.1],B=[w/2+.1,h+.275,-d/2-.1],C=[w/2+.1,h+.275,d/2+.1],E=[-w/2-.1,h+.275,d/2+.1];M.quad(A,B,C,E,[0,0,0],MAT.canne,[206,178,128]);const u=v=>[v[0],v[1]-.014,v[2]];M.quad(u(A),u(B),u(C),u(E),[0,99,0],MAT.canne,[206,178,128],.55,.55,.55,.55)},
 tavolo(M,a){const{w,d,h}=a,c=[164,124,84],L=(X,Y,Z,sx,sy,sz,s=1)=>M.blocco((i,j,l)=>[X+i,Y+j,Z+l],sx,sy,sz,.006,.001,s,c.map(v=>v*(.92+.14*hsh(s,1,1))),3,1,.75),t=d*.42,b=h*.6,q=d/2-.14;for(let i=0;i<5;i++)L(0,h-.02,-t/2+t*(i+.5)/5,w,.04,t/5-.01,i+1);for(const s of[-1,1]){for(let i=0;i<2;i++)L(0,b-.018,s*(q-.07+i*.14),w,.036,.13,7+i);for(const x of[-w/2+.25,w/2-.25]){L(x,b/2,s*q,.07,b-.03,.1,4);L(x,h/2,s*t*.3,.07,h-.05,.1,5)}}for(const x of[-w/2+.25,w/2-.25])L(x,b-.08,0,.06,.09,d-.2,6)},
 panca(M,a){const{w,d,h}=a,f=(X,Y,Z,sx,sy,sz,s,c)=>M.blocco((i,j,l)=>[X+i,Y+j,Z+l],sx,sy,sz,.018,.009,s,c,1,1,.6);for(const s of[-1,1])f(s*(w/2-.22),(h-.1)/2,0,.24,h-.1,d*.82,4+s,[182,174,160]);f(0,h-.05,0,w,.11,d,9,[208,198,178])},
 pozzo(M,a,R){const r=a.w/2,h=a.h,n=Math.max(8,Math.round(r*2*3.14/.34)),k=Math.max(2,Math.round(h/.24)),t=.2;for(let j=0;j<k;j++)for(let i=0;i<n;i++){const A=(i+(j&1)*.5)/n*6.283,c=Math.cos(A),s=Math.sin(A),q=r-t/2;M.blocco((x,y,z)=>[c*(q+z)-s*x,h*(j+.5)/k+y,s*(q+z)+c*x],6.283*q/n-.012,h/k-.012,t,.018,.01,i+j*31,pick(PAL.concio,hsh(i,j,4),1),1,1,j?.8:.5)}for(let i=0;i<n;i++){const A=(i+.25)/n*6.283,c=Math.cos(A),s=Math.sin(A),q=r-t/2;M.blocco((x,y,z)=>[c*(q+z)-s*x,h+.045+y,s*(q+z)+c*x],6.283*q/n-.008,.09,t+.1,.018,.008,i+400,[212,203,184],1,1,.7)}
   for(let i=0;i<20;i++){const A=i/20*6.283,B=(i+1)/20*6.283,q=r-t;M.tri([Math.cos(A)*q,h*.35,Math.sin(A)*q],[Math.cos(B)*q,h*.35,Math.sin(B)*q],[0,h*.35,0],[0,-9,0],0,[24,30,32])}const H=h+1.15,x=r-.08,K=[70,66,62];for(const s of[-x,x])M.tubo([s,h,0],[s,H-.15,0],.018,K,2,8);for(let i=0;i<8;i++){const A=Math.PI*i/8,B=Math.PI*(i+1)/8;M.tubo([-Math.cos(A)*x,H-.15+Math.sin(A)*.3,0],[-Math.cos(B)*x,H-.15+Math.sin(B)*.3,0],.018,K,2,8)}M.tubo([0,H+.15,0],[0,H-.02,0],.008,K,2,6);M.tubo([0,H-.08,-.02],[0,H-.08,.02],.09,K,2,16);M.tubo([.085,H-.08,0],[.085,h+.32,0],.007,[176,150,110],0,5);M.tubo([.085,h+.1,0],[.085,h+.32,0],.09,[176,182,186],2,14,.115)},
 vaso(M,a,R){const r=a.w/2,h=a.h,p=Math.min(h*.45,a.w*.95),c=[186,112,76];M.tubo([0,0,0],[0,p*.86,0],r*.62,c,4,20,r*.92);M.tubo([0,p*.86,0],[0,p,0],r,c,4,20,r);M.tubo([0,p*.93,0],[0,p*.935,0],r*.9,[84,62,46],8,20);M.tubo([0,p*.9,0],[0,p+(h-p)*.4,0],.022,[112,92,72],3,7);chioma(M,[0,p+(h-p)*.55,0],Math.max(.16,r*1.25),(h-p)*.48,Math.max(.16,r*1.25),340,.07,[[72,112,54],[92,130,62],[58,94,46]],R)},
 lampione(M,a){const h=a.h,K=[52,54,54],s=clamp(h*.1,.1,.22);M.tubo([0,0,0],[0,.08,0],.09,K,2,14,.07);M.tubo([0,.06,0],[0,h-s*2,0],.032,K,2,10,.024);M.tubo([0,h-s*2,0],[0,h-s*1.8,0],s*.55,K,2,6,s*.75);M.tubo([0,h-s*1.8,0],[0,h-s*.6,0],s*.68,[255,238,196],0,6,s*.86);for(let i=0;i<6;i++){const A=i/6*6.283;M.tubo([Math.cos(A)*s*.72,h-s*1.8,Math.sin(A)*s*.72],[Math.cos(A)*s*.92,h-s*.6,Math.sin(A)*s*.92],.008,K,2,4)}M.tubo([0,h-s*.6,0],[0,h,0],s*1.05,K,2,6,.02)}});
function costruisciAlberi(lista){const M=new Mesh(lista.length?120000:10);for(const a of lista){const k=['f',a.t,a.w,a.h,a.d,a.vest,a.st,a.t==='masso'?a.i:0].join();let m=MOD_ARR[k];if(!m){const T=new Mesh(9000);FA[a.t](T,a.og?a:{...a,d:a.w},rngOf(23+a.t.length*37+a.t.charCodeAt(1)),[]);m=MOD_ARR[k]={T,n:[]}}
    const A=a.og?(a.r||0)*Math.PI/180:hsh(a.i,5,5)*6.283,c=Math.cos(A),s=Math.sin(A),T=m.T;for(let j=0;j<T.n;j++){const q=j*4,x=T.p[j*3],z=T.p[j*3+2],u=T.q[q]/127,v=T.q[q+2]/127;M.v(a.X+x*c+z*s,T.p[j*3+1],a.Z-x*s+z*c,u*c+v*s,T.q[q+1]/127,-u*s+v*c,T.q[q+3],[T.c[q],T.c[q+1],T.c[q+2]],T.c[q+3]/255)}
    if(a.tut){const l=Math.min(1.4,a.h*.6);M.tubo([a.X+.13,0,a.Z+.05],[a.X+.1,l,a.Z+.03],.017,[34,66,54],0,6);M.tubo([a.X+.1,l*.75,a.Z+.03],[a.X+.02,l*.77,a.Z],.008,[40,40,38],0,4)}
    if(!a.og&&CADE.includes(a.t)&&(STAG==='autunno'||STAG==='inverno'))foglieTerra(M,a.X,a.Z,a.w*.75,Math.round((STAG==='autunno'?80:26)*clamp(a.w,.6,5)),a.t,a.i);
    if(a.t==='mimosa')for(let j=0;j<7;j++){const B=hsh(j,a.i,8)*6.283,r=.06+.05*hsh(j,a.i,9);M.sasso([a.X+Math.cos(B)*.42,r*.3,a.Z+Math.sin(B)*.42],r*1.3,r*.7,r,800+a.i*9+j,pick(PAL.nuovo,hsh(j,a.i,7),.95),1,.45)}}
  return M}
function foglieTerra(M,X,Z,r,n,t,s){const p=(FOGLIE[t]||TINTE_F).autunno;for(let i=0;i<n;i++){const A=hsh(i,s,31)*6.283,q=Math.sqrt(hsh(i,s,32))*r,x=X+Math.cos(A)*q,z=Z+Math.sin(A)*q,B=hsh(i,s,33)*6.283,l=.035+.035*hsh(i,s,34),u=Math.cos(B)*l,v=Math.sin(B)*l,y=.014+.02*hsh(i,s,35),k=(STAG==='autunno'?.9:.58)*(.75+.4*hsh(i,s,36)),c=p[hsh(i,s,37)*p.length|0].map(g=>g*k);M.quad([x-u,y,z-v],[x-v*.5,y+.012,z+u*.5],[x+u,y+.004,z+v],[x+v*.5,y+.01,z-u*.5],[x,-9,z],7,c)}}
const MODELLI_MIM={};
function modelloMimosa(v,fiore){const k=v+(fiore?'f':'');if(MODELLI_MIM[k])return MODELLI_MIM[k];const T=new Mesh(40000);
  const fronda=(M,p,q,R)=>{for(let i=0;i<11;i++){const A=R()*6.283,e=.35+R()*.9,d=[Math.cos(A)*e+q[0]*.4,.3+R()*.5-.4*e,Math.sin(A)*e+q[2]*.4],m=Math.hypot(...d),l=.16+R()*.2;for(let n=0;n<3;n++)d[n]/=m;
      const s=[-d[2],.15*(R()-.5),d[0]],g=.78+R()*.4,r=R(),c=r<.42?[122*g,132*g,64*g]:r<.74?[152*g,148*g,66*g]:r<.88?[92*g,108*g,62*g]:[190*g,162*g,72*g];
      for(let j=0;j<6;j++){const t=.12+j*.17,w=.10*(1.12-t),b=p.map((x,n)=>x+d[n]*l*t);b[1]-=t*t*.05;for(const z of[-1,1])M.tri(b,b.map((x,y)=>x+s[y]*w*z+d[y]*.012),b.map((x,y)=>x+d[y]*.034+s[y]*w*.2*z),null,MAT.foglia,c,.8,1,.9)}
      if(fiore&&R()<.95)for(let j=0;j<9;j++){const t=.25+R()*.8,b=[p[0]+d[0]*l*t+(R()-.5)*.07,p[1]+d[1]*l*t+.02+(R()-.5)*.07,p[2]+d[2]*l*t+(R()-.5)*.07],o=.015+R()*.012,k=.88+R()*.17,y=[Math.min(255,246*k),205*k,46*k],B=R()*6.283,v=i=>[b[0]+Math.cos(B+i*2.094)*o,b[1]+(R()-.5)*o*.5,b[2]+Math.sin(B+i*2.094)*o],V=[v(0),v(1),v(2)],su=[b[0],b[1]+o*.95,b[2]],gi=[b[0],b[1]-o*.95,b[2]];for(let n=0;n<3;n++)for(const c of[su,gi])M.tri(V[n],V[(n+1)%3],c,b,MAT.foglia,y,.9,.9,c===su?1:.7)}}};
  ramo(T,[0,0,0],[[.08,1,.03],[-.14,1,.05],[.03,1,-.1]][v],1.12,.042,4,rngOf(12+v*29),[98,82,68],{storto:.3,su:.05,apri:.72,primi:3,foglia:fronda});
  let top=0,r=0;for(let i=0;i<T.n;i++){top=Math.max(top,T.p[i*3+1]);r=Math.max(r,Math.hypot(T.p[i*3],T.p[i*3+2]))}gonfia(T,.72);T.top=top;T.rag=r;return MODELLI_MIM[k]=T}
