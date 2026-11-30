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

// Desenlace de una línea de juego con unas cartas concretas
// linea: {g:'env'|'paso', ch:'paso_no'|'env_no'|'ver', p:'env'|'paso', j:'env'|'paso'}
function partida(h, L, u0, t0){
 let u=u0,t=t0; const add=(team,n)=>{ if(team==='us')u+=n; else t+=n; return u>=40?'us':t>=40?'them':null; };
 let r;
 if(L.g==='env'){ if(r=add('us',1)) return r; }
 // chica
 const ch=win(h.map(chica));
 if(L.ch==='ver') return US(ch)?'us':'them';
 if(r=add('them', L.ch==='env_no'?2:1)) return r;
 const pv=h.map(pares), jv=h.map(juego);
 const bothP=(pv[0]||pv[2])&&(pv[1]||pv[3]), bothJ=(jv[0]||jv[2])&&(jv[1]||jv[3]);
 if(L.p==='env'&&bothP){ if(r=add('us',1)) return r; }
 if(L.j==='env'&&bothJ){ if(r=add('us',1)) return r; }
 // recuento final, en orden de lances
 if(L.g==='paso'){ if(r=add(US(win(h.map(grande)))?'us':'them',1)) return r; }
 if(pv.some(x=>x)){ const w=win(pv); const team=US(w)?[1,3]:[0,2]; if(r=add(US(w)?'us':'them', team.reduce((s,i)=>s+paresPts(pv[i]),0))) return r; }
 if(jv.some(x=>x)){ const w=win(jv); const team=US(w)?[1,3]:[0,2]; if(r=add(US(w)?'us':'them', team.reduce((s,i)=>s+juegoPts(jv[i]),0))) return r; }
 else { const w=win(h.map(pts)); if(r=add(US(w)?'us':'them',1)) return r; }
 return u>t?'us':'them';
}
const LINES=[]; for(const g of ['env','paso'])for(const ch of ['paso_no','env_no','ver'])for(const p of ['env','paso'])for(const j of ['env','paso'])LINES.push({g,ch,p,j});
function run(u0,t0){
 const me=parse('RRRA'); const av0=FULL.map((n,i)=>n-me[i]);
 const acc={tot:0,senaTot:0,decl:0, lance:{solo:{g:0,ch:0,p:0,pN:0,j:0,jN:0},sena:{g:0,ch:0,p:0,pN:0,j:0,jN:0}}, lines:LINES.map(()=>0)};
 for(const hp of hands(av0)){const av1=av0.map((n,i)=>n-hp.c[i]);
  for(const h0 of hands(av1)){const av2=av1.map((n,i)=>n-h0.c[i]);
   for(const h2 of hands(av2)){ const w=hp.w*h0.w*h2.w; const h=[h0.c,me,h2.c,hp.c];
    const pv=h.map(pares), jv=h.map(juego);
    const sena = pv[3]>0 && jv[3]>0;
    const rivP=(pv[0]||pv[2])>0, rivJ=(jv[0]||jv[2])>0;
    for(const [k,cond] of [['solo',true],['sena',sena]]){ if(!cond) continue; const L=acc.lance[k];
     if(k==='solo')acc.tot+=w; else acc.senaTot+=w;
     if(US(win(h.map(grande))))L.g+=w; if(US(win(h.map(chica))))L.ch+=w;
     if(rivP){L.pN+=w; if(US(win(pv)))L.p+=w;}
     if(rivJ){L.jN+=w; if(US(win(jv)))L.j+=w;}
    }
    if(sena && rivP && rivJ){ acc.decl+=w; LINES.forEach((L,i)=>{ if(partida(h,L,u0,t0)==='us') acc.lines[i]+=w; }); }
 }}}
 const f=x=>Math.round(1000*x)/10;
 const S=acc.lance.solo, N=acc.lance.sena;
 return { lance:{ grande:[f(S.g/acc.tot),f(N.g/acc.senaTot)], chica:[f(S.ch/acc.tot),f(N.ch/acc.senaTot)], pares:[f(S.p/S.pN),f(N.p/N.pN)], juego:[f(S.j/S.jN),f(N.j/N.jN)] },
   lines: LINES.map((L,i)=>({...L, p:f(acc.lines[i]/acc.decl)})) };
}
const [u,t]=process.argv.slice(2).map(Number);
console.log(JSON.stringify(run(u,t)));
