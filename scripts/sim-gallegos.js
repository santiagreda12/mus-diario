// Probabilidades exactas para «Solomillo». Jugador asiento 1 (RRRA); 0 y 2 rivales, 3 compañero.
// Rivales con guion fijo (pasan / no quieren; en chica el segundo rival echa órdago).
const NAMES=['A','4','5','6','7','S','C','R'], VAL=[1,4,5,6,7,10,10,10], FULL=[8,4,4,4,4,4,4,8];
function C(n,k){if(k<0||k>n)return 0;let r=1;for(let i=0;i<k;i++)r=r*(n-i)/(i+1);return r;}
const parse=s=>{const c=Array(8).fill(0);for(let ch of s){if(ch==='2')ch='A';if(ch==='3')ch='R';c[NAMES.indexOf(ch)]++;}return c;};
function hands(av){const out=[],cur=Array(8).fill(0);(function rec(i,l,w){if(i===8){if(!l)out.push({c:cur.slice(),w});return;}for(let k=0;k<=Math.min(l,av[i]);k++){cur[i]=k;rec(i+1,l-k,w*C(av[i],k));}cur[i]=0;})(0,4,1);return out;}
const grande=c=>{let k=0;for(let r=7;r>=0;r--)for(let j=0;j<c[r];j++)k=k*8+r;return k;};
const chica=c=>{let k=0;for(let r=0;r<8;r++)for(let j=0;j<c[r];j++)k=k*8+(7-r);return k;};
function pares(c){const ps=[];let trio=-1,quad=-1;for(let r=7;r>=0;r--){if(c[r]===4)quad=r;else if(c[r]===3)trio=r;else if(c[r]===2)ps.push(r);}
 if(quad>=0)return 300+quad*10+quad; if(ps.length===2)return 300+ps[0]*10+ps[1]; if(trio>=0)return 200+trio*10; if(ps.length===1)return 100+ps[0]*10; return 0;}
const pts=c=>c.reduce((s,n,r)=>s+n*VAL[r],0);
const JORD={31:8,32:7,40:6,37:5,36:4,35:3,34:2,33:1};
const juego=c=>{const p=pts(c);return p>=31?100+JORD[p]:0;};
const ME=1, PT=3, US=s=>s%2===1;
const win=keys=>{let b=0;for(let i=1;i<4;i++)if(keys[i]>keys[b])b=i;return b;}; // empates: asiento más bajo
const paresPts=v=>v>=300?3:v>=200?2:v>=100?1:0;
const juegoPts=v=>v===108?3:v>0?2:0;
// «Gallegos»: tú asiento 0 (mano, RRAA), rival 1, compañera 2, rival 3. Probabilidad de ganar cada lance solo con tu mano.
const USx=s=>s%2===0;
const me=parse('RRAA'); const av0=FULL.map((n,i)=>n-me[i]);
let tot=0; const L={g:0,ch:0,p:0,pN:0,j:0,jN:0};
for(const h1 of hands(av0)){const av1=av0.map((n,i)=>n-h1.c[i]);
 for(const h2 of hands(av1)){const av2=av1.map((n,i)=>n-h2.c[i]);
  for(const h3 of hands(av2)){ const w=h1.w*h2.w*h3.w; const h=[me,h1.c,h2.c,h3.c]; tot+=w;
   if(USx(win(h.map(grande))))L.g+=w; if(USx(win(h.map(chica))))L.ch+=w;
   const pv=h.map(pares), jv=h.map(juego);
   if(pv[1]||pv[3]){L.pN+=w; if(USx(win(pv)))L.p+=w;}
   if(jv[1]||jv[3]){L.jN+=w; if(USx(win(jv)))L.j+=w;}
 }}}
const f=x=>Math.round(1000*x)/10;
console.log(JSON.stringify({grande:f(L.g/tot),chica:f(L.ch/tot),pares:f(L.p/L.pN),juego:f(L.j/L.jN)}));
const H=['RRAA','RSSA','RR67','R55A'].map(parse);
console.log('real', win(H.map(grande)), win(H.map(chica)), H.map(pares), win(H.map(pares)), H.map(pts), win(H.map(juego)));
