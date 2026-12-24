# Mus Diario

Una mano de mus (8 reyes) cada día, jugable en una mesa 3D, con la jugada teórica y una lección al final.

- `play/plantilla.html`: la mesa 3D. Lee la mano de `content/hands/AAAA-MM-DD.json`.
- `estadisticas.js`: tus estadísticas en el navegador (localStorage): primer intento de cada mano, teóricas acertadas y racha. Las usan la mesa (bloque «Tu primer intento» en la teórica y «Tus estadísticas») y el menú ☰.
- `menu.js`: botón ☰ arriba a la izquierda que abre un panel con tres pestañas: Manos y Estadísticas (`panel-manos.js`) y Amigos (`amigos.js`).
- `aprender/`: tutorial interactivo (`/aprender/`), enlazado en el menú ☰ y en la presentación para quien aún no ha jugado. Textos, cartas y guiones en `lecciones.js`, reglas en `reglas.js` y pintado en `aprender.js`. Si cambias algo, ejecuta `node scripts/comprobar-tutorial.js`: comprueba cartas, ganadores y piedras, y que las reglas coinciden con las del cerebro.
- `amigos.js`: pestaña «Amigos» del menú con tus grupos, la clasificación (podio de esta mano, de la semana de lunes a domingo y de siempre) y la invitación; atiende el enlace `/play/AAAA-MM-DD/?grupo=MUS-XXXXX`. La mesa la usa en la presentación y al acabar la mano.
- `src/grupos.js`: grupos de amigos por código (`MUS-XXXXX`), sin cuentas. Un Durable Object con SQLite declarado en `wrangler.jsonc` (no hay que crear nada en Cloudflare) guarda grupos, apodos y el primer intento de cada mano. API: `POST /api/grupos`. Cada vista previa tiene sus propios grupos, vacíos.
- `src/worker.js`: el Worker de Cloudflare. La portada lleva a la mano de hoy y `/play/AAAA-MM-DD/` solo se abre cuando ya es ese día en Madrid. Si no hay mano, sale `404.html` («Actualmente no tenemos mano para este día»).

## Publicar manos

1. Guarda cada mano en `content/hands/AAAA-MM-DD.json` y pon `"draft": false` cuando la des por buena.
2. Haz commit y push a `main` (o súbela desde la web de GitHub con *Add file → Upload files* en `content/hands/`).
3. Ya está. Puedes subir manos de muchos días por adelantado: cada una aparece sola a las 00:00 hora de Madrid. Antes de esa hora no se puede ver ni la página ni el JSON, aunque alguien adivine la URL.

Las manos en borrador (`"draft": true`) nunca se publican. Antes de cada despliegue, Cloudflare ejecuta `node scripts/comprobar-manos.js`: si una mano tiene errores (cartas repetidas, nodos que no existen…), no se despliega nada y la web sigue como estaba. Puedes ejecutarlo tú también para ver el calendario:

```bash
node scripts/comprobar-manos.js
```

## Probar manos antes de su día

Cada rama que no es `main` tiene una vista previa en Cloudflare (el enlace sale en la comprobación «Workers Builds» del PR). En las vistas previas y en `wrangler dev` se ven todas las manos, también las futuras y los borradores: entra en `/play/AAAA-MM-DD/`. En la web pública siguen ocultas hasta su día.

## Créditos

Cartas: baraja española de Heraclio Fournier (patrón castellano), recortadas de la foto [Spanish deck Fournier.jpg](https://commons.wikimedia.org/wiki/File:Spanish_deck_Fournier.jpg) de Cantabrucu en Wikimedia Commons, publicada con licencia [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.es). En `cartas/` están recortadas a 208 × 319 px, con el blanco corregido y esquinas redondeadas.
