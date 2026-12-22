// Prueba de teorica.js en 16 decisiones de las manos 10, 16, 19, 20 y 21-12 (siguiendo el camino de la teórica).
//   node scripts/cerebro/teorica-prueba.js [16|19|20|21|10] [repartos]
const {clasifica}=require('./teorica.js');const M=require('./mus.js');
const e=(seat,lance,tipo,x)=>({seat,lance,tipo,...x}), corto=s=>e(s,'mus','corto'), mus=s=>e(s,'mus','mus');
const dec=(l,v)=>v.map((si,s)=>e(s,l,'declara',{si:!!si}));
const V=(by,n=2)=>({by,n,previa:1,ordago:false,nivel:0}), O=(by,previa=1)=>({by,n:previa,previa,ordago:true,nivel:0});
const R={resp:true};
const h16={jugador:3,mano:0,cartas:['Ao','2b','5c','5e']};
const g16=[corto(0),e(0,'grande','ordago')], c16=[...g16,e(0,'chica','paso')], p16=[...c16,e(1,'chica','paso',{porTi:1}),e(2,'chica','paso'),...dec('pares',[1,0,1,1])];
const h19={jugador:1,mano:0,cartas:['Rc','3b','So','Ao']};
const f19=h=>h[2][7]>=1;
const L19=[corto(0),e(2,'mus','corto')];
const h20={jugador:3,mano:0,cartas:['Rb','Cc','Sb','Ae']};
const h21={jugador:3,mano:0,cartas:['Rb','7o','7c','4e']};
const m21=[mus(0),mus(1),mus(2)], pasan=(l)=>[e(0,l,'paso'),e(2,l,'paso')];
const h10={jugador:0,mano:0,cartas:['Ro','Rc','7e','Ab']};
const s=(a,b)=>({nosotros:a,ellos:b});
const paso={estado:'paso'},nqE={estado:'noquiero',gana:'ellos'},q=n=>({estado:'quiero',n}),nqN={estado:'noquiero',gana:'nosotros'};
const nqo=(l)=>[e(0,l,'noquiero',{resp:true,ordago:true}),e(2,l,'noquiero',{resp:true,ordago:true})];
const g19=[...L19,e(0,'grande','paso'),e(2,'grande','quiero',{resp:true,n:2}),e(0,'chica','paso'),e(2,'chica','paso'),...dec('pares',[1,1,0,1])];
const g20=[corto(0),e(0,'grande','paso')], g10=[corto(1),e(1,'grande','envido',{n:2}),e(1,'chica','envido',{n:2}),...dec('pares',[1,1,0,1]),e(1,'pares','envido',{n:2})];
const C=[
['16a grande: os echan órdago (0-0, A A 5 5)',{...h16,marcador:s(0,0),lance:'grande',turno:1,apuesta:O(0),log:g16,hechos:{}}],
['16b chica: todos pasan, hablas último',{...h16,marcador:s(0,1),lance:'chica',turno:3,apuesta:null,log:[...c16,e(2,'chica','paso')],hechos:{grande:nqE}}],
['16c pares: la mano envida 5',{...h16,marcador:s(0,1),lance:'pares',turno:3,apuesta:V(0,5),log:[...p16,e(0,'pares','envido',{n:5})],hechos:{grande:nqE,chica:paso}}],
['19a grande: pasa la mano (14-21, R R S A)',{...h19,marcador:s(14,21),lance:'grande',turno:1,apuesta:null,log:[...L19,e(0,'grande','paso')],hechos:{},filtro:f19}],
['19b pares: la mano envida 2',{...h19,marcador:s(14,21),lance:'pares',turno:1,apuesta:V(0),filtro:f19,hechos:{grande:q(2),chica:paso},log:[...g19,e(0,'pares','envido',{n:2})]}],
['19c juego: la mano envida 2',{...h19,marcador:s(14,21),lance:'juego',turno:1,apuesta:V(0),filtro:f19,hechos:{grande:q(2),chica:paso,pares:q(2)},log:[...g19,e(0,'pares','envido',{n:2}),...dec('juego',[1,1,1,0]),e(0,'juego','envido',{n:2})]}],
['20a grande: envida 2 el de la izquierda... (25-25, R C S A)',{...h20,marcador:s(25,25),lance:'grande',turno:3,apuesta:V(2),log:[...g20,e(2,'grande','envido',{n:2})],hechos:{}}],
['20b chica: todos pasan',{...h20,marcador:s(25,25),lance:'chica',turno:3,apuesta:null,log:[...g20,e(2,'grande','envido',{n:2}),...pasan('chica')],hechos:{grande:q(2)}}],
['20c juego: órdago de la mano',{...h20,marcador:s(25,25),lance:'juego',turno:3,apuesta:O(0),hechos:{grande:q(2),chica:paso,pares:paso},log:[...g20,e(2,'grande','envido',{n:2}),...pasan('chica'),...dec('pares',[0,1,1,0]),e(1,'pares','paso'),e(2,'pares','paso'),...dec('juego',[1,0,0,1]),e(0,'juego','ordago')]}],
['21a grande: todos pasan (26-38, R 7 7 4)',{...h21,marcador:s(26,38),lance:'grande',turno:3,apuesta:null,log:[...m21,...pasan('grande')],hechos:{}}],
['21b chica: todos pasan (27-38)',{...h21,marcador:s(27,38),lance:'chica',turno:3,apuesta:null,log:[...m21,...pasan('grande'),...nqo('grande'),...pasan('chica')],hechos:{grande:nqN}}],
['21c pares: pasa el rival (28-38)',{...h21,marcador:s(28,38),lance:'pares',turno:3,apuesta:null,log:[...m21,...pasan('grande'),...nqo('grande'),...pasan('chica'),...nqo('chica'),...dec('pares',[0,0,1,1]),e(2,'pares','paso')],hechos:{grande:nqN,chica:nqN}}],
['10a grande: hablas primero (27-23, R R 7 A)',{...h10,marcador:s(27,23),lance:'grande',turno:0,apuesta:null,log:[corto(1)],hechos:{}}],
['10b grande: pasas y envida el que corta',{...h10,marcador:s(27,23),lance:'grande',turno:0,apuesta:V(1),log:[corto(1),e(1,'grande','envido',{n:2})],hechos:{}}],
['10c pares: pasas y os envidan (27-24)',{...h10,marcador:s(27,24),lance:'pares',turno:0,apuesta:V(1),hechos:{grande:q(2),chica:nqE},log:g10}],
['10d punto: hablas primero',{...h10,marcador:s(27,24),lance:'punto',turno:0,apuesta:null,hechos:{grande:q(2),chica:nqE,pares:q(2)},log:[...g10,...dec('juego',[0,0,0,0])]}],
];
const f=process.argv[2];
for(const [n,c] of C){ if(f&&!n.startsWith(f))continue; const t=Date.now(),r=clasifica(c,{N:+process.argv[3]||16000});
 console.log(`\n${n}  gana lance ${r.ganaLance.map(x=>(x*100).toFixed(0)).join('/')}  ess ${r.ess} ${(Date.now()-t)/1000|0}s`);
 for(const [a,x] of Object.entries(r.cl)) console.log('  ',a.padEnd(9),x.partida.map(v=>(v*100).toFixed(1).padStart(5)).join(' '),' ',x.nota, JSON.stringify(r.sigue[a]));}
