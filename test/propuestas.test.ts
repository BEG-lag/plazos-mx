import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CALENDARIOS } from '../src/core/datos.ts';
import { autoridadDe, candidatas, extracto, fechasEn, notasRegistradas, reporte, type DiaDof } from '../scripts/lib/propuestas.ts';

const FIX = resolve(import.meta.dirname, 'fixtures');
/** Notas reales del sumario de dof-diario (recortadas). */
const muestra = JSON.parse(readFileSync(resolve(FIX, 'dof-diario-muestra.json'), 'utf8')) as DiaDof[];

describe('propuestas desde dof-diario', () => {
  it('reconoce autoridades por dependencia', () => {
    expect(autoridadDe({ id: 1, url: '', agency: 'TRIBUNAL FEDERAL DE JUSTICIA ADMINISTRATIVA' })).toBe('tfja');
    expect(autoridadDe({ id: 1, url: '', agency: 'ÓRGANO DE ADMINISTRACIÓN JUDICIAL' })).toBe('pjf');
    expect(autoridadDe({ id: 1, url: '', agency: 'SECRETARIA DE SALUD' })).toBeNull();
  });

  it('extrae fechas del título', () => {
    expect(fechasEn('se suspenden los días 23, 24 y 25 de febrero de 2026')).toEqual(['2026-02-23', '2026-02-24', '2026-02-25']);
    expect(fechasEn('el día 2 de diciembre de 2026, por causa de fuerza mayor')).toEqual(['2026-12-02']);
    expect(fechasEn('del 21 de diciembre')).toEqual([]);
  });

  it('las notas ya citadas en data/ no se proponen', () => {
    const ya = notasRegistradas(CALENDARIOS);
    expect(ya.has(5803028)).toBe(true);
    const ids = candidatas(muestra, ya).map((p) => p.id);
    expect(ids).not.toContain(5803028);
    expect(ids).not.toContain(5807561);
  });

  it('sin filtro de ya vistas, encuentra los acuerdos y descarta el ruido', () => {
    const props = candidatas(muestra, new Set());
    const ids = props.map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining([5781136, 5790195, 5802597, 5803028, 5807561]));
    // inhabilitación de una empresa, habilitación de días y aviso judicial: fuera
    expect(ids).not.toContain(5803355);
    expect(ids).not.toContain(5802701);
    // un periodo vacacional del INDAABIN (Hacienda, no SAT) tampoco
    expect(ids).not.toContain(5807521);
    const rmf = props.find((p) => p.id === 5802597);
    expect(rmf?.autoridad).toBe('sat');
    expect(rmf?.motivo).toMatch(/2\.1\.6/);
    const bc = props.find((p) => p.id === 5807561);
    expect(bc?.fechasMencionadas).toEqual(['2026-12-02']);
    expect(props.map((p) => p.fecha)).toEqual([...props.map((p) => p.fecha)].sort());
  });

  it('extracto de los puntos resolutivos', () => {
    const html = readFileSync(resolve(FIX, 'sidof-5807561.html'), 'utf8');
    const x = extracto(html);
    expect(x.length).toBeGreaterThan(0);
    expect(x.join(' ')).toMatch(/NO CORRERAN T[ÉE]RMINOS/i);
    expect(extracto('<p>PRIMERO.- Se suspenden los plazos el d&iacute;a 3 &amp; 4 &#241; &zzz; ' + 'x'.repeat(700) + '</p>')[0]).toMatch(/día 3 & 4 ñ &zzz;.*\.\.\.$/);
  });

  it('reporte en markdown, vacío o con propuestas', () => {
    expect(reporte([], '2026-12-01', '2026-12-14')).toMatch(/No hay acuerdos nuevos/);
    const props = candidatas(muestra, new Set());
    const p0 = props[0];
    if (p0) p0.extracto = ['PRIMERO. No correrán plazos.'];
    const md = reporte(props, '2026-01-01', '2026-12-14');
    expect(md).toMatch(/Nada de esto cuenta en la calculadora/);
    expect(md).toMatch(/## IMPI · DOF 2026-02-27 · nota 5781136/);
    expect(md).toMatch(/> PRIMERO\. No correrán plazos\./);
    expect(md).toMatch(/- \[ \] Revisado/);
  });
});
