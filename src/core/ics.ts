import { acto } from './actos.ts';
import { autoridad } from './autoridades.ts';
import type { Resultado } from './calcular.ts';
import { formatoLargo, partes, sumarDias } from './fechas.ts';
import { AVISO, plazoTexto } from './resumen.ts';
import type { ISO } from './tipos.ts';

/**
 * Exporta el vencimiento a iCalendar (RFC 5545) para Google Calendar, Outlook o Apple Calendar:
 * un evento de día completo con avisos 5 y 2 días antes y el mismo día a las 9:00. Si hay una
 * lectura más estricta que adelanta el vencimiento, agrega un segundo evento con esa fecha.
 */

export interface OpcionesIcs {
  /** Número de expediente o nombre del asunto. Solo va al archivo; no se guarda en la URL. */
  asunto?: string;
  enlace?: string;
  /** Momento de generación (DTSTAMP). */
  ahora: Date;
}

function fechaIcs(f: ISO): string {
  const { anio, mes, dia } = partes(f);
  return `${String(anio).padStart(4, '0')}${String(mes).padStart(2, '0')}${String(dia).padStart(2, '0')}`;
}

function stampIcs(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

/** Escapa texto según RFC 5545, sección 3.3.11. */
export function escapar(t: string): string {
  return t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Dobla líneas a 75 octetos (RFC 5545, sección 3.1), sin partir caracteres UTF-8. */
export function doblar(linea: string): string {
  const enc = new TextEncoder();
  const partesLinea: string[] = [];
  let actual = '';
  let bytes = 0;
  let limite = 75;
  for (const ch of linea) {
    const n = enc.encode(ch).length;
    if (bytes + n > limite) {
      partesLinea.push(actual);
      actual = '';
      bytes = 0;
      limite = 74; // las líneas de continuación empiezan con un espacio
    }
    actual += ch;
    bytes += n;
  }
  partesLinea.push(actual);
  return partesLinea.join('\r\n ');
}

/**
 * Id del evento. Con asunto es estable: reimportar el mismo expediente actualiza su evento y dos
 * expedientes con las mismas fechas no se pisan. Sin asunto no hay forma de distinguirlos, así que
 * cada descarga es un evento nuevo: es preferible un duplicado a perder un vencimiento.
 */
function uid(r: Resultado, sufijo: string, op: OpcionesIcs): string {
  const e = r.entrada;
  const asunto = op.asunto?.trim().toLowerCase() ?? '';
  const distintivo = asunto !== '' ? asunto : op.ahora.toISOString();
  const base = [e.autoridad, e.acto ?? '', e.notificacion, e.fecha, e.cantidad, e.unidad, ...(e.ambitos ?? []), distintivo].join('|');
  let h = 2166136261;
  for (const ch of base) h = Math.imul(h ^ (ch.codePointAt(0) ?? 0), 16777619) >>> 0;
  return `${h.toString(16)}-${sufijo}@plazos-mx.beg-lag.github.io`;
}

function evento(r: Resultado, fecha: ISO, titulo: string, descripcion: string, sufijo: string, op: OpcionesIcs): string[] {
  const alarma = (trigger: string, texto: string): string[] => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapar(texto)}`, `TRIGGER:${trigger}`, 'END:VALARM'];
  return [
    'BEGIN:VEVENT',
    `UID:${uid(r, sufijo, op)}`,
    `DTSTAMP:${stampIcs(op.ahora)}`,
    `DTSTART;VALUE=DATE:${fechaIcs(fecha)}`,
    `DTEND;VALUE=DATE:${fechaIcs(sumarDias(fecha, 1))}`,
    `SUMMARY:${escapar(titulo)}`,
    `DESCRIPTION:${escapar(descripcion)}`,
    'TRANSP:TRANSPARENT',
    'CATEGORIES:Plazos',
    ...alarma('-P5D', `Faltan 5 días: ${titulo}`),
    ...alarma('-P2D', `Faltan 2 días: ${titulo}`),
    ...alarma('PT9H', `Hoy vence: ${titulo}`),
    'END:VEVENT',
  ];
}

export function generarIcs(r: Resultado, op: OpcionesIcs): string {
  const e = r.entrada;
  const aut = autoridad(e.autoridad);
  const a = e.acto !== undefined ? acto(e.acto) : undefined;
  const que = a ? a.nombre : `Plazo de ${plazoTexto(e.cantidad, e.unidad)}`;
  const asunto = op.asunto?.trim() ? ` · ${op.asunto.trim()}` : '';
  const titulo = `Vence: ${que} (${aut.corto})${asunto}`;
  const d: string[] = [];
  d.push(`${que} ante ${aut.nombre}: ${plazoTexto(e.cantidad, e.unidad)}${a ? ` (${a.fundamento})` : ''}.`);
  for (const p of r.pasos) d.push(`${p.titulo}: ${formatoLargo(p.fecha)}.`);
  for (const x of r.estrictas) d.push(`Lectura más estricta: ${formatoLargo(x.vencimiento)}. ${x.regla}`);
  for (const x of r.advertencias) d.push(`Atención: ${x}`);
  if (r.ampliado) d.push(`Si se confirman los días por verificar, vencería el ${formatoLargo(r.ampliado.vencimiento)}.`);
  for (const b of r.brechas) d.push(b);
  d.push(AVISO);
  if (op.enlace !== undefined) d.push(op.enlace);
  const lineas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PIVOTEK//plazos-mx//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...evento(r, r.vencimiento, titulo, d.join('\n'), 'vence', op),
  ];
  const estricta = r.estrictas.map((x) => x.vencimiento).sort()[0];
  if (estricta !== undefined) {
    lineas.push(
      ...evento(r, estricta, `Fecha prudente: ${que} (${aut.corto})${asunto}`, `Con la lectura más estricta de la ley el plazo vencería hoy; el cálculo principal da el ${formatoLargo(r.vencimiento)}.\n${AVISO}`, 'prudente', op),
    );
  }
  lineas.push('END:VCALENDAR');
  return `${lineas.map(doblar).join('\r\n')}\r\n`;
}

export function nombreArchivo(r: Resultado): string {
  return `plazo-${r.entrada.autoridad}-${r.vencimiento}.ics`;
}
