import { autoridad, esAutoridadId } from '../core/autoridades.ts';
import type { Entrada } from '../core/calcular.ts';
import { esFechaValida } from '../core/fechas.ts';
import type { AutoridadId, ISO, Unidad } from '../core/tipos.ts';

/** El formulario completo, serializable en el hash de la URL (que el navegador nunca envía al servidor). */
export interface Estado {
  autoridad: AutoridadId;
  notificacion: string;
  fecha: ISO;
  cantidad: string;
  unidad: Unidad;
  ambitos: string[];
  declaracionPago: boolean;
  pagoBancos: boolean;
}

const UNIDADES: Unidad[] = ['habiles', 'naturales', 'meses', 'anios'];

/** Plazos frecuentes para precargar al cambiar de autoridad. */
export const PLAZO_TIPICO: Record<AutoridadId, { cantidad: string; unidad: Unidad; ejemplo: string }> = {
  pjf: { cantidad: '15', unidad: 'habiles', ejemplo: 'Demanda de amparo indirecto: 15 días (Ley de Amparo, art. 17)' },
  scjn: { cantidad: '10', unidad: 'habiles', ejemplo: 'Recurso de revisión: 10 días (Ley de Amparo, art. 86)' },
  tfja: { cantidad: '30', unidad: 'habiles', ejemplo: 'Demanda de nulidad: 30 días (LFPCA, art. 13, fr. I, inciso a)' },
  sat: { cantidad: '30', unidad: 'habiles', ejemplo: 'Recurso de revocación: 30 días (CFF, art. 121)' },
  impi: { cantidad: '1', unidad: 'meses', ejemplo: 'Oposición a una solicitud de marca: 1 mes (LFPPI, art. 221). Ojo: ese artículo lo cuenta desde que surte efectos la publicación, no desde el día hábil siguiente' },
};

export function estadoInicial(hoy: ISO): Estado {
  return {
    autoridad: 'pjf',
    notificacion: autoridad('pjf').surtimientos[0]?.id ?? '',
    fecha: hoy,
    cantidad: PLAZO_TIPICO.pjf.cantidad,
    unidad: PLAZO_TIPICO.pjf.unidad,
    ambitos: [],
    declaracionPago: false,
    pagoBancos: false,
  };
}

/** Cambia de autoridad y ajusta lo que depende de ella. */
export function conAutoridad(e: Estado, id: AutoridadId): Estado {
  if (e.autoridad === id) return e;
  return {
    ...e,
    autoridad: id,
    notificacion: autoridad(id).surtimientos[0]?.id ?? '',
    cantidad: PLAZO_TIPICO[id].cantidad,
    unidad: PLAZO_TIPICO[id].unidad,
    ambitos: [],
    declaracionPago: false,
    pagoBancos: false,
  };
}

export function aHash(e: Estado): string {
  const p = new URLSearchParams();
  p.set('a', e.autoridad);
  p.set('n', e.notificacion);
  p.set('f', e.fecha);
  p.set('c', e.cantidad);
  p.set('u', e.unidad);
  for (const amb of e.ambitos) p.append('s', amb);
  if (e.declaracionPago) p.set('dp', '1');
  if (e.pagoBancos) p.set('pb', '1');
  return `#${p.toString()}`;
}

/** Lee un hash; ignora lo que no reconoce y conserva el resto del estado base. */
export function deHash(hash: string, base: Estado): Estado {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const a = p.get('a');
  let e = a !== null && esAutoridadId(a) ? conAutoridad(base, a) : base;
  const aut = autoridad(e.autoridad);
  const n = p.get('n');
  if (n !== null && aut.surtimientos.some((s) => s.id === n)) e = { ...e, notificacion: n };
  const f = p.get('f');
  if (f !== null && esFechaValida(f)) e = { ...e, fecha: f };
  const c = p.get('c');
  if (c !== null && /^\d{1,4}$/.test(c)) e = { ...e, cantidad: c };
  const u = p.get('u');
  if (u !== null && (UNIDADES as string[]).includes(u)) e = { ...e, unidad: u as Unidad };
  const s = p.getAll('s').filter((x) => x.length > 0 && x.length < 200);
  if (s.length > 0) e = { ...e, ambitos: [...new Set(s)] };
  if (aut.declaracionPago) e = { ...e, declaracionPago: p.get('dp') === '1', pagoBancos: p.get('pb') === '1' };
  return e;
}

/** Convierte el estado en la entrada del motor, o un mensaje de error para el usuario. */
export function aEntrada(e: Estado): Entrada | { error: string } {
  if (!esFechaValida(e.fecha)) return { error: 'Escribe una fecha válida.' };
  const cantidad = Number(e.cantidad);
  if (e.cantidad.trim() === '' || !Number.isInteger(cantidad) || cantidad < 1) return { error: 'Escribe el plazo como un número entero mayor que cero.' };
  const entrada: Entrada = {
    autoridad: e.autoridad,
    notificacion: e.notificacion,
    fecha: e.fecha,
    cantidad,
    unidad: e.unidad,
    ambitos: e.ambitos,
  };
  if (autoridad(e.autoridad).declaracionPago) {
    entrada.declaracionPago = e.declaracionPago;
    entrada.pagoBancos = e.pagoBancos;
  }
  return entrada;
}
