import impi2026 from '../../data/impi/2026.json' with { type: 'json' };
import impi2027 from '../../data/impi/2027.json' with { type: 'json' };
import pjf2026 from '../../data/pjf/2026.json' with { type: 'json' };
import pjf2027 from '../../data/pjf/2027.json' with { type: 'json' };
import sat2026 from '../../data/sat/2026.json' with { type: 'json' };
import sat2027 from '../../data/sat/2027.json' with { type: 'json' };
import scjn2026 from '../../data/scjn/2026.json' with { type: 'json' };
import tfja2026 from '../../data/tfja/2026.json' with { type: 'json' };
import tfja2027 from '../../data/tfja/2027.json' with { type: 'json' };
import type { Calendario } from './tipos.ts';

/** Todos los calendarios versionados en data/. Agregar un año: crear el JSON e importarlo aquí. */
export const CALENDARIOS = [pjf2026, pjf2027, scjn2026, tfja2026, tfja2027, sat2026, sat2027, impi2026, impi2027] as unknown as Calendario[];
