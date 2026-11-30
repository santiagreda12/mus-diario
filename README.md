# Mus Diario

Una mano de mus (8 reyes) cada día, jugable en una mesa 3D, con la jugada teórica y una lección al final.

- `play/AAAA-MM-DD/`: la mano de cada día. Ahora mismo, `play/2026-11-19/` es el prototipo jugable.
- `content/hands/AAAA-MM-DD.json`: la definición de cada mano (formato en `docs/prompt-mano-diaria.md`).
- `scripts/calc.js`: probabilidades exactas por lance (`node scripts/calc.js --seat 3 --me AA44 --real RRR6,54SS,CCAA,AA44`).
- `docs/prompt-mano-diaria.md`: prompt para generar la mano nueva de cada día con Claude Code.

## Créditos

Cartas: baraja española de patrón castellano de Basquetteur y Germarquezm, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/deed.es), vía [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Castilian_pattern). Las imágenes de `cartas/` mantienen esa licencia.
