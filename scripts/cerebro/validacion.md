# Banco de pruebas del cerebro de rivales

600 manos aleatorias por combinación (semilla fija), con marcadores de 0 a 38. «Partida» = puntos de probabilidad de ganar la partida que gana el rival por mano (más es mejor para él). Margen de error aproximado: ±0,7 puntos.

## Jugador honesto: Juega limpio: envida con mano fuerte, quiere con mano decente

| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -1.13 | -0.28 | — | 48 % | — | 14 % | 0 | 0 |
| cerebro prudente | 0.90 | 0.07 | — | 44 % | — | 30 % | 86 | 60 |
| cerebro farolero | 2.83 | 0.36 | — | 34 % | — | 33 % | 702 | 217 |
| cerebro pegón | 1.71 | 0.04 | — | 25 % | — | 39 % | 368 | 256 |

## Jugador farolero: Como el honesto, pero envida sin mano un 35 % de las veces

| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -1.59 | -0.41 | 64 % | 48 % | 68 % | 15 % | 0 | 0 |
| cerebro prudente | 0.21 | -0.03 | 65 % | 43 % | 70 % | 28 % | 70 | 77 |
| cerebro farolero | 4.21 | 0.58 | 66 % | 32 % | 83 % | 39 % | 644 | 226 |
| cerebro pegón | 1.39 | 0.14 | 59 % | 22 % | 87 % | 46 % | 346 | 265 |

## Jugador pegon: Envida y quiere con cualquier cosa

| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -1.33 | -0.28 | 62 % | 48 % | 74 % | 16 % | 0 | 0 |
| cerebro prudente | 0.97 | 0.31 | 64 % | 40 % | 69 % | 38 % | 39 | 82 |
| cerebro farolero | 1.93 | 0.16 | 61 % | 29 % | 83 % | 35 % | 603 | 253 |
| cerebro pegón | 2.11 | 0.31 | 55 % | 23 % | 87 % | 39 % | 303 | 291 |

## Jugador miedoso: Solo envida con mano muy fuerte

| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -0.86 | -0.22 | — | 20 % | — | — | 0 | 0 |
| cerebro prudente | 2.26 | 0.46 | — | 50 % | — | — | 119 | 37 |
| cerebro farolero | 7.90 | 1.37 | — | 30 % | — | — | 785 | 167 |
| cerebro pegón | 5.15 | 0.87 | — | 19 % | — | — | 402 | 234 |

## Jugador todo: Envida todos los lances, tenga lo que tenga (historia incoherente)

| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -1.87 | -0.37 | 64 % | 36 % | 71 % | — | 0 | 0 |
| cerebro prudente | 1.48 | 0.21 | 66 % | 38 % | 74 % | — | 21 | 105 |
| cerebro farolero | 2.05 | 0.14 | 63 % | 24 % | 87 % | — | 556 | 264 |
| cerebro pegón | 2.32 | 0.23 | 58 % | 17 % | 90 % | — | 274 | 320 |

## Jugador ordago: Fuera del modelo: echa órdago en todos los lances y lo quiere todo

| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -7.62 | -1.21 | 49 % | 91 % | 4 % | 4 % | 0 | 0 |
| cerebro prudente | 17.64 | 6.58 | 68 % | 71 % | 41 % | 39 % | 18 | 56 |
| cerebro farolero | 14.38 | 5.51 | 64 % | 64 % | 43 % | 43 % | 257 | 115 |
| cerebro pegón | 16.44 | 6.35 | 73 % | 55 % | 54 % | 53 % | 120 | 116 |

## Jugador porcomp: Fuera del modelo: juega con las cartas de los dos (envida y quiere por su compañera)

| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -0.24 | -0.15 | 50 % | 46 % | 57 % | 14 % | 0 | 0 |
| cerebro prudente | -0.21 | -0.27 | 38 % | 42 % | 69 % | 33 % | 77 | 69 |
| cerebro farolero | -1.97 | -0.71 | 34 % | 30 % | 77 % | 31 % | 670 | 238 |
| cerebro pegón | -2.29 | -0.90 | 20 % | 22 % | 90 % | 44 % | 342 | 278 |

## ¿Quiere lo bastante? (mdf.js, 300 manos)

| Apuesta del jugador | Debe querer al menos | prudente | farolero | pegon |
| --- | --- | --- | --- | --- |
| Envite de 2 | 67 % | 75 % ✓ | 93 % ✓ | 93 % ✓ |
| Envite de 5 | 33 % | 35 % ✓ | 59 % ✓ | 54 % ✓ |
| Envite de 10 | 18 % | 19 % ✓ | 52 % ✓ | 43 % ✓ |
| Órdago a 0-0 | 10 % | 24 % ✓ | 32 % ✓ | 41 % ✓ |

## Mejor estrategia sencilla contra cada rival (busqueda.js: 128 estrategias × 80 manos, las 3 mejores con 400)

«Partida» = puntos de partida por mano que gana el JUGADOR (negativo: pierde).

- **cerebro prudente**: envida desde 1, quiere desde 0, órdago nunca, ve órdagos desde 2, farol 30 % → -1.88 (piedras -0.8)
- **cerebro farolero**: envida desde 2, quiere desde 0, órdago con 3, ve órdagos desde 2, farol 0 % → -0.42 (piedras -0.14)
- **cerebro pegón**: envida desde 3, quiere desde 1, órdago con 3, ve órdagos desde 2, farol 30 % → -3.2 (piedras -0.6)
