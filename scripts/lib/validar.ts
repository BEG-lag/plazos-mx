import { AUTORIDADES, esAutoridadId } from '../../src/core/autoridades.ts';
import { esFechaValida, esFinDeSemana, partes } from '../../src/core/fechas.ts';
import type { Calendario } from '../../src/core/tipos.ts';

const TIPOS = new Set(['ley', 'declarado', 'vacaciones', 'fuerza_mayor']);
const ESTATUS = new Set(['confirmado', 'por_verificar']);
const EM_DASH = String.fromCodePoint(0x2014);

/** Revisa un calendario y devuelve los errores encontrados (vacío si está bien). */
export function validarCalendario(c: Calendario, archivo: string): string[] {
  const e: string[] = [];
  const at = (m: string): void => {
    e.push(`${archivo}: ${m}`);
  };
  const autoridadTexto: string = c.autoridad;
  if (!esAutoridadId(autoridadTexto)) at(`autoridad desconocida "${autoridadTexto}"`);
  if (!archivo.endsWith(`${c.autoridad}/${c.anio}.json`)) at('el nombre del archivo no coincide con autoridad y año');
  if (!esFechaValida(c.revisado)) at('fecha "revisado" inválida');
  if (c.sabados_domingos.trim() === '') at('falta "sabados_domingos"');
  for (const [k, f] of Object.entries(c.fuentes)) {
    if (!/^https:\/\//.test(f.url)) at(`fuente ${k}: la URL debe ser https`);
    if (/dof\.gob\.mx\/nota_detalle/.test(f.url) && (f.publicacion === undefined || !/^DOF \d{2}\/\d{2}\/\d{4}$/.test(f.publicacion))) at(`fuente ${k}: falta "publicacion" (DOF dd/mm/aaaa)`);
    if (f.publicacion !== undefined && /dof\.gob\.mx/.test(f.url)) {
      const m = /fecha=(\d{2}\/\d{2}\/\d{4})/.exec(f.url);
      if (m && f.publicacion !== `DOF ${m[1] ?? ''}`) at(`fuente ${k}: "publicacion" no coincide con la fecha de la URL`);
    }
  }
  const usadas = new Set<string>();
  const vistos = new Set<string>();
  for (const d of c.dias) {
    const id = `${d.fecha} ${d.ambito ?? ''}`;
    if (!esFechaValida(d.fecha)) {
      at(`fecha inválida ${d.fecha}`);
      continue;
    }
    if (partes(d.fecha).anio !== c.anio) at(`${d.fecha} no es de ${c.anio}`);
    if (esFinDeSemana(d.fecha)) at(`${d.fecha} es sábado o domingo; no hace falta registrarlo`);
    if (!(d.fuente in c.fuentes)) at(`${d.fecha}: fuente "${d.fuente}" no existe`);
    if (!TIPOS.has(d.tipo)) at(`${d.fecha}: tipo "${d.tipo}" inválido`);
    if (d.estatus !== undefined && !ESTATUS.has(d.estatus)) at(`${d.fecha}: estatus "${d.estatus}" inválido`);
    if (d.motivo.trim() === '') at(`${d.fecha}: falta motivo`);
    if (vistos.has(id)) at(`${d.fecha}: repetido${d.ambito ? ` para ${d.ambito}` : ''}`);
    vistos.add(id);
    usadas.add(d.fuente);
  }
  for (const k of Object.keys(c.fuentes)) if (!usadas.has(k)) at(`fuente ${k} no se usa`);
  const orden = c.dias.map((d) => d.fecha);
  if (orden.some((f, i) => i > 0 && f < (orden[i - 1] ?? ''))) at('los días deben ir en orden de fecha');
  if (c.completo && esAutoridadId(c.autoridad)) {
    // Un calendario completo debe traer todos los días que la ley fija por fecha.
    const fechas = new Set(c.dias.filter((d) => d.ambito === undefined).map((d) => d.fecha));
    for (const d of AUTORIDADES[c.autoridad].leyFija(c.anio)) {
      if (!esFinDeSemana(d.fecha) && !fechas.has(d.fecha)) at(`falta ${d.fecha} (${d.motivo}), que fija la ley`);
    }
  }
  if (JSON.stringify(c).includes(EM_DASH)) at('contiene guion largo (U+2014)');
  return e;
}
