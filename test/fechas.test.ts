import { describe, expect, it } from 'vitest';
import {
  crear,
  diaSemana,
  diasDelMes,
  diferenciaDias,
  enesimoDiaSemana,
  esFechaValida,
  esFinDeSemana,
  formatoCorto,
  formatoLargo,
  partes,
  sumarDias,
  sumarMeses,
} from '../src/core/fechas.ts';

describe('fechas', () => {
  it('valida fechas ISO', () => {
    expect(esFechaValida('2026-02-28')).toBe(true);
    expect(esFechaValida('2028-02-29')).toBe(true);
    expect(esFechaValida('2026-02-29')).toBe(false);
    expect(esFechaValida('2026-13-01')).toBe(false);
    expect(esFechaValida('26-01-01')).toBe(false);
    expect(esFechaValida('1800-01-01')).toBe(false);
    expect(() => partes('mañana')).toThrow();
  });

  it('suma días cruzando años y meses', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(sumarDias('2026-03-01', -1)).toBe('2026-02-28');
    expect(diferenciaDias('2026-01-01', '2027-01-01')).toBe(365);
  });

  it('día de la semana y fin de semana', () => {
    expect(diaSemana('2026-12-14')).toBe(1);
    expect(esFinDeSemana('2026-12-12')).toBe(true);
    expect(esFinDeSemana('2026-12-14')).toBe(false);
  });

  it('enésimo día de la semana', () => {
    expect(enesimoDiaSemana(2026, 2, 1, 1)).toBe('2026-02-02');
    expect(enesimoDiaSemana(2026, 3, 1, 3)).toBe('2026-03-16');
    expect(enesimoDiaSemana(2026, 11, 1, 3)).toBe('2026-11-16');
    expect(enesimoDiaSemana(2027, 2, 1, 1)).toBe('2027-02-01');
  });

  it('suma meses de fecha a fecha', () => {
    expect(sumarMeses('2026-01-15', 1)).toEqual({ fecha: '2026-02-15', siguienteMes: '2026-03-01' });
    expect(sumarMeses('2026-01-31', 1)).toEqual({ fecha: null, siguienteMes: '2026-03-01' });
    expect(sumarMeses('2026-11-30', 1)).toEqual({ fecha: '2026-12-30', siguienteMes: '2027-01-01' });
    expect(sumarMeses('2026-03-05', 12).fecha).toBe('2027-03-05');
    expect(diasDelMes(2028, 2)).toBe(29);
    expect(crear(2026, 1, 2)).toBe('2026-01-02');
  });

  it('formatos en español', () => {
    expect(formatoLargo('2026-02-02')).toBe('lunes 2 de febrero de 2026');
    expect(formatoCorto('2026-09-16')).toBe('mié 16/09/2026');
  });
});
