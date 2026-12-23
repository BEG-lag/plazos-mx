import { acto } from './actos.ts';
import { amparo19, AUTORIDADES } from './autoridades.ts';
import { Agenda, type Clasificacion, type Motivo, type OpcionesDia } from './calendario.ts';
import { esFinDeSemana, partes } from './fechas.ts';
import type { AutoridadId, Calendario, Fuente, ISO } from './tipos.ts';

/**
 * Amparo directo: la demanda se presenta por conducto de la autoridad responsable (LA art. 176), así
 * que no corren los días del art. 19 ni aquellos en que esa autoridad suspendió labores. Los días
 * que solo suspendió el tribunal colegiado sí se computan (Pleno de la SCJN, contradicción de
 * tesis 257/2020). Aquí se arma ese calendario.
 */
export type Responsable = 'otra' | 'pjf' | 'tfja';

export const RESPONSABLES: Record<Responsable, string> = {
  otra: 'Otra (tribunal estatal, laboral, agrario, militar u otro)',
  tfja: 'Tribunal Federal de Justicia Administrativa',
  pjf: 'Órgano del Poder Judicial de la Federación',
};

export function esResponsable(x: string): x is Responsable {
  return Object.hasOwn(RESPONSABLES, x);
}

/**
 * Quién notificó el acto que se impugna en una demanda. El surtimiento se rige por la ley del acto
 * (LFPCA art. 13, fr. I, a; LA art. 18), así que su "día hábil siguiente" es el de esa autoridad, no
 * el del tribunal donde se demanda. Si no se sabe, se toma el siguiente día de lunes a viernes, que
 * nunca vence después que el hábil siguiente de las demás opciones. 'sat' es solo el SAT: el INFONAVIT, por ejemplo, publica sus propios
 * días y no tiene las vacaciones generales de julio y diciembre (DOF 13-01-2026 y 04-12-2026).
 * El IMPI va en dos opciones: solo la Gaceta surte al día hábil siguiente (LFPPI art. 18); lo personal,
 * por correo o electrónico surte el mismo día (su Reglamento, arts. 26 y 27; LFPA art. 38).
 */
export type Notificador = 'otra' | 'sat' | 'tfja' | 'impi' | 'impi-gaceta';

export const NOTIFICADORES: Record<Notificador, string> = {
  otra: 'Otra autoridad (o no sé)',
  sat: 'SAT',
  tfja: 'Tribunal Federal de Justicia Administrativa',
  impi: 'IMPI: personal, por correo o electrónica',
  'impi-gaceta': 'IMPI: por Gaceta',
};

export function esNotificador(x: string): x is Notificador {
  return Object.hasOwn(NOTIFICADORES, x);
}

/** Calendario con el que se cuenta el surtimiento en las demandas. */
export function diasNotificador(quien: Notificador | 'pjf', propios: readonly ISO[], calendarios: readonly Calendario[], conAmbitos = false): Dias {
  const agenda = new Agenda(quien === 'otra' ? 'pjf' : quien === 'impi-gaceta' ? 'impi' : quien, calendarios);
  const suyos = new Set(propios);
  return {
    clasificar(f, op) {
      const c = agenda.clasificar(f, conAmbitos ? op : { ...op, ambitos: [] });
      const motivos = quien === 'otra' ? c.motivos.filter((m) => m.tipo === 'fin_de_semana') : [...c.motivos];
      const ignorados = quien === 'otra' ? [] : c.ignorados.filter((g) => g.razon === 'por_verificar');
      if (suyos.has(f) && !esFinDeSemana(f)) motivos.push({ motivo: 'La autoridad responsable suspendió labores', tipo: 'declarado', fuente: PROPIO, estatus: 'confirmado' });
      return { habil: motivos.length === 0, motivos, ignorados };
    },
    brechas: (y) => (quien === 'otra' ? [] : agenda.brechas(y)),
    ambitos: () => [],
  };
}

/** Un calendario ya resuelto para un cómputo. */
export interface Dias {
  clasificar: (f: ISO, op: OpcionesDia) => Clasificacion;
  brechas: (anio: number) => string[];
  ambitos: () => string[];
}

const PROPIO: Fuente = {
  titulo: 'Día capturado por ti: la autoridad responsable suspendió labores (Ley de Amparo, art. 19). Consíguelo en su acuerdo o en la certificación de la responsable',
  url: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LAmp.pdf',
};

function esArt19(f: ISO): boolean {
  return amparo19(partes(f).anio).some((d) => d.fecha === f);
}

export function diasPara(autoridad: AutoridadId, idActo: string | undefined, responsable: Responsable, propios: readonly ISO[], calendarios: readonly Calendario[]): Dias {
  const agenda = new Agenda(autoridad, calendarios);
  if (idActo === undefined || acto(idActo)?.porResponsable !== true) {
    return { clasificar: (f, op) => agenda.clasificar(f, op), brechas: (y) => agenda.brechas(y), ambitos: () => agenda.ambitos() };
  }
  const deResponsable = responsable === 'otra' ? undefined : responsable === 'pjf' ? agenda : new Agenda(responsable, calendarios);
  const suyos = new Set(propios);
  return {
    clasificar(f, op) {
      // Del calendario del PJF solo cuentan los fines de semana y los días del art. 19.
      const pjf = agenda.clasificar(f, { ...op, ambitos: [] });
      const base = pjf.motivos.filter((m) => m.tipo === 'fin_de_semana' || esArt19(f));
      const otros = deResponsable?.clasificar(f, op);
      const motivos: Motivo[] = [...base];
      const ignorados: Clasificacion['ignorados'] = [...(otros?.ignorados ?? [])];
      if (motivos.length === 0) motivos.push(...(otros?.motivos ?? []));
      if (suyos.has(f) && !esFinDeSemana(f)) motivos.push({ motivo: 'La autoridad responsable suspendió labores', tipo: 'declarado', fuente: PROPIO, estatus: 'confirmado' });
      if (motivos.length === 0 && responsable === 'otra') {
        for (const m of pjf.motivos) {
          const dudoso: Motivo = { ...m, motivo: `${m.motivo}: inhábil para el PJF; solo cuenta si tu autoridad responsable también suspendió labores`, estatus: 'por_verificar' };
          if (op.incluirPorVerificar) motivos.push(dudoso);
          else ignorados.push({ ...dudoso, razon: 'por_verificar' });
        }
      }
      return { habil: motivos.length === 0, motivos, ignorados };
    },
    brechas(anio) {
      if (deResponsable) return deResponsable.brechas(anio);
      return suyos.size > 0
        ? []
        : ['[BRECHA DE DATO] No capturaste los días en que la autoridad responsable suspendió labores (vacaciones, días de asueto). Sin ellos se cuentan todos los días que no excluye el art. 19 de la Ley de Amparo, así que la fecha real puede ser posterior a esta.'];
    },
    ambitos: () => deResponsable?.ambitos() ?? [],
  };
}

/** Nombre de la autoridad cuyo calendario se usa en amparo directo. */
export function nombreResponsable(r: Responsable): string {
  return r === 'otra' ? 'la autoridad responsable que indicaste' : AUTORIDADES[r].nombre;
}
