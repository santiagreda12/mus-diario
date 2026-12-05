# Banco de pruebas del cerebro de rivales

2000 manos aleatorias por combinación (semilla fija). Cada mano se juega de grande a juego; piedras por mano a favor de los rivales (más es mejor para ellos).

## Jugador honesto: Juega limpio: envida con mano fuerte, quiere con mano decente

| Rival | Piedras/mano para los rivales | Acierto al responder a faroles | Acierto al responder a envites de verdad | Faroles tuyos cazados | Error de su P (Brier, menos es mejor) | Faroles suyos |
| --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -0.07 | — | 50 % | — | — | 0 |
| cerebro prudente | 0.51 | — | 75 % | — | 0.159 | 0 |
| cerebro farolero | 0.41 | — | 59 % | — | 0.165 | 688 |
| cerebro pegón | 0.44 | — | 42 % | — | 0.169 | 309 |
| prudente sin lectura | 0.22 | — | 25 % | — | 0.188 | 0 |
| prudente sin bloqueo | 0.52 | — | 75 % | — | 0.159 | 0 |

## Jugador farolero: Como el honesto, pero envida sin mano un 35 % de las veces

| Rival | Piedras/mano para los rivales | Acierto al responder a faroles | Acierto al responder a envites de verdad | Faroles tuyos cazados | Error de su P (Brier, menos es mejor) | Faroles suyos |
| --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -0.15 | 64 % | 49 % | 69 % | — | 0 |
| cerebro prudente | 0.31 | 75 % | 71 % | 46 % | 0.172 | 0 |
| cerebro farolero | 0.35 | 71 % | 53 % | 67 % | 0.173 | 475 |
| cerebro pegón | 0.40 | 65 % | 38 % | 78 % | 0.177 | 226 |
| prudente sin lectura | 0.18 | 56 % | 25 % | 89 % | 0.189 | 0 |
| prudente sin bloqueo | 0.26 | 75 % | 70 % | 46 % | 0.173 | 0 |

## Jugador pegon: Envida y quiere con cualquier cosa

| Rival | Piedras/mano para los rivales | Acierto al responder a faroles | Acierto al responder a envites de verdad | Faroles tuyos cazados | Error de su P (Brier, menos es mejor) | Faroles suyos |
| --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -0.06 | 63 % | 50 % | 73 % | — | 0 |
| cerebro prudente | 0.47 | 75 % | 66 % | 50 % | 0.176 | 0 |
| cerebro farolero | 0.44 | 69 % | 46 % | 68 % | 0.177 | 303 |
| cerebro pegón | 0.38 | 63 % | 33 % | 78 % | 0.179 | 135 |
| prudente sin lectura | 0.29 | 55 % | 24 % | 85 % | 0.191 | 0 |
| prudente sin bloqueo | 0.46 | 75 % | 66 % | 49 % | 0.176 | 0 |

## Jugador miedoso: Solo envida con mano muy fuerte

| Rival | Piedras/mano para los rivales | Acierto al responder a faroles | Acierto al responder a envites de verdad | Faroles tuyos cazados | Error de su P (Brier, menos es mejor) | Faroles suyos |
| --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -0.06 | — | 29 % | — | — | 0 |
| cerebro prudente | 0.59 | — | 74 % | — | 0.179 | 0 |
| cerebro farolero | 1.08 | — | 61 % | — | 0.181 | 866 |
| cerebro pegón | 1.08 | — | 47 % | — | 0.183 | 389 |
| prudente sin lectura | 0.45 | — | 27 % | — | 0.189 | 0 |
| prudente sin bloqueo | 0.57 | — | 74 % | — | 0.179 | 0 |

## Jugador todo: Envida todos los lances, tenga lo que tenga (historia incoherente)

| Rival | Piedras/mano para los rivales | Acierto al responder a faroles | Acierto al responder a envites de verdad | Faroles tuyos cazados | Error de su P (Brier, menos es mejor) | Faroles suyos |
| --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -0.18 | 64 % | 39 % | 70 % | — | 0 |
| cerebro prudente | 0.33 | 71 % | 53 % | 58 % | 0.187 | 0 |
| cerebro farolero | 0.46 | 67 % | 32 % | 77 % | 0.187 | 159 |
| cerebro pegón | 0.49 | 64 % | 22 % | 84 % | 0.187 | 80 |
| prudente sin lectura | 0.37 | 59 % | 18 % | 88 % | 0.193 | 0 |
| prudente sin bloqueo | 0.28 | 71 % | 53 % | 56 % | 0.189 | 0 |

