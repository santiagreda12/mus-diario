# Mus Diario

Una mano de mus (8 reyes) cada día, jugable en una mesa 3D, con la jugada teórica y una lección al final.

- `play/plantilla.html`: la mesa 3D. Lee la mano de `content/hands/AAAA-MM-DD.json`; `play/AAAA-MM-DD/index.html` es una copia con la fecha puesta.
- `index.html`: la portada, que lleva a `play/<hoy>/` (hora de Madrid). `404.html`: «Actualmente no tenemos mano para este día».
- `content/hands/AAAA-MM-DD.json`: la definición de cada mano (formato en `docs/prompt-mano-diaria.md`).
- `scripts/calc.js`: probabilidades exactas por lance (`node scripts/calc.js --seat 3 --me AA44 --real RRR6,54SS,CCAA,AA44`).
- `docs/prompt-mano-diaria.md`: prompt para generar la mano nueva de cada día con Claude Code.

## Publicar la mano del día

1. Guarda las manos preparadas en `manos/AAAA-MM-DD.json` (con `"draft": false` cuando estén aprobadas). La carpeta `manos/` no se sube nunca a GitHub, así que las manos futuras no se ven.
2. Cada día, ejecuta:

   ```bash
   node scripts/publicar-hoy.js              # la mano de hoy
   node scripts/publicar-hoy.js 2026-12-01   # una fecha concreta (nunca futura)
   node scripts/publicar-hoy.js --sin-push   # prepara y hace commit, pero no sube
   ```

   El script comprueba la mano, la copia a `content/hands/`, crea `play/AAAA-MM-DD/`, actualiza `content/hands/index.json`, hace commit y push. Cloudflare Pages la publica en un minuto.
3. Para que se ejecute solo cada día a las 00:05 (Mac o Linux), añade con `crontab -e`:

   ```
   5 0 * * * cd /ruta/a/mus-diario && /usr/local/bin/node scripts/publicar-hoy.js >> publicar.log 2>&1
   ```

   En Windows, usa el Programador de tareas con la acción `node scripts\publicar-hoy.js` y la carpeta del repo como «Iniciar en». El ordenador tiene que estar encendido a esa hora.

## Créditos

Cartas: baraja española de patrón castellano de Basquetteur y Germarquezm, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/deed.es), vía [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Castilian_pattern). Las imágenes de `cartas/` mantienen esa licencia.
