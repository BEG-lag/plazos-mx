import { describe, expect, it } from 'vitest';
import { ACTOS, acto, actosDe } from '../src/core/actos.ts';
import { AUTORIDADES, ORDEN } from '../src/core/autoridades.ts';
import { calcular, ErrorEntrada } from '../src/core/calcular.ts';
import { CALENDARIOS } from '../src/core/datos.ts';
import { doblar, escapar, generarIcs, nombreArchivo } from '../src/core/ics.ts';

describe('catálogo de actos', () => {
  it('cada acto es coherente con su autoridad', () => {
    const ids = new Set<string>();
    for (const a of ACTOS) {
      expect(ids.has(`${a.autoridad}/${a.id}`)).toBe(false);
      ids.add(`${a.autoridad}/${a.id}`);
      expect(AUTORIDADES[a.autoridad].surtimientos.some((s) => s.id === a.notificacion)).toBe(true);
      expect(a.cantidad).toBeGreaterThan(0);
      expect(a.url).toMatch(/^https:\/\//);
      expect(a.fundamento).toMatch(/art\./);
      expect(a.pago === true && a.autoridad !== 'sat').toBe(false);
    }
    for (const id of ORDEN) expect(actosDe(id).length).toBeGreaterThan(1);
  });

  it('plazos cotejados con el texto vigente', () => {
    const plazo = (id: string) => {
      const a = ACTOS.find((x) => x.id === id);
      return a ? `${a.cantidad} ${a.unidad}` : 'falta';
    };
    expect(plazo('amparo-demanda')).toBe('15 habiles');
    expect(plazo('amparo-revision')).toBe('10 habiles');
    expect(plazo('amparo-queja')).toBe('5 habiles');
    expect(plazo('amparo-queja-suspension')).toBe('2 habiles');
    expect(plazo('amparo-reclamacion')).toBe('3 habiles');
    expect(plazo('amparo-inconformidad')).toBe('15 habiles');
    expect(plazo('tfja-demanda')).toBe('30 habiles');
    expect(plazo('tfja-demanda-sumaria')).toBe('30 habiles');
    expect(plazo('tfja-ampliacion')).toBe('10 habiles');
    expect(plazo('tfja-reclamacion')).toBe('10 habiles');
    expect(plazo('tfja-contestacion-sumaria')).toBe('15 habiles');
    expect(plazo('sat-revocacion')).toBe('30 habiles');
    expect(plazo('sat-aclaracion')).toBe('6 habiles');
    expect(plazo('impi-oposicion')).toBe('1 meses');
    expect(plazo('impi-requisitos-marca')).toBe('2 meses');
    expect(acto('nada')).toBeUndefined();
  });

  it('el motor rechaza un acto de otra autoridad', () => {
    expect(() => calcular({ autoridad: 'tfja', acto: 'sat-revocacion', notificacion: 'tfja-general', fecha: '2026-03-03', cantidad: 30, unidad: 'habiles' }, CALENDARIOS)).toThrow(ErrorEntrada);
  });
});

describe('archivo de calendario (.ics)', () => {
  const ahora = new Date('2026-12-14T22:00:00Z');
  const r = calcular({ autoridad: 'tfja', acto: 'tfja-demanda', notificacion: 'tfja-general', fecha: '2026-03-27', cantidad: 30, unidad: 'habiles' }, CALENDARIOS);

  it('un evento de día completo con tres avisos', () => {
    const crudo = generarIcs(r, { asunto: 'Juicio 123/2026; Sala, CDMX', enlace: 'https://beg-lag.github.io/plazos-mx/#a=tfja', ahora });
    for (const linea of crudo.split('\r\n')) expect(new TextEncoder().encode(linea).length).toBeLessThanOrEqual(75);
    const ics = crudo.replace(/\r\n /g, '');
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART;VALUE=DATE:20260519\r\n');
    expect(ics).toContain('DTEND;VALUE=DATE:20260520\r\n');
    expect(ics).toContain('DTSTAMP:20261214T220000Z\r\n');
    expect(ics).toContain('SUMMARY:Vence: Demanda de nulidad (vía ordinaria) (TFJA) · Juicio 123/2026\\; Sala\\, CDMX');
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(3);
    expect(ics).toContain('TRIGGER:-P5D');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(nombreArchivo(r)).toBe('plazo-tfja-2026-05-19.ics');
  });

  it('el UID no lleva el asunto a la vista y distingue expedientes', () => {
    const a = generarIcs(r, { asunto: 'uno', ahora });
    const b = generarIcs(r, { asunto: 'dos', ahora });
    const uid = (t: string) => /UID:([^\r]+)/.exec(t)?.[1];
    expect(uid(a)).not.toBe(uid(b));
    expect(uid(a)).toBe(uid(generarIcs(r, { asunto: 'uno', ahora })));
    expect(uid(a)).not.toContain('uno');
    expect(uid(a)).toMatch(/-vence@plazos-mx\.beg-lag\.github\.io$/);
  });

  it('la oposición de marca se cuenta desde el surtimiento (LFPPI art. 221)', () => {
    const op = calcular({ autoridad: 'impi', acto: 'impi-oposicion', notificacion: 'impi-gaceta', fecha: '2026-03-09', cantidad: 1, unidad: 'meses' }, CALENDARIOS);
    expect(op.vencimiento).toBe('2026-04-10');
    expect(op.estrictas).toEqual([]);
    expect(op.pasos.map((p) => p.titulo)).toContain('El plazo se cuenta desde');
  });

  it('agrega la fecha prudente si hay lectura más estricta', () => {
    const op = calcular({ autoridad: 'impi', acto: 'impi-requisitos-marca', notificacion: 'impi-gaceta', fecha: '2026-03-11', cantidad: 2, unidad: 'meses' }, CALENDARIOS);
    const ics = generarIcs(op, { ahora }).replace(/\r\n /g, '');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain('DTSTART;VALUE=DATE:20260513');
    expect(ics).toContain('DTSTART;VALUE=DATE:20260512');
    expect(ics).toContain('SUMMARY:Fecha prudente: Contestar requisitos');
    const libre = calcular({ autoridad: 'scjn', notificacion: 'amparo-personal-lista', fecha: '2026-03-27', cantidad: 3, unidad: 'habiles' }, CALENDARIOS);
    expect(generarIcs(libre, { ahora, asunto: '  ' }).replace(/\r\n /g, '')).toContain('SUMMARY:Vence: Plazo de 3 días hábiles (SCJN)\r\n');
  });

  it('escapa y dobla según RFC 5545', () => {
    expect(escapar('a;b,c\\d\ne')).toBe('a\\;b\\,c\\\\d\\ne');
    const larga = `DESCRIPTION:${'á'.repeat(60)}`;
    const doblada = doblar(larga);
    expect(doblada.split('\r\n ').join('')).toBe(larga);
    for (const l of doblada.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
  });
});
