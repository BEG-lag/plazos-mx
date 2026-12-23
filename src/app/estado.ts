import { acto, actosDe } from '../core/actos.ts';
import { autoridad, esAutoridadId } from '../core/autoridades.ts';
import type { Entrada } from '../core/calcular.ts';
import { diferenciaDias, esFechaValida, sumarDias } from '../core/fechas.ts';
import { esNotificador, esResponsable, type Notificador, type Responsable } from '../core/responsable.ts';
import type { Surtimiento } from '../core/autoridades.ts';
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
  /** Demandas: quién notificó el acto que se impugna. */
  notificador: Notificador;
  /** Amparo directo: quién es la autoridad responsable. */
  responsable: Responsable;
  /** Amparo directo: días en que la responsable suspendió labores, como los escribió el usuario. */
  diasResponsable: string;
}

const UNIDADES: Unidad[] = ['habiles', 'naturales', 'meses', 'anios'];

/** Tipos de notificación que corresponden al acto: el Boletín no aplica a la demanda, ni la ley del acto a los recursos. */
export function surtimientosDe(e: Pick<Estado, 'autoridad' | 'acto'>): readonly Surtimiento[] {
  const a = acto(e.acto);
  return autoridad(e.autoridad).surtimientos.filter((s) => !a || (a.mismoDia !== undefined ? s.id !== 'tfja-boletin' : !s.id.startsWith('amparo-ley-acto-')));
}

/** Las demandas que surten al día hábil siguiente necesitan saber quién notificó; en amparo directo es la responsable. */
export function usaNotificador(e: Pick<Estado, 'acto' | 'notificacion'>): boolean {
  const a = acto(e.acto);
  if (a?.porResponsable === true) return false;
  return e.notificacion === 'amparo-ley-acto-habil' || (a?.mismoDia !== undefined && e.notificacion !== a.mismoDia.id);
}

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
    pagoBancos: a.pago === true && e.pagoBancos,
    ambitos: a.porResponsable === (acto(e.acto)?.porResponsable) ? e.ambitos : [],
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
    notificador: 'otra',
    responsable: 'otra',
    diasResponsable: '',
  };
  const primero = actosDe(id)[0];
  return primero ? conActo(base, primero.id) : base;
}

/** Aplica un cambio del formulario; si el plazo deja de coincidir con el acto, pasa a captura libre. */
export function aplicar(e: Estado, cambio: Partial<Estado>): Estado {
  if (cambio.autoridad !== undefined) return conAutoridad(e, cambio.autoridad);
  if (cambio.acto !== undefined) return conActo(e, cambio.acto);
  const n = { ...e, ...cambio };
  if (!n.declaracionPago) n.pagoBancos = false;
  if (cambio.responsable !== undefined && cambio.responsable !== e.responsable) n.ambitos = [];
  const a = acto(n.acto);
  // Las demandas conservan su acto aunque cambie el número: de él depende con qué calendario se cuentan.
  if (a && a.mismoDia === undefined && (n.cantidad !== String(a.cantidad) || n.unidad !== a.unidad)) n.acto = '';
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
    notificador: 'otra',
    responsable: 'otra',
    diasResponsable: '',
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
  if (e.notificador !== 'otra') p.set('q', e.notificador);
  if (e.responsable !== 'otra') p.set('r', e.responsable);
  if (e.diasResponsable.trim() !== '') p.set('d', e.diasResponsable.trim());
  return `#${p.toString()}`;
}

/** Lee un hash; ignora lo que no reconoce y conserva el resto del estado base. Un enlace con autoridad es completo: lo que no trae queda sin marcar, para no arrastrar la sede de otro asunto. */
export function deHash(hash: string, base: Estado): Estado {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const a = p.get('a');
  let e = a !== null && esAutoridadId(a) ? conAutoridad(base, a) : base;
  const ac = p.get('p');
  e = ac !== null ? conActo(e, ac) : { ...e, acto: a !== null && esAutoridadId(a) ? '' : e.acto };
  const n = p.get('n');
  if (n !== null && surtimientosDe(e).some((s) => s.id === n)) e = { ...e, notificacion: n };
  const f = p.get('f');
  if (f !== null && esFechaValida(f)) e = { ...e, fecha: f };
  const c = p.get('c');
  if (c !== null && /^\d{1,4}$/.test(c)) e = aplicar(e, { cantidad: c });
  const u = p.get('u');
  if (u !== null && (UNIDADES as string[]).includes(u)) e = aplicar(e, { unidad: u as Unidad });
  const s = p.getAll('s').filter((x) => x.length > 0 && x.length < 200);
  const completo = a !== null && esAutoridadId(a);
  if (s.length > 0 || completo) e = { ...e, ambitos: [...new Set(s)] };
  const resp = p.get('r');
  const dias = p.get('d');
  const quien = p.get('q');
  if (completo) e = { ...e, notificador: 'otra', responsable: 'otra', diasResponsable: '' };
  if (quien !== null && esNotificador(quien)) e = { ...e, notificador: quien };
  if (resp !== null && esResponsable(resp)) e = { ...e, responsable: resp };
  if (dias !== null && dias.length <= 2000) e = { ...e, diasResponsable: dias };
  if (autoridad(e.autoridad).declaracionPago) e = { ...e, declaracionPago: p.get('dp') === '1', pagoBancos: p.get('dp') === '1' && p.get('pb') === '1' };
  return e;
}

/**
 * Lee días y periodos escritos a mano: "02/11/2026, 16/12/2026 a 04/01/2027". Devuelve las fechas o
 * el texto que no se entendió, para no ignorar en silencio un periodo mal escrito.
 */
export function leerDias(texto: string): ISO[] | { error: string } {
  const dias = new Set<ISO>();
  for (const parte of texto.split(/[,;\n]+/).map((x) => x.trim()).filter((x) => x !== '')) {
    const fechas = parte.split(/\s+(?:al|a)\s+/i).map((x) => {
      const m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(x);
      return m ? `${m[3] ?? ''}-${(m[2] ?? '').padStart(2, '0')}-${(m[1] ?? '').padStart(2, '0')}` : x;
    });
    const [ini, fin = ini] = fechas;
    if (ini === undefined || fin === undefined || fechas.length > 2 || !esFechaValida(ini) || !esFechaValida(fin) || fin < ini || diferenciaDias(ini, fin) > 92) {
      return { error: `No entendí "${parte}" en los días de la autoridad responsable. Escribe día/mes/año o un periodo: 16/12/2026 a 04/01/2027.` };
    }
    for (let f = ini; f <= fin; f = sumarDias(f, 1)) dias.add(f);
  }
  return [...dias].sort();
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
  if (usaNotificador(e)) entrada.notificador = e.notificador;
  if (acto(e.acto)?.porResponsable === true) {
    const dias = leerDias(e.diasResponsable);
    if ('error' in dias) return dias;
    entrada.responsable = e.responsable;
    entrada.diasResponsable = dias;
  }
  return entrada;
}
