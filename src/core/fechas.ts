import type { ISO } from './tipos.ts';

/** Aritmética de fechas de calendario en UTC, para que la zona horaria nunca mueva un día. */

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'] as const;
export const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

export function partes(fecha: ISO): { anio: number; mes: number; dia: number } {
  const m = ISO_RE.exec(fecha);
  if (!m) throw new Error(`Fecha inválida: ${fecha}`);
  return { anio: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) };
}

export function esFechaValida(fecha: string): boolean {
  const m = ISO_RE.exec(fecha);
  if (!m) return false;
  const anio = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasDelMes(anio, mes) && anio >= 1900 && anio <= 2200;
}

function aUTC(fecha: ISO): number {
  const { anio, mes, dia } = partes(fecha);
  return Date.UTC(anio, mes - 1, dia);
}

function deUTC(ms: number): ISO {
  return new Date(ms).toISOString().slice(0, 10);
}

export function crear(anio: number, mes: number, dia: number): ISO {
  return `${String(anio).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

export function sumarDias(fecha: ISO, n: number): ISO {
  return deUTC(aUTC(fecha) + n * 86_400_000);
}

export function diferenciaDias(desde: ISO, hasta: ISO): number {
  return Math.round((aUTC(hasta) - aUTC(desde)) / 86_400_000);
}

/** 0 = domingo, 6 = sábado. */
export function diaSemana(fecha: ISO): number {
  return new Date(aUTC(fecha)).getUTCDay();
}

export function esFinDeSemana(fecha: ISO): boolean {
  const d = diaSemana(fecha);
  return d === 0 || d === 6;
}

export function diasDelMes(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

/** El n-ésimo día de la semana `dow` (0 = domingo) de un mes; por ejemplo, el tercer lunes de marzo. */
export function enesimoDiaSemana(anio: number, mes: number, dow: number, n: number): ISO {
  const primero = crear(anio, mes, 1);
  const desfase = (dow - diaSemana(primero) + 7) % 7;
  return sumarDias(primero, desfase + (n - 1) * 7);
}

/**
 * Suma meses de calendario conservando el número de día. Si ese día no existe en el mes de llegada
 * (31 de abril), devuelve `null` en `fecha` y el primer día del mes siguiente en `siguienteMes`.
 */
export function sumarMeses(fecha: ISO, meses: number): { fecha: ISO | null; siguienteMes: ISO } {
  const { anio, mes, dia } = partes(fecha);
  const total = anio * 12 + (mes - 1) + meses;
  const a = Math.floor(total / 12);
  const m = (total % 12) + 1;
  const siguiente = m === 12 ? crear(a + 1, 1, 1) : crear(a, m + 1, 1);
  return { fecha: dia <= diasDelMes(a, m) ? crear(a, m, dia) : null, siguienteMes: siguiente };
}

/** "lunes 2 de febrero de 2026". */
export function formatoLargo(fecha: ISO): string {
  const { anio, mes, dia } = partes(fecha);
  return `${DIAS_SEMANA[diaSemana(fecha)] ?? ''} ${dia} de ${MESES[mes - 1] ?? ''} de ${anio}`;
}

/** "lun 02/02/2026". */
export function formatoCorto(fecha: ISO): string {
  const { anio, mes, dia } = partes(fecha);
  const dow = (DIAS_SEMANA[diaSemana(fecha)] ?? '').slice(0, 3);
  return `${dow} ${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${anio}`;
}
