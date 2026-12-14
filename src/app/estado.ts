import { acto, actosDe } from '../core/actos.ts';
import { autoridad, esAutoridadId } from '../core/autoridades.ts';
import type { Entrada } from '../core/calcular.ts';
import { esFechaValida } from '../core/fechas.ts';
import type { AutoridadId, ISO, Unidad } from '../core/tipos.ts';

/** El formulario completo, serializable en el hash de la URL (que el navegador nunca envía al servidor). */
export interface Estado {
  autoridad: AutoridadId;
  /** Id del acto del catálogo, o '' para un plazo capturado a mano. */
  acto: string;
  notificacion: string;
  fecha: ISO;
  cantidad: string;
  unidad: Unidad;
  ambitos: string[];
  declaracionPago: boolean;
  pagoBancos: boolean;
}

const UNIDADES: Unidad[] = ['habiles', 'naturales', 'meses', 'anios'];

/** Aplica un acto del catálogo: su plazo, su notificación habitual y, en el SAT, si es plazo de pago. */
export function conActo(e: Estado, id: string): Estado {
  const a = acto(id);
  if (!a || a.autoridad !== e.autoridad) return { ...e, acto: '' };
  return {
    ...e,
    acto: a.id,
    notificacion: a.notificacion,
    cantidad: String(a.cantidad),
    unidad: a.unidad,
    declaracionPago: a.pago === true,
  };
}

/** Cambia de autoridad y ajusta lo que depende de ella; precarga su primer acto del catálogo. */
export function conAutoridad(e: Estado, id: AutoridadId): Estado {
  if (e.autoridad === id) return e;
  const base: Estado = {
    ...e,
    autoridad: id,
    acto: '',
    notificacion: autoridad(id).surtimientos[0]?.id ?? '',
    ambitos: [],
    declaracionPago: false,
    pagoBancos: false,
  };
  const primero = actosDe(id)[0];
  return primero ? conActo(base, primero.id) : base;
}

/** Aplica un cambio del formulario; si el plazo deja de coincidir con el acto, pasa a captura libre. */
export function aplicar(e: Estado, cambio: Partial<Estado>): Estado {
  if (cambio.autoridad !== undefined) return conAutoridad(e, cambio.autoridad);
  if (cambio.acto !== undefined) return conActo(e, cambio.acto);
  const n = { ...e, ...cambio };
  const a = acto(n.acto);
  if (a && (n.cantidad !== String(a.cantidad) || n.unidad !== a.unidad)) n.acto = '';
  return n;
}

export function estadoInicial(hoy: ISO): Estado {
  const base: Estado = {
    autoridad: 'tfja',
    acto: '',
    notificacion: '',
    fecha: hoy,
    cantidad: '',
    unidad: 'habiles',
    ambitos: [],
    declaracionPago: false,
    pagoBancos: false,
  };
  return conAutoridad(base, 'pjf');
}

export function aHash(e: Estado): string {
  const p = new URLSearchParams();
  p.set('a', e.autoridad);
  if (e.acto !== '') p.set('p', e.acto);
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
  const ac = p.get('p');
  e = ac !== null ? conActo(e, ac) : { ...e, acto: a !== null && esAutoridadId(a) ? '' : e.acto };
  const n = p.get('n');
  if (n !== null && aut.surtimientos.some((s) => s.id === n)) e = { ...e, notificacion: n };
  const f = p.get('f');
  if (f !== null && esFechaValida(f)) e = { ...e, fecha: f };
  const c = p.get('c');
  if (c !== null && /^\d{1,4}$/.test(c)) e = aplicar(e, { cantidad: c });
  const u = p.get('u');
  if (u !== null && (UNIDADES as string[]).includes(u)) e = aplicar(e, { unidad: u as Unidad });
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
  if (e.acto !== '') entrada.acto = e.acto;
  if (autoridad(e.autoridad).declaracionPago) {
    entrada.declaracionPago = e.declaracionPago;
    entrada.pagoBancos = e.pagoBancos;
  }
  return entrada;
}
