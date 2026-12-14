/**
 * Valida todos los calendarios de data/: fechas, fuentes, orden, días de ley completos.
 *
 *   node scripts/check-data.ts
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Calendario } from '../src/core/tipos.ts';
import { validarCalendario } from './lib/validar.ts';

const DATA = resolve(import.meta.dirname, '..', 'data');
const errores: string[] = [];
let n = 0;
for (const aut of readdirSync(DATA)) {
  for (const f of readdirSync(join(DATA, aut))) {
    if (!f.endsWith('.json')) continue;
    const c = JSON.parse(readFileSync(join(DATA, aut, f), 'utf8')) as Calendario;
    errores.push(...validarCalendario(c, `${aut}/${f}`));
    n++;
  }
}
if (errores.length > 0) {
  console.error(errores.join('\n'));
  process.exit(1);
}
console.log(`${n} calendarios válidos.`);
