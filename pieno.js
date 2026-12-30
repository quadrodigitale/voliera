// Schermo pieno: i bordi prendono il colore di quello che si vede in cima e in fondo; su iPad un tasto toglie anche l'orologio
(()=>{const R=document.documentElement,tema=document.querySelector('meta[name=theme-color]'),ora={cima:null,fondov:null};
const media=(l,W,da,a)=>{let r=0,g=0,b=0,n=0;for(let j=da;j<=a;j++)for(let i=0;i<W;i++){const k=(j*W+i)*4;r+=l[k];g+=l[k+1];b+=l[k+2];n++}return[r/n,g/n,b/n]};
const metti=(k,v)=>{const q=ora[k];if(q&&Math.max(...q.map((x,i)=>Math.abs(x-v[i])))<2.5)return;ora[k]=v;const c='rgb('+v.map(Math.round).join(',')+')';R.style.setProperty('--'+k,c);if(k==='cima')tema.content=c;else R.style.backgroundColor=c};
const passo=()=>{const s=VETRO.stato;if(document.hidden||!s.lum||!s.LW||s.lum.length<s.LW*s.LH*4||!s.lum[3]&&!s.lum[1])return;const n=Math.max(0,Math.round(s.LH*.02)-1);metti('cima',media(s.lum,s.LW,s.LH-1-n,s.LH-1));metti('fondov',media(s.lum,s.LW,0,n))};
setInterval(passo,450);
const b=document.getElementById('tutto'),chiedi=R.requestFullscreen||R.webkitRequestFullscreen,esci=document.exitFullscreen||document.webkitExitFullscreen,dentro=()=>document.fullscreenElement||document.webkitFullscreenElement;
if(chiedi&&(document.fullscreenEnabled||document.webkitFullscreenEnabled)){b.hidden=false;b.onclick=()=>{try{const p=dentro()?esci.call(document):chiedi.call(R,{navigationUI:'hide'});p?.catch?.(()=>{})}catch{}};
const dice=()=>b.setAttribute('aria-label',dentro()?'Esci da schermo intero':'Schermo intero');document.addEventListener('fullscreenchange',dice);document.addEventListener('webkitfullscreenchange',dice)}
// all'avvio iOS a volte corregge la misura dello schermo senza avvisare
for(const t of[150,600,1500,4000])setTimeout(()=>dispatchEvent(new Event('resize')),t);addEventListener('pageshow',()=>setTimeout(()=>dispatchEvent(new Event('resize')),200))})();
