import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AUTORIDADES, ORDEN, autoridad, esAutoridadId } from '../src/core/autoridades.ts';
import { Agenda } from '../src/core/calendario.ts';
import { CALENDARIOS } from '../src/core/datos.ts';
import { esFinDeSemana } from '../src/core/fechas.ts';
import type { Calendario } from '../src/core/tipos.ts';
import { validarCalendario } from '../scripts/lib/validar.ts';

const DATA = resolve(import.meta.dirname, '..', 'data');
const archivos = readdirSync(DATA).flatMap((a) => readdirSync(join(DATA, a)).map((f) => `${a}/${f}`));

describe('data/', () => {
  it('datos.ts importa todos los archivos', () => {
    expect(CALENDARIOS.map((c) => `${c.autoridad}/${c.anio}.json`).sort()).toEqual([...archivos].sort());
  });

  it.each(archivos)('%s es válido', (f) => {
    const c = JSON.parse(readFileSync(join(DATA, f), 'utf8')) as Calendario;
    expect(validarCalendario(c, f)).toEqual([]);
  });

  it('cada autoridad tiene calendario de 2026', () => {
    for (const id of ORDEN) expect(CALENDARIOS.some((c) => c.autoridad === id && c.anio === 2026)).toBe(true);
  });

  it('todas las brechas pendientes llevan la etiqueta', () => {
    for (const c of CALENDARIOS) for (const p of c.pendientes) expect(p.includes('[BRECHA DE DATO]') || !/falta|no se ha|no se localiz/i.test(p)).toBe(true);
  });

  it('cada fuente del DOF apunta a una nota con código y fecha', () => {
    for (const c of CALENDARIOS) {
      for (const f of Object.values(c.fuentes)) {
        if (f.url.includes('dof.gob.mx')) expect(f.url).toMatch(/^https:\/\/dof\.gob\.mx\/nota_detalle\.php\?codigo=\d+&fecha=\d{2}\/\d{2}\/\d{4}$/);
      }
    }
  });
});

describe('validarCalendario detecta errores', () => {
  const base = (): Calendario => structuredClone(CALENDARIOS.find((c) => c.autoridad === 'impi' && c.anio === 2026) as Calendario);

  it('fecha en fin de semana, de otro año, repetida y fuente inexistente', () => {
    const c = base();
    c.dias.push({ fecha: '2026-03-21', motivo: 'x', tipo: 'ley', fuente: 'nada' });
    c.dias.push({ fecha: '2027-01-04', motivo: 'x', tipo: 'ley', fuente: 'impi-2026' });
    c.dias.push({ fecha: '2026-12-31', motivo: 'x', tipo: 'ley', fuente: 'impi-2026' });
    c.dias.push({ fecha: '2026-02-30', motivo: 'x', tipo: 'ley', fuente: 'impi-2026' });
    const e = validarCalendario(c, 'impi/2026.json').join('\n');
    expect(e).toMatch(/sábado o domingo/);
    expect(e).toMatch(/no es de 2026/);
    expect(e).toMatch(/repetido/);
    expect(e).toMatch(/fuente "nada" no existe/);
    expect(e).toMatch(/fecha inválida/);
  });

  it('tipo, estatus, motivo, orden y fuentes sin usar', () => {
    const c = base();
    c.dias.unshift({ fecha: '2026-12-30', motivo: ' ', tipo: 'otro' as never, fuente: 'impi-2026', estatus: 'quizá' as never });
    c.fuentes.extra = { titulo: 'x', url: 'http://ejemplo' };
    const e = validarCalendario(c, 'impi/2026.json').join('\n');
    expect(e).toMatch(/tipo "otro"/);
    expect(e).toMatch(/estatus "quizá"/);
    expect(e).toMatch(/falta motivo/);
    expect(e).toMatch(/orden de fecha/);
    expect(e).toMatch(/no se usa/);
    expect(e).toMatch(/https/);
  });

  it('nombre de archivo, publicación del DOF, días de ley faltantes y guion largo', () => {
    const c = base();
    c.revisado = 'ayer';
    c.sabados_domingos = '';
    c.dias = c.dias.filter((d) => d.fecha !== '2026-09-16');
    const f = c.fuentes['impi-2026'];
    if (f) f.publicacion = 'DOF 01/01/2020';
    const g = c.fuentes['impi-2027'];
    if (g) delete g.publicacion;
    c.descripcion = `a ${String.fromCodePoint(0x2014)} b`;
    (c as { autoridad: string }).autoridad = 'otra';
    const e = validarCalendario(c, 'impi/2026.json').join('\n');
    expect(e).toMatch(/autoridad desconocida/);
    expect(e).toMatch(/nombre del archivo/);
    expect(e).toMatch(/revisado/);
    expect(e).toMatch(/sabados_domingos/);
    expect(e).toMatch(/no coincide con la fecha/);
    expect(e).toMatch(/falta "publicacion"/);
    expect(e).toMatch(/guion largo/);
    const d = base();
    d.dias = d.dias.filter((x) => x.fecha !== '2026-09-16');
    expect(validarCalendario(d, 'impi/2026.json').join('\n')).toMatch(/falta 2026-09-16/);
  });
});

describe('autoridades y agenda', () => {
  it('ids', () => {
    expect(esAutoridadId('tfja')).toBe(true);
    expect(esAutoridadId('cnbv')).toBe(false);
    expect(autoridad('sat').corto).toBe('SAT');
  });

  it('los días de ley de cada autoridad son días entre semana o fin de semana válidos', () => {
    for (const id of ORDEN) {
      const dias = AUTORIDADES[id].leyFija(2030);
      expect(dias.length).toBeGreaterThan(5);
      for (const d of dias) expect(AUTORIDADES[id].fuentesLey[d.fuente]).toBeDefined();
      expect(dias.filter((d) => !esFinDeSemana(d.fecha)).length).toBeGreaterThan(3);
    }
  });

  it('la agenda rechaza calendarios duplicados y fuentes desconocidas', () => {
    const c = CALENDARIOS.find((x) => x.autoridad === 'sat') as Calendario;
    expect(() => new Agenda('sat', [c, c])).toThrow(/duplicado/);
    const malo = structuredClone(c);
    malo.dias = [{ fecha: '2026-03-03', motivo: 'x', tipo: 'ley', fuente: 'zzz' }];
    expect(() => new Agenda('sat', [malo]).motivos('2026-03-03')).toThrow(/Fuente desconocida/);
  });

  it('ignora calendarios de otra autoridad y lista ámbitos', () => {
    const a = new Agenda('tfja', CALENDARIOS);
    expect(a.anios()).toEqual([2026, 2027]);
    expect(a.calendario(2026)?.autoridad).toBe('tfja');
    expect(a.ambitos()).toContain('Sala Regional en Oaxaca');
    expect(new Agenda('sat', CALENDARIOS).ambitos()).toEqual([]);
  });

  it('domingo y día de ley de un año sin archivo', () => {
    const a = new Agenda('sat', CALENDARIOS);
    const dom = a.clasificar('2030-01-06', { ambitos: [], incluirPorVerificar: false, declaracionPago: false });
    expect(dom.motivos[0]?.motivo).toBe('Domingo');
    expect(dom.motivos[0]?.fuente.titulo).toMatch(/CFF/);
    expect(a.clasificar('2030-09-16', { ambitos: [], incluirPorVerificar: false, declaracionPago: false }).habil).toBe(false);
  });
});
