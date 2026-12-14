/** Fecha ISO de calendario, AAAA-MM-DD, sin hora ni zona. */
export type ISO = string;

export type AutoridadId = 'pjf' | 'scjn' | 'tfja' | 'sat' | 'impi';

/** ley: lo fija la ley por fecha; declarado: acuerdo de la autoridad; vacaciones: periodo general; fuerza_mayor: suspensión por causa de fuerza mayor. */
export type TipoDia = 'ley' | 'declarado' | 'vacaciones' | 'fuerza_mayor';

/** confirmado: hay fuente oficial que lo declara. por_verificar: falta fuente o la fuente es dudosa; no se descuenta en el vencimiento seguro. */
export type Estatus = 'confirmado' | 'por_verificar';

export interface Fuente {
  titulo: string;
  /** Por ejemplo "DOF 12/01/2026". */
  publicacion?: string;
  url: string;
}

export interface DiaInhabil {
  fecha: ISO;
  motivo: string;
  tipo: TipoDia;
  /** Clave en `fuentes` del calendario. */
  fuente: string;
  /** Sin ámbito, aplica a toda la autoridad; con ámbito, solo a esa sede, sala, circuito o sistema. */
  ambito?: string;
  /** Por omisión, confirmado. */
  estatus?: Estatus;
}

/** Un archivo de data/<autoridad>/<año>.json. */
export interface Calendario {
  autoridad: AutoridadId;
  anio: number;
  descripcion: string;
  /** true si la autoridad ya publicó todo el año; false si falta algo (ver `pendientes`). */
  completo: boolean;
  /** Fecha de la última revisión humana. */
  revisado: ISO;
  /** Fundamento de que sábados y domingos son inhábiles. */
  sabados_domingos: string;
  fuentes: Record<string, Fuente>;
  dias: DiaInhabil[];
  pendientes: string[];
}

export type Unidad = 'habiles' | 'naturales' | 'meses' | 'anios';
