#!/usr/bin/env node
// Quita de los finales de recuento las cifras que ahora desglosa la web («: 3 de jugadas», «: 1 del punto»,
// «A eso se suma lo que quedó para el recuento en cada lance.»). Uso: node scripts/textos-recuento.js [archivos…]
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'content', 'hands');
const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(dir).filter(f => /^\d{4}-\d\d-\d\d\.json$/.test(f)).map(f => path.join(dir, f));
for (const f of files) {
  const d = JSON.parse(fs.readFileSync(f, 'utf8')); let n = 0;
  for (const nd of Object.values(d.nodes || {})) {
    if (nd.type !== 'end' || typeof nd.text !== 'string') continue;
    const t = nd.text.replace(/\): (\d+ de jugadas|1 del punto)/g, ')').replace(/ ?A eso se suma lo que quedó para el recuento en cada lance\./, '').trim();
    if (t !== nd.text) { nd.text = t; n++; }
  }
  if (n) fs.writeFileSync(f, JSON.stringify(d, null, 1) + '\n');
  console.log(path.basename(f), n);
}
