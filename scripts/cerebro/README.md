# Cerebro de rivales (prueba interna)

Motor de reglas para que los rivales lean lo que haces y respondan según sus cartas, el marcador y su personalidad.
**De momento no se usa en la web**: sirve para revisar cómo jugarían los rivales en cualquier mano. Nada de esta
carpeta se publica (`scripts/` está en `.assetsignore`).

| Archivo | Qué hace |
| --- | --- |
| `mus.js` | Valora manos de mus de 8 reyes (grande, chica, pares, juego, punto) y enumera manos posibles. |
| `cerebro.js` | Lectura (tus cartas y tu estilo, por Bayes) y decisión de cada rival. |
| `personalidades.json` | Parámetros de prudente, farolero y pegón. |
| `motor.js` | Juega una mano de grande a juego con el cerebro en los rivales. |
| `revisar.js` | Informe de una mano: qué responde cada rival en cada camino y por qué. |
| `validar.js` | Banco de pruebas: miles de manos aleatorias (semilla fija) contra 5 estilos de jugador. |
| `pruebas.js` | Comprobaciones en situaciones concretas (bloqueo, estilo, faroles, marcador, determinismo). |
| `validacion.md` | Último resultado de `validar.js`. |

## Uso

```sh
node scripts/cerebro/revisar.js content/hands/2026-12-04.json --comparar --html informe.html
node scripts/cerebro/revisar.js content/hands/2026-12-04.json --rivales 1=prudente,3=pegon --senas
node scripts/cerebro/validar.js --manos 2000 --md scripts/cerebro/validacion.md
node scripts/cerebro/pruebas.js
```

Opciones de `revisar.js`: `--comparar` (las tres personalidades), `--rivales asiento=personalidad,...`,
`--senas` (los rivales se hacen señas), `--completo` (al responder también puedes resubir o echar órdago).
Una mano puede traer un bloque `"cerebro": {"rivales": {"1": {"personalidad": "pegon"}}, "senasRivales": true}`.

## Cómo piensa un rival

1. **Lectura.** Parte de todas las manos que podrías llevar con las cartas que él no tiene (si lleva tres reyes,
   quedan pocos para ti: es el bloqueo). Tiene tres modelos de jugador (honesto, farolero, loco) con la probabilidad
   de pasar, envidar, querer o echar órdago según la fuerza de la mano. Con lo que habéis hecho tú y tu compañera
   calcula a la vez qué estilo es más creíble y qué manos lleváis. Decir «pares sí/no» y «juego sí/no» filtra.
2. **P.** Probabilidad de que su pareja gane el lance, con esa lectura y lo que sabe de su compañero.
3. **Decisión.** Envida si P supera su umbral; quiere si P supera el punto de equilibrio del envite más su margen;
   resube u órdago si va muy sobrado (el órdago, solo cerca del final de la partida o si va detrás). Si no querer te
   da la partida, quiere. El farolero (y un poco el pegón) envida sin cartas cuando os lee flojos; cuándo lo hace lo
   fija una semilla de la situación, así que es siempre igual.

Las personalidades cambian en:

- **Sesgo inicial** (`tipos`): qué estilo te suponen al empezar. Prudente: 85 % honesto; farolero: 45 %; pegón: 25 %.
  Por mano o en el probador se puede forzar con `"ajustes": {"1": {"cree": "farolero"}}` (honesto, farolero o loco).
- **Márgenes y umbrales**: cuánto necesitan para querer, resubir, envidar o echar órdago.
- **Rasgos**: `envidoFuerte` (el pegón envida 5 cuando va sobrado), `farol` y `contrafarol` (el farolero envida y
  resube sin cartas), `esconde` (el farolero pasa con mano muy buena para resubir después), `picado` (cada «no quiero»
  suyo en la mano le hace querer con menos), `ordagoTemprano` (el pegón echa órdagos aunque quede partida).

`node scripts/cerebro/diferencias.js` mide en cuántas decisiones no coinciden las tres personalidades (55 %; 82 % al
responder a un envite).

## Limitaciones conocidas

- Empieza en la grande: el mus y el descarte todavía no entran en la lectura.
- La compañera, en `revisar.js`, juega una regla simple (envida con mano fuerte); en `validar.js` juega con el
  mismo estilo que el jugador.
- Los envites del rival son siempre de 2 (más resubidas de 2 y órdago).
- La lectura supone que tus cartas y las de tu compañera son independientes (aproximación).

## Página de pruebas

`node scripts/cerebro/construir-probador.js /tmp/probador.html` genera una página (un solo HTML con el cerebro,
las cartas y las manos) donde eliges cartas, personalidades y jugadas y ves qué responde cada rival y por qué,
y cómo habrían respondido los otros dos tipos de rival. Es privada: se abre en local o como artifact, no en la web.
