import { acto } from './actos.ts';
import { autoridad, type Surtimiento } from './autoridades.ts';
import { Agenda, type Motivo, type OpcionesDia } from './calendario.ts';
import { diaSemana, diferenciaDias, esFechaValida, partes, sumarDias, sumarMeses } from './fechas.ts';
import type { AutoridadId, Calendario, Fuente, ISO, Unidad } from './tipos.ts';

export interface Entrada {
  autoridad: AutoridadId;
  /** Id de un `Surtimiento` de la autoridad. */
  notificacion: string;
  /** La fecha que pide el surtimiento (notificación, lista, acuse, aviso, Gaceta). */
  fecha: ISO;
  cantidad: number;
  unidad: Unidad;
  ambitos?: string[];
  /** Id del acto del catálogo (src/core/actos.ts), si se eligió uno. */
  acto?: string;
  /** SAT: plazo para presentar declaraciones o pagar contribuciones. */
  declaracionPago?: boolean;
  /** SAT: pago ante instituciones de crédito; si vence en viernes se prorroga al hábil siguiente. */
  pagoBancos?: boolean;
}

export type Rol = 'notificacion' | 'hecha' | 'surte' | 'computado' | 'descontado' | 'natural' | 'vencimiento' | 'prorroga';

export interface Fila {
  fecha: ISO;
  roles: Rol[];
  /** Número de día hábil (o natural) contado, si cuenta. */
  n?: number;
  habil: boolean;
  motivos: Motivo[];
  /** Motivos que existen para la fecha pero no se aplicaron (otro ámbito, por verificar). */
  avisos: string[];
}

export interface Paso {
  titulo: string;
  fecha: ISO;
  fundamento: string;
}

export interface Resultado {
  entrada: Entrada;
  surtimiento: Surtimiento;
  hecha: ISO;
  surte: ISO;
  inicio: ISO;
  vencimiento: ISO;
  pasos: Paso[];
  filas: Fila[];
  /** Vencimiento si además se descuentan los días por verificar. Solo si cambia. */
  ampliado?: { vencimiento: ISO; dias: { fecha: ISO; motivo: string }[] };
  /** Días de otros ámbitos dentro del cómputo, que el usuario podría marcar. */
  otrosAmbitos: { fecha: ISO; ambito: string; motivo: string }[];
  brechas: string[];
  supuestos: string[];
  /** Lecturas más estrictas de una regla dudosa que darían un vencimiento anterior. */
  estrictas: { regla: string; vencimiento: ISO }[];
  fuentes: Fuente[];
  descontados: number;
}

export class ErrorEntrada extends Error {}

const LIMITES: Record<Unidad, number> = { habiles: 400, naturales: 1000, meses: 120, anios: 10 };

export function validar(e: Entrada): void {
  if (!esFechaValida(e.fecha)) throw new ErrorEntrada('La fecha no es válida.');
  if (!Number.isInteger(e.cantidad) || e.cantidad < 1) throw new ErrorEntrada('El plazo debe ser un número entero mayor que cero.');
  if (e.cantidad > LIMITES[e.unidad]) throw new ErrorEntrada(`El plazo máximo en esta unidad es ${LIMITES[e.unidad]}.`);
  if (!autoridad(e.autoridad).surtimientos.some((s) => s.id === e.notificacion)) throw new ErrorEntrada('Tipo de notificación desconocido para esta autoridad.');
  if (e.acto !== undefined && acto(e.acto)?.autoridad !== e.autoridad) throw new ErrorEntrada('El acto no corresponde a esta autoridad.');
}

interface Computo {
  hecha: ISO;
  surte: ISO;
  inicio: ISO;
  vencimiento: ISO;
  /** Fecha antes de la prórroga, si la hubo. */
  sinProrroga?: ISO;
  /** Día del mes inexistente: se pasó al primer hábil del mes siguiente. */
  mesInexistente: boolean;
  bancos: boolean;
}

function siguienteHabil(fecha: ISO, es: (f: ISO) => boolean): ISO {
  let f = sumarDias(fecha, 1);
  for (let i = 0; i < 400 && !es(f); i++) f = sumarDias(f, 1);
  return f;
}

function habilODespues(fecha: ISO, es: (f: ISO) => boolean): ISO {
  return es(fecha) ? fecha : siguienteHabil(fecha, es);
}

/** Lecturas más estrictas que una autoridad podría sostener; cada una adelanta el vencimiento. */
interface Estricta {
  /** "Día siguiente" del surtimiento como día natural aunque sea inhábil. */
  surteNatural?: boolean;
  /** Plazos por meses o años contados de fecha a fecha desde el día en que surte efectos. */
  mesesDesdeSurte?: boolean;
  /** Los días del buzón tributario como días naturales. */
  buzonNatural?: boolean;
}

function computar(e: Entrada, s: Surtimiento, es: (f: ISO) => boolean, x: Estricta = {}): Computo {
  const aut = autoridad(e.autoridad);
  let hecha = e.fecha;
  if (s.regla === 'buzon-no-abierto') {
    // Cuarto día hábil contado a partir del día siguiente al aviso.
    let n = 0;
    let f = e.fecha;
    while (n < 4) {
      f = sumarDias(f, 1);
      if (x.buzonNatural === true || es(f)) n++;
    }
    hecha = f;
  }
  let surte: ISO;
  switch (x.surteNatural === true ? 'natural' : s.regla) {
    case 'natural':
      surte = sumarDias(hecha, 1);
      break;
    case 'mismo-dia':
      surte = hecha;
      break;
    case 'mismo-dia-o-habil-siguiente':
      surte = habilODespues(hecha, es);
      break;
    case 'habil-siguiente':
    case 'buzon-no-abierto':
      surte = siguienteHabil(hecha, es);
      break;
  }
  const porDias = e.unidad === 'habiles';
  const inicio = porDias || aut.inicioHabilSiempre ? siguienteHabil(surte, es) : sumarDias(surte, 1);
  let vencimiento: ISO;
  let mesInexistente = false;
  if (e.unidad === 'habiles') {
    let n = 1;
    vencimiento = inicio;
    while (n < e.cantidad) {
      vencimiento = siguienteHabil(vencimiento, es);
      n++;
    }
  } else if (e.unidad === 'naturales') {
    vencimiento = sumarDias(inicio, e.cantidad - 1);
  } else {
    const r = sumarMeses(x.mesesDesdeSurte === true ? surte : inicio, e.unidad === 'meses' ? e.cantidad : e.cantidad * 12);
    if (r.fecha === null) {
      mesInexistente = true;
      vencimiento = habilODespues(r.siguienteMes, es);
    } else vencimiento = r.fecha;
  }
  const c: Computo = { hecha, surte, inicio, vencimiento, mesInexistente, bancos: false };
  if (e.unidad !== 'habiles' && !es(vencimiento)) {
    c.sinProrroga = vencimiento;
    c.vencimiento = siguienteHabil(vencimiento, es);
  }
  if (e.autoridad === 'sat' && e.pagoBancos === true && diaSemana(c.vencimiento) === 5) {
    c.sinProrroga ??= c.vencimiento;
    c.vencimiento = siguienteHabil(c.vencimiento, es);
    c.bancos = true;
  }
  return c;
}

export function calcular(e: Entrada, calendarios: readonly Calendario[]): Resultado {
  validar(e);
  const aut = autoridad(e.autoridad);
  const s = aut.surtimientos.find((x) => x.id === e.notificacion);
  if (!s) throw new ErrorEntrada('Tipo de notificación desconocido para esta autoridad.');
  const agenda = new Agenda(e.autoridad, calendarios);
  const base: OpcionesDia = {
    ambitos: e.ambitos ?? [],
    incluirPorVerificar: false,
    declaracionPago: aut.declaracionPago && e.declaracionPago === true,
  };
  const esSeguro = (f: ISO): boolean => agenda.clasificar(f, base).habil;
  const esAmpliado = (f: ISO): boolean => agenda.clasificar(f, { ...base, incluirPorVerificar: true }).habil;
  const especial = e.acto !== undefined && acto(e.acto)?.desdeSurtimiento === true && (e.unidad === 'meses' || e.unidad === 'anios');
  const xBase: Estricta = especial ? { mesesDesdeSurte: true } : {};
  const c = computar(e, s, esSeguro, xBase);
  const a = computar(e, s, esAmpliado, xBase);
  const estrictas: Resultado['estrictas'] = [];
  const probar = (regla: string, x: Estricta): void => {
    const v = computar(e, s, esSeguro, { ...xBase, ...x }).vencimiento;
    if (v < c.vencimiento) estrictas.push({ regla, vencimiento: v });
  };
  if (s.id === 'amparo-personal-lista') probar('Si el "día siguiente" del art. 31, fr. II de la Ley de Amparo se toma como día natural, la notificación surtiría efectos aunque ese día sea inhábil.', { surteNatural: true });
  if (s.regla === 'buzon-no-abierto') probar('Si los tres días para abrir el buzón tributario y el "cuarto día" (CFF art. 134, fr. I) se cuentan como días naturales.', { buzonNatural: true });
  if (e.unidad === 'meses' || e.unidad === 'anios') {
    probar(
      e.autoridad === 'impi'
        ? 'Si el plazo en meses se cuenta desde la fecha en que surte efectos la notificación, como dice la LFPPI en algunos plazos (art. 221, oposición), y no desde el día hábil siguiente (art. 21).'
        : 'Si el plazo por meses o años se cuenta de fecha a fecha desde el día en que surte efectos la notificación, y no desde el día siguiente.',
      { mesesDesdeSurte: true },
    );
  }

  // Desglose día por día, de la fecha capturada al vencimiento.
  const filas: Fila[] = [];
  const fuentes = new Map<string, Fuente>();
  const otrosAmbitos: Resultado['otrosAmbitos'] = [];
  let contador = 0;
  let descontados = 0;
  const total = diferenciaDias(e.fecha, c.vencimiento);
  for (let i = 0; i <= total; i++) {
    const fecha = sumarDias(e.fecha, i);
    const cl = agenda.clasificar(fecha, base);
    const roles: Rol[] = [];
    if (fecha === e.fecha) roles.push('notificacion');
    if (fecha === c.hecha && c.hecha !== e.fecha) roles.push('hecha');
    if (fecha === c.surte) roles.push('surte');
    const enPlazo = fecha >= c.inicio && fecha <= (c.sinProrroga ?? c.vencimiento);
    const fila: Fila = { fecha, roles, habil: cl.habil, motivos: cl.motivos, avisos: [] };
    if (enPlazo) {
      if (e.unidad === 'habiles') {
        if (cl.habil) {
          contador++;
          fila.n = contador;
          roles.push('computado');
        } else {
          roles.push('descontado');
          descontados++;
        }
      } else {
        contador++;
        fila.n = contador;
        roles.push('natural');
      }
    } else if (fecha > (c.sinProrroga ?? c.vencimiento) && !cl.habil) {
      roles.push('prorroga');
    } else if (fecha > e.fecha && fecha < c.inicio && fecha !== c.surte && !cl.habil) {
      roles.push('descontado');
      descontados++;
    }
    if (fecha === c.vencimiento) roles.push('vencimiento');
    for (const m of cl.motivos) if (m.tipo !== 'fin_de_semana') fuentes.set(m.fuente.url + m.fuente.titulo, m.fuente);
    for (const g of cl.ignorados) {
      if (g.razon === 'otro_ambito' && g.ambito !== undefined) {
        otrosAmbitos.push({ fecha, ambito: g.ambito, motivo: g.motivo });
        fila.avisos.push(`Inhábil solo para: ${g.ambito}`);
      } else if (g.razon === 'por_verificar') {
        fila.avisos.push(`Por verificar: ${g.motivo}`);
      } else {
        fila.avisos.push(`Hábil para declaraciones y pagos: ${g.motivo}`);
      }
    }
    filas.push(fila);
  }

  const pasos: Paso[] = [{ titulo: 'Notificación', fecha: e.fecha, fundamento: s.fecha }];
  if (c.hecha !== e.fecha) pasos.push({ titulo: 'Notificación tenida por hecha', fecha: c.hecha, fundamento: s.fundamento });
  pasos.push({ titulo: 'Surte efectos', fecha: c.surte, fundamento: s.fundamento });
  pasos.push(
    especial
      ? { titulo: 'El plazo se cuenta desde', fecha: c.surte, fundamento: acto(e.acto ?? '')?.fundamento ?? aut.inicio }
      : { titulo: 'Primer día del plazo', fecha: c.inicio, fundamento: aut.inicio },
  );
  if (c.sinProrroga !== undefined) {
    pasos.push({ titulo: 'Vencería', fecha: c.sinProrroga, fundamento: aut.computo[e.unidad] });
    pasos.push({
      titulo: 'Se prorroga al día hábil siguiente',
      fecha: c.vencimiento,
      fundamento: c.bancos ? 'CFF, art. 12, quinto párrafo: si el último día del plazo para pagar ante instituciones de crédito es viernes, se prorroga al siguiente día hábil' : aut.prorroga,
    });
  } else {
    pasos.push({ titulo: 'Vencimiento', fecha: c.vencimiento, fundamento: aut.computo[e.unidad] });
  }

  const supuestos = [s.nota, aut.inicio, aut.computo[e.unidad], c.sinProrroga !== undefined ? aut.prorroga : undefined].filter(
    (x): x is string => x !== undefined && /\[(SUPUESTO|BRECHA DE DATO)\]/.test(x),
  );
  if (c.mesInexistente) supuestos.push('El día de inicio no existe en el mes de vencimiento: se toma el primer día hábil del mes siguiente.');
  if (base.declaracionPago) supuestos.push('CFF, art. 12, segundo párrafo: para declaraciones y pago de contribuciones, los días de vacaciones generales del SAT se consideran hábiles.');

  const anios = new Set<number>();
  for (let y = partes(e.fecha).anio; y <= partes(a.vencimiento).anio; y++) anios.add(y);
  const brechas = [...anios].flatMap((y) => agenda.brechas(y));

  const r: Resultado = {
    entrada: e,
    surtimiento: s,
    hecha: c.hecha,
    surte: c.surte,
    inicio: c.inicio,
    vencimiento: c.vencimiento,
    pasos,
    filas,
    otrosAmbitos,
    brechas: [...new Set(brechas)],
    supuestos: [...new Set(supuestos)],
    estrictas,
    fuentes: [...fuentes.values()],
    descontados,
  };
  if (a.vencimiento !== c.vencimiento) {
    const dias: { fecha: ISO; motivo: string }[] = [];
    for (let i = 0; i <= diferenciaDias(e.fecha, a.vencimiento); i++) {
      const f = sumarDias(e.fecha, i);
      for (const m of agenda.clasificar(f, base).ignorados) if (m.razon === 'por_verificar') dias.push({ fecha: f, motivo: m.motivo });
    }
    r.ampliado = { vencimiento: a.vencimiento, dias };
  }
  return r;
}
