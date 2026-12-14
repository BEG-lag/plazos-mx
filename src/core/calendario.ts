import { autoridad } from './autoridades.ts';
import { diaSemana, esFinDeSemana, partes } from './fechas.ts';
import type { AutoridadId, Calendario, DiaInhabil, Estatus, Fuente, ISO, TipoDia } from './tipos.ts';

/** Por qué un día no cuenta, con su fuente ya resuelta. */
export interface Motivo {
  motivo: string;
  tipo: TipoDia | 'fin_de_semana';
  fuente: Fuente;
  estatus: Estatus;
  ambito?: string;
}

export interface OpcionesDia {
  /** Ámbitos (sede, sala, circuito, vacaciones del órgano) que el usuario marcó como suyos. */
  ambitos: readonly string[];
  /** Si true, también cuentan como inhábiles los días por verificar. */
  incluirPorVerificar: boolean;
  /** SAT: plazos para presentar declaraciones o pagar contribuciones; las vacaciones generales son hábiles (CFF, art. 12, segundo párrafo). */
  declaracionPago: boolean;
}

export interface Clasificacion {
  habil: boolean;
  /** Motivos que hacen inhábil el día con las opciones dadas. */
  motivos: Motivo[];
  /** Motivos que existen pero no se aplicaron: por verificar, de otro ámbito o vacaciones en declaraciones y pagos. */
  ignorados: (Motivo & { razon: 'por_verificar' | 'otro_ambito' | 'declaracion_pago' })[];
}

/**
 * Los calendarios de una autoridad, indexados por fecha. Para un año sin archivo usa los días que
 * fija la ley y lo registra como brecha; para un año con archivo incompleto, mezcla ambos.
 */
export class Agenda {
  readonly id: AutoridadId;
  private readonly porAnio = new Map<number, Calendario>();
  private readonly cache = new Map<number, Map<ISO, Motivo[]>>();

  constructor(id: AutoridadId, calendarios: readonly Calendario[]) {
    this.id = id;
    for (const c of calendarios) {
      if (c.autoridad !== id) continue;
      if (this.porAnio.has(c.anio)) throw new Error(`Calendario duplicado: ${id} ${c.anio}`);
      this.porAnio.set(c.anio, c);
    }
  }

  calendario(anio: number): Calendario | undefined {
    return this.porAnio.get(anio);
  }

  anios(): number[] {
    return [...this.porAnio.keys()].sort((a, b) => a - b);
  }

  private delAnio(anio: number): Map<ISO, Motivo[]> {
    const hit = this.cache.get(anio);
    if (hit) return hit;
    const mapa = new Map<ISO, Motivo[]>();
    const cal = this.porAnio.get(anio);
    const aut = autoridad(this.id);
    const agregar = (d: DiaInhabil, fuentes: Record<string, Fuente>): void => {
      const fuente = fuentes[d.fuente];
      if (!fuente) throw new Error(`Fuente desconocida ${d.fuente} en ${this.id} ${d.fecha}`);
      const lista = mapa.get(d.fecha) ?? [];
      const m: Motivo = { motivo: d.motivo, tipo: d.tipo, fuente, estatus: d.estatus ?? 'confirmado' };
      if (d.ambito !== undefined) m.ambito = d.ambito;
      lista.push(m);
      mapa.set(d.fecha, lista);
    };
    if (cal) for (const d of cal.dias) agregar(d, cal.fuentes);
    if (!cal?.completo) {
      // Sin calendario completo: los días que fija la ley, si el archivo no los trae ya.
      for (const d of aut.leyFija(anio)) {
        if (esFinDeSemana(d.fecha)) continue;
        const ya = mapa.get(d.fecha);
        if (ya?.some((m) => m.ambito === undefined)) continue;
        agregar(d, aut.fuentesLey);
      }
    }
    this.cache.set(anio, mapa);
    return mapa;
  }

  /** Todos los motivos registrados para una fecha, sin filtrar. */
  motivos(fecha: ISO): Motivo[] {
    return this.delAnio(partes(fecha).anio).get(fecha) ?? [];
  }

  clasificar(fecha: ISO, op: OpcionesDia): Clasificacion {
    const motivos: Motivo[] = [];
    const ignorados: Clasificacion['ignorados'] = [];
    if (esFinDeSemana(fecha)) {
      const cal = this.porAnio.get(partes(fecha).anio);
      motivos.push({
        motivo: diaSemana(fecha) === 0 ? 'Domingo' : 'Sábado',
        tipo: 'fin_de_semana',
        fuente: { titulo: cal?.sabados_domingos ?? FIN_DE_SEMANA[this.id], url: autoridad(this.id).verificarEn.url },
        estatus: 'confirmado',
      });
    }
    for (const m of this.motivos(fecha)) {
      if (m.ambito !== undefined && !op.ambitos.includes(m.ambito)) ignorados.push({ ...m, razon: 'otro_ambito' });
      else if (m.estatus === 'por_verificar' && !op.incluirPorVerificar) ignorados.push({ ...m, razon: 'por_verificar' });
      else if (op.declaracionPago && m.tipo === 'vacaciones') ignorados.push({ ...m, razon: 'declaracion_pago' });
      else motivos.push(m);
    }
    return { habil: motivos.length === 0, motivos, ignorados };
  }

  /** Brechas: años sin calendario o con calendario incompleto. */
  brechas(anio: number): string[] {
    const cal = this.porAnio.get(anio);
    const aut = autoridad(this.id);
    if (!cal) {
      return [
        `[BRECHA DE DATO] No hay calendario de ${aut.corto} para ${anio} en este repositorio. Solo se descuentan sábados, domingos y los días que fija la ley; verifica en ${aut.verificarEn.titulo}.`,
      ];
    }
    return cal.pendientes.filter((p) => p.includes('[BRECHA DE DATO]'));
  }

  /** Todos los ámbitos que aparecen en los calendarios cargados, en orden de primera aparición por fecha. */
  ambitos(): string[] {
    const vistos = new Set<string>();
    for (const anio of this.anios()) {
      const cal = this.porAnio.get(anio);
      for (const d of cal?.dias ?? []) if (d.ambito !== undefined) vistos.add(d.ambito);
    }
    return [...vistos];
  }
}

const FIN_DE_SEMANA: Record<AutoridadId, string> = {
  pjf: 'Ley de Amparo, art. 19; LOPJF, art. 229',
  scjn: 'Ley de Amparo, art. 19; LOPJF, art. 229',
  tfja: 'LFPCA, art. 74, fracción II',
  sat: 'CFF, art. 12, primer párrafo',
  impi: 'LFPA, art. 28 (supletoria de la LFPPI)',
};
