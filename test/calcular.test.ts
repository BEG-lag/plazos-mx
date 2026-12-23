import { describe, expect, it } from 'vitest';
import { calcular, ErrorEntrada, validar, type Entrada } from '../src/core/calcular.ts';
import { CALENDARIOS } from '../src/core/datos.ts';

/** Todos los casos se contaron a mano contra los calendarios de data/. */
function c(e: Partial<Entrada> & Pick<Entrada, 'autoridad' | 'notificacion' | 'fecha' | 'cantidad'>) {
  return calcular({ unidad: 'habiles', ...e }, CALENDARIOS);
}

describe('amparo ante juzgados y tribunales del PJF', () => {
  it('15 días desde una notificación personal del viernes previo a Semana Santa', () => {
    const r = c({ autoridad: 'pjf', notificacion: 'amparo-personal-lista', fecha: '2026-03-27', cantidad: 15 });
    expect(r.surte).toBe('2026-03-30');
    expect(r.inicio).toBe('2026-03-31');
    expect(r.vencimiento).toBe('2026-04-23');
    expect(r.ampliado).toBeUndefined();
    const descontados = r.filas.filter((f) => f.roles.includes('descontado')).map((f) => f.fecha);
    expect(descontados).toContain('2026-04-01');
    expect(descontados).toContain('2026-04-03');
    const abr2 = r.filas.find((f) => f.fecha === '2026-04-02');
    expect(abr2?.motivos[0]?.fuente.titulo).toMatch(/Circular 3\/2026/);
    expect(r.supuestos.some((s) => s.includes('[SUPUESTO]'))).toBe(true);
    expect(r.brechas.every((b) => b.startsWith('[BRECHA DE DATO]'))).toBe(true);
  });

  it('lectura estricta del "día siguiente" cuando la lista se publica en viernes', () => {
    const r = c({ autoridad: 'pjf', notificacion: 'amparo-personal-lista', fecha: '2026-03-20', cantidad: 15 });
    expect(r.surte).toBe('2026-03-23');
    expect(r.vencimiento).toBe('2026-04-16');
    expect(r.estrictas).toHaveLength(1);
    expect(r.estrictas[0]?.vencimiento).toBe('2026-04-15');
    expect(c({ autoridad: 'pjf', notificacion: 'amparo-personal-lista', fecha: '2026-03-24', cantidad: 2 }).estrictas).toEqual([]);
  });

  it('demanda conforme a la ley del acto (art. 18)', () => {
    expect(c({ autoridad: 'pjf', notificacion: 'amparo-ley-acto-habil', fecha: '2026-03-20', cantidad: 1 }).vencimiento).toBe('2026-03-24');
    expect(c({ autoridad: 'pjf', notificacion: 'amparo-ley-acto-mismo', fecha: '2026-03-20', cantidad: 1 }).vencimiento).toBe('2026-03-23');
  });

  it('notificación electrónica en sábado surte efectos el lunes', () => {
    const r = c({ autoridad: 'pjf', notificacion: 'amparo-electronica', fecha: '2026-03-28', cantidad: 1 });
    expect(r.surte).toBe('2026-03-30');
    expect(r.vencimiento).toBe('2026-03-31');
  });

  it('a la autoridad responsable surte efectos el mismo día', () => {
    const r = c({ autoridad: 'pjf', notificacion: 'amparo-autoridad', fecha: '2026-03-27', cantidad: 1 });
    expect(r.surte).toBe('2026-03-27');
    expect(r.inicio).toBe('2026-03-30');
  });

  it('las vacaciones del juzgado solo cuentan si el usuario las marca', () => {
    const base = { autoridad: 'pjf', notificacion: 'amparo-personal-lista', fecha: '2026-07-14', cantidad: 3 } as const;
    const sin = c(base);
    expect(sin.vencimiento).toBe('2026-07-20');
    expect(sin.otrosAmbitos.some((o) => o.ambito.includes('julio'))).toBe(true);
    const con = c({ ...base, ambitos: ['Vacaciones del órgano: 2ª quincena de julio de 2026'] });
    expect(con.surte).toBe('2026-07-15');
    expect(con.inicio).toBe('2026-08-03');
    expect(con.vencimiento).toBe('2026-08-05');
    expect(con.otrosAmbitos.some((o) => o.ambito.includes('julio'))).toBe(false);
  });

  it('días del Mundial por circuito', () => {
    const base = { autoridad: 'pjf', notificacion: 'amparo-personal-lista', fecha: '2026-06-10', cantidad: 1 } as const;
    expect(c(base).vencimiento).toBe('2026-06-12');
    expect(c({ ...base, ambitos: ['Primer Circuito (Ciudad de México)'] }).surte).toBe('2026-06-12');
  });

  it('2027: vacaciones de enero por ámbito y brecha del calendario adicional', () => {
    const r = c({ autoridad: 'pjf', notificacion: 'amparo-personal-lista', fecha: '2026-12-30', cantidad: 2, ambitos: ['Vacaciones del órgano: 1ª quincena de enero de 2027'] });
    expect(r.vencimiento).toBe('2027-01-19');
    expect(r.brechas.some((b) => b.includes('2027'))).toBe(true);
  });
});

describe('SCJN', () => {
  it('Semana Santa y días del Mundial, según el calendario 2026 de la Corte', () => {
    const r = c({ autoridad: 'scjn', notificacion: 'amparo-personal-lista', fecha: '2026-03-27', cantidad: 15 });
    expect(r.vencimiento).toBe('2026-04-23');
    expect(r.ampliado).toBeUndefined();
    const abr1 = r.filas.find((f) => f.fecha === '2026-04-01');
    expect(abr1?.motivos[0]?.fuente.titulo).toMatch(/18\/2013.*inciso n\)/);
    const jun = c({ autoridad: 'scjn', notificacion: 'amparo-personal-lista', fecha: '2026-06-09', cantidad: 3 });
    expect(jun.inicio).toBe('2026-06-12');
    expect(jun.vencimiento).toBe('2026-06-16');
  });

  it('2027 sin calendario: lunes de descanso por el AG 18/2013', () => {
    const r = c({ autoridad: 'scjn', notificacion: 'amparo-personal-lista', fecha: '2027-01-28', cantidad: 2 });
    expect(r.surte).toBe('2027-01-29');
    expect(r.vencimiento).toBe('2027-02-03');
  });

  it('receso de diciembre (LOPJF arts. 3 y 225)', () => {
    const r = c({ autoridad: 'scjn', notificacion: 'amparo-personal-lista', fecha: '2026-12-14', cantidad: 2 });
    expect(r.surte).toBe('2026-12-15');
    expect(r.inicio).toBe('2027-01-04');
    expect(r.vencimiento).toBe('2027-01-05');
    expect(r.brechas.some((b) => b.includes('No hay calendario de SCJN para 2027'))).toBe(true);
  });
});

describe('TFJA', () => {
  it('30 días desde diciembre cruzan el segundo periodo vacacional y un 2027 sin calendario', () => {
    const r = c({ autoridad: 'tfja', notificacion: 'tfja-general', fecha: '2026-12-10', cantidad: 30 });
    expect(r.surte).toBe('2026-12-11');
    expect(r.inicio).toBe('2027-01-04');
    expect(r.vencimiento).toBe('2027-02-12');
    expect(r.ampliado?.vencimiento).toBe('2027-02-15');
    expect(r.ampliado?.dias).toEqual([{ fecha: '2027-02-01', motivo: 'Primer lunes de febrero (art. 74 LFT)' }]);
    expect(r.brechas.some((b) => b.includes('2027'))).toBe(true);
    expect(r.fuentes.some((f) => f.publicacion === 'DOF 12/01/2026')).toBe(true);
  });

  it('suspensión de una Sala Regional solo si se marca', () => {
    const base = { autoridad: 'tfja', notificacion: 'tfja-general', fecha: '2026-04-08', cantidad: 3 } as const;
    const sin = c(base);
    expect(sin.vencimiento).toBe('2026-04-14');
    expect(sin.otrosAmbitos.map((o) => o.ambito)).toContain('Sala Regional en Oaxaca');
    const con = c({ ...base, ambitos: ['Sala Regional en Oaxaca'] });
    expect(con.inicio).toBe('2026-04-13');
    expect(con.vencimiento).toBe('2026-04-15');
  });

  it('plazo en días naturales que vence en vacaciones se prorroga', () => {
    const r = c({ autoridad: 'tfja', notificacion: 'tfja-general', fecha: '2026-07-09', cantidad: 10, unidad: 'naturales' });
    expect(r.inicio).toBe('2026-07-11');
    expect(r.pasos.find((p) => p.titulo === 'Vencería')?.fecha).toBe('2026-07-20');
    expect(r.vencimiento).toBe('2026-08-03');
    expect(r.filas.some((f) => f.roles.includes('prorroga'))).toBe(true);
    expect(r.filas.find((f) => f.fecha === '2026-07-11')?.n).toBe(1);
  });

  it('por meses, si el día no existe pasa al primer hábil del mes siguiente', () => {
    const r = c({ autoridad: 'tfja', notificacion: 'tfja-general', fecha: '2026-01-29', cantidad: 1, unidad: 'meses' });
    expect(r.inicio).toBe('2026-01-31');
    expect(r.vencimiento).toBe('2026-03-02');
    expect(r.supuestos.some((s) => s.includes('no existe'))).toBe(true);
    expect(r.estrictas).toEqual([]);
    const j = c({ autoridad: 'tfja', notificacion: 'tfja-general', fecha: '2026-06-08', cantidad: 1, unidad: 'meses' });
    expect(j.vencimiento).toBe('2026-07-10');
    expect(j.estrictas[0]?.vencimiento).toBe('2026-07-09');
  });

  it('por años', () => {
    const r = c({ autoridad: 'tfja', notificacion: 'tfja-general', fecha: '2026-03-03', cantidad: 1, unidad: 'anios' });
    expect(r.inicio).toBe('2026-03-05');
    expect(r.vencimiento).toBe('2027-03-05');
  });
});

describe('SAT (CFF, art. 12)', () => {
  it('buzón sin abrir: cuarto día hábil, cruzando las vacaciones de julio', () => {
    const r = c({ autoridad: 'sat', notificacion: 'sat-buzon-no-abierto', fecha: '2026-07-16', cantidad: 30 });
    expect(r.hecha).toBe('2026-08-05');
    expect(r.surte).toBe('2026-08-06');
    expect(r.inicio).toBe('2026-08-07');
    expect(r.vencimiento).toBe('2026-09-18');
    expect(r.filas.find((f) => f.fecha === '2026-08-05')?.roles).toContain('hecha');
    expect(r.estrictas[0]?.regla).toMatch(/naturales/);
    expect(r.estrictas[0]?.vencimiento).toBe('2026-09-14');
  });

  it('para declaraciones y pagos, las vacaciones son hábiles', () => {
    const base = { autoridad: 'sat', notificacion: 'sat-personal', fecha: '2026-07-17', cantidad: 5 } as const;
    expect(c(base).vencimiento).toBe('2026-08-10');
    const pago = c({ ...base, declaracionPago: true });
    expect(pago.surte).toBe('2026-07-20');
    expect(pago.vencimiento).toBe('2026-07-27');
    expect(pago.filas.find((f) => f.fecha === '2026-07-21')?.avisos[0]).toMatch(/declaraciones y pagos/);
  });

  it('pago en banco que vence en viernes se prorroga', () => {
    const base = { autoridad: 'sat', notificacion: 'sat-personal', fecha: '2026-06-01', cantidad: 3 } as const;
    expect(c(base).vencimiento).toBe('2026-06-05');
    const r = c({ ...base, declaracionPago: true, pagoBancos: true });
    expect(r.vencimiento).toBe('2026-06-08');
    expect(r.pasos.at(-1)?.fundamento).toMatch(/viernes/);
  });

  it('2027 con lo publicado: días del CFF y brecha', () => {
    const r = c({ autoridad: 'sat', notificacion: 'sat-buzon-abierto', fecha: '2027-01-28', cantidad: 3 });
    expect(r.inicio).toBe('2027-02-02');
    expect(r.vencimiento).toBe('2027-02-04');
    expect(r.brechas.some((b) => b.includes('los dará a conocer la RMF 2027'))).toBe(true);
  });

  it('descuenta el segundo periodo vacacional de 2026, del 18 de diciembre al 4 de enero', () => {
    const base = { autoridad: 'sat', notificacion: 'sat-personal', fecha: '2026-12-15', cantidad: 3 } as const;
    const r = c(base);
    // Surte el 16; día 1, el 17; días 2 y 3, el 5 y el 6 de enero.
    expect(r.inicio).toBe('2026-12-17');
    expect(r.vencimiento).toBe('2027-01-06');
    expect(r.filas.find((f) => f.fecha === '2027-01-04')?.roles).not.toContain('dia');
    // Para declaraciones y pagos, las vacaciones generales son hábiles (CFF, art. 12).
    expect(c({ ...base, declaracionPago: true }).vencimiento).toBe('2026-12-21');
  });
});

describe('IMPI', () => {
  it('Gaceta y plazo en meses que vence en sábado', () => {
    const r = c({ autoridad: 'impi', notificacion: 'impi-gaceta', fecha: '2026-01-30', cantidad: 2, unidad: 'meses' });
    expect(r.surte).toBe('2026-02-03');
    expect(r.inicio).toBe('2026-02-04');
    expect(r.vencimiento).toBe('2026-04-06');
    expect(r.pasos.map((p) => p.titulo)).toContain('Se prorroga al día hábil siguiente');
    expect(r.estrictas).toEqual([]);
    const op = c({ autoridad: 'impi', notificacion: 'impi-gaceta', fecha: '2026-03-09', cantidad: 1, unidad: 'meses' });
    expect(op.vencimiento).toBe('2026-04-13');
    expect(op.estrictas[0]?.regla).toMatch(/art\. 221/);
    expect(op.estrictas[0]?.vencimiento).toBe('2026-04-10');
  });

  it('el 5 de febrero queda por verificar (LFPA contra el acuerdo del IMPI)', () => {
    const r = c({ autoridad: 'impi', notificacion: 'impi-personal', fecha: '2026-02-03', cantidad: 3 });
    expect(r.inicio).toBe('2026-02-04');
    expect(r.vencimiento).toBe('2026-02-06');
    expect(r.ampliado?.vencimiento).toBe('2026-02-09');
  });

  it('el 30 de junio de 2026 es inhábil en todas las oficinas', () => {
    const r = c({ autoridad: 'impi', notificacion: 'impi-personal', fecha: '2026-06-29', cantidad: 1 });
    expect(r.vencimiento).toBe('2026-07-01');
  });

  it('días naturales', () => {
    const r = c({ autoridad: 'impi', notificacion: 'impi-personal', fecha: '2026-03-02', cantidad: 5, unidad: 'naturales' });
    expect(r.inicio).toBe('2026-03-03');
    expect(r.vencimiento).toBe('2026-03-09');
  });
});

describe('validación de la entrada', () => {
  const ok: Entrada = { autoridad: 'tfja', notificacion: 'tfja-general', fecha: '2026-03-03', cantidad: 5, unidad: 'habiles' };
  it('acepta una entrada correcta', () => {
    expect(() => {
      validar(ok);
    }).not.toThrow();
  });
  it.each([
    [{ fecha: '2026-02-30' }, /fecha/],
    [{ cantidad: 0 }, /entero/],
    [{ cantidad: 1.5 }, /entero/],
    [{ cantidad: 401 }, /máximo/],
    [{ notificacion: 'sat-personal' }, /notificación/],
  ])('rechaza %o', (cambio, msg) => {
    expect(() => calcular({ ...ok, ...cambio }, CALENDARIOS)).toThrow(ErrorEntrada);
    expect(() => calcular({ ...ok, ...cambio }, CALENDARIOS)).toThrow(msg);
  });
});
