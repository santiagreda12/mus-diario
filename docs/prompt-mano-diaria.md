# Prompt: generar la mano del día de Mus Diario

Copia este archivo entero en Claude Code, rellena la sección **«La mano de hoy»** y envíalo. Claude Code generará el archivo `content/hands/AAAA-MM-DD.json`. Cuando lo subas a `main` con `"draft": false`, la web lo publicará sola ese día a las 00:00 (hora de Madrid) en `https://mus-diario.es/play/AAAA-MM-DD`.

---

## Tu tarea

Eres el editor de manos de **Mus Diario** (mus-diario.es). Cada día se publica una mano de mus que el usuario juega decisión a decisión. Con la descripción de la sección «La mano de hoy», genera **un único archivo JSON** en `content/hands/AAAA-MM-DD.json` (aunque la fecha sea futura: la web no la enseña hasta ese día) que siga exactamente el formato de la referencia `content/hands/2026-11-30.json`.

Pasos, en este orden:

1. **Lee** `content/hands/2026-11-30.json` (la mano de referencia) y respeta sus nombres de campos.
2. **Comprueba la mano** con las reglas de la sección «Reglas». Si algo no cuadra (una carta repetida, una carta que no existe, un envite imposible, un marcador que no llega a 40), **para y pregunta** antes de escribir nada.
3. **Escribe la mano sin árbol**: cartas, marcador, asientos, `intro`, `reglas` si hace falta y el bloque `cerebro` (ver «Rivales: el cerebro»). Los rivales ya no siguen un guion escrito a mano: lo que hacen lo decide el cerebro.
4. **Genera el árbol** con `node scripts/cerebro/generar-mano.js content/hands/AAAA-MM-DD.json`. Escribe `root` y `nodes` con todas tus opciones y las de tu compañera, lo que contesta cada rival (a vuestro envite u órdago pueden contestar los dos: si ninguno lo quiere dicen «No quiero» los dos; si uno lo quiere, resube o echa órdago, contesta solo ese), los finales con el resultado real, `stats` de `calc.js` en cada nodo y una lección en borrador por opción. Tarda de unos segundos a varios minutos.
5. **Comprueba las probabilidades** de la jugada teórica con `node scripts/calc.js` (ver «Probabilidades»). No las estimes ni las redondees de memoria.
6. **Escribe la `teorica`, `best` y la lección**: `best` es el camino del árbol generado que sigue la teórica; repasa las lecciones en borrador que importen y escribe un texto de aprendizaje de 3 a 5 frases.
7. **Valida** con la lista de «Comprobaciones finales» y escribe el archivo. Si ya existe un archivo con esa fecha, pregunta antes de sobrescribirlo.
8. Al terminar, resume en 5 líneas: la fecha, la jugada teórica y su probabilidad, el resultado real de cada rama y cualquier supuesto que hayas tenido que hacer.

---

## La mano de hoy (rellénalo tú)

```
Fecha:                AAAA-MM-DD
Título (máx. 40 car.): 
Marcador:             nosotros __  ·  ellos __  ·  partida a 40
Tu asiento:           postre / mano / segundo / tercero
Cartas (en orden de asiento, empezando por la mano):
  Asiento 0 · mano:      ____   (p. ej. Ro 3c Re 6b)
  Asiento 1:             ____
  Asiento 2:             ____
  Asiento 3 · postre:    ____
Piedras de 5 (quién las lleva en cada pareja): asiento _ y asiento _
Empieza en:           mus / grande / chica / pares / juego
Lo que ya ha pasado antes de tu primera decisión (opcional: «la mano corta», «la mano pasa», «te echan órdago a la grande», señas…):
  
Rivales (opcional: prudente / farolero / pegón; por defecto, prudentes):
  
Señas que han pillado los rivales (opcional: de quién y cuál):
  
Concepto que quieres enseñar (opcional):
  
Notas o intuición tuya sobre la jugada (opcional):
  
```

Si falta el palo de una carta, elige uno libre y dilo en el resumen. Si las cartas vienen por rango (AA44), recuerda que A puede ser As o 2 y R puede ser Rey o 3.

---

## Reglas (mus de 8 reyes)

- **Baraja**: 40 cartas, 4 palos (`o` oros, `c` copas, `e` espadas, `b` bastos). Rangos: `A 2 3 4 5 6 7 S C R` (S sota, C caballo, R rey). **Los treses son reyes y los doses son ases** a todos los efectos.
- **Código de carta**: rango + palo, p. ej. `Ro` (rey de oros), `3c` (tres de copas, cuenta como rey), `2e` (dos de espadas, cuenta como as). Las 16 cartas de la mesa deben ser distintas.
- **Asientos**: 0 = mano, 1, 2, 3 = postre. Equipos: 0 y 2 contra 1 y 3. **Los empates los gana el asiento más cercano a la mano** (el número más bajo).
- **Grande**: gana la mano más alta, comparando carta a carta de mayor a menor (R > C > S > 7 > 6 > 5 > 4 > A).
- **Chica**: gana la mano más baja, comparando carta a carta empezando por la más baja.
- **Pares**: duples (dos parejas o cuatro iguales) > medias (trío) > par. Entre duples, primero la pareja alta y luego la baja. Antes del lance cada jugador declara «pares sí / no».
- **Juego**: figuras valen 10, el As 1, el resto su número. Hay juego desde 31. Orden: 31, 32, 40, 37, 36, 35, 34, 33. Si nadie tiene juego se juega al **punto** (gana la suma más alta).
- **Envites**: solo hay envite en pares o en juego si **los dos equipos** tienen la jugada. Si solo la tiene un equipo, se la apunta sin apuesta. No inventes órdagos imposibles: si la mano los pide, explícalo en `notes`.
- **No querer** da al que envida 1 punto (o lo envidado antes, si había). Un **órdago querido** se resuelve en el acto y decide la partida.
- **Recuento al final**: un lance querido da lo envidado; un lance en paso da 1 en grande y chica. Pares y juego en paso dan solo las jugadas. Pares: par 1, medias 2, duples 3 por jugador del equipo ganador. Juego: 31 vale 3 y cualquier otro valor 2, por jugador del equipo ganador. **Punto**: vale 1 para quien lo gana, como una jugada: en paso 1, visto lo envidado + 1, y si no se quiere, quien envidó cobra 1 por el «no quiero» y 1 por el punto («punto y miedo»). Si un envite de pares o de juego **no se quiere**, ese lance lo gana quien envidó: cobra el «no quiero» y, al recuento, sus propias jugadas (las de la otra pareja no cuentan aunque fueran mejores).
- **Partida a 40.** Gana quien llegue primero, comprobando en orden de lances.
- **Lo que ve el jugador**: solo sus cartas. La compañera y los rivales van boca abajo hasta el final (`visible: false`).
- **Piedras**: en cada pareja, las piedras de un jugador valen 5 y las del otro 1. Indica quién lleva las de 5 en `piedras.valen5` (un asiento por pareja) y el resto en `piedras.valen1`.

---

## Formato del archivo

Campos de primer nivel (todos obligatorios salvo `notes`):

| Campo | Contenido |
| --- | --- |
| `date` | `AAAA-MM-DD`, igual que el nombre del archivo |
| `variant` | `"8reyes"` |
| `draft` | `true` mientras Santi no la apruebe; `false` para publicar |
| `title` | Título corto, sin destripar la solución |
| `intro` | 2–3 frases: marcador, tu asiento y tus cartas, lo que no sabes |
| `score` | `{ "nosotros": n, "ellos": n, "objetivo": 40 }` antes de la mano |
| `piedras` | `{ "valen5": [asiento, asiento], "valen1": [asiento, asiento] }` |
| `player` | Asiento del jugador (normalmente 3) |
| `seats` | 4 objetos: `seat`, `team`, `name`, `role` (`mano`, `postre` o vacío), `cards` (4 códigos), `visible` |
| `startAt` / `root` | Lance inicial / id del primer nodo |
| `concept` | Identificador corto de la ficha de aprendizaje, en minúsculas y con guiones |
| `nodes` | El árbol (ver abajo) |
| `teorica` | La jugada teórica: un plan por lance que no depende de lo que hagan los rivales en esta mano (ver abajo) |
| `objetivo` | Lo que demuestra que has leído la mano; da 80 de los 100 puntos (ver abajo). Solo se enseña al final |
| `best` | El camino del árbol generado que sigue la jugada teórica, como lista `"nodo:etiqueta de la opción"` (sin cantidades salvo que importen) |
| `cerebro` | Cómo juegan los rivales: personalidad, premisa y señas pilladas (ver «Rivales: el cerebro») |
| `learn` | `{ "title", "body" }`: la lección del día |
| `notes` | Opcional: aclaraciones de reglas para Santi. Se ve al final, debajo de la jugada teórica: no escribas «Objetivo: …» ni expliques cómo juegan los rivales. Lo mismo en `learn` y `teorica`: nada de «te lo ven», «no quieren» o piedras finales que dependan de lo que hagan los rivales en esta mano |
| `corte` | Opcional: `"nosotros"` si no hubo mus porque cortáis vosotros (la web dice «Cortáis» en vez de «Mano corta»). Ejemplo: mano del 18-12 |
| `reglas` | Opcional: variantes que solo valen en esta mano. `{ "real31": true }` = vale la **31 real** (tres sietes y una figura ganan a cualquier otra 31; cobra 3 como cualquier 31). La web lo avisa en la presentación. Calcula con `--31real` |

**Nodo `decision`**: `type`, `lance`, `events` (lista de `{ seat, say, style?, clear? }` que se reproducen en orden; `style: "ordago"` pinta el bocadillo en rojo, `clear: true` borra los anteriores), `prompt` (la pregunta, en segunda persona), `hint` (una frase de contexto neutra: tus cartas, el marcador, una seña), `options` y `stats`. **Norma de Santi**: durante la mano (`prompt`, `hint`, `events`) nunca va estadística ni nada que ayude o incline la decisión («la ganas un 92 %», «un no quiero les da la partida», «¿Farol?», «la chica ya la tiene ella»). Eso va al final: lecciones, `teorica`, `learn`.

**Turno de la compañera** (norma de Santi, 23-12): el jugador decide por su compañera solo cuando ella abre un lance, sin envite encima (`generar-mano.js` crea su turno solo). Cuando os envidan contesta ella con sus cartas, y lo hace el cerebro. Si tú también juegas el lance, dice «Yo lo quiero», «Yo subiría» o «Paso la palabra» (no lo quiere, o sus cartas son flojas: cree que lo ganáis menos de la mitad de las veces, o solo lleva un par de pitos o de cuatros) y sigues tú: si ella lo quiere, el envite queda visto y eliges «Lo vemos», «Resubo» u «Órdago»; si no, contestas tú. Si no lo juegas, contesta ella del todo («Quiero», «N más», «No quiero»). Si contestas tú primero y dices «No quiero», aún puede quererlo ella. A una resubida contesta primero quien envidó (si el envite era tuyo o «por mí», solo tú). Ella nunca echa ni ve un órdago por su cuenta: lo decides tú, también por ella si es la única de los dos que juega el lance. Mus, corte y descarte de ella siguen automáticos. Su turno es un nodo `decision` con `"habla": <asiento de la compañera>`. La web avisa «Decides por tu compañera», ilumina su etiqueta y su bocadillo sale en su silla. El `prompt` termina en «¿Qué le dices?» y el jugador sigue sin ver sus cartas.
  - Los **botones** son lo que le dices tú: «Envida 2» (envida con sus cartas), «Envida por mí» (el generador la pone cuando ese lance lo llevas mejor tú), «Pasa», «Tiramos el órdago»; ante un órdago que solo puede contestar ella, «Velo» (con `"dice": "Quiero"`) y «No lo veas». Un botón de envite con número («Envida 2») cambia el número al elegir otra cantidad con «+».
  - Su **bocadillo** en el nodo siguiente es lo que dice ella en voz alta: «Vamos con {n}» o «{n} con las de mi compañero» (`{n}` lo rellena la web con la cantidad; si el envite llega a órdago, sale «¡Órdago!»). Ej.: `{ "seat": 2, "say": "{n} con las de mi compañero", "clear": true }`.

**Rivales: el cerebro** (`scripts/cerebro/`). Lo que hacen los rivales en cada lance lo decide el cerebro: lee sus cartas, lo que ha hecho cada jugador y el marcador, y elige lo que más probabilidad de ganar la partida le da según su personalidad. No escribas a mano lo que hacen los rivales. Se configura con el bloque `cerebro` de la mano:

```json
"cerebro": {
  "rivales": { "0": { "personalidad": "prudente" }, "2": { "personalidad": "pegon" } },
  "previos": [ { "seat": 0, "say": "Mano corta" } ],
  "inicio": [ { "seat": 0, "accion": "ordago", "say": "¡Órdago a la grande!" }, { "seat": 1, "accion": "palabra" } ],
  "pilladas": [ { "seat": 1, "sena": "duples", "quien": 2 } ]
}
```

- `rivales`: la personalidad de cada rival, `prudente`, `farolero` o `pegon` (por defecto `prudente`). Opcional `ajustes` para tocar sus parámetros. La web no enseña la personalidad.
- `previos`: bocadillos que salen antes del primer lance y no son jugadas (la mano corta, una seña de tu compañera…).
- `inicio`: la premisa de la mano, jugadas fijas del primer lance antes de tu primera decisión, en orden de mesa (`paso`, `envido` con `n`, `ordago`; `palabra` = tu compañera te pasa la palabra y contestas tú). Si la premisa sigue en otros lances («te echan órdago a la grande, a la chica y a los pares»), añade `lance` a la jugada, p. ej. `{ "seat": 3, "lance": "chica", "accion": "ordago" }`: se aplica cuando ese rival habla en ese lance sin envite encima, sea cual sea el camino. Úsalo solo cuando la mano se base en esa jugada: el generador avisa de lo que habría hecho el cerebro.
- `guion` (excepcional, solo si Santi lo pide para una mano): lo que hacen los rivales en un lance entero, sin cerebro. `{ "grande": { "habla": { "1": "paso", "3": "ordago" }, "aEnvite": "ordago", "aOrdago": "noquiero" } }`: `habla` = qué hace cada rival cuando le toca sin envite encima, `aEnvite` = qué contesta a vuestro envite, `aOrdago` = qué contesta a vuestro órdago. `aEnvite` también puede ir por cantidad: `[{ "hasta": 2, "accion": "noquiero" }, { "accion": "quiero" }]` (el primero cuyo `hasta` cubra lo envidado en total; sin `hasta` cubre el resto). El resto de lances los sigue jugando el cerebro. Ejemplos: manos del 13-12 y del 18-12 (farol pequeño en chica y pares que no ven, y si vas a más o al órdago te lo ven).
- `companera: "pasa"` (excepcional, solo si Santi lo pide para una mano): tu compañera pasa siempre sola y no decides por ella. Ante un envite te pasa la palabra si hablas en ese lance; si no, no lo quiere. Un lance que se juega entero sin decisión tuya (p. ej. el juego cuando no llevas) lo reproduce la web antes del final, y su «no quiero» va en `aparte` de tu última opción. Si guionizas solo una parte de un lance, p. ej. `{ "grande": { "aOrdago": "noquiero" } }`, el resto lo decide el cerebro. Ejemplo: mano del 17-12.
- `companera: "sola"` (Santi, 20-12: úsalo en las manos nuevas): además de la norma general, en un lance en el que tú no hablas (pares o juego que no llevas) también lo abre ella sola con sus cartas, en vez de decidir tú a ciegas. No lo pongas si la mano va de lo que le dices en ese lance porque sabes lo que lleva (mano del 23-12, seña de 31). Ejemplo: mano del 20-12.
- Lo que juega ella sola lo reproduce la web antes de tu siguiente decisión (o del final). Sus puntos van en `aparte` de tu última opción: `{ "lance", "nosotros" | "ellos": N }` si es un «no quiero» y con `"visto": true` si se cobra en el recuento. Si aún no has decidido nada, van en `outcome.recuento` y `outcome.vistas` del final. No lo escribas a mano. En la `teorica` no pongas pasos de ella contestando a un envite: no los decide el jugador; explícalo en `si`.
- Nodo con `"pregunta": { "label": "¿Cuántos me quitas?", "seat": 2, "say": "Dos", "pista": "…" }` (excepcional): sale un botón para preguntar a tu compañera antes de decidir; ella contesta en su bocadillo y la pista se añade bajo la pregunta.
- `pilladas`: señas tuyas o de tu compañera que un rival ha pillado (`seat` = quién hace la seña, `sena` = `duples`, `medias`, `pares`, `pareja`, `sin pares`, `31`, `juego`, `sin juego`, `reyes`, `ases` o `ciego`, `quien` = el rival que la pilla; sin `quien`, la pillan los dos). Una seña pillada siempre es verdad. Los rivales no se hacen señas entre ellos.
- Manos que empiezan en el mus: los nodos de mus y descarte se escriben a mano (con `cartas` en cada rama, como en la mano del 05-12); el generador conserva esos nodos y genera con el cerebro cada rama que sale de ellos, con las cartas de esa rama. En la primera decisión de cada rama, los avisos hasta «Corto» se conservan.
- A falta de una para las dos parejas, cualquier envite es un órdago: el generador solo ofrece pasar u órdago.
- Límites: el cerebro empieza a leer en la grande (no saca nada del mus ni del descarte) y los envites de los rivales son de 2 (o de 5 si su personalidad lo pide).

Para que un cambio en el cerebro llegue a las manos publicadas, hay que volver a generarlas.

**`teorica`**: la jugada teórica es lo que se debe hacer con estas cartas en cualquier partida, no lo que mejor sale contra el guion de los rivales de esta mano. Nada de «envida 5 porque te lo ven»: envites sin cantidad salvo que la cantidad sea parte de la teoría, y nada de piedras finales. Formato:

```json
"teorica": {
  "resumen": "Una o dos frases con la idea de la mano.",
  "pasos": [
    { "lance": "grande", "accion": "paso", "jugada": "Paso", "porque": "Por qué, en una o dos frases." },
    { "lance": "grande", "seat": 2, "accion": "envido", "jugada": "Envido",
      "si": [ { "cuando": "Si se lo ven", "haces": "la grande se cobra al final" } ],
      "porque": "…" }
  ]
}
```

Un paso por cada decisión del plan, en orden de mesa. `seat` solo si decide la compañera. `accion` (la misma palabra que en las opciones) sirve para que la web diga «¡Has seguido la jugada teórica!»; déjala fuera si el paso no es una decisión. `si` recoge qué hacer según respondan (te lo ven, no lo quieren, te envidan más, te echan órdago). La web añade a cada paso del jugador la probabilidad de ganar ese lance. Si en un paso otra jugada vale igual (p. ej. envidar o pasar están parejos), añade `"tambien": ["paso"]` con esas acciones: en «Tu primer intento» sale «✓ También vale» y cuenta como acierto. Lo decide Santi en cada mano.

**Cómo se ve la teórica** (Santi, 24-12: menos texto, rápida de ver): una fila por lance con `jugada`, el % de ganar el lance y si acertaste. El `porque`, los `si` y lo que «también vale» solo salen al tocar la fila. Si el jugador falla el lance, el motivo sale a la vista: «Arriesgas de más» o «Te quedas corto» y las primeras frases del `porque`, así que empieza por la razón de peso. Si esas frases no explican el fallo, añade al paso `"fallo": "…"` (una o dos frases) y sale eso. Así que `jugada` va en 1 a 4 palabras (lo condicional, en `si`, o en un paso cuya `jugada` empiece por «Si …») y `porque` en una frase corta. El único párrafo a la vista es `learn.body`: que se entienda solo. `resumen` se guarda pero no se enseña; `notes` y las tablas van plegadas en «Cifras y reglas de esta mano».

**Un plan distinto según lo que elijas** (Santi, 26-12, mano 28-12): si una decisión del principio cambia tu sitio en la mesa, la teórica de después no puede ser la misma. `"tras": [{ "nodo": "mus", "opcion": "Paso la baraja", "resumen", "pasos": [...] }]` dentro de `teorica` pone otro plan completo (también con su paso de mus) a quien eligió esa opción. Para calcularlo: `teorica-mano.js … --tras 0`. Y en los dos caminos se tiene que poder conseguir el objetivo siguiendo su plan.

**Teórica laxa** (Santi, 22-12): la teórica no es tajante. Cada paso dice también qué otras jugadas valen y cuáles son un error claro: `"tambien"` (tan buena como la del plan), `"vale"` (también vale: más prudente o más atrevida), `"error"` (error claro) y `"ante"` (`"envite"` u `"ordago"`, lo que os habían echado). Lo que no sale en ninguna lista no lleva marca. Se calculan solas: `node scripts/cerebro/teorica-mano.js content/hands/AAAA-MM-DD.json --escribe` (si la mano tiene normas, una vez con `--norma` para cada una). Tarda unos minutos; añade antes en `SABES` lo que te haya dicho tu compañera. Revisa el resultado: si avisa de que no está de acuerdo con la jugada del plan, díselo a Santi, y que los `porque` no llamen mala a una jugada que vale. No cambia el `objetivo` ni los puntos.

**Opción**: `label` (como se dice en la mesa: «Lo veo», «No quiero», «Envido», «Paso», «Mus», «Corto»), `action` (`quiero`, `no_quiero`, `envido`, `ordago`, `paso`, `mus`, `corto`, `descarte`), `next` (id de nodo), `scoreDelta` opcional (`{ "ellos": 1 }` cuando un «no quiero» da puntos) y `lesson` (una frase que explica la opción sin moralina).

**Envites de cantidad**: el botón de una opción `envido` envida 2 por defecto, y con el «+» el jugador elige de 3 a 40. Si la cantidad llega a lo que le falta para 40, la web sigue la opción `ordago` del nodo. Si no, sigue `next`, salvo que la opción tenga `rangos`: `[{ "hasta": 5, "next": "nodo_si_3_a_5", "scoreDelta": {...} }, { "next": "nodo_si_mas" }]` (el primero cuyo `hasta` cubra la cantidad; sin `hasta` cubre el resto). Úsalo solo cuando la respuesta del rival cambie con la cantidad. Los envites de los rivales se escriben en `events` con su cantidad, por ejemplo `{ "seat": 2, "say": "Envido 5" }`, y lo que vale su «no quiero» va en el `scoreDelta` de la opción. Cuando el rival envida, puedes dar al jugador cuatro opciones: «Lo veo» (`quiero`), «No quiero» (`no_quiero`), «Resubo» (`resubo`) y «Órdago» (`ordago`). El botón «Resubo» resube 2 por defecto y el «+» deja elegir cuánto más; pon en `apuesta` lo que ya hay envidado para que la web sepa cuándo la resubida llega a 40 y pasa a ser órdago. La respuesta del rival a la resubida va en el nodo `next` (o en `rangos` si cambia con la cantidad), y el bocadillo del jugador en ese nodo se escribe «Resubo» (la web pone «2 más», «5 más»…). Si el rival ve la resubida y se cobra al final, usa `"alFinal": { "nosotros": "cantidad+2" }`: «cantidad» es lo resubido y «+2» lo que ya había envidado. En `best` la cantidad va al final también al resubir, por ejemplo `"pares_paso:Resubo:3"`.

**`stats`** de un nodo `decision`:
- `lance`: probabilidad de ganar ese lance si se ve, `{ "solo_tu_mano": %, "con_senas": % }` (`con_senas` es para una función futura; usa la mano de la compañera).
- `options`: para cada etiqueta, probabilidad de **ganar la partida** si eliges esa opción y después juegas lo mejor posible. Un «No quiero» que lleva a otro órdago vale lo que valga la mejor opción del nodo siguiente; uno que hace perder la partida vale 0.

**Nodo `end`**: `type: "end"`, `reveal: true`, `lance`, `outcome` (`winner` y `score` final), `highlight` (lista de `[asiento, [índices de cartas]]` con las cartas que deciden el lance, para marcarlas en dorado) y `text` (una frase con el porqué, nombrando las cartas). En los finales de recuento el `text` dice quién gana cada lance y con qué cartas, **sin cifras**: la web desglosa debajo los puntos de la mano de cada pareja («Vosotros: 9 = 1 de la chica no querida, 5 de los pares vistos y 3 de tus dúplex»), sacados de lo que se apuntó en cada lance, de `outcome.recuento` y de las cartas. `node scripts/textos-recuento.js` quita las cifras de textos antiguos.

**Recuento por lances**: si el final se decide en el recuento y el orden importa (quién llega antes a 40), usa `"winner": "auto"` y `"recuento"` por lance, p. ej. `{ "pares": { "ellos": 3 }, "juego": { "nosotros": 3 } }`. La web suma en orden grande, chica, pares y juego (o punto) lo que quedó para el final (`alFinal` de cada lance) más ese recuento, y gana quien llegue antes a 40. Por eso una grande en paso se apunta con `alFinal` en la opción «Paso».

**`objetivo`** (Santi, 17-12): la puntuación ya no premia calcar la teórica (eso da solo el ✓ dorado de «jugada de libro»). Cada mano tiene un objetivo, lo que de verdad hay que leer en ella, y da 80 de los 100 puntos; 10 más por sacar las piedras que pide y 10 por jugarla el día que sale. Tres formas:

```json
"objetivo": { "texto": "No ver el órdago a la grande y echar tú el órdago a los pares", "pasos": [ { "lance": "grande", "seat": 1, "accion": "no_quiero" }, { "lance": "pares", "accion": "ordago" } ] }
"objetivo": { "texto": "Sacar más piedras que el rival", "tipo": "piedras", "piedras": 10 }
"objetivo": { "texto": "Quitarles la mano: sacar al menos 3 piedras más que ellos", "tipo": "piedras", "ventaja": 3, "piedras": 5 }
"objetivo": { "texto": "Ganar la partida", "tipo": "ganar" }
```

`pasos` usa el formato de los pasos de la teórica (`lance`, `seat`, `accion`, `tambien`, `opcion`, y `hasta`: N si envidar más de N es fallar, como en la mano del 18-12) y se evalúa igual, como pareja. Cada lance es una parte: con dos lances, 40 + 40. Una parte se consigue si llegasteis a decidir en ese lance y no fallasteis ninguno de sus pasos (un «no lo veas» sin órdago no la estropea). Elige 1 o 2 lances, las decisiones clave, no todo el plan. `tipo: "piedras"` vale para manos de poca lectura (Gallegos) y, con `ventaja` (sacar al menos N piedras más que el rival), para manos en las que hay varias formas buenas de jugar (Santi, 19-12: el objetivo no debe ser tan cerrado; mano del 18-12). Elige N con el recorrido de todos los caminos y sé laxo (Santi): en mus no hay una única decisión buena y el cerebro no es perfecto ni del todo realista, así que el objetivo solo debe dejar fuera a quien no lee la mano (p. ej. pasarlo todo o irse al órdago de farol), no a quien juega distinto de la teórica. `piedras` (opcional) = piedras mínimas para los 10 puntos de piedras; sin él, basta sacar más que el rival o ganar la partida. Comprueba que el camino de `best` consigue el objetivo.

**Manos con dos normas** (Santi, 22-12, mano «Perete»): cuando una regla se juega distinto según la mesa, el jugador la elige al empezar (un botón por norma en la presentación). Campo `"normas": [{ "id", "boton", "texto", "root", "startAt"?, "best", "teorica", "objetivo", "descartes"?, "learn"? }, …]`: cada norma tiene su árbol (sus nodos van en el mismo `nodes`, con otro prefijo, p. ej. `sin_`), su teórica, su objetivo y su lección. `normasIntro` es la frase que va encima de los botones. El `startAt` de la mano dice cómo empieza para todos (p. ej. la mano corta); el de la norma, si se juega el descarte. Copia arriba los campos de la primera norma (`root`, `best`, `teorica`, `objetivo`, `learn`). El intento guarda `norma` y se puntúa con la suya; `comprobar-manos.js` revisa cada norma por separado. Genera un árbol por norma con `generar-mano.js` y júntalos (ver `/mnt/project-files/musdiario/build-2026-12-22.js`). Con una norma mucho más difícil, su objetivo puede ser perder poco: `"ventaja": -N` = que no os saquen más de N piedras (las 10 de piedras se dan si se cumple). Si la norma se elige **antes de ver las cartas** (mano 27-12 «Mus revuelto»), pon `"tapadas": true`: tus cartas salen boca abajo en la presentación y el primer nodo de cada norma trae su reparto completo en `"cartas"` (los cuatro asientos).

**Manos con descarte** (empiezan en el mus, `"startAt": "mus"`): el nodo del descarte es una `decision` con `lance: "mus"` y una opción `descarte` por cada forma de quedarse (`label`: «Rey y Caballo», «Solo el Rey»…). Cualquier nodo (`decision` o `end`) puede llevar `"cartas": { "2": ["Re", "Cc", "6o", "Rb"] }`: al llegar a él, esos asientos pasan a tener esas cartas (lo que robas tú y lo que roban los demás). Se roba del mazo en orden (mano, 1, 2, postre), así que lo que pide el jugador cambia lo que le llega al postre. En cada camino no puede haber cartas repetidas en la mesa (`comprobar-manos.js` lo revisa). En `teorica`, un paso de descarte lleva `"opcion"` con el `label` correcto. La tabla del final sale del campo `"descartes": { "filas": [{ "quedas", "pides", "pares", "juego", "ambos", "mejor"? }], "nota"? }`, con cifras de `node scripts/descartes.js RC7A RC R RC7` (mano y, detrás, con qué te quedas en cada opción).

**Mirar y decidir al final** (Santi, 23-12, mano del 26-12): los primeros lances se juegan solos, tú miras lo que hace cada uno y tomas una sola decisión. El árbol es corto y se escribe a mano (no pasa por `generar-mano.js`): el primer nodo lleva en `events` todo lo que se dice desde el mus. En un bocadillo, `"lance": "chica"` cambia el lance que se está jugando y `"cierra": "chica"` lo da por acabado. Lo que deja cada lance va en `"jugado": [{ "lance": "grande", "estado": "paso", "nosotros": 1 }, { "lance": "chica", "estado": "noquiero", "ellos": 1 }]` (`paso` y `visto` se cobran en el recuento; `noquiero`, al momento). El `hint` puede recordar lo que ha pasado, sin interpretarlo. La lectura (cuánto cambia la probabilidad con lo visto) va al final. Builder: `musdiario/build-2026-12-26.js`; cuentas: `musdiario/mc-2026-12-26.js`.

**Mus corrido y sin señas** (Santi, mano del 28-12): la primera mano de la vaca (0-0). Quien quiere mus pasa la baraja al de su derecha; quien no, corta y **es mano**; hasta que alguien corta no hay señas. Campo `"corrido": { "empieza": 0 }` = asiento donde empieza la baraja (a la derecha de quien reparte): la web explica la norma en la presentación, no enseña mano ni postre hasta el corte y mueve la baraja. Un bocadillo con `"mazo": 1` la lleva a ese asiento («Paso la baraja»). El primer nodo de cada rama lleva `"mano": <asiento de quien corta>`: `generar-mano.js` juega esa rama con esa mano y en la web cambia al sonar «Corto». El `role` de `seats` es el de la rama de la teórica (lo usa `teorica-mano.js`). Las señas, siempre después del «Corto». Scripts: `musdiario/{base,generar-ramas,build,mc,probar}-mus-corrido.js`.

**Mus visto** (mano del 19-12): si al repartir se ve una carta, la mano puede dar «mus visto»: todos descartan una vez, en orden de mesa, sin opción de cortar, y quien quiera se queda servido (opción `descarte` con `label` «Servido», sin `cartas` nuevas para ti). Después la mano corta: el primer nodo de cada rama lleva los avisos de cuántas pide cada uno y termina en `{ "seat": 0, "say": "Corto", "clear": true }` (Santi, 19-12). La carta vista va en `"vista": [{ "seat": 2, "carta": "Re" }]`: la web la deja boca arriba en la mesa, delante de ese jugador, hasta el final. Las cifras por lance con la carta vista: Monte Carlo propio (calc.js no la admite), p. ej. `musdiario/mc-2026-12-19.js`.

La tabla puede cambiar de cabecera (`"titulo"`, por defecto «Te quedas con»), de etiqueta de la mejor fila (`"pill"`, por defecto «Mejor descarte») y de columnas con `"columnas": [{ "campo", "titulo", "tipo"? }]` (`tipo: "n"` = número tal cual, `"saldo"` = piedras con signo, sin tipo = porcentaje), p. ej. «Ligas juego», «Ganas la grande», «Piedras de media» en la mano del 19-12. Si dos descartes valen igual, el paso de la teórica (y del objetivo) lleva `"tambien": ["otro label"]` junto a `opcion`.

**Algo que no se puede hacer** (Santi, 26-12, mano del 29-12 «Señas parciales»): si la mano enseña una ilegalidad jugándola, lleva `"aviso": { "titulo", "texto", "fin"?, "porque", "tabla"? }`. `texto` sale en la presentación, `fin` al acabar, `porque` en un recuadro rojo encima de la teórica y `tabla` (`columnas`, `filas`, `nota`) en «Cifras y reglas de esta mano». La seña `dos reyes` de `cerebro.pilladas` se lee como manda el reglamento: un par de reyes y nada más, así que es la única que puede engañar a un rival. Builder: `musdiario/senas-parciales/`.

**Señas**: una seña de la compañera es un evento con `"style": "sena"`, p. ej. `{ "seat": 0, "say": "Seña: ciego", "style": "sena" }`. Sale encima de su bocadillo, con borde dorado discontinuo. Cuéntala también en el `hint`.

---

## Probabilidades

Se calculan **de forma exacta** enumerando todas las manos posibles de las cartas que el jugador no ve, con 8 reyes y empates para la mano. Usa el script `scripts/calc.js` (copia de `musdiario/calc.js`):

```bash
node scripts/calc.js --seat 3 --me AA44 --partner 54SS --real RRR6,54SS,CCAA,AA44
# si la mano lleva "reglas": { "real31": true }, añade --31real
```

- `--me`: tus cartas por rango. `--partner`: las de tu compañera (para `con_senas`). `--real`: las cuatro manos en orden de asiento, para confirmar quién gana cada lance.
- En pares usa la línea «ganamos pares | los dos rivales dicen pares sí» cuando los rivales hayan declarado pares antes de decidir.
- Copia las cifras con un decimal (97,86 % → `97.9`).
- Tarda unos 20 segundos. Si la mano empieza en el mus con descartes, calcula las probabilidades **después** del descarte que ve el jugador.

---

## Estilo de los textos

- Español de España, tuteando al jugador, frases cortas.
- Vocabulario de mesa: «órdago», «lo veo», «no quiero», «envido», «mano», «postre», «duples», «medias», «la chica», «la grande».
- El `title` y el `intro` no destripan la solución.
- Las lecciones distinguen **decisión** (lo que era mejor con lo que sabías) de **resultado** (lo que pasó con las cartas reales). A veces la buena decisión pierde: dilo.
- Si Santi añade una nota de intuición, inclúyela en `learn.body` como contrapunto a la estadística.

---

## Comprobaciones finales

- [ ] El nombre del archivo y `date` coinciden y la fecha no existe ya (o Santi ha dicho que se sobrescriba).
- [ ] 16 cartas distintas, 4 por asiento, todas con código válido.
- [ ] Ningún envite imposible (pares o juego solo si los dos equipos lo tienen).
- [ ] El árbol sale de `generar-mano.js` (no hay jugadas de rivales escritas a mano fuera de `cerebro.inicio`).
- [ ] `best` sigue la `teorica` en el árbol generado y la web dice «¡Has seguido la jugada teórica!» al recorrerlo.
- [ ] `objetivo` con `texto` y 1-2 lances clave (o `tipo: "piedras"`), y `best` lo consigue.
- [ ] `teorica` tiene un paso por decisión del plan, sin cantidades ni piedras que dependan de lo que hagan los rivales en esta mano; si decide la compañera, el paso lleva su `seat`.
- [ ] Las lecciones en borrador que se leen en el camino de `best` están revisadas.
- [ ] `node scripts/comprobar-manos.js` termina con «Todo bien».
- [ ] El JSON es válido (`node -e "JSON.parse(require('fs').readFileSync('content/hands/AAAA-MM-DD.json','utf8'))"`).
- [ ] `draft: true` salvo que Santi haya pedido publicarla.

---

## Ejemplo

La mano del 30 de noviembre de 2026 (`content/hands/2026-11-30.json`) es la referencia de formato: postre con A A 4 4, 35-37, la mano corta y te echa órdago a la grande (premisa en `cerebro.inicio`); a partir de ahí juega el cerebro. La de Castellanos (`2026-12-04.json`) es el ejemplo de mano generada entera por el cerebro, y la del 05-12 el de una mano con mus y descarte.
