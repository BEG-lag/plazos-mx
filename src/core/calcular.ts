import { acto } from './actos.ts';
import { autoridad, type ReglaSurtimiento, type Surtimiento } from './autoridades.ts';
import type { Motivo, OpcionesDia } from './calendario.ts';
import { diaSemana, diferenciaDias, esFechaValida, formatoLargo, partes, sumarDias, sumarMeses } from './fechas.ts';
import { diasNotificador, diasPara, NOTIFICADORES, RESPONSABLES, type Dias, type Notificador, type Responsable } from './responsable.ts';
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
  /** SAT: pago ante instituciones de crédito; si vence en viernes se prorroga al hábil siguiente. Solo aplica con `declaracionPago`. */
  pagoBancos?: boolean;
  /** Demandas: quién notificó el acto; de su calendario sale el día en que surte efectos. Por omisión, 'otra'. */
  notificador?: Notificador;
  /** Amparo directo: qué autoridad es la responsable. Por omisión, 'otra'. */
  responsable?: Responsable;
  /** Amparo directo: días en que la responsable suspendió labores, capturados por el usuario. */
  diasResponsable?: ISO[];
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
  /** Riesgos de la opción elegida que el usuario debe revisar antes de confiar en la fecha. */
  advertencias: string[];
  fuentes: Fuente[];
  descontados: number;
}

/** Reforma DOF 09-06-2026 más 240 días naturales (transitorio Tercero) [ESTIMADO]. */
const BOLETIN_2027: ISO = '2027-02-04';
const IMPI_MISMO_DIA =
  'Reglamento de la LFPPI (DOF 28-04-2026), arts. 26 y 27, y LFPA, art. 38 (supletoria): las notificaciones personales, por correo certificado, por mensajería y electrónicas del IMPI surten efectos el mismo día. Las de la Gaceta, al día hábil siguiente (LFPPI, art. 18)';
/** Antes de la reforma publicada el 09-06-2026, el art. 65 decía tercer día hábil. */
const BOLETIN_REFORMA: ISO = '2026-06-10';

export class ErrorEntrada extends Error {}

const LIMITES: Record<Unidad, number> = { habiles: 400, naturales: 1000, meses: 120, anios: 10 };

export function validar(e: Entrada): void {
  if (!esFechaValida(e.fecha)) throw new ErrorEntrada('La fecha no es válida.');
  if (!Number.isInteger(e.cantidad) || e.cantidad < 1) throw new ErrorEntrada('El plazo debe ser un número entero mayor que cero.');
  if (e.cantidad > LIMITES[e.unidad]) throw new ErrorEntrada(`El plazo máximo en esta unidad es ${LIMITES[e.unidad]}.`);
  if (!autoridad(e.autoridad).surtimientos.some((s) => s.id === e.notificacion)) throw new ErrorEntrada('Tipo de notificación desconocido para esta autoridad.');
  if (e.acto !== undefined && acto(e.acto)?.autoridad !== e.autoridad) throw new ErrorEntrada('El acto no corresponde a esta autoridad.');
  if (e.diasResponsable?.some((f) => !esFechaValida(f)) === true) throw new ErrorEntrada('Hay una fecha no válida en los días de la autoridad responsable.');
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
  /** Surtimiento que sustituye al de la opción elegida. */
  regla?: ReglaSurtimiento;
  /** Días hábiles después de la publicación, para el Boletín del TFJA. */
  boletin?: number;
}

function computar(e: Entrada, s: Surtimiento, es: (f: ISO) => boolean, x: Estricta = {}, esSurte: (f: ISO) => boolean = es): Computo {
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
  switch (x.surteNatural === true ? 'natural' : (x.regla ?? s.regla)) {
    case 'natural':
      surte = sumarDias(hecha, 1);
      break;
    case 'mismo-dia':
      surte = hecha;
      break;
    case 'mismo-dia-o-habil-siguiente':
      surte = habilODespues(hecha, esSurte);
      break;
    case 'habil-siguiente':
    case 'buzon-no-abierto':
      surte = siguienteHabil(hecha, esSurte);
      break;
    case 'segundo-habil-siguiente':
      surte = hecha;
      for (let i = 0; i < (x.boletin ?? (e.fecha < BOLETIN_REFORMA ? 3 : 2)); i++) surte = siguienteHabil(surte, esSurte);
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
  if (e.autoridad === 'sat' && e.declaracionPago === true && e.pagoBancos === true && diaSemana(c.vencimiento) === 5) {
    c.sinProrroga ??= c.vencimiento;
    c.vencimiento = siguienteHabil(c.vencimiento, es);
    c.bancos = true;
  }
  return c;
}

export function calcular(e: Entrada, calendarios: readonly Calendario[]): Resultado {
  validar(e);
  const aut = autoridad(e.autoridad);
  const opcion = aut.surtimientos.find((x) => x.id === e.notificacion);
  if (!opcion) throw new ErrorEntrada('Tipo de notificación desconocido para esta autoridad.');
  const elegido = e.acto !== undefined ? acto(e.acto) : undefined;
  // En las demandas el surtimiento se cuenta con el calendario de quien notificó, no con el del tribunal.
  const demanda = elegido?.mismoDia !== undefined || opcion.id === 'amparo-ley-acto-habil';
  const porImpi = demanda && elegido?.porResponsable !== true && opcion.regla === 'habil-siguiente' && e.notificador === 'impi';
  const s: Surtimiento = porImpi ? { ...opcion, regla: 'mismo-dia', fundamento: IMPI_MISMO_DIA } : opcion;
  const agenda = diasPara(e.autoridad, e.acto, e.responsable ?? 'otra', e.diasResponsable ?? [], calendarios);
  const base: OpcionesDia = {
    ambitos: e.ambitos ?? [],
    incluirPorVerificar: false,
    declaracionPago: aut.declaracionPago && e.declaracionPago === true,
  };
  const esSeguro = (f: ISO): boolean => agenda.clasificar(f, base).habil;
  const esAmpliado = (f: ISO): boolean => agenda.clasificar(f, { ...base, incluirPorVerificar: true }).habil;
  const quien = elegido?.porResponsable === true ? (e.responsable ?? 'otra') : (e.notificador ?? 'otra');
  const surtimiento: Dias = demanda ? diasNotificador(quien, elegido?.porResponsable === true ? (e.diasResponsable ?? []) : [], calendarios, elegido?.porResponsable === true) : agenda;
  const surteSeguro = (f: ISO): boolean => surtimiento.clasificar(f, base).habil;
  const surteAmpliado = (f: ISO): boolean => surtimiento.clasificar(f, { ...base, incluirPorVerificar: true }).habil;
  const especial = elegido?.desdeSurtimiento === true && (e.unidad === 'meses' || e.unidad === 'anios');
  const xBase: Estricta = especial ? { mesesDesdeSurte: true } : {};
  const c = computar(e, s, esSeguro, xBase, surteSeguro);
  const a = computar(e, s, esAmpliado, xBase, surteAmpliado);
  const estrictas: Resultado['estrictas'] = [];
  const probar = (regla: string, x: Estricta): void => {
    const v = computar(e, s, esSeguro, { ...xBase, ...x }, surteSeguro).vencimiento;
    if (v < c.vencimiento) estrictas.push({ regla, vencimiento: v });
  };
  if (s.id === 'amparo-personal-lista') probar('Si el "día siguiente" del art. 31, fr. II de la Ley de Amparo se toma como día natural, la notificación surtiría efectos aunque ese día sea inhábil.', { surteNatural: true });
  if (s.regla === 'buzon-no-abierto') probar('Si los tres días para abrir el buzón tributario y el "cuarto día" (CFF art. 134, fr. I) se cuentan como días naturales.', { buzonNatural: true });
  if (s.regla === 'segundo-habil-siguiente') probar('Si se aplica la regla general del art. 70 de la LFPCA (día hábil siguiente) y no la especial del Boletín (art. 65).', { boletin: 1 });
  if (e.unidad === 'meses' || e.unidad === 'anios') {
    probar(
      e.autoridad === 'impi'
        ? 'Si el plazo en meses se cuenta desde la fecha en que surte efectos la notificación, como dice la LFPPI en algunos plazos (art. 221, oposición), y no desde el día hábil siguiente (art. 21).'
        : 'Si el plazo por meses o años se cuenta de fecha a fecha desde el día en que surte efectos la notificación, y no desde el día siguiente.',
      { mesesDesdeSurte: true },
    );
  }

  const advertencias = [s.advertencia, elegido?.advertencia].filter((x): x is string => x !== undefined);
  if (elegido?.mismoDia !== undefined && s.id !== elegido.mismoDia.id) {
    const v = computar(e, s, esSeguro, { ...xBase, regla: 'mismo-dia' }, surteSeguro).vencimiento;
    if (v < c.vencimiento) {
      advertencias.push(
        `Revisa la ley que rige el acto que impugnas. Si dice que la notificación surte efectos el mismo día, el plazo vence antes: el ${formatoLargo(v)}. Ejemplo: ${elegido.mismoDia.ejemplo}. En ese caso elige "surte el mismo día" en el tipo de notificación.`,
      );
    }
  }
  if (porImpi) {
    const v = calcular({ ...e, notificador: 'impi-gaceta' }, calendarios).vencimiento;
    advertencias.push(
      `Las notificaciones personales, por correo certificado, por mensajería y electrónicas del IMPI surten efectos el mismo día. Si te notificó por Gaceta, elige "${NOTIFICADORES['impi-gaceta']}": ${v === c.vencimiento ? 'la fecha es la misma' : `vencería el ${formatoLargo(v)}`}. Si fue electrónica y no revisaste el tablero el día 15 o el último del mes, captura la fecha en que se tuvo por hecha (Reglamento de la LFPPI, art. 26).`,
    );
  }
  if (demanda && s.regla === 'habil-siguiente') {
    if (quien === 'otra' && !esSeguro(c.surte)) {
      advertencias.push(
        `El ${formatoLargo(c.surte)} es inhábil ${elegido?.porResponsable === true ? 'conforme al art. 19 de la Ley de Amparo' : 'para el tribunal'}, pero el surtimiento depende de si trabajó la autoridad que te notificó. Sin saberlo se cuenta como hábil, que es lo prudente. ${elegido?.porResponsable === true ? 'Si no trabajó, captura ese día.' : 'Indica quién te notificó para usar su calendario.'}`,
      );
    }
    if (elegido?.porResponsable === true && e.responsable === 'tfja') {
      const v = computar(e, s, esSeguro, { ...xBase, regla: 'segundo-habil-siguiente' }, surteSeguro).vencimiento;
      advertencias.push(`Si la sentencia se notificó por Boletín Jurisdiccional y no en forma personal o por oficio, surte efectos al ${e.fecha < BOLETIN_REFORMA ? 'tercer día hábil (LFPCA art. 65, texto anterior a la reforma del 09-06-2026)' : 'segundo día hábil (LFPCA art. 65)'} y vencería el ${formatoLargo(v)}.`);
    }
  }
  if (e.autoridad === 'tfja' && !elegido && s.regla === 'habil-siguiente') {
    advertencias.push('Si lo que vas a presentar es una demanda de nulidad, elígela en "¿Qué vas a presentar?". En la demanda, la notificación surte efectos con el calendario de la autoridad que notificó y el plazo puede vencer antes de lo que aquí se muestra.');
  }
  // Sin acto elegido se conserva el plazo capturado: solo cambia con qué días se cuenta.
  const libre = !elegido && opcion.id.startsWith('amparo-ley-acto-') && e.unidad === 'habiles';
  if ((elegido?.id === 'amparo-demanda' || libre) && (quien === 'otra' || quien === 'tfja')) {
    const v = calcular({ ...e, acto: 'amparo-directo', cantidad: libre ? e.cantidad : 15, unidad: 'habiles', ambitos: [], responsable: e.notificador === 'tfja' ? 'tfja' : 'otra' }, calendarios).vencimiento;
    if (v < c.vencimiento) advertencias.push(`Esta fecha es para amparo indirecto. Si impugnas una sentencia definitiva o una resolución que puso fin al juicio, el amparo es directo, se cuentan los días de la autoridad responsable y puede vencer antes: el ${formatoLargo(v)}. En ese caso elige "Demanda de amparo directo".`);
  }
  if (elegido && (elegido.cantidad !== e.cantidad || elegido.unidad !== e.unidad)) {
    advertencias.push(`Cambiaste el plazo: la ley fija ${elegido.cantidad} ${elegido.unidad === 'meses' ? 'meses' : 'días hábiles'} para este acto (${elegido.fundamento}).`);
  }
  if (s.regla === 'segundo-habil-siguiente' && e.fecha >= BOLETIN_REFORMA && e.fecha < BOLETIN_2027) {
    const v = computar(e, s, esSeguro, { ...xBase, boletin: 3 }, surteSeguro).vencimiento;
    advertencias.push(`Si el transitorio Tercero de la reforma del 09-06-2026 mantiene por ahora el texto anterior del art. 65 de la LFPCA (tercer día hábil), vencería el ${formatoLargo(v)}. Mientras no se aclare, usa la fecha de arriba, que es anterior a esa.`);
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
    const cl = (fecha <= c.surte ? surtimiento : agenda).clasificar(fecha, base);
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
  const calendarioSurte =
    demanda && s.regla === 'habil-siguiente'
      ? `. Día hábil según: ${elegido?.porResponsable === true ? `la autoridad responsable (${RESPONSABLES[e.responsable ?? 'otra']})` : quien === 'otra' || quien === 'pjf' ? 'lunes a viernes, porque no se indicó una autoridad con calendario en la app' : `el calendario de quien notificó (${NOTIFICADORES[quien]}${quien === 'sat' ? '; CFF arts. 12 y 135' : ''})`}`
      : '';
  pasos.push({ titulo: 'Surte efectos', fecha: c.surte, fundamento: s.fundamento + calendarioSurte });
  pasos.push(
    especial
      ? { titulo: 'El plazo se cuenta desde', fecha: c.surte, fundamento: elegido.fundamento }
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
  const brechas = [...[...anios].flatMap((y) => agenda.brechas(y)), ...(demanda ? surtimiento.brechas(partes(c.surte).anio) : [])];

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
    advertencias,
    fuentes: [...fuentes.values()],
    descontados,
  };
  if (a.vencimiento !== c.vencimiento) {
    const dias: { fecha: ISO; motivo: string }[] = [];
    for (let i = 0; i <= diferenciaDias(e.fecha, a.vencimiento); i++) {
      const f = sumarDias(e.fecha, i);
      for (const m of (f <= c.surte ? surtimiento : agenda).clasificar(f, base).ignorados) if (m.razon === 'por_verificar') dias.push({ fecha: f, motivo: m.motivo });
    }
    r.ampliado = { vencimiento: a.vencimiento, dias };
  }
  return r;
}
