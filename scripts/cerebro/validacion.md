# Banco de pruebas del cerebro de rivales

2000 manos aleatorias por combinación (semilla fija). Cada mano se juega de grande a juego; piedras por mano a favor de los rivales (más es mejor para ellos).

## Jugador honesto: Juega limpio: envida con mano fuerte, quiere con mano decente

| Rival | Piedras/mano para los rivales | Acierto al responder a faroles | Acierto al responder a envites de verdad | Faroles tuyos cazados | Error de su P (Brier, menos es mejor) | Faroles suyos |
| --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -0.07 | — | 50 % | — | — | 0 |
| cerebro prudente | 0.53 | — | 82 % | — | 0.158 | 0 |
| cerebro farolero | 0.31 | — | 53 % | — | 0.170 | 921 |
| cerebro pegón | 0.17 | — | 33 % | — | 0.170 | 318 |
| prudente sin lectura | 0.30 | — | 52 % | — | 0.189 | 0 |
| prudente sin bloqueo | 0.56 | — | 83 % | — | 0.158 | 0 |

## Jugador farolero: Como el honesto, pero envida sin mano un 35 % de las veces

| Rival | Piedras/mano para los rivales | Acierto al responder a faroles | Acierto al responder a envites de verdad | Faroles tuyos cazados | Error de su P (Brier, menos es mejor) | Faroles suyos |
| --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -0.15 | 64 % | 49 % | 69 % | — | 0 |
| cerebro prudente | 0.16 | 73 % | 78 % | 36 % | 0.174 | 0 |
| cerebro farolero | 0.33 | 68 % | 47 % | 70 % | 0.180 | 661 |
| cerebro pegón | 0.19 | 61 % | 30 % | 85 % | 0.176 | 248 |
| prudente sin lectura | 0.15 | 65 % | 52 % | 66 % | 0.191 | 0 |
| prudente sin bloqueo | 0.17 | 73 % | 80 % | 34 % | 0.175 | 0 |

## Jugador pegon: Envida y quiere con cualquier cosa

| Rival | Piedras/mano para los rivales | Acierto al responder a faroles | Acierto al responder a envites de verdad | Faroles tuyos cazados | Error de su P (Brier, menos es mejor) | Faroles suyos |
| --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -0.06 | 63 % | 50 % | 73 % | — | 0 |
| cerebro prudente | 0.36 | 77 % | 75 % | 39 % | 0.176 | 0 |
| cerebro farolero | 0.38 | 66 % | 41 % | 75 % | 0.182 | 466 |
| cerebro pegón | 0.54 | 57 % | 27 % | 85 % | 0.179 | 152 |
| prudente sin lectura | 0.34 | 65 % | 50 % | 65 % | 0.192 | 0 |
| prudente sin bloqueo | 0.32 | 76 % | 76 % | 38 % | 0.178 | 0 |

## Jugador miedoso: Solo envida con mano muy fuerte

| Rival | Piedras/mano para los rivales | Acierto al responder a faroles | Acierto al responder a envites de verdad | Faroles tuyos cazados | Error de su P (Brier, menos es mejor) | Faroles suyos |
| --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -0.06 | — | 29 % | — | — | 0 |
| cerebro prudente | 0.49 | — | 81 % | — | 0.180 | 0 |
| cerebro farolero | 1.11 | — | 52 % | — | 0.185 | 1160 |
| cerebro pegón | 1.04 | — | 32 % | — | 0.183 | 388 |
| prudente sin lectura | 0.33 | — | 48 % | — | 0.190 | 0 |
| prudente sin bloqueo | 0.47 | — | 81 % | — | 0.180 | 0 |

## Jugador todo: Envida todos los lances, tenga lo que tenga (historia incoherente)

| Rival | Piedras/mano para los rivales | Acierto al responder a faroles | Acierto al responder a envites de verdad | Faroles tuyos cazados | Error de su P (Brier, menos es mejor) | Faroles suyos |
| --- | --- | --- | --- | --- | --- | --- |
| guion fijo | -0.18 | 64 % | 39 % | 70 % | — | 0 |
| cerebro prudente | 0.08 | 72 % | 64 % | 45 % | 0.190 | 0 |
| cerebro farolero | 0.43 | 65 % | 27 % | 82 % | 0.189 | 287 |
| cerebro pegón | 0.51 | 60 % | 16 % | 90 % | 0.188 | 104 |
| prudente sin lectura | 0.29 | 66 % | 45 % | 68 % | 0.193 | 0 |
| prudente sin bloqueo | 0.00 | 71 % | 65 % | 44 % | 0.193 | 0 |

