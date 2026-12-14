import type { AutoridadId, Unidad } from './tipos.ts';

/**
 * Catálogo de actos frecuentes: qué plazo fija la ley, desde qué notificación y con qué fundamento.
 * Cada plazo se cotejó con el texto vigente el 14-12-2026 (leyes-mx y, para la LFPCA, el texto de la
 * Cámara de Diputados con la reforma del DOF 09-06-2026). Si la ley cambia, cambia aquí.
 */
export interface Acto {
  id: string;
  autoridad: AutoridadId;
  nombre: string;
  cantidad: number;
  unidad: Unidad;
  /** Tipo de notificación con que normalmente corre. */
  notificacion: string;
  fundamento: string;
  /** Liga al texto de la ley. */
  url: string;
  nota?: string;
  /** SAT: plazo para pagar (las vacaciones generales cuentan como hábiles). */
  pago?: boolean;
  /** Plazo por meses que la ley cuenta desde el día en que surte efectos la notificación (norma especial). */
  desdeSurtimiento?: boolean;
}

const LEYES = 'https://github.com/BEG-lag/leyes-mx/blob/main/leyes';
const LAMP = `${LEYES}/lamp.md`;
const CFF = `${LEYES}/cff.md`;
const LFPPI = `${LEYES}/lfppi.md`;
const LFPCA = 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPCA.pdf';

const amparo = (autoridad: AutoridadId): Acto[] => [
  ...(autoridad === 'pjf'
    ? [
        {
          id: 'amparo-demanda',
          autoridad,
          nombre: 'Demanda de amparo',
          cantidad: 15,
          unidad: 'habiles' as const,
          notificacion: 'amparo-ley-acto-habil',
          fundamento: 'Ley de Amparo, art. 17, primer párrafo (15 días) y art. 18 (corre desde que surte efectos la notificación conforme a la ley del acto)',
          url: LAMP,
          nota: 'Elige cómo surte efectos según la ley del acto reclamado. Las excepciones del art. 17 (norma autoaplicativa, 30 días desde su entrada en vigor; penal, agrario, actos del art. 22 constitucional) no se calculan aquí.',
        },
        {
          id: 'amparo-queja',
          autoridad,
          nombre: 'Recurso de queja',
          cantidad: 5,
          unidad: 'habiles' as const,
          notificacion: 'amparo-personal-lista',
          fundamento: 'Ley de Amparo, art. 98, primer párrafo',
          url: LAMP,
        },
        {
          id: 'amparo-queja-suspension',
          autoridad,
          nombre: 'Queja contra suspensión de plano o provisional',
          cantidad: 2,
          unidad: 'habiles' as const,
          notificacion: 'amparo-personal-lista',
          fundamento: 'Ley de Amparo, art. 98, fr. I (dos días hábiles)',
          url: LAMP,
        },
        {
          id: 'amparo-inconformidad',
          autoridad,
          nombre: 'Recurso de inconformidad',
          cantidad: 15,
          unidad: 'habiles' as const,
          notificacion: 'amparo-personal-lista',
          fundamento: 'Ley de Amparo, art. 202 (por conducto del órgano que dictó la resolución)',
          url: LAMP,
        },
      ]
    : []),
  {
    id: 'amparo-revision',
    autoridad,
    nombre: 'Recurso de revisión',
    cantidad: 10,
    unidad: 'habiles',
    notificacion: 'amparo-personal-lista',
    fundamento: 'Ley de Amparo, art. 86 (se interpone por conducto del órgano que dictó la resolución)',
    url: LAMP,
    ...(autoridad === 'scjn'
      ? { nota: 'Se presenta ante el órgano que dictó la resolución: si es un juzgado o tribunal, calcula con el PJF, no con la SCJN (AG 18/2013, punto primero).' }
      : {}),
  },
  {
    id: 'amparo-reclamacion',
    autoridad,
    nombre: 'Recurso de reclamación',
    cantidad: 3,
    unidad: 'habiles',
    notificacion: 'amparo-personal-lista',
    fundamento: 'Ley de Amparo, art. 104, segundo párrafo (contra acuerdos de trámite de la presidencia de la SCJN o de un tribunal colegiado)',
    url: LAMP,
  },
];

export const ACTOS: Acto[] = [
  ...amparo('pjf'),
  ...amparo('scjn').map((a) => ({ ...a, id: a.id.replace(/^amparo-/, 'scjn-') })),
  {
    id: 'tfja-demanda',
    autoridad: 'tfja',
    nombre: 'Demanda de nulidad (vía ordinaria)',
    cantidad: 30,
    unidad: 'habiles',
    notificacion: 'tfja-general',
    fundamento: 'LFPCA, art. 13, fr. I, inciso a)',
    url: LFPCA,
    nota: 'El surtimiento de la resolución impugnada se rige por la ley aplicable a ella (art. 13, fr. I, a): si es del SAT, CFF art. 135, también al día hábil siguiente.',
  },
  {
    id: 'tfja-demanda-sumaria',
    autoridad: 'tfja',
    nombre: 'Demanda en vía sumaria',
    cantidad: 30,
    unidad: 'habiles',
    notificacion: 'tfja-general',
    fundamento: 'LFPCA, art. 58-2, penúltimo párrafo (reforma DOF 13-06-2016)',
    url: LFPCA,
  },
  {
    id: 'tfja-ampliacion',
    autoridad: 'tfja',
    nombre: 'Ampliación de la demanda',
    cantidad: 10,
    unidad: 'habiles',
    notificacion: 'tfja-general',
    fundamento: 'LFPCA, art. 17, primer párrafo: diez días desde que surte efectos la notificación del acuerdo que admite la contestación',
    url: LFPCA,
  },
  {
    id: 'tfja-contestacion',
    autoridad: 'tfja',
    nombre: 'Contestación de la demanda (vía ordinaria)',
    cantidad: 30,
    unidad: 'habiles',
    notificacion: 'tfja-general',
    fundamento: 'LFPCA, art. 19, primer párrafo',
    url: LFPCA,
  },
  {
    id: 'tfja-contestacion-sumaria',
    autoridad: 'tfja',
    nombre: 'Contestación en vía sumaria',
    cantidad: 15,
    unidad: 'habiles',
    notificacion: 'tfja-general',
    fundamento: 'LFPCA, art. 58-4 (reforma DOF 09-06-2026)',
    url: LFPCA,
  },
  {
    id: 'tfja-reclamacion',
    autoridad: 'tfja',
    nombre: 'Recurso de reclamación',
    cantidad: 10,
    unidad: 'habiles',
    notificacion: 'tfja-general',
    fundamento: 'LFPCA, art. 59 (reforma DOF 09-06-2026)',
    url: LFPCA,
  },
  {
    id: 'tfja-alegatos',
    autoridad: 'tfja',
    nombre: 'Alegatos',
    cantidad: 5,
    unidad: 'habiles',
    notificacion: 'tfja-general',
    fundamento: 'LFPCA, art. 47, primer párrafo',
    url: LFPCA,
  },
  {
    id: 'tfja-revision-fiscal',
    autoridad: 'tfja',
    nombre: 'Recurso de revisión fiscal (autoridad)',
    cantidad: 15,
    unidad: 'habiles',
    notificacion: 'tfja-general',
    fundamento: 'LFPCA, art. 63, primer párrafo (reforma DOF 09-06-2026)',
    url: LFPCA,
  },
  {
    id: 'sat-revocacion',
    autoridad: 'sat',
    nombre: 'Recurso de revocación',
    cantidad: 30,
    unidad: 'habiles',
    notificacion: 'sat-buzon-abierto',
    fundamento: 'CFF, art. 121, primer párrafo',
    url: CFF,
  },
  {
    id: 'sat-pago-credito',
    autoridad: 'sat',
    nombre: 'Pagar o garantizar un crédito fiscal',
    cantidad: 30,
    unidad: 'habiles',
    notificacion: 'sat-buzon-abierto',
    fundamento: 'CFF, art. 65 (salvo los créditos del art. 41)',
    url: CFF,
    pago: true,
    nota: 'Es plazo de pago: las vacaciones generales del SAT cuentan como hábiles (CFF art. 12, segundo párrafo).',
  },
  {
    id: 'sat-aclaracion',
    autoridad: 'sat',
    nombre: 'Aclaración administrativa (art. 33-A)',
    cantidad: 6,
    unidad: 'habiles',
    notificacion: 'sat-buzon-abierto',
    fundamento: 'CFF, art. 33-A, primer párrafo. No interrumpe ni suspende los plazos de los medios de defensa',
    url: CFF,
  },
  {
    id: 'impi-oposicion',
    autoridad: 'impi',
    nombre: 'Oposición a una solicitud de marca',
    cantidad: 1,
    unidad: 'meses',
    notificacion: 'impi-gaceta',
    fundamento: 'LFPPI, art. 221: un mes improrrogable, contado a partir de la fecha en que surta efectos la publicación',
    url: LFPPI,
    desdeSurtimiento: true,
    nota: 'El art. 221 es norma especial: el mes se cuenta desde la fecha en que surte efectos la publicación, no desde el día hábil siguiente (art. 21).',
  },
  {
    id: 'impi-requisitos-marca',
    autoridad: 'impi',
    nombre: 'Contestar requisitos, oposiciones o impedimentos (marcas)',
    cantidad: 2,
    unidad: 'meses',
    notificacion: 'impi-gaceta',
    fundamento: 'LFPPI, art. 225 (dos meses); el art. 226 da dos meses adicionales con pago de tarifa',
    url: LFPPI,
  },
  {
    id: 'impi-alegatos',
    autoridad: 'impi',
    nombre: 'Alegatos en declaración administrativa',
    cantidad: 10,
    unidad: 'habiles',
    notificacion: 'impi-personal',
    fundamento: 'LFPPI, art. 341',
    url: LFPPI,
  },
  {
    id: 'impi-informes',
    autoridad: 'impi',
    nombre: 'Rendir informes o datos requeridos por escrito',
    cantidad: 15,
    unidad: 'habiles',
    notificacion: 'impi-personal',
    fundamento: 'LFPPI, art. 355',
    url: LFPPI,
  },
];

export function actosDe(autoridad: AutoridadId): Acto[] {
  return ACTOS.filter((a) => a.autoridad === autoridad);
}

export function acto(id: string): Acto | undefined {
  return ACTOS.find((a) => a.id === id);
}
