import { crear, enesimoDiaSemana } from './fechas.ts';
import type { AutoridadId, DiaInhabil, Estatus, Fuente, Unidad } from './tipos.ts';

/**
 * Las reglas de cómputo de cada autoridad: qué días son inhábiles por ley (para los años sin
 * calendario publicado), cuándo surte efectos una notificación, desde cuándo corre el plazo y qué
 * pasa si vence en día inhábil. Cada regla lleva su fundamento; lo que la ley no resuelve lleva
 * [SUPUESTO] y entra en la lista de reglas que debe validar un abogado.
 */

export type ReglaSurtimiento =
  /** Surte efectos el mismo día en que se hace. */
  | 'mismo-dia'
  /** Surte efectos el día hábil siguiente al de la notificación. */
  | 'habil-siguiente'
  /** Surte efectos el día en que se hace si es hábil; si no, el día hábil siguiente. */
  | 'mismo-dia-o-habil-siguiente'
  /** LFPCA 65: por Boletín Jurisdiccional, surte efectos el segundo día hábil siguiente a la publicación. */
  | 'segundo-habil-siguiente'
  /** CFF 134, fr. I: si no se abre el buzón, la notificación se tiene por hecha al cuarto día y surte efectos al hábil siguiente. */
  | 'buzon-no-abierto';

export interface Surtimiento {
  id: string;
  nombre: string;
  /** Qué fecha se captura. */
  fecha: string;
  regla: ReglaSurtimiento;
  fundamento: string;
  nota?: string;
  /** Riesgo que se muestra junto al resultado, no solo en el formulario. */
  advertencia?: string;
}

export interface Autoridad {
  id: AutoridadId;
  nombre: string;
  corto: string;
  /** Texto corto para el selector. */
  opcion: string;
  materia: string;
  surtimientos: Surtimiento[];
  /** Fundamento de que el plazo empieza al día siguiente del surtimiento. */
  inicio: string;
  /** true si el plazo empieza el día hábil siguiente aun cuando se cuente por meses o naturales (LFPPI, art. 21). */
  inicioHabilSiempre: boolean;
  computo: Record<Unidad, string>;
  /** Fundamento de la prórroga cuando el último día es inhábil (plazos naturales, por meses o años). */
  prorroga: string;
  /** Días que la ley fija por fecha, para años sin calendario publicado. */
  leyFija: (anio: number) => DiaInhabil[];
  /** Fuentes que usa `leyFija`. */
  fuentesLey: Record<string, Fuente>;
  /** Opciones propias (SAT). */
  declaracionPago: boolean;
  /** Dónde publica la autoridad sus días inhábiles, para verificar. */
  verificarEn: Fuente;
}

const D = 'https://www.diputados.gob.mx/LeyesBiblio/pdf/';

function fijo(anio: number, mes: number, dia: number, motivo: string, fuente: string, estatus: Estatus = 'confirmado'): DiaInhabil {
  return { fecha: crear(anio, mes, dia), motivo, tipo: 'ley', fuente, estatus };
}

function lunes(anio: number, mes: number, n: number, motivo: string, fuente: string, estatus: Estatus = 'confirmado'): DiaInhabil {
  return { fecha: enesimoDiaSemana(anio, mes, 1, n), motivo, tipo: 'ley', fuente, estatus };
}

/** Ley de Amparo, art. 19 (y LOPJF, art. 229, que repite casi todos). */
export function amparo19(anio: number): DiaInhabil[] {
  const f = 'lamp-19';
  return [
    fijo(anio, 1, 1, 'Año Nuevo', f),
    fijo(anio, 2, 5, 'Aniversario de la Constitución', f),
    fijo(anio, 3, 21, 'Natalicio de Benito Juárez', f),
    fijo(anio, 5, 1, 'Día del Trabajo', f),
    fijo(anio, 5, 5, 'Batalla de Puebla', f),
    fijo(anio, 9, 14, '14 de septiembre', f),
    fijo(anio, 9, 16, 'Día de la Independencia', f),
    fijo(anio, 10, 12, '12 de octubre', f),
    fijo(anio, 11, 20, 'Aniversario de la Revolución', f),
    fijo(anio, 12, 25, 'Navidad', f),
  ];
}

const LAMP19: Fuente = { titulo: 'Ley de Amparo, artículo 19 (reforma DOF 19-01-2018)', url: `${D}LAmp.pdf` };

const SURTIMIENTOS_AMPARO: Surtimiento[] = [
  {
    id: 'amparo-personal-lista',
    nombre: 'Personal o por lista',
    fecha: 'Fecha de la notificación personal o de la publicación de la lista',
    regla: 'habil-siguiente',
    fundamento: 'Ley de Amparo, art. 31, fr. II: surte efectos desde el día siguiente al de la notificación personal o al de la fijación de la lista',
    nota: '[SUPUESTO] El "día siguiente" del art. 31 se toma como el día hábil siguiente.',
  },
  {
    id: 'amparo-electronica',
    nombre: 'Electrónica (Firma Electrónica)',
    fecha: 'Fecha de la constancia de consulta',
    regla: 'mismo-dia-o-habil-siguiente',
    fundamento: 'Ley de Amparo, art. 31, fr. III: surte efectos cuando se genera la constancia de la consulta',
    nota: 'Si la constancia se genera en día inhábil, surte efectos el día hábil siguiente (LA art. 19; LOPJF art. 229; Pleno de la SCJN, contradicción de criterios 15/2026).',
    advertencia:
      'Si no consultaste a tiempo, esta fecha puede ser posterior a la correcta. Ley de Amparo, art. 30, fr. II: hay dos días para consultar desde el envío (24 horas en el incidente de suspensión); si no se consulta, la notificación se tiene por hecha. En ese caso captura el día en que terminó ese plazo, no el día en que abriste el documento.',
  },
  {
    id: 'amparo-ley-acto-habil',
    nombre: 'Demanda: conforme a la ley del acto, surte el día hábil siguiente (p. ej., CFF, LFPCA)',
    fecha: 'Fecha en que te notificaron el acto que reclamas',
    regla: 'habil-siguiente',
    fundamento: 'Ley de Amparo, art. 18: el plazo de la demanda corre desde que surte efectos la notificación "conforme a la ley del acto"; por ejemplo, CFF art. 135 y LFPCA art. 70 (día hábil siguiente)',
  },
  {
    id: 'amparo-ley-acto-mismo',
    nombre: 'Demanda: conforme a la ley del acto, surte el mismo día (p. ej., LFPA)',
    fecha: 'Fecha en que te notificaron el acto que reclamas',
    regla: 'mismo-dia',
    fundamento: 'Ley de Amparo, art. 18: el plazo de la demanda corre desde que surte efectos la notificación "conforme a la ley del acto"; por ejemplo, LFPA art. 38 (el día en que se realiza)',
  },
  {
    id: 'amparo-autoridad',
    nombre: 'A autoridad responsable o tercera interesada',
    fecha: 'Fecha en que quedó legalmente hecha',
    regla: 'mismo-dia',
    fundamento: 'Ley de Amparo, art. 31, fr. I: surte efectos desde el momento en que queda legalmente hecha',
  },
];

const AMPARO_COMPUTO: Record<Unidad, string> = {
  habiles: 'Ley de Amparo, art. 22: los plazos se cuentan por días hábiles y se incluye el día del vencimiento',
  naturales: '[SUPUESTO] La Ley de Amparo cuenta por días hábiles (art. 22); el cómputo en días naturales solo se ofrece para plazos que otra ley fije así',
  meses: '[SUPUESTO] La Ley de Amparo no regula plazos por meses; se cuenta de fecha a fecha',
  anios: 'Ley de Amparo, art. 17, frs. II y III (plazos de años); [SUPUESTO] se cuenta de fecha a fecha',
};

const PRORROGA_AMPARO = '[SUPUESTO] Si el plazo por meses o años vence en día inhábil, se recorre al día hábil siguiente (la Ley de Amparo no lo dice; se aplica el principio general)';

export const AUTORIDADES: Record<AutoridadId, Autoridad> = {
  pjf: {
    id: 'pjf',
    nombre: 'Juzgados de Distrito y Tribunales de Circuito (PJF)',
    corto: 'PJF',
    opcion: 'PJF: juzgados y tribunales (amparo)',
    materia: 'Amparo ante órganos del Poder Judicial de la Federación que administra el Órgano de Administración Judicial (antes CJF)',
    surtimientos: SURTIMIENTOS_AMPARO,
    inicio: 'Ley de Amparo, arts. 18 y 22: el plazo corre a partir del día siguiente a aquel en que surte efectos la notificación',
    inicioHabilSiempre: false,
    computo: AMPARO_COMPUTO,
    prorroga: PRORROGA_AMPARO,
    leyFija: (anio) => [
      ...amparo19(anio),
      lunes(anio, 2, 1, 'Primer lunes de febrero (art. 74 LFT)', 'cjf-ag-6'),
      lunes(anio, 3, 3, 'Tercer lunes de marzo (art. 74 LFT)', 'cjf-ag-6'),
      lunes(anio, 11, 3, 'Tercer lunes de noviembre (art. 74 LFT)', 'cjf-ag-6'),
    ],
    fuentesLey: {
      'lamp-19': LAMP19,
      'cjf-ag-6': {
        titulo: 'Acuerdo General del Pleno del CJF que reglamenta la organización y funcionamiento del propio Consejo, art. 6, fr. III (vigente por el art. décimo noveno transitorio de la LOPJF)',
        url: 'https://www.oaj.gob.mx/transparencia/paginas/diasinhabiles.htm',
      },
    },
    declaracionPago: false,
    verificarEn: { titulo: 'OAJ: Días inhábiles', url: 'https://www.oaj.gob.mx/transparencia/paginas/diasinhabiles.htm' },
  },
  scjn: {
    id: 'scjn',
    nombre: 'Suprema Corte de Justicia de la Nación',
    corto: 'SCJN',
    opcion: 'SCJN',
    materia: 'Amparo y demás asuntos ante la SCJN',
    surtimientos: SURTIMIENTOS_AMPARO,
    inicio: 'Ley de Amparo, arts. 18 y 22: el plazo corre a partir del día siguiente a aquel en que surte efectos la notificación',
    inicioHabilSiempre: false,
    computo: AMPARO_COMPUTO,
    prorroga: PRORROGA_AMPARO,
    leyFija: (anio) => [
      ...amparo19(anio),
      lunes(anio, 2, 1, 'Primer lunes de febrero (art. 74 LFT)', 'scjn-ag-18-2013'),
      lunes(anio, 3, 3, 'Tercer lunes de marzo (art. 74 LFT)', 'scjn-ag-18-2013'),
      lunes(anio, 11, 3, 'Tercer lunes de noviembre (art. 74 LFT)', 'scjn-ag-18-2013'),
    ],
    fuentesLey: {
      'lamp-19': LAMP19,
      'scjn-ag-18-2013': {
        titulo: 'Acuerdo General 18/2013 del Pleno de la SCJN, punto primero, inciso c): son inhábiles los lunes en que deje de laborarse por disposición de la LFT',
        url: 'https://www2.scjn.gob.mx/ssai/Archivos/DocGuia/AcuerdoGeneral-18-2013.pdf',
      },
    },
    declaracionPago: false,
    verificarEn: { titulo: 'SCJN: calendario de días inhábiles', url: 'https://transparencia-ciudadana.scjn.gob.mx/procedimientos-de-transparencia/calendario-dias-inhabiles-2026' },
  },
  tfja: {
    id: 'tfja',
    nombre: 'Tribunal Federal de Justicia Administrativa',
    corto: 'TFJA',
    opcion: 'TFJA (juicio contencioso)',
    materia: 'Juicio contencioso administrativo federal (LFPCA)',
    surtimientos: [
      {
        id: 'tfja-general',
        nombre: 'Personal, por correo, por oficio o en línea',
        fecha: 'Fecha en que se hizo la notificación',
        regla: 'habil-siguiente',
        fundamento: 'LFPCA, art. 70: las notificaciones surten sus efectos el día hábil siguiente a aquel en que fueren hechas',
      },
      {
        id: 'tfja-boletin',
        nombre: 'Por Boletín Jurisdiccional',
        fecha: 'Fecha de publicación en el Boletín Jurisdiccional',
        regla: 'segundo-habil-siguiente',
        fundamento: 'LFPCA, art. 65 (reforma DOF 09-06-2026): surte efectos al segundo día hábil siguiente a la publicación en el Boletín Jurisdiccional (antes de esa reforma, al tercero)',
        nota: '[SUPUESTO] Se usa el segundo día hábil. El texto anterior decía el tercero y el transitorio Tercero de la reforma difiere 240 días naturales (hacia el 4 de febrero de 2027) los plazos máximos del art. 65; no es claro si eso incluye el surtimiento.',
      },
      {
        id: 'tfja-ley-acto-mismo',
        nombre: 'Demanda: la ley del acto dice que surte el mismo día (p. ej., LFPA)',
        fecha: 'Fecha en que te notificaron la resolución que impugnas',
        regla: 'mismo-dia',
        fundamento: 'LFPCA, art. 13, fr. I, inciso a): el surtimiento se determina conforme a la ley aplicable a la resolución impugnada; LFPA, art. 38: las notificaciones personales surten efectos el día en que se realizan',
      },
    ],
    inicio: 'LFPCA, art. 74, fr. I: los plazos empiezan a correr a partir del día siguiente a aquel en que surte efectos la notificación',
    inicioHabilSiempre: false,
    computo: {
      habiles: 'LFPCA, art. 74, fr. II: si están fijados en días, se computan solo los hábiles, es decir, aquellos en que abren al público las Salas',
      naturales: 'LFPCA, art. 74, fr. III: si están señalados en periodos o con fecha de extinción, se comprenden los inhábiles',
      meses: 'LFPCA, art. 74, fr. IV: por mes, vence el mismo día del mes de calendario posterior a aquel en que se inició; si no existe ese día, el primer día hábil del mes siguiente',
      anios: 'LFPCA, art. 74, fr. IV: por año, vence el mismo día del siguiente año de calendario',
    },
    prorroga: 'LFPCA, art. 74, fr. III: si el último día del plazo es inhábil, el término se prorroga hasta el siguiente día hábil',
    leyFija: (anio) => {
      const f = 'lft-74';
      const v: Estatus = 'por_verificar';
      return [
        fijo(anio, 1, 1, 'Año Nuevo (art. 74 LFT)', f, v),
        lunes(anio, 2, 1, 'Primer lunes de febrero (art. 74 LFT)', f, v),
        lunes(anio, 3, 3, 'Tercer lunes de marzo (art. 74 LFT)', f, v),
        fijo(anio, 5, 1, 'Día del Trabajo (art. 74 LFT)', f, v),
        fijo(anio, 9, 16, 'Día de la Independencia (art. 74 LFT)', f, v),
        lunes(anio, 11, 3, 'Tercer lunes de noviembre (art. 74 LFT)', f, v),
        fijo(anio, 12, 25, 'Navidad (art. 74 LFT)', f, v),
      ];
    },
    fuentesLey: {
      'lft-74': {
        titulo: 'Ley Federal del Trabajo, art. 74 (descanso obligatorio). La LFPCA no fija días por fecha: depende del calendario del Pleno General, por eso estos días quedan por verificar.',
        url: `${D}LFT.pdf`,
      },
    },
    declaracionPago: false,
    verificarEn: { titulo: 'TFJA: calendario oficial de suspensión de labores', url: 'https://www.tfja.gob.mx/' },
  },
  sat: {
    id: 'sat',
    nombre: 'Servicio de Administración Tributaria (CFF, art. 12)',
    corto: 'SAT',
    opcion: 'SAT (CFF, art. 12)',
    materia: 'Plazos fiscales federales ante el SAT (recurso de revocación, requerimientos, aclaraciones). Solo el SAT: el INFONAVIT, por ejemplo, publica sus propios días inhábiles y aquí sus plazos podrían salir tarde',
    surtimientos: [
      {
        id: 'sat-personal',
        nombre: 'Personal o por correo certificado',
        fecha: 'Fecha de la notificación',
        regla: 'habil-siguiente',
        fundamento: 'CFF, art. 135: las notificaciones surten sus efectos al día hábil siguiente en que fueron hechas',
      },
      {
        id: 'sat-buzon-abierto',
        nombre: 'Buzón tributario, abierto',
        fecha: 'Fecha del acuse de recibo electrónico (cuando abriste el documento)',
        regla: 'habil-siguiente',
        fundamento: 'CFF, art. 134, fr. I: la notificación se tiene por hecha cuando se genera el acuse de recibo; art. 135: surte efectos al día hábil siguiente',
      },
      {
        id: 'sat-buzon-no-abierto',
        nombre: 'Buzón tributario, sin abrir',
        fecha: 'Fecha en que te enviaron el aviso',
        regla: 'buzon-no-abierto',
        fundamento: 'CFF, art. 134, fr. I: si no abres el documento en tres días, la notificación se tiene por hecha al cuarto día contado a partir del día siguiente al aviso; art. 135: surte efectos al día hábil siguiente',
        nota: '[SUPUESTO] Los tres días para abrir y el "cuarto día" se cuentan como días hábiles (art. 12 del CFF).',
      },
    ],
    inicio: '[SUPUESTO] El plazo corre a partir del día siguiente a aquel en que surte efectos la notificación (regla general; el CFF no la repite en el art. 12)',
    inicioHabilSiempre: false,
    computo: {
      habiles: 'CFF, art. 12, primer y segundo párrafos: en los plazos fijados en días no se cuentan sábados, domingos, días de ley ni vacaciones generales de las autoridades fiscales',
      naturales: 'CFF, art. 12, tercer párrafo: en los plazos por periodos o con fecha determinada se computan todos los días',
      meses: 'CFF, art. 12, cuarto párrafo: por mes, concluye el mismo día del mes de calendario posterior a aquel en que se inició; si no existe, el primer día hábil del mes siguiente',
      anios: 'CFF, art. 12, cuarto párrafo: por año, vence el mismo día del siguiente año de calendario',
    },
    prorroga: 'CFF, art. 12, quinto párrafo: si el último día del plazo es inhábil o las oficinas permanecen cerradas, se prorroga hasta el siguiente día hábil',
    leyFija: (anio) => {
      const f = 'cff-12';
      return [
        fijo(anio, 1, 1, 'Año Nuevo', f),
        lunes(anio, 2, 1, 'Primer lunes de febrero, en conmemoración del 5 de febrero', f),
        lunes(anio, 3, 3, 'Tercer lunes de marzo, en conmemoración del 21 de marzo', f),
        fijo(anio, 5, 1, 'Día del Trabajo', f),
        fijo(anio, 5, 5, 'Batalla de Puebla', f),
        fijo(anio, 9, 16, 'Día de la Independencia', f),
        lunes(anio, 11, 3, 'Tercer lunes de noviembre, en conmemoración del 20 de noviembre', f),
        fijo(anio, 12, 25, 'Navidad', f),
      ];
    },
    fuentesLey: { 'cff-12': { titulo: 'Código Fiscal de la Federación, artículo 12, primer párrafo', url: `${D}CFF.pdf` } },
    declaracionPago: true,
    verificarEn: { titulo: 'RMF vigente, regla 2.1.6. (días inhábiles del SAT)', url: 'https://www.sat.gob.mx/' },
  },
  impi: {
    id: 'impi',
    nombre: 'Instituto Mexicano de la Propiedad Industrial',
    corto: 'IMPI',
    opcion: 'IMPI',
    materia: 'Trámites y procedimientos ante el IMPI (LFPPI y, supletoria, LFPA)',
    surtimientos: [
      {
        id: 'impi-gaceta',
        nombre: 'Por Gaceta de la Propiedad Industrial',
        fecha: 'Fecha de puesta en circulación de la Gaceta',
        regla: 'habil-siguiente',
        fundamento: 'LFPPI, art. 18: los actos de la Gaceta surten efectos en la fecha que ella indique o, en su caso, al día hábil siguiente al de su puesta en circulación',
        nota: 'Si la propia Gaceta señala otra fecha de efectos, captura el día hábil anterior a esa fecha [SUPUESTO].',
      },
      {
        id: 'impi-personal',
        nombre: 'Personal o por correo certificado',
        fecha: 'Fecha de la notificación o del acuse de recibo',
        regla: 'mismo-dia',
        fundamento: 'LFPA, art. 38 (supletoria, LFPPI art. 2): las notificaciones personales surten efectos el día en que se realizan. El Capítulo III del Título Sexto de la LFPPI (arts. 367 a 371) regula la forma de notificar en las declaraciones administrativas, pero no su surtimiento',
      },
      {
        id: 'impi-electronica',
        nombre: 'Electrónica (tablero del IMPI)',
        fecha: 'Fecha en que consultaste la notificación en el servicio electrónico',
        regla: 'mismo-dia',
        fundamento: 'Reglamento de la LFPPI (DOF 28-04-2026), art. 26: las notificaciones por medios electrónicos surten efectos el mismo día en que la persona usuaria se notifica',
        advertencia:
          'Si no revisaste el tablero electrónico el día 15 y el último de cada mes (o el hábil siguiente si fue inhábil), la notificación se tiene por hecha el día hábil siguiente, aunque la abras después (Reglamento de la LFPPI, art. 26). En ese caso captura esa fecha. El Reglamento entró en vigor sesenta días hábiles después del 28-04-2026.',
      },
    ],
    inicio: 'LFPPI, art. 21, segundo párrafo: los plazos comienzan a correr a partir del día hábil siguiente al que surta efectos la notificación',
    inicioHabilSiempre: true,
    computo: {
      habiles: 'LFPPI, art. 21, primer párrafo: en los plazos fijados en días se computan únicamente los hábiles',
      naturales: '[SUPUESTO] La LFPPI cuenta en días hábiles; para plazos en días naturales se aplica la LFPA, art. 29 (periodos: se computan todos los días)',
      meses: 'LFPPI, art. 21, primer párrafo: los plazos en meses se computan de fecha a fecha, incluso con días inhábiles; si no existe el día, LFPA art. 29: el primer día hábil del mes siguiente',
      anios: 'LFPPI, art. 21, primer párrafo: los plazos en años se computan de fecha a fecha, incluso con días inhábiles',
    },
    prorroga: 'LFPA, art. 29, segundo y tercer párrafos (supletoria): si el último día del plazo es inhábil, se prorroga hasta el siguiente día hábil',
    leyFija: (anio) => {
      const f = 'lfpa-28';
      return [
        fijo(anio, 1, 1, 'Año Nuevo', f),
        fijo(anio, 2, 5, 'Aniversario de la Constitución', f),
        fijo(anio, 3, 21, 'Natalicio de Benito Juárez', f),
        fijo(anio, 5, 1, 'Día del Trabajo', f),
        fijo(anio, 5, 5, 'Batalla de Puebla', f),
        fijo(anio, 9, 1, 'Informe presidencial', f),
        fijo(anio, 9, 16, 'Día de la Independencia', f),
        fijo(anio, 11, 20, 'Aniversario de la Revolución', f),
        fijo(anio, 12, 25, 'Navidad', f),
      ];
    },
    fuentesLey: {
      'lfpa-28': { titulo: 'Ley Federal de Procedimiento Administrativo, artículo 28, segundo párrafo (supletoria de la LFPPI)', url: `${D}LFPA.pdf` },
    },
    declaracionPago: false,
    verificarEn: { titulo: 'IMPI: acuerdos de días inhábiles en el DOF', url: 'https://www.gob.mx/impi' },
  },
};

export const ORDEN: AutoridadId[] = ['pjf', 'scjn', 'tfja', 'sat', 'impi'];

export function autoridad(id: AutoridadId): Autoridad {
  return AUTORIDADES[id];
}

export function esAutoridadId(v: string): v is AutoridadId {
  return (ORDEN as string[]).includes(v);
}
