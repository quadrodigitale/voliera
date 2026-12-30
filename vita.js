// Vita degli animali: chi cammina, becca, gioca, dorme. Serve nel progetto e nel gioco
"use strict";
const VITA=(()=>{
// passo, passo svelto, corsa (metri al secondo) e quanto girano in fretta
const VEL={gallina:[.34,.70,1.7],gallo:[.36,.75,1.8],faraona:[.44,.90,2.0],oca:[.32,.62,1.2],tacchino:[.33,.66,1.3],pavone:[.36,.74,1.7],pavona:[.36,.74,1.7],cane:[.80,1.65,3.8],cagnolino:[.68,1.3,3.0],capra:[.58,1.1,2.4],pecora:[.46,.95,1.9],asino:[.66,1.2,2.0],mucca:[.55,1.0,2.2],cavallo:[.95,2.2,5.2],maiale:[.45,.85,1.8],coniglio:[.35,.9,2.6],gatto:[.55,1.2,3.4],anatra:[.28,.55,1.1],colomba:[.24,.5,1.2],quaglia:[.24,.55,1.4],pulcino:[.22,.5,1.2]},GIRA={mucca:1.3,cavallo:1.7,maiale:2.2,coniglio:4.5,gatto:4.5,anatra:3.2,cane:3.6,cagnolino:5,capra:2.6,pecora:2.4,asino:1.5,oca:3,tacchino:3},RAG={gallina:.16,gallo:.18,faraona:.17,oca:.25,tacchino:.3,pavone:.3,pavona:.24,cane:.36,cagnolino:.2,capra:.4,pecora:.42,asino:.7,mucca:1.0,cavallo:.95,maiale:.55,coniglio:.17,gatto:.17,anatra:.2,colomba:.13,quaglia:.11,pulcino:.08,contadino:.3};
const UCC=['gallina','gallo','faraona','oca','tacchino','pavone','pavona','anatra','colomba','quaglia','pulcino'],CANI=['cane','cagnolino'];let seme=1;const caso=()=>{seme=(Math.imul(seme,1103515245)+12345)>>>0;return(seme>>>8)/16777216},ra=(a,b)=>a+(b-a)*caso(),uno=L=>L[caso()*L.length|0];
const crea=a=>({v:0,y:0,passo:0,vel:0,w:0,t:caso()*20,seme:caso()*6.28,fa:'',da:0,ore:caso()*3,mira:null,strada:null,andatura:0,felice:0,fermo:false,...a});
const ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
// cambia quello che sta facendo; la posa passa dolcemente dall'una all'altra
const fai=(b,f,ore,o)=>{if(b.fa!==f){b.fa=f;b.da=0}b.sotto='';if(ore!=null)b.ore=ore;if(o)Object.assign(b,o)};
const ferma=b=>{b.mira=null;b.strada=null;b.andatura=0};
// ---------- andare in un posto: diritto se si puo', altrimenti per la strada vera ----------
let giri=0;const coda=[];
function vai(b,x,z,and=0,fine=null,vicino=.12){b.meta={x,z,and,fine,vicino};b.strada=null;b.mira=null;b.arrivato=false;if(!b.map||b.linea?.(b.x,b.z,x,z)){b.strada=[[x,z]];b.mira=b.strada[0]}else if(!coda.includes(b))coda.push(b);b.andatura=and;if(!['annusa'].includes(b.fa))fai(b,'')}
function smaltisci(n=2){while(coda.length&&n-->0){const b=coda.shift(),m=b.meta;if(!m)continue;const r=MAPPA.strada(b.map,b.x,b.z,m.x,m.z);giri++;if(!r){b.meta=null;m.fine?.(false);continue}let P=r.punti.slice(1);if(b.porte)P=perPorte(b,P);if(!r.arriva)m.corto=true;else if(P.length)P[P.length-1]=[m.x,m.z];b.strada=P.length?P:[[m.x,m.z]];b.mira=b.strada[0]}}
// nelle porticine strette si passa dritti nel mezzo
function perPorte(b,P){const L=[[b.x,b.z],...P],R=[];for(let i=1;i<L.length;i++){const a=L[i-1],c=L[i];const tr=[];for(const d of b.porte){const s0=(a[0]-d.x)*d.n[0]+(a[1]-d.z)*d.n[1],s1=(c[0]-d.x)*d.n[0]+(c[1]-d.z)*d.n[1];if(s0*s1>0||Math.abs(s0-s1)<1e-6)continue;const t=s0/(s0-s1),x=a[0]+(c[0]-a[0])*t,z=a[1]+(c[1]-a[1])*t;if(Math.hypot(x-d.x,z-d.z)<d.w/2+.45)tr.push([t,d,Math.sign(s0)])}tr.sort((p,q)=>p[0]-q[0]);for(const[,d,s]of tr){const e=d.w>1?.7:.42,o=d.w>1?(b.seme/6.28-.5)*(d.w-.7):0;for(const k of[s*e,0,-s*e])R.push([d.x+d.n[0]*k-d.n[1]*o,d.z+d.n[1]*k+d.n[0]*o])}R.push(c)}return R}
// ---------- cosa fa da solo ----------
function gira(b,l,and=0){for(let i=0;i<10;i++){const A=b.yaw+(caso()-.5)*(i<4?2.2:6.28),d=l*ra(.35,1),x=b.x+Math.cos(A)*d,z=b.z-Math.sin(A)*d;if(b.ok(x,z)&&(!b.linea||b.linea(b.x,b.z,x,z))){b.strada=[[x,z]];b.mira=b.strada[0];b.meta=null;b.andatura=and;b.ore=d/VEL[b.k][and]+2.5;if(b.fa!=='annusa')fai(b,'');return true}}b.ore=.6;return false}
function scegli(b,M){const r=caso(),u=UCC.includes(b.k);b.ruota=0;b.felice=0;b.guarda=null;ferma(b);if(b.fisso){fai(b,b.fisso,9);return}
  if(b.notte){fai(b,b.su?'sta':'dorme',8);return}
  const giu=['dorme','sdraia','siede'].includes(b.fa);
  if(u){const gr=['gallina','gallo','faraona','quaglia','pulcino'].includes(b.k);if(b.fa==='raspa'){fai(b,'becca',ra(1.5,3.5));return}
    if(r<.34)fai(b,'becca',ra(2.5,8));else if(gr&&r<.52)fai(b,'raspa',2.6*Math.ceil(caso()*3));else if(r<.80)gira(b,b.k==='oca'||b.k==='anatra'?4:3);else if(r<.84&&b.k!=='tacchino'&&!b.k.startsWith('pavon'))fai(b,'sbatte',.95);else if(b.k==='gallo'&&r<.90)fai(b,'canta',2.6);else if(b.k==='pavone'&&r>.90){fai(b,'',ra(9,17));b.ruota=1}else fai(b,'',ra(2,6));return}
  if(CANI.includes(b.k)){const p=b.k==='cane',io=M?.io,d=io?Math.hypot(io.x-b.x,io.z-b.z):99;
    if(giu&&b.fa!=='siede'&&r<.5){fai(b,'allunga',2.6);return}if(b.fa==='allunga'&&r<.35){fai(b,'scuote',1.2);return}
    const amico=M?.L?.find(q=>q!==b&&CANI.includes(q.k)&&!q.ordine&&Math.hypot(q.x-b.x,q.z-b.z)<9&&!['dorme'].includes(q.fa));
    if(amico&&r<(p?.05:.14)&&!b.stretto){gioca(b,amico);return}
    if(io&&d<5&&r<.30){fai(b,r<.15?'siede':'',ra(3,7),{guarda:'io',felice:.35});return}
    if(r<(p?.42:.52)){if(b.map&&b.lontano&&caso()<.55){b.lontano(b);return}gira(b,p?7:6,caso()<.3?1:0);return}
    if(r<.60){fai(b,'annusa',ra(4,9));gira(b,p?4:3);b.fa='annusa';b.annusa=ra(5,11);b.ore=b.annusa;return}
    if(r<.68)fai(b,'siede',ra(5,11));else if(r<.72)fai(b,'gratta',ra(2.2,3.6));else if(r<(p?.84:.76))fai(b,'sdraia',ra(9,18));else if(r<(p?.92:.80))fai(b,'dorme',ra(14,26));else fai(b,'',ra(1.5,4));return}
  if(b.k==='gatto'){b.am=.10;if(giu&&b.fa!=='siede'&&r<.5){fai(b,'allunga',2.2);return}if(r<.36)gira(b,6,caso()<.25?1:0);else if(r<.56)fai(b,'siede',ra(6,16));else if(r<.62)fai(b,'gratta',ra(2,3.4));else if(r<.80)fai(b,'sdraia',ra(10,22));else if(r<.93)fai(b,'dorme',ra(16,34));else fai(b,'',ra(1.5,4));return}
  if(b.k==='coniglio'){if(r<.55)fai(b,'bruca',ra(4,10));else if(r<.86)gira(b,2.4,caso()<.35?2:1);else fai(b,'',ra(2,6));return}
  if(r<.56)fai(b,'bruca',ra(6,15));else if(r<.88)gira(b,4.5);else if(r<.93&&!['asino','cavallo'].includes(b.k))fai(b,'sdraia',ra(10,20));else fai(b,'',ra(2,5))}
// due cani che giocano: inchino, rincorsa, giro
function gioca(a,c){fai(a,'inchino',1.5,{felice:1,guarda:c});a.gioco={c,n:2+(caso()*3|0),f:0};c.ordine??='gioca';c.gioco={c:a,n:0,f:9};if(['dorme','sdraia','siede','gratta','bruca'].includes(c.fa))fai(c,'',9);c.felice=.8;c.guarda=a;c.ore=9;ferma(c)}
function giocando(b,dt){const g=b.gioco,c=g.c;if(g.f===9){if(!c.gioco){b.gioco=null;if(b.ordine==='gioca')b.ordine=null;b.ore=0;return}const d=Math.hypot(c.x-b.x,c.z-b.z);if(c.gioco.f===1&&d>1.3){g.t=(g.t||0)-dt;if(g.t<0){g.t=.35;const x=c.x+(b.x-c.x)/d*.9,z=c.z+(b.z-c.z)/d*.9;if(b.ok(x,z)){b.strada=[[x,z]];b.mira=b.strada[0];b.andatura=2}}}else if(c.gioco.f!==1&&b.fa!=='inchino'&&caso()<dt*.6){ferma(b);fai(b,'inchino',1.2)}else if(b.fa==='inchino'&&b.da>1.2)fai(b,'');return}
  if(b.ore<=0||g.f===1&&!b.mira){if(g.f===0){if(g.n--<=0){b.gioco=null;c.gioco=null;if(c.ordine==='gioca')c.ordine=null;fai(b,'festa',1.6,{felice:.9,guarda:c});fai(c,caso()<.5?'scuote':'festa',1.4,{felice:.9});return}g.f=1;const A=caso()*6.28,l=ra(4,8);let ok=false;for(let i=0;i<8&&!ok;i++){const q=A+i*.8,x=b.x+Math.cos(q)*l,z=b.z+Math.sin(q)*l;if(b.ok(x,z)&&(!b.linea||b.linea(b.x,b.z,x,z))){fai(b,'');b.strada=[[x,z]];b.mira=b.strada[0];b.andatura=2;b.ore=l/2.4;ok=true}}if(!ok){g.n=0;g.f=0;b.ore=.1}}else{g.f=0;ferma(b);fai(b,'inchino',ra(.9,1.7),{felice:1,guarda:c})}}}
// ---------- un passo per tutti ----------
function passo(L,dt,M){smaltisci(2);M=M?{...M,L}:{L};for(const b of L){b.t+=dt;b.da+=dt;if(b.fermo)continue;b.ore-=dt;if(b.gioco)giocando(b,dt);else if(!b.ordine&&b.ore<=0&&!coda.includes(b)&&!(b.meta&&b.strada))scegli(b,M);
    if(b.fa==='annusa'&&!b.mira&&!b.ordine&&b.ore>0&&(b.passa=(b.passa||0)-dt)<0){b.passa=ra(.6,1.8);const k=b.ore;gira(b,2.6);b.ore=k;b.fa='annusa'}
    if(b.guarda==='io')b.occhi=M.io?[M.io.x,(M.io.y||0)+1.5,M.io.z]:null;else if(b.guarda&&b.guarda.k)b.occhi=[b.guarda.x,altSuolo(b.guarda.x,b.guarda.z)+.5,b.guarda.z];else b.occhi=b.guarda||null;
    // sterzo: prende velocita' e gira come un corpo vero
    let vt=0,wt=0;const Vm=VEL[b.k],gm=GIRA[b.k]||6;if(b.mira){let dx=b.mira[0]-b.x,dz=b.mira[1]-b.z,d=Math.hypot(dx,dz);const ult=!b.strada||b.strada.length<2,vi=ult?(b.meta?.vicino||.1):Math.max(.16,b.vel*.16);
        if(d<vi){if(!ult){b.strada.shift();b.mira=b.strada[0];dx=b.mira[0]-b.x;dz=b.mira[1]-b.z;d=Math.hypot(dx,dz)}else{const m=b.meta;b.meta=null;ferma(b);b.arrivato=true;if(m?.fine)m.fine(!m.corto);else if(!b.ordine&&b.fa!=='annusa')b.ore=Math.min(b.ore,ra(0,.4))}}
        if(b.mira){const q=ang(Math.atan2(-dz,dx)-b.yaw),vm=b.fa==='annusa'?Vm[0]*.7:Vm[b.andatura]*(b.fretta||1),fr=Math.max(0,Math.cos(q));wt=Math.max(-gm,Math.min(gm,q*(b.andatura>1?5.5:4.5)));vt=Math.min(vm,ult?.10+Math.sqrt(2*2.4*Math.max(0,d-vi*.5)):vm)*(Math.abs(q)>1.35?.10:fr*fr*.75+.25);if(d<.45&&Math.abs(q)>.9)vt=.03}}
    else if(b.volto!=null){const q=ang(b.volto-b.yaw);if(Math.abs(q)<.04)b.volto=null;else wt=Math.max(-gm*.8,Math.min(gm*.8,q*4))}
    b.w+=(wt-b.w)*(1-Math.exp(-9*dt));b.yaw=ang(b.yaw+b.w*dt);const ac=vt>b.vel?(b.andatura>1?5:2.6):6;b.vel+=Math.max(-ac*1.6*dt,Math.min(ac*dt,vt-b.vel));if(b.vel<.004)b.vel=0;
    if(b.vel>0){const s=b.vel*dt,x=b.x+Math.cos(b.yaw)*s,z=b.z-Math.sin(b.yaw)*s,ok=b.passa_||b.ok;if(b.libera||ok(x,z)||!ok(b.x,b.z)){b.x=x;b.z=z}else if(ok(x,b.z))b.x=x;else if(ok(b.x,z))b.z=z;else{b.vel*=.3;if((b.urto=(b.urto||0)+dt)>.5){b.urto=0;const m=b.meta;if(m&&b.map){m.n=(m.n||0)+1;if(m.n<4){b.strada=null;b.mira=null;if(!coda.includes(b))coda.push(b)}else{b.meta=null;ferma(b);m.fine?.(false)}}else{ferma(b);if(!b.ordine)b.ore=.3}}}}
    b.passo+=b.vel*dt}
  // non si salgono addosso
  for(let i=0;i<L.length;i++){const a=L[i];for(let j=i+1;j<L.length;j++){const b=L[j];if(Math.abs(a.x-b.x)>1.2||Math.abs(a.z-b.z)>1.2||a.fermo&&b.fermo)continue;if(a.su||b.su)continue;const r=(RAG[a.k]+RAG[b.k])*.9,dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d<r&&d>1e-4){const s=(r-d)*Math.min(1,dt*3.5)*.5,ux=dx/d*s,uz=dz/d*s;if(!a.fermo&&a.ordine!=='aspetta'&&a.ok(a.x-ux,a.z-uz)){a.x-=ux;a.z-=uz}if(!b.fermo&&b.ordine!=='aspetta'&&b.ok(b.x+ux,b.z+uz)){b.x+=ux;b.z+=uz}}}}}
// matrici per il disegno. lon = oltre questa distanza non serve
function mob(L,eye,lon=60,dt=0){const R=[];for(const b of L){if(eye&&Math.hypot(b.x-eye[0],b.z-eye[2])>lon){b.q=null;continue}const g=b.guarda;b.guarda=b.occhi||null;const W=BESTIE.viva(b,dt,altPiede);b.guarda=g;R.push({k:b.q.K,v:b.v,W})}return R}
return{crea,passo,mob,vai,ferma,fai,gira,gioca,VEL,RAG,UCC,CANI,ang,caso,ra,uno,get giri(){return giri}}})();
