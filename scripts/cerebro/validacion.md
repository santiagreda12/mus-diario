# Banco de pruebas del cerebro de rivales

600 manos aleatorias por combinación (semilla fija), con marcadores de 0 a 38. «Partida» = puntos de probabilidad de ganar la partida que gana el rival por mano (más es mejor para él).

## Jugador honesto: Juega limpio: envida con mano fuerte, quiere con mano decente

| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -1.13 | -0.28 | — | 48 % | — | 14 % | 0 | 0 |
| cerebro prudente | 1.16 | 0.07 | — | 44 % | — | 31 % | 119 | 62 |
| cerebro farolero | 2.84 | 0.36 | — | 34 % | — | 33 % | 706 | 220 |
| cerebro pegón | 1.80 | 0.06 | — | 25 % | — | 39 % | 374 | 260 |

## Jugador farolero: Como el honesto, pero envida sin mano un 35 % de las veces

| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -1.59 | -0.41 | 64 % | 48 % | 68 % | 15 % | 0 | 0 |
| cerebro prudente | 0.36 | 0.09 | 68 % | 43 % | 73 % | 26 % | 97 | 74 |
| cerebro farolero | 4.33 | 0.60 | 63 % | 32 % | 83 % | 33 % | 657 | 233 |
| cerebro pegón | 1.66 | 0.20 | 59 % | 23 % | 86 % | 46 % | 356 | 269 |

## Jugador pegon: Envida y quiere con cualquier cosa

| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -1.33 | -0.28 | 62 % | 48 % | 74 % | 16 % | 0 | 0 |
| cerebro prudente | 1.20 | 0.31 | 65 % | 39 % | 69 % | 36 % | 83 | 83 |
| cerebro farolero | 1.97 | 0.17 | 61 % | 29 % | 83 % | 35 % | 607 | 256 |
| cerebro pegón | 2.14 | 0.32 | 55 % | 23 % | 87 % | 39 % | 307 | 293 |

## Jugador miedoso: Solo envida con mano muy fuerte

| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -0.86 | -0.22 | — | 20 % | — | — | 0 | 0 |
| cerebro prudente | 2.80 | 0.51 | — | 48 % | — | — | 143 | 40 |
| cerebro farolero | 7.93 | 1.38 | — | 30 % | — | — | 789 | 173 |
| cerebro pegón | 5.21 | 0.89 | — | 19 % | — | — | 406 | 237 |

## Jugador todo: Envida todos los lances, tenga lo que tenga (historia incoherente)

| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -1.87 | -0.37 | 64 % | 36 % | 71 % | — | 0 | 0 |
| cerebro prudente | 1.82 | 0.27 | 67 % | 37 % | 74 % | — | 91 | 101 |
| cerebro farolero | 2.09 | 0.14 | 63 % | 24 % | 87 % | — | 561 | 265 |
| cerebro pegón | 2.35 | 0.23 | 58 % | 17 % | 90 % | — | 280 | 323 |

## Jugador ordago: Fuera del modelo: echa órdago en todos los lances y lo quiere todo

| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -7.62 | -1.21 | 49 % | 91 % | 4 % | 4 % | 0 | 0 |
| cerebro prudente | 17.59 | 6.60 | 69 % | 70 % | 41 % | 39 % | 30 | 56 |
| cerebro farolero | 14.37 | 5.51 | 64 % | 64 % | 43 % | 43 % | 260 | 116 |
| cerebro pegón | 16.27 | 6.32 | 73 % | 54 % | 54 % | 53 % | 122 | 117 |

## Jugador porcomp: Fuera del modelo: juega con las cartas de los dos (envida y quiere por su compañera)

| Rival | Partida por mano | Piedras/mano | Acierto ante faroles | Acierto ante envites de verdad | Faroles tuyos cazados | Órdagos tuyos vistos | Faroles suyos | Órdagos suyos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -0.24 | -0.15 | 50 % | 46 % | 57 % | 14 % | 0 | 0 |
| cerebro prudente | -0.27 | -0.30 | 38 % | 42 % | 69 % | 33 % | 112 | 69 |
| cerebro farolero | -2.05 | -0.73 | 33 % | 30 % | 78 % | 31 % | 677 | 238 |
| cerebro pegón | -2.23 | -0.88 | 20 % | 22 % | 90 % | 44 % | 346 | 281 |

