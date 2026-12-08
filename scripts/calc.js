// ranks index: 0=A(1/2),1=4,2=5,3=6,4=7,5=S,6=C,7=R(R/3)
const NAMES=['A','4','5','6','7','S','C','R'];
const VAL=[1,4,5,6,7,10,10,10];
const FULL=[8,4,4,4,4,4,4,8];
function C(n,k){if(k<0||k>n)return 0;let r=1;for(let i=0;i<k;i++)r=r*(n-i)/(i+1);return r;}
function parse(s){const c=Array(8).fill(0);for(let ch of s.toUpperCase()){if(ch==='2')ch='A';if(ch==='3')ch='R';const i=NAMES.indexOf(ch);if(i<0)throw new Error('Carta no válida: '+ch+' (usa A 2 3 4 5 6 7 S C R)');c[i]++;}return c;}
// enumerate count vectors of size 4 within avail
function hands(avail){const out=[];const cur=Array(8).fill(0);
 (function rec(i,left,w){if(i===8){if(left===0)out.push({c:cur.slice(),w});return;}
  for(let k=0;k<=Math.min(left,avail[i]);k++){cur[i]=k;rec(i+1,left-k,w*C(avail[i],k));}cur[i]=0;})(0,4,1);
 return out;}
// keys: bigger = better
function grande(c){let k=0;for(let r=7;r>=0;r--)for(let j=0;j<c[r];j++)k=k*8+r;return k;}
function chica(c){let k=0;for(let r=0;r<8;r++)for(let j=0;j<c[r];j++)k=k*8+(7-r);return k;}
function pares(c){const ps=[];let trio=-1,quad=-1;for(let r=7;r>=0;r--){if(c[r]===4)quad=r;else if(c[r]===3)trio=r;else if(c[r]===2)ps.push(r);}
 if(quad>=0)return 3*100+quad*10+quad; if(ps.length===2)return 300+ps[0]*10+ps[1]; if(trio>=0)return 200+trio*10; if(ps.length===1)return 100+ps[0]*10; return 0;}
const JORD={31:8,32:7,40:6,37:5,36:4,35:3,34:2,33:1};
function pts(c){let s=0;for(let r=0;r<8;r++)s+=c[r]*VAL[r];return s;}
// 31 real (solo si la mano la usa: --31real): tres sietes y una figura, gana a cualquier otra 31
let REAL31=false;
const es31real=c=>c[4]===3&&c[5]+c[6]+c[7]===1;
function juego(c){const p=pts(c);return p>=31?100+(REAL31&&es31real(c)?9:JORD[p]):0;}
function punto(c){return pts(c);}
// seats 0 mano(R),1 partner(us),2 rival partner,3 us postre. ties -> lower seat.
let MYSEAT=3;
function winner(keys){let best=0;for(let i=1;i<4;i++)if(keys[i]>keys[best])best=i;return best%2===MYSEAT%2?'us':'them';}
function run(known, label){ // known: {3:hand,1:hand?}
 const avail=FULL.slice();for(const s in known)for(let r=0;r<8;r++)avail[r]-=known[s][r];
 const res={grande:0,chica:0,paresAny:0,paresWin:0,paresBothWin:0,paresBoth:0,juegoAny:0,juegoWin:0,juegoBoth:0,juegoBothWin:0,puntoWin:0,puntoN:0,total:0,rivParesWin:0,rivPares:0,rivJuego:0,rivJuegoWin:0};
 function evalSeats(h){const w=1;}
 const seats=[0,1,2,3].filter(s=>!(s in known));
 function rec(idx,av,hs,w){ if(idx===seats.length){acc(hs,w);return;}
  for(const h of hands(av)){const na=av.map((x,i)=>x-h.c[i]);const nh=hs.slice();nh[seats[idx]]=h.c;rec(idx+1,na,nh,w*h.w);} }
 function acc(h,w){res.total+=w;
  if(winner(h.map(grande))==='us')res.grande+=w;
  if(winner(h.map(chica))==='us')res.chica+=w;
  const p=h.map(pares);const O=(MYSEAT+1)%4,O2=(MYSEAT+3)%4,Pt=(MYSEAT+2)%4;const usP=p[MYSEAT]>0||p[Pt]>0, themP=p[O]>0||p[O2]>0;
  if(p[O]>0&&p[O2]>0){res.rivPares+=w; if(winner(p)==="us")res.rivParesWin+=w;}
  if(usP&&themP){res.paresBoth+=w;if(winner(p)==='us')res.paresBothWin+=w;}
  const j=h.map(juego);const usJ=j[MYSEAT]>0||j[Pt]>0, themJ=j[O]>0||j[O2]>0;
  if(themJ){res.rivJuego+=w;if(winner(j)==='us')res.rivJuegoWin+=w;}
  if(usJ&&themJ){res.juegoBoth+=w;if(winner(j)==='us')res.juegoBothWin+=w;}
  if(!usJ&&!themJ){res.puntoN+=w;if(winner(h.map(punto))==='us')res.puntoWin+=w;}
 }
 const hs=[];for(const s in known)hs[s]=known[s];
 rec(0,avail,hs,1);
 const f=x=>(100*x).toFixed(2)+'%';
 console.log('==',label);
 console.log('Grande gana:',f(res.grande/res.total));
 console.log('Chica gana:',f(res.chica/res.total));
 console.log('P(los dos rivales tienen pares):',f(res.rivPares/res.total),' P(ganamos pares | los dos rivales dicen pares sí):',f(res.rivParesWin/res.rivPares));
 console.log('P(rivales tienen juego):',f(res.rivJuego/res.total),' P(ganamos juego|ambos juego):',res.juegoBoth?f(res.juegoBothWin/res.juegoBoth):'-',' P(ganar juego | rivales juego):',f(res.rivJuegoWin/res.rivJuego));
 console.log('P(nadie juego):',f(res.puntoN/res.total),' P(ganar punto|punto):',res.puntoN?f(res.puntoWin/res.puntoN):'-');
}
// Uso: node calc.js --seat 3 --me AA44 [--partner 54SS] [--real RRR6,54SS,CCAA,AA44] [--31real]
//   --31real: vale la 31 real (tres sietes y una figura gana a la 31 normal). Solo para las manos que la usan.
//   --seat: asiento del jugador (0 = mano, 1, 2, 3 = postre). Los empates los gana el asiento más bajo.
//   --me / --partner: cartas por rango (A 2 3 4 5 6 7 S C R; 2 cuenta como A y 3 como R).
//   --real: las cuatro manos en orden de asiento 0..3, para ver quién gana cada lance de verdad.
const arg=k=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:null;};
if(!arg('me')){console.log('Uso: node calc.js --seat 3 --me AA44 [--partner 54SS] [--real RRR6,54SS,CCAA,AA44]');process.exit(1);}
MYSEAT=Number(arg('seat')??3);
REAL31=process.argv.includes('--31real');
const me=parse(arg('me'));
run({[MYSEAT]:me},'Solo tu mano (lo que ve el jugador)');
if(arg('partner'))run({[MYSEAT]:me,[(MYSEAT+2)%4]:parse(arg('partner'))},'Con señas: tu mano + la de tu compañera');
if(arg('real')){const act=arg('real').split(',').map(parse);
 const w=x=>x==='us'?'nosotros':'ellos';
 console.log('Con las cartas reales -> grande:',w(winner(act.map(grande))),'| chica:',w(winner(act.map(chica))),'| pares:',w(winner(act.map(pares))),'| juego:',act.some(c=>juego(c))?w(winner(act.map(juego))):'nadie (punto)','| puntos de juego por asiento:',act.map(pts).join(', '));}
