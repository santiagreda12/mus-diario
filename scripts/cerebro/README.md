# Cerebro de rivales

Motor de reglas para que los rivales lean lo que haces y respondan según sus cartas, el marcador y su personalidad.
**Todas las manos se generan con él** (`generar-mano.js`): lo que hacen los rivales ya no se escribe a mano. La web
solo lee el árbol que sale; nada de esta carpeta se publica (`scripts/` está en `.assetsignore`).

| Archivo | Qué hace |
| --- | --- |
| `mus.js` | Valora manos de mus de 8 reyes (grande, chica, pares, juego, punto) y enumera manos posibles. |
| `cerebro.js` | Lectura (tus cartas y tu estilo, por Bayes) y decisión de cada rival. |
| `personalidades.json` | Parámetros de prudente, farolero y pegón. |
| `partida.json` / `tabla-partida.js` | Probabilidad de ganar la partida según el marcador y quién es mano (200.000 manos simuladas). |
| `motor.js` | Juega una mano de grande a juego con el cerebro en los rivales. |
| `generar-mano.js` | Genera el árbol de una mano para la web con el cerebro en los rivales (tus turnos, los de tu compañera, cantidades con `rangos`). Junta los nodos iguales. |
| `revisar.js` | Informe de una mano: qué responde cada rival en cada camino y por qué. |
| `validar.js` | Banco de pruebas: manos aleatorias (semilla fija) contra 7 estilos de jugador, dos de ellos fuera del modelo del rival. Mide en probabilidad de partida. |
| `mdf.js` | ¿Quiere lo bastante? Cuántos envites de 2, 5, 10 y órdagos a 0-0 quiere cada rival frente al mínimo para que un farol puro no salga rentable. |
| `busqueda.js` | Busca la estrategia sencilla que más le saca a cada rival. |
| `teorica.js` | jugada teórica desde la silla del jugador, en probabilidad de partida y contra tres mesas de rivales normales; clasifica cada opción en buena, también vale o error claro. |
| `teorica-prueba.js` | La pasa por 16 decisiones de cinco manos ya hechas. |
| `teorica-mano.js` | Pasa los pasos de la teórica de una mano por `teorica.js` y, con `--escribe`, deja en cada uno `tambien`, `vale`, `error` y `ante`. |
| `pruebas.js` | Comprobaciones en situaciones concretas (bloqueo, estilo, faroles, marcador, determinismo). |
| `validacion.md` | Último resultado de `validar.js`. |

## Uso

```sh
node scripts/cerebro/revisar.js content/hands/2026-12-04.json --comparar --html informe.html
node scripts/cerebro/revisar.js content/hands/2026-12-04.json --rivales 1=prudente,3=pegon --senas
node scripts/cerebro/validar.js --manos 600 --md scripts/cerebro/validacion.md
node scripts/cerebro/mdf.js --manos 400
node scripts/cerebro/busqueda.js --rival "cerebro prudente"
node scripts/cerebro/pruebas.js
```

Opciones de `revisar.js`: `--comparar` (las tres personalidades), `--rivales asiento=personalidad,...`,
`--senas` (los rivales se hacen señas), `--completo` (al responder también puedes resubir o echar órdago).
Una mano puede traer un bloque `"cerebro": {"rivales": {"1": {"personalidad": "pegon"}}, "senasRivales": true}`.

## Generar una mano

```sh
node scripts/cerebro/generar-mano.js content/hands/2026-12-04.json
```

Lee la mano (cartas, marcador, asientos, intro, `teorica`, `learn`) y reescribe `root` y `nodes`. Bloque opcional:
`"cerebro": {"rivales": {"1": {"personalidad": "prudente"}}, "previos": [...], "inicio": [...], "pilladas": [{"seat": 2, "sena": "duples", "quien": 1}]}`.
`previos` son bocadillos antes del primer lance («Mano corta», una seña de tu compañera); `inicio` es la premisa de la
mano, jugadas fijas del primer lance antes de tu primera decisión (`paso`, `envido`, `ordago`, y `palabra` para que tu
compañera te pase la palabra); el generador avisa de lo que habría hecho el cerebro. Las manos que empiezan en el mus
conservan sus nodos de mus y descarte (con `cartas`) y se genera cada rama con las cartas de esa rama. Con
`"reglas": {"real31": true}` vale la 31 real. A falta de una para las dos parejas, todo envite es órdago.
Las cifras por lance que ya tenía la mano mandan sobre las de `calc.js` (a veces se calcularon con la seña).
Los rivales no se hacen señas entre ellos; una seña pillada (tuya o de tu compañera) siempre es verdad. Señas:
duples, medias, pares, sin pares, 31, juego, sin juego, reyes, ases, ciego. Las lecciones salen en borrador.
A un envite o un órdago vuestro pueden contestar los dos rivales (Santi, 20-12): habla primero el que va detrás de quien
envidó; si no lo quiere, contesta su compañero (si juega el lance). Si ninguno lo quiere, dicen «No quiero» los dos; si
uno lo quiere, resube o echa órdago, contesta solo ese. Un `guion` con `aEnvite`/`aOrdago` vale para la pareja.
Cuando el rival te resube, la web usa `"envite"` (lo que envidaste tú en ese lance) en `scoreDelta` y `alFinal`.

### Tu compañera

Cuando os envidan, tu compañera contesta con el mismo cerebro (como prudente), viendo solo sus cartas y lo que se ha dicho en la mesa. Nunca echa ni ve un órdago sola (`ctx.sinOrdago`): eso lo decide el jugador. Las reglas de quién contesta están en `contestan` y `contestaSola` de `generar-mano.js`. `motor.js` (validación e informes) no usa esta norma: ahí responde siempre el jugador por la pareja.

## Cómo piensa un rival

1. **Lectura por pareja.** Parte de todas las parejas de manos que podríais llevar tú y tu compañera con las cartas
   que él no tiene (330 × 330 manos de mus distintas, sin cartas repetidas entre vosotros; si lleva tres reyes,
   quedan pocos: es el bloqueo). Tiene cuatro modelos de jugador (honesto, farolero, loco y miedoso) con la
   probabilidad de pasar, envidar 2, envidar 5 o más, querer, resubir o echar órdago según la fuerza de la mano; el
   órdago y las cantidades tienen su propia fila. Quien responde lo hace por la pareja: tu «quiero» puede venir de las
   cartas de tu compañera (`porCompanera`). Con todo lo que habéis hecho calcula a la vez el estilo más creíble y
   vuestras manos (Bayes). Decir «pares sí/no» y «juego sí/no» filtra.
2. **P.** Probabilidad de que su pareja gane el lance, con esa lectura y lo que sabe de su compañero.
3. **Decisión en probabilidad de ganar la partida.** Para cada acción calcula cómo queda la partida (tabla
   `partida.json`) si gana o pierde el lance, con lo que espera del resto de la mano (escenarios de los otros lances,
   con sus jugadas) y con lo que cree que vas a responder tú. Así el marcador entra solo: un órdago a 0-0 se ve con
   algo más de la mitad de opciones, y con el rival muy por delante solo con mano casi segura. Pasar también vale (la
   piedra en paso, o que envidéis vosotros).
4. **Carácter.** `margenQuerer` (cuánto más pide para querer, en partes de lo que se juega), `agresividad` (premio a
   envidar), `reparoOrdago` (ventaja de partida que pide para echar órdago), `envidoFuerte`, `farol` / `contrafarol`
   (cuántas veces se atreve a envidar o resubir sin mano cuando la cuenta dice que compensa), `esconde`.
5. **Defensa mínima.** Ante un envite de N a grande, chica o punto quiere siempre con el mejor 2/(N+1) de las manos
   (más `defensa`): así un farol con cualquier cosa no le saca piedras.
6. **Semilla.** Sin azar: una semilla fija por situación decide los faroles y, cuando las dos mejores opciones están
   a menos del 5 % de lo que se juega, cuál elige. Es la misma para todas las cantidades del turno.

Sesgo inicial (`tipos`): prudente 60 % honesto, farolero 40 %, pegón 25 %. Se puede forzar por mano con
`"ajustes": {"1": {"cree": "farolero"}}` (honesto, farolero, loco o miedoso).

`node scripts/cerebro/diferencias.js` mide en cuántas decisiones no coinciden las tres personalidades.

## Limitaciones conocidas

- Empieza en la grande: el mus y el descarte todavía no entran en la lectura (en las manos con mus, cada rama se
  genera como si la mano empezara en la grande con las cartas de esa rama).
- La fuerza de la mano va por 4 niveles (con saltos), y el modelo del jugador no mira aún la posición ni la cantidad
  exacta más allá de «2 a 4» y «5 o más».
- La tabla de partida se sacó con jugadores sencillos sin órdagos (orden de magnitud).
- La compañera, en `revisar.js`, juega una regla simple (envida con mano fuerte); en `validar.js` juega con el
  mismo estilo que el jugador.

## Página de pruebas

`node scripts/cerebro/construir-probador.js /tmp/probador.html` genera una página (un solo HTML con el cerebro,
las cartas y las manos) donde eliges cartas, personalidades y jugadas y ves qué responde cada rival y por qué,
y cómo habrían respondido los otros dos tipos de rival. Es privada: se abre en local o como artifact, no en la web.
