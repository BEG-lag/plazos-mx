/**
 * Lee el sumario del DOF que archiva dof-diario y escribe propuestas/pendientes.md con los acuerdos
 * que podrían declarar días inhábiles. No toca data/: la revisión es humana, por PR.
 *
 *   node scripts/proponer-altas.ts                       # últimos 21 días, desde GitHub
 *   node scripts/proponer-altas.ts --dias 60 --texto     # 60 días, con extracto del texto completo (SIDOF)
 *   node scripts/proponer-altas.ts --dir ../dof-diario   # una copia local de dof-diario
 *   node scripts/proponer-altas.ts --desde 2026-01-01 --hasta 2026-12-31
 *
 * Sale con código 0 siempre que pueda leer las fuentes; escribe .cache/propuestas.txt con el número
 * de propuestas para el flujo de GitHub Actions.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CALENDARIOS } from '../src/core/datos.ts';
import { sumarDias } from '../src/core/fechas.ts';
import { candidatas, extracto, notasRegistradas, reporte, type DiaDof } from './lib/propuestas.ts';

const ROOT = resolve(import.meta.dirname, '..');
const RAW = 'https://raw.githubusercontent.com/BEG-lag/dof-diario/main/data';
const SIDOF = 'https://sidof.segob.gob.mx/dof/sidof/notas/nota';
const UA = 'plazos-mx (+https://github.com/BEG-lag/plazos-mx)';

function arg(nombre: string): string | undefined {
  const i = process.argv.indexOf(`--${nombre}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const hoy = new Date().toISOString().slice(0, 10);
const hasta = arg('hasta') ?? hoy;
const desde = arg('desde') ?? sumarDias(hasta, -Number(arg('dias') ?? 21));
const dir = arg('dir');
const conTexto = process.argv.includes('--texto');

const espera = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

async function leerDia(fecha: string): Promise<DiaDof | null> {
  const rel = `${fecha.slice(0, 4)}/${fecha.slice(5, 7)}/${fecha}.json`;
  if (dir !== undefined) {
    const p = join(resolve(dir), 'data', rel);
    return existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as DiaDof) : null;
  }
  const res = await fetch(`${RAW}/${rel}`, { headers: { 'User-Agent': UA } });
  if (res.status === 404) return null; // día sin edición
  if (!res.ok) throw new Error(`dof-diario ${fecha}: HTTP ${res.status}`);
  return (await res.json()) as DiaDof;
}

async function main(): Promise<void> {
  const dias: DiaDof[] = [];
  for (let f = desde; f <= hasta; f = sumarDias(f, 1)) {
    const d = await leerDia(f);
    if (d) dias.push(d);
  }
  const descartadasPath = join(ROOT, 'propuestas', 'descartadas.json');
  const descartadas = existsSync(descartadasPath) ? (JSON.parse(readFileSync(descartadasPath, 'utf8')) as { id: number }[]) : [];
  const vistas = notasRegistradas(CALENDARIOS);
  for (const d of descartadas) vistas.add(d.id);
  const props = candidatas(dias, vistas);
  if (conTexto) {
    for (const p of props) {
      await espera(1100);
      try {
        const res = await fetch(`${SIDOF}/${p.id}`, { headers: { 'User-Agent': UA } });
        if (res.ok) {
          const j = (await res.json()) as { Nota?: { cadenaContenido?: string } };
          p.extracto = extracto(j.Nota?.cadenaContenido ?? '');
        }
      } catch {
        // El extracto es opcional; el reporte sigue con la liga.
      }
    }
  }
  mkdirSync(join(ROOT, 'propuestas'), { recursive: true });
  writeFileSync(join(ROOT, 'propuestas', 'pendientes.md'), reporte(props, desde, hasta));
  mkdirSync(join(ROOT, '.cache'), { recursive: true });
  writeFileSync(join(ROOT, '.cache', 'propuestas.txt'), String(props.length));
  console.log(`${dias.length} días con edición del ${desde} al ${hasta}; ${props.length} propuestas en propuestas/pendientes.md`);
}

await main();
