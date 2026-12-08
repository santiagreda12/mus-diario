// Probabilidades exactas para «Solomillín» (09-12-2026).
// Tú asiento 1 (A A A R); 0 = mano rival, 2 = rival, 3 = tu compañera (postre). Vais 20-20 (mano a piedras).
// Grande y chica: sin condiciones (se hablan antes de declarar). Pares y juego: sobre las manos que cuadran con lo declarado:
//   pares: la mano «sí», el rival «sí», tu compañera «no» · juego: la mano «sí», el rival «no», tu compañera «sí».
// «con_senas» = sabiendo también las cartas de tu compañera (R C 7 4). Uso: node scripts/sim-solomillin.js
'use strict';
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
const win=keys=>{let b=0;for(let i=1;i<4;i++)if(keys[i]>keys[b])b=i;return b;}; // empates: asiento más bajo
const US=s=>s%2===1;
const me=parse('AAAR'), partner=parse('RC74'); const av0=FULL.map((n,i)=>n-me[i]);
const A={tot:0,g:0,c:0,totS:0,gS:0,cS:0, pT:0,p:0,pTS:0,pS:0, jT:0,j:0,jTS:0,jS:0};
for(const h0 of hands(av0)){ const av1=av0.map((n,i)=>n-h0.c[i]);
 for(const h2 of hands(av1)){ const av2=av1.map((n,i)=>n-h2.c[i]);
  for(const h3 of hands(av2)){ const w=h0.w*h2.w*h3.w, h=[h0.c,me,h2.c,h3.c], S=h3.c.join()===partner.join();
   const xg=US(win(h.map(grande))), xc=US(win(h.map(chica)));
   A.tot+=w; if(xg)A.g+=w; if(xc)A.c+=w; if(S){A.totS+=w; if(xg)A.gS+=w; if(xc)A.cS+=w;}
   const pv=h.map(pares), jv=h.map(juego);
   if(!(pv[0]&&pv[2]&&!pv[3]&&jv[0]&&!jv[2]&&jv[3])) continue;
   const xp=US(win(pv)), xj=US(win(jv));
   A.pT+=w; if(xp)A.p+=w; A.jT+=w; if(xj)A.j+=w;
   if(S){A.pTS+=w; if(xp)A.pS+=w; A.jTS+=w; if(xj)A.jS+=w;}
 }}}
const f=v=>Math.round(1000*v)/10;
console.log('grande',f(A.g/A.tot),'/',f(A.gS/A.totS),'· chica',f(A.c/A.tot),'/',f(A.cS/A.totS),
 '· pares',f(A.p/A.pT),'/',f(A.pS/A.pTS),'· juego',f(A.j/A.jT),'/',f(A.jS/A.jTS));
const R=['RR75','AAAR','557S','RC74'].map(parse);
console.log('Reales: grande',win(R.map(grande)),'· chica',win(R.map(chica)),'· pares',win(R.map(pares)),'· juego',win(R.map(juego)),'· puntos',R.map(pts).join(', '));
