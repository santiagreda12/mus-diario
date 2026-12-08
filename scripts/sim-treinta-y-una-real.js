// Probabilidades exactas para «Treinta y una real» (08-12-2026). Vale la 31 real.
// Tú asiento 1 (7 7 7 S); 0 = mano rival, 2 = rival, 3 = tu compañera (postre). Vais 20-20 (mano a piedras).
// Se cuenta sobre todas las manos posibles de los otros tres que cuadran con lo que se declara en la mesa:
//   pares: la mano «no», el rival «sí», tu compañera «sí» · juego: la mano «sí», el rival y tu compañera «no».
// Da la probabilidad de ganar grande, chica y pares (solo con tu mano / con la de tu compañera). Uso: node scripts/sim-treinta-y-una-real.js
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
const win=keys=>{let b=0;for(let i=1;i<4;i++)if(keys[i]>keys[b])b=i;return b;}; // empates: asiento más bajo
const US=s=>s%2===1;

const me=parse('777S'); const av0=FULL.map((n,i)=>n-me[i]);
let tot=0;
const L={g:0,c:0,gS:0,cS:0,p:0,pS:0,totS:0}; // lances (solo tu mano / con la de tu compañera real)
const partner=parse('AA6S');
for(const h0 of hands(av0)){ const p0=pares(h0.c), j0=pts(h0.c)>=31; if(p0||!j0) continue;
 const av1=av0.map((n,i)=>n-h0.c[i]);
 for(const h2 of hands(av1)){ const p2=pares(h2.c); if(!p2||pts(h2.c)>=31) continue;
  const av2=av1.map((n,i)=>n-h2.c[i]);
  for(const h3 of hands(av2)){ const p3=pares(h3.c); if(!p3||pts(h3.c)>=31) continue;
   const w=h0.w*h2.w*h3.w, h=[h0.c,me,h2.c,h3.c]; tot+=w;
   const pv=h.map(pares), wp=win(pv);
   const x={g:US(win(h.map(grande))), c:US(win(h.map(chica))), p:US(wp)};
   if(x.g)L.g+=w; if(x.c)L.c+=w; if(x.p)L.p+=w;
   if(h3.c.join()===partner.join()){ L.totS+=w; if(x.g)L.gS+=w; if(x.c)L.cS+=w; if(x.p)L.pS+=w; }
 }}}
const f=v=>Math.round(1000*v)/10;
console.log('Lances (con lo declarado): grande',f(L.g/tot),'/',f(L.gS/L.totS),'· chica',f(L.c/tot),'/',f(L.cS/L.totS),'· pares',f(L.p/tot),'/',f(L.pS/L.totS));
// Con las cartas reales
const R=['RCSA','777S','5544','AA6S'].map(parse), pr=R.map(pares);
console.log('Reales: grande', win(R.map(grande)), '· chica', win(R.map(chica)), '· pares', win(pr), pr, '· puntos', R.map(pts).join(', '));
