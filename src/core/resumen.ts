import { acto } from './actos.ts';
import { autoridad } from './autoridades.ts';
import type { Entrada, Fila, Resultado } from './calcular.ts';
import { formatoCorto, formatoLargo } from './fechas.ts';
import { nombreResponsable } from './responsable.ts';
import type { Unidad } from './tipos.ts';

export const UNIDADES: Record<Unidad, { uno: string; varios: string }> = {
  habiles: { uno: 'día hábil', varios: 'días hábiles' },
  naturales: { uno: 'día natural', varios: 'días naturales' },
  meses: { uno: 'mes', varios: 'meses' },
  anios: { uno: 'año', varios: 'años' },
};

export function plazoTexto(cantidad: number, unidad: Unidad): string {
  return `${cantidad} ${cantidad === 1 ? UNIDADES[unidad].uno : UNIDADES[unidad].varios}`;
}

export const AVISO =
  'Información, no asesoría: no constituye opinión legal. El plazo debe verificarse contra el acuerdo de la autoridad y el expediente; si una publicación oficial dice algo distinto, manda la publicación.';

/** Estado de una fila del desglose, en palabras. */
export function estadoFila(f: Fila): string {
  const partes: string[] = [];
  if (f.roles.includes('notificacion')) partes.push('Notificación');
  if (f.roles.includes('hecha')) partes.push('Notificación tenida por hecha');
  if (f.roles.includes('surte')) partes.push('Surte efectos');
  if (f.roles.includes('computado') || f.roles.includes('natural')) partes.push(`Día ${f.n ?? ''}`);
  if (f.roles.includes('descontado')) partes.push('No cuenta');
  if (f.roles.includes('prorroga')) partes.push('Inhábil: se prorroga');
  if (f.roles.includes('vencimiento')) partes.push('VENCE');
  if (partes.length === 0) partes.push(f.habil ? 'Hábil' : 'Inhábil');
  return partes.join(' · ');
}

/** Texto plano para copiar o pegar en un expediente. */
export function resumen(r: Resultado, enlace?: string): string {
  const e: Entrada = r.entrada;
  const aut = autoridad(e.autoridad);
  const l: string[] = [];
  l.push(`Cómputo de plazo: ${aut.nombre}`);
  const a = e.acto !== undefined ? acto(e.acto) : undefined;
  if (a) l.push(`${a.nombre} (${a.fundamento}).`);
  l.push(`Plazo: ${plazoTexto(e.cantidad, e.unidad)}. Notificación: ${r.surtimiento.nombre.toLowerCase()}.`);
  if (e.ambitos && e.ambitos.length > 0) l.push(`Ámbitos marcados: ${e.ambitos.join('; ')}.`);
  if (a?.porResponsable === true) l.push(`Días inhábiles de: ${nombreResponsable(e.responsable ?? 'otra')}.`);
  if (e.declaracionPago === true) l.push('Plazo para declaraciones o pago de contribuciones (las vacaciones del SAT cuentan como hábiles).');
  l.push('');
  for (const p of r.pasos) l.push(`- ${p.titulo}: ${formatoLargo(p.fecha)}. ${p.fundamento}.`);
  l.push('');
  l.push(`VENCIMIENTO: ${formatoLargo(r.vencimiento)}.`);
  if (r.ampliado) {
    l.push(
      `Si además se confirman los días por verificar (${r.ampliado.dias.map((d) => formatoCorto(d.fecha)).join(', ')}), vencería el ${formatoLargo(r.ampliado.vencimiento)}. Usa la fecha anterior mientras no se confirmen.`,
    );
  }
  for (const x of r.estrictas) l.push(`Lectura más estricta: vencería el ${formatoLargo(x.vencimiento)}. ${x.regla}`);
  for (const x of r.advertencias) l.push(`Atención: ${x}`);
  const descontados = r.filas.filter((f) => f.roles.includes('descontado') && f.motivos.some((m) => m.tipo !== 'fin_de_semana'));
  if (descontados.length > 0) {
    l.push('');
    l.push('Días inhábiles descontados (además de sábados y domingos):');
    for (const f of descontados) {
      const m = f.motivos.filter((x) => x.tipo !== 'fin_de_semana');
      l.push(`- ${formatoCorto(f.fecha)}: ${m.map((x) => `${x.motivo} (${x.fuente.publicacion ? `${x.fuente.publicacion}, ` : ''}${x.fuente.titulo})`).join('; ')}`);
    }
  }
  if (r.brechas.length > 0 || r.supuestos.length > 0) {
    l.push('');
    l.push('Por validar:');
    for (const b of [...r.brechas, ...r.supuestos]) l.push(`- ${b}`);
  }
  if (r.otrosAmbitos.length > 0) {
    l.push('');
    l.push('Días inhábiles solo para ciertas sedes, no aplicados:');
    for (const o of r.otrosAmbitos) l.push(`- ${formatoCorto(o.fecha)}: ${o.ambito}`);
  }
  l.push('');
  l.push(AVISO);
  if (enlace !== undefined) l.push(enlace);
  return l.join('\n');
}
