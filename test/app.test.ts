import { describe, expect, it } from 'vitest';
import { aEntrada, aHash, aplicar, conActo, conAutoridad, deHash, estadoInicial } from '../src/app/estado.ts';
import { ORDEN } from '../src/core/autoridades.ts';
import { calcular } from '../src/core/calcular.ts';
import { CALENDARIOS } from '../src/core/datos.ts';
import { AVISO, estadoFila, plazoTexto, resumen } from '../src/core/resumen.ts';

describe('estado y enlace', () => {
  const base = estadoInicial('2026-12-14');

  it('arranca con la demanda de amparo', () => {
    expect(base).toMatchObject({ autoridad: 'pjf', acto: 'amparo-demanda', notificacion: 'amparo-ley-acto-habil', cantidad: '15', unidad: 'habiles' });
  });

  it('ida y vuelta por el hash', () => {
    const e = { ...conAutoridad(base, 'sat'), notificacion: 'sat-buzon-abierto', cantidad: '45', unidad: 'naturales' as const, acto: '', declaracionPago: true, pagoBancos: true, ambitos: ['x'] };
    const h = aHash(e);
    expect(h).toMatch(/^#a=sat&/);
    expect(h).not.toMatch(/[?&]p=/);
    expect(deHash(h, base)).toEqual(e);
    const conActoSat = conActo(conAutoridad(base, 'sat'), 'sat-pago-credito');
    expect(deHash(aHash(conActoSat), base)).toEqual(conActoSat);
  });

  it('ignora valores desconocidos', () => {
    expect(deHash('#a=cnbv&n=nada&f=2026-02-31&c=abc&u=semanas&s=', base)).toEqual(base);
    expect(deHash('#a=tfja&p=sat-revocacion', base).acto).toBe('');
  });

  it('las opciones del SAT no pasan a otras autoridades', () => {
    expect(deHash('#a=tfja&dp=1&pb=1', base).declaracionPago).toBe(false);
  });

  it('cambiar de autoridad precarga su primer acto y limpia ámbitos', () => {
    const e = conAutoridad({ ...base, ambitos: ['a'] }, 'tfja');
    expect(e).toMatchObject({ acto: 'tfja-demanda', cantidad: '30', notificacion: 'tfja-general', ambitos: [] });
    expect(conAutoridad(e, 'tfja')).toBe(e);
    for (const id of ORDEN) expect(conAutoridad(base, id).acto).not.toBe('');
  });

  it('un acto fija plazo, notificación y pago; editar el plazo lo vuelve captura libre', () => {
    const sat = aplicar(conAutoridad(base, 'sat'), { acto: 'sat-pago-credito' });
    expect(sat).toMatchObject({ cantidad: '30', declaracionPago: true, notificacion: 'sat-buzon-abierto' });
    expect(aplicar(sat, { cantidad: '30' }).acto).toBe('sat-pago-credito');
    expect(aplicar(sat, { cantidad: '31' }).acto).toBe('');
    expect(aplicar(sat, { unidad: 'naturales' }).acto).toBe('');
    expect(aplicar(sat, { fecha: '2026-03-03' }).acto).toBe('sat-pago-credito');
    expect(aplicar(sat, { autoridad: 'impi' }).acto).toBe('impi-oposicion');
    expect(conActo(sat, 'tfja-demanda').acto).toBe('');
  });

  it('aEntrada valida y convierte', () => {
    expect(aEntrada({ ...base, fecha: '' })).toEqual({ error: 'Escribe una fecha válida.' });
    expect(aEntrada({ ...base, cantidad: '' })).toHaveProperty('error');
    expect(aEntrada({ ...base, cantidad: '0' })).toHaveProperty('error');
    expect(aEntrada(base)).toEqual({ autoridad: 'pjf', acto: 'amparo-demanda', notificacion: 'amparo-ley-acto-habil', fecha: '2026-12-14', cantidad: 15, unidad: 'habiles', ambitos: [], notificador: 'otra' });
    expect(aEntrada({ ...base, acto: '' })).not.toHaveProperty('acto');
    const sat = aEntrada({ ...conAutoridad(base, 'sat'), declaracionPago: true });
    expect(sat).toMatchObject({ declaracionPago: true, pagoBancos: false });
  });
});

describe('resumen', () => {
  it('texto para copiar con pasos, días descontados, brechas y aviso', () => {
    const r = calcular({ autoridad: 'impi', notificacion: 'impi-personal', fecha: '2026-02-03', cantidad: 3, unidad: 'habiles', ambitos: ['a'] }, CALENDARIOS);
    const t = resumen(r, 'https://ejemplo/#x');
    expect(t).toMatch(/VENCIMIENTO: viernes 6 de febrero de 2026/);
    expect(t).toMatch(/vencería el lunes 9 de febrero de 2026/);
    expect(resumen(calcular({ autoridad: 'pjf', notificacion: 'amparo-personal-lista', fecha: '2026-03-27', cantidad: 3, unidad: 'habiles' }, CALENDARIOS))).toMatch(/\[BRECHA DE DATO\]/);
    expect(t).toMatch(/Ámbitos marcados: a/);
    expect(t).toContain(AVISO);
    expect(resumen(calcular({ autoridad: 'sat', acto: 'sat-revocacion', notificacion: 'sat-personal', fecha: '2026-03-03', cantidad: 30, unidad: 'habiles' }, CALENDARIOS))).toMatch(/^Cómputo de plazo: .*\nRecurso de revocación \(CFF, art\. 121/);
    expect(t.endsWith('https://ejemplo/#x')).toBe(true);
  });

  it('lista días inhábiles descontados con su publicación y los de otros ámbitos', () => {
    const r = calcular({ autoridad: 'tfja', notificacion: 'tfja-general', fecha: '2026-04-08', cantidad: 3, unidad: 'habiles' }, CALENDARIOS);
    const t = resumen(r);
    expect(t).toMatch(/solo para ciertas sedes/);
    const r2 = calcular({ autoridad: 'tfja', notificacion: 'tfja-general', fecha: '2026-03-30', cantidad: 5, unidad: 'habiles' }, CALENDARIOS);
    expect(resumen(r2)).toMatch(/mié 01\/04\/2026: Semana Santa \(DOF 12\/01\/2026/);
    expect(resumen(calcular({ autoridad: 'tfja', notificacion: 'tfja-general', fecha: '2026-06-08', cantidad: 1, unidad: 'meses' }, CALENDARIOS))).toMatch(/Lectura más estricta: vencería el jueves 9 de julio de 2026/);
    const r3 = calcular({ autoridad: 'sat', notificacion: 'sat-personal', fecha: '2026-07-17', cantidad: 5, unidad: 'habiles', declaracionPago: true }, CALENDARIOS);
    expect(resumen(r3)).toMatch(/declaraciones o pago/);
  });

  it('estado de cada fila y texto del plazo', () => {
    const r = calcular({ autoridad: 'tfja', notificacion: 'tfja-general', fecha: '2026-07-09', cantidad: 10, unidad: 'naturales' }, CALENDARIOS);
    const estados = r.filas.map(estadoFila);
    expect(estados[0]).toBe('Notificación');
    expect(estados).toContain('Surte efectos');
    expect(estados).toContain('Día 1');
    expect(estados).toContain('Inhábil: se prorroga');
    expect(estados.at(-1)).toBe('VENCE');
    const b = calcular({ autoridad: 'sat', notificacion: 'sat-buzon-no-abierto', fecha: '2026-07-16', cantidad: 1, unidad: 'habiles' }, CALENDARIOS);
    const eb = b.filas.map(estadoFila);
    expect(eb).toContain('Notificación tenida por hecha');
    expect(eb).toContain('No cuenta');
    expect(eb).toContain('Hábil');
    expect(plazoTexto(1, 'meses')).toBe('1 mes');
    expect(plazoTexto(15, 'habiles')).toBe('15 días hábiles');
  });
});
