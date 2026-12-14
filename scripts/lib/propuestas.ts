/**
 * Busca en el sumario de dof-diario acuerdos que podrían declarar días inhábiles o suspender plazos
 * de las autoridades que cubre plazos-mx, y arma un reporte para revisión humana. Nunca escribe en
 * data/: una persona lee cada acuerdo y lo transcribe, o lo descarta.
 */
import type { AutoridadId, Calendario } from '../../src/core/tipos.ts';

/** Una nota tal como la guarda dof-diario en data/AAAA/MM/AAAA-MM-DD.json. */
export interface NotaDof {
  id: number;
  edition?: string;
  agency?: string | null;
  branch?: string | null;
  title?: string | null;
  aviso?: boolean;
  url: string;
}

export interface DiaDof {
  date: string;
  notes: NotaDof[];
}

export interface Propuesta {
  autoridad: AutoridadId;
  fecha: string;
  id: number;
  titulo: string;
  url: string;
  dependencia: string;
  /** Fechas que aparecen en el título, como pista. */
  fechasMencionadas: string[];
  motivo: string;
  /** Puntos resolutivos sacados del texto completo, si se pidió. */
  extracto?: string[];
}

const AGENCIAS: [RegExp, AutoridadId][] = [
  [/TRIBUNAL FEDERAL DE JUSTICIA ADMINISTRATIVA/, 'tfja'],
  [/INSTITUTO MEXICANO DE LA PROPIEDAD INDUSTRIAL/, 'impi'],
  [/ORGANO DE ADMINISTRACION JUDICIAL|CONSEJO DE LA JUDICATURA FEDERAL/, 'pjf'],
  [/SUPREMA CORTE DE JUSTICIA DE LA NACION/, 'scjn'],
  [/SERVICIO DE ADMINISTRACION TRIBUTARIA|SECRETARIA DE HACIENDA Y CREDITO PUBLICO/, 'sat'],
];

/** Palabras que delatan un día inhábil o una suspensión. */
export const CLAVES =
  /inh[aá]bil|suspen\w*\s+(de\s+)?(las\s+)?(labores|plazos|t[eé]rminos|actividades)|no\s+correr[aá]n|vacacion|periodo\s+de\s+receso|receso|calendario\s+(oficial|anual|de\s+labores|de\s+suspensi[oó]n)|descanso\s+obligatorio/i;

/** Acuerdos que hablan de días inhábiles pero no los crean: los habilitan, o tratan de guardias. */
export const EXCLUIR = /inhabilita(da|das|do|dos|ci[oó]n)|habilita[rn]?\s+(los\s+)?d[ií]as|horario\s+de\s+guardias|se\s+levanta\s+la\s+suspensi[oó]n|guardia\s+del\s+primer/i;

/** La RMF y sus modificaciones pueden tocar la regla 2.1.6 (días inhábiles y vacaciones del SAT). */
export const RMF = /Resoluci[oó]n\s+Miscel[aá]nea\s+Fiscal|Modificaciones\s+a\s+la\s+Resoluci[oó]n\s+Miscel[aá]nea/i;

/** Anexos y notas de la RMF que no traen reglas. */
const RMF_SIN_REGLAS = /^Anexos?\s/i;

export function autoridadDe(nota: NotaDof): AutoridadId | null {
  const a = `${nota.branch ?? ''} ${nota.agency ?? ''}`.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
  for (const [re, id] of AGENCIAS) if (re.test(a)) return id;
  return null;
}

const MESES: Record<string, number> = {
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
};

/** Fechas "2 de diciembre de 2026" o "19 y 20 de junio de 2025" en un texto, en ISO. */
export function fechasEn(texto: string): string[] {
  const out = new Set<string>();
  const re = /((?:\d{1,2}\s*(?:,|y|al)\s*)*\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?:\s+(?:de|del)\s+(\d{4}))?/gi;
  for (const m of texto.matchAll(re)) {
    const anio = m[3];
    const mes = MESES[(m[2] ?? '').toLowerCase()];
    if (anio === undefined || mes === undefined) continue;
    for (const d of (m[1] ?? '').split(/\s*(?:,|y|al)\s*/)) {
      const dia = Number(d);
      if (dia >= 1 && dia <= 31) out.add(`${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`);
    }
  }
  return [...out].sort();
}

/** Ids de nota del DOF ya citados en los calendarios. */
export function notasRegistradas(calendarios: readonly Calendario[]): Set<number> {
  const ids = new Set<number>();
  for (const c of calendarios) {
    for (const f of Object.values(c.fuentes)) {
      const m = /codigo=(\d+)/.exec(f.url);
      if (m) ids.add(Number(m[1]));
    }
  }
  return ids;
}

export function candidatas(dias: readonly DiaDof[], yaVistas: ReadonlySet<number>): Propuesta[] {
  const out: Propuesta[] = [];
  for (const dia of dias) {
    for (const n of dia.notes) {
      const titulo = n.title ?? '';
      if (n.aviso === true || titulo === '' || yaVistas.has(n.id)) continue;
      const aut = autoridadDe(n);
      if (aut === null) continue;
      let motivo: string | null = null;
      if (aut === 'sat') {
        // De Hacienda solo interesan la RMF y sus modificaciones, o acuerdos del SAT con días inhábiles.
        if (RMF.test(titulo) && !RMF_SIN_REGLAS.test(titulo)) motivo = 'RMF o modificación: revisa si cambia la regla 2.1.6.';
        else if (/SERVICIO DE ADMINISTRACION TRIBUTARIA/i.test(n.agency ?? '') && CLAVES.test(titulo)) motivo = 'Acuerdo del SAT con días inhábiles o suspensión.';
      } else if (CLAVES.test(titulo) && !EXCLUIR.test(titulo)) {
        motivo = 'El título menciona días inhábiles, suspensión o vacaciones.';
      }
      if (motivo === null) continue;
      out.push({
        autoridad: aut,
        fecha: dia.date,
        id: n.id,
        titulo,
        url: n.url,
        dependencia: n.agency ?? '',
        fechasMencionadas: fechasEn(titulo),
        motivo,
      });
    }
  }
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id - b.id);
}

/** Saca del HTML de la nota los párrafos resolutivos que hablan de días o plazos. */
export function extracto(html: string, max = 4): string[] {
  const texto = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>|<\/p>|<\/tr>|<\/div>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_m, c: string) => String.fromCodePoint(Number(c)))
    .replace(/&([a-z]+);/gi, (m, e: string) => ENTIDADES[e.toLowerCase()] ?? m);
  const lineas = texto
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 20);
  const utiles = lineas.filter((l) => /^(primero|segundo|tercero|cuarto|único|art[ií]culo\s+\d|[IVX]+\.)/i.test(l) && /inh[aá]bil|suspen|no correr|plazo|t[eé]rmino|vacaci|receso/i.test(l));
  return utiles.slice(0, max).map((l) => (l.length > 600 ? `${l.slice(0, 600)}...` : l));
}

const ENTIDADES: Record<string, string> = {
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü',
  Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', ordm: 'º', ordf: 'ª', deg: '°',
  laquo: '«', raquo: '»', ldquo: '"', rdquo: '"', lsquo: "'", rsquo: "'",
};

const NOMBRES: Record<AutoridadId, string> = { pjf: 'PJF (OAJ)', scjn: 'SCJN', tfja: 'TFJA', sat: 'SAT', impi: 'IMPI' };

export function reporte(props: readonly Propuesta[], desde: string, hasta: string): string {
  const l: string[] = [];
  l.push('# Propuestas de días inhábiles para revisión humana');
  l.push('');
  l.push(`Generado por \`scripts/proponer-altas.ts\` a partir del sumario de [dof-diario](https://github.com/BEG-lag/dof-diario), del ${desde} al ${hasta}.`);
  l.push('');
  l.push('**Nada de esto cuenta en la calculadora hasta que una persona lo revise.** Para cada acuerdo: abre la liga, lee el texto, y');
  l.push('');
  l.push('1. si declara días inhábiles o suspende plazos, agrega cada día a `data/<autoridad>/<año>.json` con la nota como fuente (la URL con `codigo=`), o');
  l.push('2. si no aplica, agrega su id a `propuestas/descartadas.json`.');
  l.push('');
  l.push('Con eso deja de aparecer aquí. Corre `npm run check:data` y `npm test` antes de fusionar.');
  l.push('');
  if (props.length === 0) {
    l.push('_No hay acuerdos nuevos en el periodo._');
    return `${l.join('\n')}\n`;
  }
  for (const p of props) {
    l.push(`## ${NOMBRES[p.autoridad]} · DOF ${p.fecha} · nota ${p.id}`);
    l.push('');
    l.push(`[${p.titulo}](${p.url})`);
    l.push('');
    l.push(`- Dependencia: ${p.dependencia}`);
    l.push(`- Por qué aparece: ${p.motivo}`);
    if (p.fechasMencionadas.length > 0) l.push(`- Fechas en el título: ${p.fechasMencionadas.join(', ')}`);
    if (p.extracto && p.extracto.length > 0) {
      l.push('- Extracto del texto:');
      for (const x of p.extracto) l.push(`  > ${x}`);
    }
    l.push('- [ ] Revisado: transcrito a `data/` o descartado');
    l.push('');
  }
  return `${l.join('\n')}\n`;
}
