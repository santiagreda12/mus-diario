// Probabilidades exactas para «Treinta y una real» (08-12-2026). Vale la 31 real.
// Tú asiento 1 (7 7 7 R); 0 = mano rival, 2 = rival, 3 = tu compañera (postre). Vais 30-36.
// Se cuenta sobre todas las manos posibles de los otros tres que cuadran con lo que se declara en la mesa:
//   pares: la mano «no», el rival «sí», tu compañera «sí» · juego: la mano «sí», el rival y tu compañera «no».
// Rivales con guion fijo (los de la mano en content/hands/2026-12-08.json). Uso: node scripts/sim-treinta-y-una-real.js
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
const paresPts=v=>v>=300?3:v>=200?2:v>=100?1:0;
const U0=30, T0=36, OBJ=40;

// Desenlace de una línea con unos ganadores concretos.
// x: {g: grande es nuestra, c: chica es nuestra, p: pares son nuestros, pu/pt: tantos de pares de cada pareja}
// L: {g:'paso'|'envido'|'ordago', c:'yo_envido'|'yo_ordago'|'pasa'|'envida'|'comp_ordago', p:'envido'|'ordago'|'velo'|'no_veas'|'comp_ordago', j:'veo'|'no_quiero'|'ordago'}
function partida(x, L){
 let u=U0, t=T0; const add=(us,n)=>{ if(us)u+=n; else t+=n; return u>=OBJ?1:t>=OBJ?0:null; };
 let r;
 // grande
 if(L.g==='ordago') return x.g?1:0;                          // la mano lo ve
 // chica
 if(L.c!=='pasa'){ if((r=add(true,1))!=null) return r; }     // no quieren: 1 para vosotros
 // pares
 if(L.p==='ordago'||L.p==='comp_ordago') return x.p?1:0;      // el rival lo ve
 if(L.p==='no_veas'){ if((r=add(false,1))!=null) return r; }
 // juego (la 31 real gana siempre)
 if(L.j==='no_quiero'){ if((r=add(false,10))!=null) return r; }
 if(L.j==='ordago') return 1;                                  // si lo ven, ganas el juego; si no, sus 10 te llevan a 40
 // recuento en orden de lances
 if((r=add(x.g, L.g==='envido'?2:1))!=null) return r;
 if(L.c==='pasa'){ if((r=add(x.c,1))!=null) return r; }
 if(L.p==='envido'||L.p==='velo'){ if((r=add(x.p,2))!=null) return r; }
 if((r=add(x.p, x.p?x.pu:x.pt))!=null) return r;
 if(L.j==='veo'){ if((r=add(true,10+3))!=null) return r; }
 else if((r=add(true,3))!=null) return r;
 return u-U0>=t-T0?1:0;
}

const me=parse('777R'); const av0=FULL.map((n,i)=>n-me[i]);
const tabla=new Map(); let tot=0;
const L={g:0,c:0,gS:0,cS:0,p:0,pS:0,totS:0}; // lances (solo tu mano / con la de tu compañera real)
const partner=parse('AA6S');
for(const h0 of hands(av0)){ const p0=pares(h0.c), j0=pts(h0.c)>=31; if(p0||!j0) continue;
 const av1=av0.map((n,i)=>n-h0.c[i]);
 for(const h2 of hands(av1)){ const p2=pares(h2.c); if(!p2||pts(h2.c)>=31) continue;
  const av2=av1.map((n,i)=>n-h2.c[i]);
  for(const h3 of hands(av2)){ const p3=pares(h3.c); if(!p3||pts(h3.c)>=31) continue;
   const w=h0.w*h2.w*h3.w, h=[h0.c,me,h2.c,h3.c]; tot+=w;
   const pv=h.map(pares), wp=win(pv);
   const x={g:US(win(h.map(grande))), c:US(win(h.map(chica))), p:US(wp), pu:paresPts(pv[1])+paresPts(pv[3]), pt:paresPts(pv[0])+paresPts(pv[2])};
   if(x.g)L.g+=w; if(x.c)L.c+=w; if(x.p)L.p+=w;
   if(h3.c.join()===partner.join()){ L.totS+=w; if(x.g)L.gS+=w; if(x.c)L.cS+=w; if(x.p)L.pS+=w; }
   const k=JSON.stringify(x); tabla.set(k,(tabla.get(k)||0)+w);
 }}}
const f=v=>Math.round(1000*v)/10;
const prob=Lx=>{let s=0;for(const [k,w] of tabla) s+=w*partida(JSON.parse(k),Lx);return f(s/tot);};
console.log('Lances (con lo declarado): grande',f(L.g/tot),'/',f(L.gS/L.totS),'· chica',f(L.c/tot),'/',f(L.cS/L.totS),'· pares',f(L.p/tot),'/',f(L.pS/L.totS));
const G=['paso','envido','ordago'], Ch=['yo_envido','yo_ordago','pasa','envida','comp_ordago'], P=['envido','ordago','velo','no_veas','comp_ordago'], J=['veo','no_quiero','ordago'];
const lines=[]; for(const g of G)for(const c of Ch)for(const p of P)for(const j of J){const Lx={g,c,p,j}; lines.push({...Lx, w:prob(Lx)});}
const best=(fil)=>Math.max(...lines.filter(l=>Object.entries(fil).every(([k,v])=>l[k]===v)).map(l=>l.w));
const out={};
for(const g of G) out['grande:'+g]=best({g});
for(const c of Ch) out['chica:'+c]=best({g:'paso',c});
for(const p of P) out['pares:'+p]=best({g:'paso',c:'pasa',p});
// juego: «Lo veo» depende de lo que quedó pendiente en cada camino
for(const g of ['paso','envido'])for(const c of ['pasa','envida'])for(const p of ['envido','velo','no_veas']) out[`juego(${g},${c},${p}):veo`]=prob({g,c,p,j:'veo'});
out['juego:no_quiero']=prob({g:'paso',c:'pasa',p:'velo',j:'no_quiero'}); out['juego:ordago']=prob({g:'paso',c:'pasa',p:'velo',j:'ordago'});
console.log(JSON.stringify(out,null,1));
// Con las cartas reales
const R=['RCSA','777R','5544','AA6S'].map(parse), pr=R.map(pares);
console.log('Reales: grande', win(R.map(grande)), '· chica', win(R.map(chica)), '· pares', win(pr), pr, '· puntos', R.map(pts).join(', '));
