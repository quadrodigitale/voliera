// Dove si cammina e dove si costruisce: griglia del terreno presa dalla stessa mappa della grafica.
"use strict";
const MAPPA=(()=>{const C=.4,X0=-36.2,Z0=-32,NX=287,NZ=216,cel=(x,z)=>[Math.floor((x-X0)/C),Math.floor((z-Z0)/C)],pos=(i,j)=>[X0+(i+.5)*C,Z0+(j+.5)*C],idx=(i,j)=>i+j*NX,dentro=(i,j)=>i>=0&&j>=0&&i<NX&&j<NZ;
const TRONCHI=[[55.6,-24.7,.3],[49.4,-24.1,.15],[43.6,-22.7,.3],[40.2,-19.6,.18],[18.7,-22.5,.38],[19.4,-19.7,.18],[14.6,-22.4,.12],[5.5,-23.2,.08],[24.2,-23.6,.12],[33.4,-24.6,.15],[12.6,-24.8,.15],[55,-26,.15],[64.5,-26,.15],[62,-17,.15],[63.5,-12,.15],[68.5,-7,.22],[9,46.8,.15],[33,46,.15],[28.4,.9,.35,'n53'],[28.4,-21.6,.3,'n71'],[6.4,-22.6,.3,'n67'],[15.3,39,.3,'n44'],[19,-.6,.8,'m0'],[20.4,.3,.6,'m1'],[18.1,.5,.5,'m2'],[22.2,-.3,.4,'m4'],[14.6,25.5,.9,'cat'],[-21.45,30.6,.75],[-23.2,30.6,.6,'k705'],[-19.35,16.3,.3],[-23.4,23.55,.3,'t0'],[-21.4,46.2,.5,'t2'],[-20.35,17.35,.6],[-21.5,17.3,.5],[-22.75,17.15,.65],[-21.7,21.2,.85],[-22.8,23.2,.6],[-24.15,20.15,.2,'g74'],[-24.05,16.55,.12,'c4'],[-21.35,1.75,.5,'c1'],[-20.2,1.55,.55],[-22.3,7.5,.6,'c0'],[-21.6,11.8,1.1],[-24.8,-1.2,.45,'c2'],[-20.6,-26.1,.25,'c3'],[-26.56,30.1,.72],[-26.56,31.95,.7],[-26.75,28.75,.2],[-29,27.9,.3],[-32.4,27.2,.5],[-33.05,24.2,.25],[-23.35,28.75,.15,'g73']];
// il terreno: casa, veranda, muretti, gradone
// i muri di confine: positivo dentro, misurato dalla faccia del muro
const sud=x=>x<42.65?-26.65-(Math.max(-11.9,x)+11.9)*.02198:-27.85-(x-42.6)*.1294,est=z=>62.34+(z+30.8)*.17794,nord=x=>x<-10.4?48.6:49.07+(x+11.6)*.04535,confine=(x,z)=>Math.min(z-sud(x),est(z)-x,nord(x)-z);
// giardino, casa, scala e tetto: cosa ferma il passo (le quote stanno in altPiede)
const tra=(v,a,b)=>v>a&&v<b,corte=(x,z)=>{const d1=Math.hypot(x+29.7,z-22.1),d2=Math.hypot(x-TR2[0],z-TR2[1]),S=SCALA;
 // sul tetto
 if(x<-27.3&&z>24.95)return x>-27.85||x<-34.75||x<-28.35&&z>40.2||d1<3.2;if(x<-28.7&&z>13&&z<=24.95)return x<-34.75||d1<3.2||d2<3.7;
 // scala ad L: si passa sui gradini e sul pianerottolo, i fianchi no
 if(x<=S.xe&&x>=S.xf&&tra(z,S.za,S.zc))return z<S.zb?x<S.xm+.12||d2<3.66:x<S.xm&&z<S.zb+.12;if(tra(x,S.xe,S.xe+.42)&&tra(z,S.za+.32,S.zc+.4)||x<=S.xe+.42&&tra(z,S.zc,S.zc+.36))return true;
 if(z<-20.9&&x<-21.6)return true;if(z<-5.2)return x<-25.95;if(z<3.95)return x<-27.35||z>2&&x<-27;if(z<5.3)return x<-28.15||z<4.2&&x<-26.2;if(z<11.7&&x<-25.8)return true;
 if(d2<(z>13.6&&x>-26.3?3.62:3.85))return true;if(z>16.2&&d1<4.6&&x>-28.8&&z>19)return true;if(tra(z,18,24)&&x<-28.35)return true;
 // muretto verso la scala, col varco dei due pali verdi
 if(x<-18.4&&x>-24.6&&Math.abs(z-(16.75+(x+18.75)*.351))<.44)return true;
 // bordi del vialetto, parapetto, facciata, annesso
 if((Math.abs(z-27.98)<.24||Math.abs(z-24.28)<.24)&&tra(x,-23.9,-18.9)&&!tra(x,-21.95,-20.85))return true;if(Math.abs(x+24.4)<.42&&(z>27.7||tra(z,20.8,24.45)))return true;if(z>43.05&&x<-23.3)return true;return x<-27.02};
const fermo=(x,z)=>confine(x,z)<.22||(x<-18.1?Math.abs(x+18.6)<.5&&(z>16.2&&z<24.7||z>27.5||z<-2.6&&z>-20.4)||corte(x,z):Math.abs(x+18.6)<.5&&(z>16.2&&z<24.7||z>27.5||z<-2.6&&z>-20.4)||Math.abs(z-28.9)<.6&&x>-11.2&&x<27||Math.abs(x+10.8)<.6&&z>28.5);
function nuova(){return new Uint8Array(NX*NZ)}
// rettangolo girato di a gradi: v = 1 bloccato, 0 libero
function segna(M,x,z,hx,hz,a=0,v=1,g=.1){const A=a*Math.PI/180,c=Math.cos(A),s=Math.sin(A),r=Math.hypot(hx,hz)+g+C,[i0,j0]=cel(x-r,z-r),[i1,j1]=cel(x+r,z+r);for(let j=Math.max(0,j0);j<=Math.min(NZ-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(NX-1,i1);i++){const[p,q]=pos(i,j),dx=p-x,dz=q-z,u=dx*c-dz*s,w=dx*s+dz*c;if(Math.abs(u)<=hx+g&&Math.abs(w)<=hz+g)M[idx(i,j)]=v}}
const tratto=(M,x0,z0,x1,z1,t,v=1)=>segna(M,(x0+x1)/2,(z0+z1)/2,Math.hypot(x1-x0,z1-z0)/2,t/2,-Math.atan2(z1-z0,x1-x0)*180/Math.PI,v);
// tutto quello che c'è: terreno, voliera disegnata (D di disponi), cose costruite nel gioco
function costruisci(S,D,G,COSE,misure){const M=nuova();for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const[x,z]=pos(i,j);if(fermo(x,z))M[idx(i,j)]=1}
 const via=G?.tolti||[];for(const[x,z,r,id]of TRONCHI)if(!via.includes(id||idP('q',x,z)))segna(M,x,z,r,r);
 if(D){const P=(f,u,e)=>[f.o[0]+f.U[0]*u+f.N[0]*e,f.o[2]+f.U[2]*u+f.N[2]*e];for(const l of['front','right','back','left']){const f=D.lati[l],g=D.cancello?.lato===l?D.cancello:null;for(const[a,b]of g?[[0,g.s0],[g.s1,f.len]]:[[0,f.len]])if(b-a>.05)tratto(M,...P(f,a,0),...P(f,b,0),S.mt)}
  for(const w of D.interni)for(const[a,b]of w.u0!=null?[[w.a,w.u0],[w.u1,w.b]]:[[w.a,w.b]])if(b-a>.05)tratto(M,...P(w.f,a,0),...P(w.f,b,0),Math.max(.1,w.t));
  if(D.casa){const c=D.casa,f=D.lati[c.lato],a=P(f,c.s0,0),b=P(f,c.s1,c.d);segna(M,(a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(a[0]-b[0])/2,Math.abs(a[1]-b[1])/2)}for(const a of D.arredi)segna(M,a.X,a.Z,a.pi?.15:a.hx,a.pi?.15:a.hz,0,1,0);
  }
 // il pozzo nero resta, i cespugli di lilla' intorno solo se ci sono
 {const q=NATURA.get('sp0');if(q?.M){let x=0,z=0;for(let k=0;k<17;k++){const p=NATURA.get('sp'+k);x+=p.x/17;z+=p.z/17;if(!via.includes(p.id))segna(M,p.x,p.z,.42,.42)}segna(M,x,z,1.3,1.1)}}
 for(const o of G?.cose||[]){const c=COSE[o.t];if(c.passa||['chianche','vialetto','ghiaia','pergola'].includes(o.t))continue;const[w,d]=misure(o);segna(M,o.X,o.Z,w/2,d/2,o.r)}return M}
// dove possono andare gli animali: dappertutto, campo seminato compreso, meno l'orto recintato davanti alla casa e la strada
const vietato=(x,z)=>x<-18&&(z>15.2||z<-3||x<-25.4);
function porteDi(D){const L=[],a=(f,u0,u1,t,al)=>{const u=(u0+u1)/2;L.push({x:f.o[0]+f.U[0]*u,z:f.o[2]+f.U[2]*u,n:[f.N[0],f.N[2]],U:[f.U[0],f.U[2]],w:u1-u0,t,al})};if(D.cancello)a(D.lati[D.cancello.lato],D.cancello.s0,D.cancello.s1,'cancello',1);for(const v of D.varchi)a(D.lati[v.lato],v.s0,v.s1,'porticina',v.arch?1:0);for(const w of D.interni)if(w.u0!=null)a(w.f,w.u0,w.u1,'dentro',1);return L}
function animali(M,S,D,G,COSE,misure,porte,aperto){const B=M.slice(),C_=C;for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const[x,z]=pos(i,j);if(vietato(x,z))B[idx(i,j)]=1}
 for(const o of G.cose)if(COSE[o.t].passa&&o.t==='cancelletto'){const[w]=misure(o);segna(B,o.X,o.Z,w/2,.12,o.r)}for(const a of G.aiuole)if(a.c)segna(B,a.X,a.Z,.5,.5,0,1,-.05);
 for(const p of porte){const an=-Math.atan2(p.U[1],p.U[0])*180/Math.PI;if(p.t==='dentro'||aperto){const e=Math.max(.05,p.w/2-(p.w>1?.16:.0)),t=S.mt/2+.30;segna(B,p.x,p.z,e,t,an,0,p.w>1?0:.02);for(const k of[-1,0,1]){const[i,j]=cel(p.x+p.n[0]*k*.36,p.z+p.n[1]*k*.36);if(dentro(i,j))B[idx(i,j)]=0}}else segna(B,p.x,p.z,p.w/2,S.mt/2,an)}
 return B}
// tutte le caselle raggiungibili da un punto
function regione(M,x,z){const R=new Uint8Array(NX*NZ),v=vicino(M,x,z);if(!v)return R;const Q=new Int32Array(NX*NZ);let a=0,b=0;Q[b++]=idx(...v);R[Q[0]]=1;while(a<b){const n=Q[a++],i=n%NX,j=n/NX|0;for(const[p,q]of[[i+1,j],[i-1,j],[i,j+1],[i,j-1]])if(dentro(p,q)){const m=idx(p,q);if(!R[m]&&!M[m]){R[m]=1;Q[b++]=m}}}return R}
const libero=(M,x,z)=>{const[i,j]=cel(x,z);return dentro(i,j)&&!M[idx(i,j)]};
function vicino(M,x,z,max=40){const[a,b]=cel(x,z);let best=null,bd=1e9;for(let r=0;r<=max;r++){for(let j=b-r;j<=b+r;j++)for(let i=a-r;i<=a+r;i++){if(Math.max(Math.abs(i-a),Math.abs(j-b))!==r||!dentro(i,j)||M[idx(i,j)])continue;const d=(i-a)**2+(j-b)**2;if(d<bd){bd=d;best=[i,j]}}if(best&&r*r>bd)break}return best}
const linea=(M,x0,z0,x1,z1)=>{const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/(C*.45));for(let k=0;k<=n;k++)if(!libero(M,x0+(x1-x0)*k/n,z0+(z1-z0)*k/n))return false;return true};
// strada più corta (A*), poi si tolgono gli spigoli inutili
const gC=new Float32Array(NX*NZ),da=new Int32Array(NX*NZ),chi=new Uint32Array(NX*NZ);let giro=0;
function strada(M,x0,z0,x1,z1){const s=vicino(M,x0,z0),t=vicino(M,x1,z1);if(!s||!t)return null;giro++;const S=idx(...s),T=idx(...t),H=[],F=[],su=(n,f)=>{let i=H.length;H.push(n);F.push(f);while(i){const p=i-1>>1;if(F[p]<=f)break;H[i]=H[p];F[i]=F[p];i=p}H[i]=n;F[i]=f},giu=()=>{const r=H[0],n=H.pop(),f=F.pop(),l=H.length;if(l){let i=0;for(;;){let c=2*i+1;if(c>=l)break;if(c+1<l&&F[c+1]<F[c])c++;if(F[c]>=f)break;H[i]=H[c];F[i]=F[c];i=c}H[i]=n;F[i]=f}return r},h=n=>{const dx=Math.abs(n%NX-t[0]),dz=Math.abs((n/NX|0)-t[1]);return Math.max(dx,dz)+.4142*Math.min(dx,dz)};
 gC[S]=0;chi[S]=giro;da[S]=-1;su(S,h(S));let n=-1,k=0,bn=S,bh=h(S);while(H.length){n=giu();if(n===T)break;if(++k>60000)break;const hn=h(n);if(hn<bh){bh=hn;bn=n}const x=n%NX,z=n/NX|0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){if(!i&&!j||!dentro(x+i,z+j))continue;const m=idx(x+i,z+j);if(M[m]||i&&j&&(M[idx(x+i,z)]||M[idx(x,z+j)]))continue;const c=gC[n]+(i&&j?1.4142:1);if(chi[m]===giro&&gC[m]<=c)continue;chi[m]=giro;gC[m]=c;da[m]=n;su(m,c+h(m))}}
 const arr=n===T;n=arr?T:bn;const R=[];while(n>=0){R.push(pos(n%NX,n/NX|0));n=da[n]}R.reverse();const O=[R[0]];let i=0;while(i<R.length-1){let j=Math.min(R.length-1,i+60);while(j>i+1&&!linea(M,...R[i],...R[j]))j--;O.push(R[j]);i=j}return{punti:O,arriva:arr,lunga:O.reduce((a,p,i)=>i?a+Math.hypot(p[0]-O[i-1][0],p[1]-O[i-1][1]):0,0)}}
// ci sta una cosa larga w x d girata di r? gx = lascia passare il contadino
function ciSta(M,x,z,w,d,r=0){const A=r*Math.PI/180,c=Math.cos(A),s=Math.sin(A),n=Math.max(1,Math.ceil(w/.3)),m=Math.max(1,Math.ceil(d/.3));for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const u=(i/n-.5)*w,v=(j/m-.5)*d;if(!libero(M,x+u*c+v*s,z-u*s+v*c))return false}return true}
return{lati:(x,z)=>[z-sud(x),est(z)-x,nord(x)-z],TRONCHI,C,NX,NZ,X0,Z0,confine,vietato,porteDi,animali,regione,fermo,costruisci,segna,libero,vicino,linea,strada,ciSta,cel,pos,idx}})();
if(typeof module!=='undefined')module.exports=MAPPA;
