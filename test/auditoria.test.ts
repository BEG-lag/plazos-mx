import { describe, expect, it } from 'vitest';
import { aEntrada, aHash, aplicar, conAutoridad, deHash, estadoInicial, leerDias, surtimientosDe, type Estado } from '../src/app/estado.ts';
import { ACTOS } from '../src/core/actos.ts';
import { AUTORIDADES } from '../src/core/autoridades.ts';
import { calcular, type Entrada } from '../src/core/calcular.ts';
import { CALENDARIOS } from '../src/core/datos.ts';
import { generarIcs } from '../src/core/ics.ts';
import { resumen } from '../src/core/resumen.ts';

/** Fallas de la auditoría del 23-12-2026: cada caso daba otra fecha antes de corregirlo. */
function porActo(id: string, fecha: string, extra: Partial<Entrada> = {}) {
  const a = ACTOS.find((x) => x.id === id);
  if (!a) throw new Error(id);
  return calcular({ autoridad: a.autoridad, acto: id, notificacion: a.notificacion, fecha, cantidad: a.cantidad, unidad: a.unidad, ...extra }, CALENDARIOS);
}
const base = estadoInicial('2026-10-19');
const conActoTfja = () => aplicar(conAutoridad(base, 'tfja'), { acto: 'tfja-demanda' });
const motor = (e: Estado) => {
  const x = aEntrada(e);
  if ('error' in x) throw new Error(x.error);
  return calcular(x, CALENDARIOS);
};

describe('TFJA: plazos de cinco días', () => {
  it('ampliación y reclamación en vía sumaria (LFPCA 58-6 y 58-8) y contra medidas cautelares (62)', () => {
    for (const id of ['tfja-ampliacion-sumaria', 'tfja-reclamacion-sumaria', 'tfja-reclamacion-cautelares']) expect(porActo(id, '2026-10-19').vencimiento).toBe('2026-10-27');
  });
  it('los de la vía ordinaria siguen en diez días y avisan que hay otro plazo', () => {
    for (const id of ['tfja-ampliacion', 'tfja-reclamacion']) {
      const r = porActo(id, '2026-10-19');
      expect(r.vencimiento).toBe('2026-11-04');
      expect(r.advertencias.join(' ')).toMatch(/5 días/);
    }
  });
});

describe('demanda contra un acto regido por la LFPA (art. 38: surte el mismo día)', () => {
  it.each([
    ['2026-10-19', '2026-12-03', '2026-12-02', '2 de diciembre'],
    ['2026-12-10', '2027-02-12', '2027-02-11', '11 de febrero'],
  ])('notificación %s', (fecha, siguiente, mismo, texto) => {
    for (const id of ['tfja-demanda', 'tfja-demanda-sumaria']) {
      const r = porActo(id, fecha);
      expect(r.vencimiento).toBe(siguiente);
      expect(r.advertencias.join(' ')).toContain(texto);
      const m = porActo(id, fecha, { notificacion: 'tfja-ley-acto-mismo' });
      expect(m.vencimiento).toBe(mismo);
      expect(m.advertencias).toEqual([]);
    }
  });
  it('el amparo indirecto también avisa', () => {
    expect(porActo('amparo-demanda', '2026-10-19').advertencias.join(' ')).toMatch(/surte efectos el mismo día/);
  });
});

describe('amparo directo: días de la autoridad responsable (LA arts. 19 y 176; CT 257/2020)', () => {
  it.each([
    ['2026-03-17', '2026-04-13', '2026-04-08'],
    ['2026-04-20', '2026-05-15', '2026-05-14'],
    ['2026-09-02', '2026-09-29', '2026-09-28'],
    ['2026-10-19', '2026-11-11', '2026-11-10'],
  ])('notificación %s', (fecha, conPjf, responsable) => {
    expect(porActo('amparo-demanda', fecha).vencimiento).toBe(conPjf);
    const r = porActo('amparo-directo', fecha);
    expect(r.vencimiento).toBe(responsable);
    expect(r.ampliado?.vencimiento).toBe(conPjf);
    expect(r.brechas.join(' ')).toMatch(/autoridad responsable suspendió labores/);
    expect(porActo('amparo-directo', fecha, { responsable: 'pjf' }).vencimiento).toBe(conPjf);
  });
  it('descuenta los días capturados y los del TFJA si es la responsable', () => {
    const r = porActo('amparo-directo', '2026-10-19', { diasResponsable: ['2026-11-02'] });
    expect(r.vencimiento).toBe('2026-11-11');
    expect(r.brechas).toEqual([]);
    expect(r.fuentes.some((f) => f.titulo.includes('capturado por ti'))).toBe(true);
    const t = porActo('amparo-directo', '2026-12-07', { responsable: 'tfja' });
    const demanda = calcular({ autoridad: 'tfja', notificacion: 'tfja-general', fecha: '2026-12-07', cantidad: 15, unidad: 'habiles' }, CALENDARIOS);
    expect(t.vencimiento).toBe(demanda.vencimiento);
    expect(resumen(t)).toContain('Días inhábiles de: Tribunal Federal de Justicia Administrativa');
  });
  it('los días de art. 19 cuentan aunque la responsable labore', () => {
    const r = porActo('amparo-directo', '2026-10-08', { responsable: 'tfja' });
    expect(r.filas.find((f) => f.fecha === '2026-10-12')?.habil).toBe(false);
  });
  it('lee fechas y periodos, y no ignora lo que no entiende', () => {
    expect(leerDias('2/11/2026, 30/12/2026 a 02/01/2027')).toEqual(['2026-11-02', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(leerDias('')).toEqual([]);
    for (const malo of ['31/02/2026', 'mañana', '05/01/2027 a 01/01/2027', '1/1/2026 a 1/12/2026', '1/1/2026 a 2/1/2026 a 3/1/2026']) expect(leerDias(malo)).toHaveProperty('error');
    const e = aplicar(base, { acto: 'amparo-directo' });
    expect(aEntrada({ ...e, diasResponsable: 'x' })).toHaveProperty('error');
    expect(() => porActo('amparo-directo', '2026-10-19', { diasResponsable: ['2026-02-31'] })).toThrow();
  });
  it('viaja en el enlace', () => {
    const e = aplicar(aplicar(aplicar(base, { acto: 'amparo-directo' }), { responsable: 'tfja' }), { diasResponsable: '02/11/2026' });
    expect(deHash(aHash(e), base)).toEqual(e);
    expect(motor(e).vencimiento).toBe('2026-11-11');
  });
});

describe('demandas: surten con el calendario de quien notificó (LFPCA art. 13-I-a; LA art. 18)', () => {
  it.each([
    ['tfja-demanda', '2026-12-14', 'sat', '2026-12-15', '2027-02-12'],
    ['tfja-demanda', '2026-07-14', 'sat', '2026-07-15', '2026-09-17'],
    ['amparo-demanda', '2026-11-19', 'sat', '2026-11-20', '2026-12-11'],
  ] as const)('%s, %s, notificó %s', (id, fecha, notificador, surte, vence) => {
    for (const quien of [notificador, undefined]) {
      const r = porActo(id, fecha, quien ? { notificador: quien } : {});
      expect(r.surte).toBe(surte);
      expect(r.vencimiento).toBe(vence);
    }
  });
  it('sin saber quién notificó, avisa que el día depende de esa autoridad', () => {
    expect(porActo('tfja-demanda', '2026-12-14').advertencias.join(' ')).toMatch(/Indica quién te notificó/);
    expect(porActo('tfja-demanda', '2026-12-14', { notificador: 'sat' }).advertencias.join(' ')).not.toMatch(/Indica quién te notificó/);
  });
  it('amparo directo: surte con los días de la responsable, y avisa del Boletín', () => {
    const t = porActo('amparo-directo', '2026-11-19', { responsable: 'tfja' });
    expect([t.surte, t.vencimiento]).toEqual(['2026-11-20', '2026-12-11']);
    expect(t.advertencias.join(' ')).toContain('4 de enero de 2027');
    const o = porActo('amparo-directo', '2026-10-09');
    expect([o.surte, o.vencimiento]).toEqual(['2026-10-12', '2026-11-02']);
    expect(porActo('amparo-directo', '2026-10-09', { diasResponsable: ['2026-10-12'] }).surte).toBe('2026-10-13');
  });
  it('ningún notificador atrasa la fecha que se da cuando no se sabe quién fue', () => {
    for (const id of ['tfja-demanda', 'tfja-demanda-sumaria', 'amparo-demanda']) {
      for (let d = Date.UTC(2026, 0, 5); d < Date.UTC(2026, 11, 20); d += 86400000 * 3) {
        const f = new Date(d).toISOString().slice(0, 10);
        const sin = porActo(id, f).vencimiento;
        for (const q of ['sat', 'tfja', 'impi-gaceta'] as const) expect(sin <= porActo(id, f, { notificador: q }).vencimiento, `${id} ${f} ${q}`).toBe(true);
      }
    }
  });
  it('viaja en el enlace y no se hereda', () => {
    const e = aplicar(conActoTfja(), { notificador: 'sat' });
    expect(deHash(aHash(e), base)).toEqual(e);
    expect(deHash(aHash(conActoTfja()), e).notificador).toBe('otra');
  });
  it('cambiar el número no pierde el acto ni sus reglas', () => {
    let e = aplicar(aplicar(base, { acto: 'amparo-directo' }), { cantidad: '16' });
    expect(e.acto).toBe('amparo-directo');
    expect(motor(e).advertencias.join(' ')).toMatch(/Cambiaste el plazo: la ley fija 15/);
    e = aplicar(e, { cantidad: '15' });
    expect(motor(e).vencimiento).toBe('2026-11-10');
  });
  it('indirecto avisa si el caso era directo', () => {
    expect(porActo('amparo-demanda', '2026-10-19').advertencias.join(' ')).toMatch(/amparo es directo.*10 de noviembre/);
  });
  it('Boletín del TFJA: antes de la reforma de junio de 2026, tercer día', () => {
    expect(porActo('tfja-alegatos', '2026-03-02', { notificacion: 'tfja-boletin' }).surte).toBe('2026-03-05');
  });
});

describe('tercera revisión del 23-12-2026', () => {
  it('INFONAVIT no es el SAT: con "otra" no se descuentan las vacaciones generales del SAT', () => {
    expect(porActo('amparo-demanda', '2026-07-17').vencimiento).toBe('2026-08-10');
    expect(porActo('amparo-demanda', '2026-12-17').vencimiento).toBe('2027-01-12');
    expect(porActo('tfja-demanda', '2026-12-17').vencimiento).toBe('2027-02-12');
  });
  it('directo por Boletín antes de la reforma: dice tercer día', () => {
    expect(porActo('amparo-directo', '2026-03-02', { responsable: 'tfja' }).advertencias.join(' ')).toMatch(/tercer día hábil.*27 de marzo/);
  });
  it('el aviso de amparo directo siempre usa 15 días, y no sale para el SAT ni el IMPI', () => {
    expect(porActo('amparo-demanda', '2026-10-19', { cantidad: 30 }).advertencias.join(' ')).toMatch(/amparo es directo.*10 de noviembre/);
    for (const q of ['sat', 'impi'] as const) expect(porActo('amparo-demanda', '2026-10-19', { notificador: q }).advertencias.join(' ')).not.toMatch(/amparo es directo/);
  });
  it('plazo libre en el TFJA: avisa que la demanda se elige aparte', () => {
    const r = calcular({ autoridad: 'tfja', notificacion: 'tfja-general', fecha: '2026-12-14', cantidad: 30, unidad: 'habiles' }, CALENDARIOS);
    expect(r.advertencias.join(' ')).toMatch(/demanda de nulidad, elígela/);
  });
  it('el paso "Surte efectos" dice qué calendario se usó', () => {
    const paso = (q?: 'sat') => porActo('tfja-demanda', '2026-12-14', q ? { notificador: q } : {}).pasos.find((x) => x.titulo === 'Surte efectos')?.fundamento;
    expect(paso('sat')).toMatch(/calendario de quien notificó \(SAT; CFF/);
    expect(paso()).toMatch(/lunes a viernes/);
  });
  it('la ley del acto solo se ofrece en demandas, y un enlace alterado no rompe el cálculo', () => {
    const queja = aplicar(base, { acto: 'amparo-queja-suspension' });
    expect(surtimientosDe(queja).some((s) => s.id.startsWith('amparo-ley-acto-'))).toBe(false);
    expect(surtimientosDe(base).some((s) => s.id === 'amparo-ley-acto-mismo')).toBe(true);
    const e = deHash('#a=pjf&p=amparo-directo&f=2026-10-19&q=toString&r=toString', base);
    expect([e.notificador, e.responsable]).toEqual(['otra', 'otra']);
  });
});

describe('avisos que faltaban', () => {
  it('amparo electrónico consultado tarde (LA art. 30, fr. II)', () => {
    const r = porActo('amparo-queja-suspension', '2026-10-19', { notificacion: 'amparo-electronica' });
    expect(r.advertencias.join(' ')).toMatch(/dos días para consultar.*24 horas/);
    expect(resumen(r)).toMatch(/Atención: Si no consultaste a tiempo/);
    expect(generarIcs(r, { ahora: new Date() }).replace(/\r\n /g, '')).toContain('Si no consultaste a tiempo');
  });
  it('TFJA por Boletín (LFPCA art. 65): segundo día hábil, con las otras lecturas', () => {
    const r = porActo('tfja-alegatos', '2026-10-19', { notificacion: 'tfja-boletin' });
    expect(r.surte).toBe('2026-10-21');
    expect(r.vencimiento).toBe('2026-10-28');
    expect(r.estrictas.map((x) => x.vencimiento)).toEqual(['2026-10-27']);
    expect(r.advertencias.join(' ')).toContain('29 de octubre');
    expect(porActo('tfja-alegatos', '2027-03-01', { notificacion: 'tfja-boletin' }).advertencias).toEqual([]);
  });
});

describe('estado del formulario', () => {
  it('SAT: el pago en bancos no sobrevive al cambio de acto ni aplica a un recurso', () => {
    let e = aplicar(conAutoridad(base, 'sat'), { acto: 'sat-pago-credito' });
    e = aplicar(aplicar(e, { pagoBancos: true }), { fecha: '2026-09-02' });
    expect(e.pagoBancos).toBe(true);
    const rev = aplicar(e, { acto: 'sat-revocacion' });
    expect(rev.pagoBancos).toBe(false);
    expect(motor(rev).vencimiento).toBe('2026-10-16');
    expect(porActo('sat-revocacion', '2026-09-02', { pagoBancos: true }).vencimiento).toBe('2026-10-16');
    expect(aplicar(e, { declaracionPago: false }).pagoBancos).toBe(false);
    expect(deHash('#a=sat&p=sat-revocacion&pb=1', base).pagoBancos).toBe(false);
  });
  it('un enlace sin sede no hereda la del enlace anterior', () => {
    const con = { ...conAutoridad(base, 'tfja'), ambitos: ['Salas Regionales en Baja California'] };
    expect(deHash('#a=tfja&p=tfja-demanda&n=tfja-general&f=2026-10-19&c=30&u=habiles', con).ambitos).toEqual([]);
    expect(deHash('#f=2026-10-20', con).ambitos).toEqual(con.ambitos);
  });
});

describe('calendario (.ics)', () => {
  const r = porActo('tfja-demanda', '2026-10-19');
  const uid = (asunto: string | undefined, ahora: string) => /UID:([^\r]+)/.exec(generarIcs(r, { ...(asunto === undefined ? {} : { asunto }), ahora: new Date(ahora) }))?.[1];
  it('dos expedientes no comparten UID; el mismo expediente lo conserva', () => {
    expect(uid('Exp. 1/2026', '2026-12-23T10:00:00Z')).not.toBe(uid('Exp. 2/2026', '2026-12-23T10:00:00Z'));
    expect(uid('Exp. 1/2026', '2026-12-23T10:00:00Z')).toBe(uid(' exp. 1/2026 ', '2026-12-24T10:00:00Z'));
    expect(uid(undefined, '2026-12-23T10:00:00Z')).not.toBe(uid(undefined, '2026-12-23T10:00:01Z'));
    expect(uid('Exp. 1/2026', '2026-12-23T10:00:00Z')).not.toMatch(/exp/i);
  });
});

describe('IMPI: suspensiones generales de 2026 que faltaban', () => {
  it('alegatos notificados el 10-09-2026', () => {
    expect(porActo('impi-alegatos', '2026-09-10').vencimiento).toBe('2026-09-30');
  });
  it.each(['2026-02-23', '2026-05-18', '2026-09-23', '2026-09-25', '2026-09-29'])('%s es inhábil en todo el Instituto, con su acuerdo', (f) => {
    const cal = CALENDARIOS.find((c) => c.autoridad === 'impi' && c.anio === 2026);
    const d = cal?.dias.find((x) => x.fecha === f && x.ambito === undefined);
    expect(cal?.fuentes[d?.fuente ?? '']?.publicacion).toMatch(/^DOF /);
  });
  it('Mérida solo si se marca', () => {
    const x = porActo('impi-alegatos', '2026-10-05');
    expect(x.otrosAmbitos.map((o) => o.fecha)).toContain('2026-10-08');
  });
});

it('cada demanda apunta a un surtimiento "el mismo día" que existe', () => {
  for (const a of ACTOS) if (a.mismoDia) expect(AUTORIDADES[a.autoridad].surtimientos.find((s) => s.id === a.mismoDia?.id)?.regla).toBe('mismo-dia');
});

it('IMPI: notificación electrónica (Reglamento de la LFPPI, art. 26)', () => {
  const r = porActo('impi-alegatos', '2026-10-19', { notificacion: 'impi-electronica' });
  expect(r.surte).toBe('2026-10-19');
  expect(r.advertencias.join(' ')).toMatch(/día 15 y el último de cada mes/);
});

describe('cuarta revisión: demandas contra actos del IMPI, SAT y plazo libre', () => {
  it.each([
    ['tfja-demanda', '2026-05-29', '2026-07-10', '2026-08-03'],
    ['amparo-demanda', '2026-12-18', '2027-01-12', '2027-01-27'],
    ['amparo-demanda', '2026-10-19', '2026-11-10', '2026-11-11'],
  ])('%s del %s: el IMPI surte el mismo día; la Gaceta, al hábil siguiente', (id, f, mismo, gaceta) => {
    const r = porActo(id, f, { notificador: 'impi' });
    expect([r.surte, r.vencimiento]).toEqual([f, mismo]);
    expect(r.pasos.find((p) => p.titulo === 'Surte efectos')?.fundamento).toMatch(/Reglamento de la LFPPI.*arts\. 26 y 27/);
    expect(r.advertencias.join(' ')).toMatch(/Si te notificó por Gaceta/);
    expect(r.advertencias.join(' ')).not.toMatch(/Revisa la ley que rige/);
    expect(porActo(id, f, { notificador: 'impi-gaceta' }).vencimiento).toBe(gaceta);
    expect(porActo(id, f).advertencias.join(' ')).toMatch(/electrónicas del IMPI/);
  });
  it('con el IMPI nunca vence después que con la Gaceta ni que sin saber quién notificó', () => {
    for (const id of ['tfja-demanda', 'tfja-demanda-sumaria', 'amparo-demanda']) {
      for (let d = Date.UTC(2026, 0, 5); d < Date.UTC(2027, 0, 20); d += 86400000) {
        const f = new Date(d).toISOString().slice(0, 10);
        const v = porActo(id, f, { notificador: 'impi' }).vencimiento;
        expect(v <= porActo(id, f).vencimiento && v <= porActo(id, f, { notificador: 'impi-gaceta' }).vencimiento, `${id} ${f}`).toBe(true);
      }
    }
  });
  it('la opción viaja en el enlace', () => {
    const e = aplicar(conActoTfja(), { notificador: 'impi-gaceta' });
    expect(deHash(aHash(e), base).notificador).toBe('impi-gaceta');
  });
  it('un plazo libre en el PJF avisa la fecha del amparo directo cuando es anterior', () => {
    const libre = (f: string) => calcular({ autoridad: 'pjf', notificacion: 'amparo-ley-acto-habil', fecha: f, cantidad: 15, unidad: 'habiles' }, CALENDARIOS);
    expect(libre('2026-10-19').advertencias.join(' ')).toContain('10 de noviembre de 2026');
    expect(libre('2026-03-09').advertencias.join(' ')).toContain('31 de marzo de 2026');
  });
  it('la autoridad "SAT" es solo el SAT', () => {
    expect(AUTORIDADES.sat.nombre).not.toMatch(/autoridades fiscales/);
    expect(AUTORIDADES.sat.materia).toMatch(/INFONAVIT/);
  });
});
