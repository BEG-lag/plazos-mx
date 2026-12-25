import { acto, actosDe } from '../core/actos.ts';
import { AUTORIDADES, ORDEN, autoridad } from '../core/autoridades.ts';
import type { Fila, Resultado } from '../core/calcular.ts';
import type { Motivo } from '../core/calendario.ts';
import { formatoCorto, formatoLargo } from '../core/fechas.ts';
import { AVISO, UNIDADES, estadoFila, plazoTexto } from '../core/resumen.ts';
import type { Fuente, Unidad } from '../core/tipos.ts';
import { h, replaceChildren } from './dom.ts';
import { NOTIFICADORES, type Notificador, RESPONSABLES, type Responsable } from '../core/responsable.ts';
import { surtimientosDe, usaNotificador, type Estado } from './estado.ts';

export const REPO_URL = 'https://github.com/BEG-lag/plazos-mx';
const CC_URL = 'https://concriterio.mx/';

export interface Handlers {
  onChange: (cambio: Partial<Estado>) => void;
  onAmbito: (ambito: string, marcado: boolean) => void;
  onCopiar: () => void;
  onIcs: (asunto: string) => void;
  onEnlace: () => void;
  onImprimir: () => void;
}

const BASE = import.meta.env.BASE_URL;

function ext(url: string, texto: string, cls = 'link'): HTMLAnchorElement {
  return h('a', { class: cls, href: url, target: '_blank', rel: 'noopener noreferrer' }, texto);
}

/** Resalta las etiquetas de dato sin fuente para que se vean en la app. */
function conEtiquetas(texto: string): (string | HTMLElement)[] {
  const out: (string | HTMLElement)[] = [];
  const re = /\[(BRECHA DE DATO|SUPUESTO|ESTIMADO)\]/g;
  let i = 0;
  for (const m of texto.matchAll(re)) {
    if (m.index > i) out.push(texto.slice(i, m.index));
    const tipo = m[1] ?? '';
    out.push(h('span', { class: `tag tag-${tipo === 'BRECHA DE DATO' ? 'brecha' : 'supuesto'}` }, `[${tipo}]`));
    i = m.index + m[0].length;
  }
  if (i < texto.length) out.push(texto.slice(i));
  return out;
}

// ------------------------------------------------------------------ header / footer

export function renderHeader(root: HTMLElement): void {
  replaceChildren(
    root,
    h('a', { class: 'skip', href: '#main' }, 'Saltar al contenido'),
    h(
      'div',
      { class: 'wrap top' },
      h('a', { class: 'marca', href: CC_URL }, h('img', { src: `${BASE}concriterio-claro.svg`, alt: '', width: 33, height: 23 }), h('span', {}, 'Con Criterio')),
      h(
        'a',
        { class: 'pvk', href: 'https://pivotek.mx', title: 'PIVOTEK' },
        h('img', { class: 'pvk-logo', src: `${BASE}pivotek-logotipo-naranja.svg`, alt: 'PIVOTEK', width: 90, height: 34 }),
        h('img', { class: 'pvk-iso', src: `${BASE}pivotek-isotipo-naranja.svg`, alt: 'PIVOTEK', width: 21, height: 24 }),
      ),
      h(
        'nav',
        { class: 'menu', 'aria-label': 'Con Criterio' },
        h('a', { href: `${CC_URL}#herramientas` }, 'Herramientas'),
        h('a', { href: `${CC_URL}#guias` }, 'Guías'),
        h('a', { href: `${CC_URL}acerca/` }, 'Acerca'),
      ),
      ext(REPO_URL, 'Código', 'btn btn-ghost btn-sm'),
    ),
  );
}

/** Qué significan las marcas y dónde reportar un error. */
function lineaPorValidar(): HTMLElement {
  return h(
    'span',
    { class: 'linea-validar' },
    'Lo marcado [SUPUESTO] o "por validar" es la lectura de esta herramienta y todavía no lo revisa un abogado. Si ves un error, ',
    ext(`${REPO_URL}/issues/new`, 'repórtalo en GitHub'),
    ' (es público y pide cuenta), sin poner tus datos personales.',
  );
}

export function renderHero(root: HTMLElement): void {
  replaceChildren(
    root,
    h('p', { class: 'herramienta' }, h('a', { href: './' }, 'plazos·mx')),
    h('h1', {}, '¿Cuándo vence tu plazo?'),
    h(
      'p',
      { class: 'lede' },
      'Calcula plazos procesales y administrativos ante el Poder Judicial de la Federación, la SCJN, el TFJA, el SAT y el IMPI, con sus días inhábiles oficiales. Cada día que se descuenta muestra su fundamento y la publicación de donde sale.',
    ),
    h('p', { class: 'aviso', role: 'note' }, h('strong', {}, 'No constituye opinión legal. '), 'El resultado debe verificarse contra el acuerdo de la autoridad y las constancias del expediente.', lineaPorValidar()),
  );
}

export function renderFooter(root: HTMLElement, revisado: string): void {
  replaceChildren(
    root,
    h(
      'div',
      { class: 'wrap foot' },
      h('p', { class: 'disclaimer' }, AVISO),
      h('p', { class: 'small' }, `Calendarios revisados por última vez el ${formatoLargo(revisado)}. Los acuerdos nuevos del DOF entran por revisión humana, nunca solos.`),
      h(
        'p',
        { class: 'small foot-links' },
        ext(`${REPO_URL}/tree/main/data`, 'Calendarios y fuentes'),
        ext(REPO_URL, 'Código (MIT)'),
        h('span', {}, 'Hecho por Benjamín Esponda García. Su portafolio: ', ext('https://pivotek.mx', 'PIVOTEK'), ' · ', ext('https://github.com/BEG-lag', 'GitHub')),
      ),
      h(
        'p',
        { class: 'small muted' },
        'Con Criterio no es una fuente oficial: cada dato dice de dónde sale. Es el nombre comercial de Benjamín Esponda García. ',
        ext(CC_URL, 'concriterio.mx'),
        ' · ',
        ext(`${CC_URL}privacidad/`, 'Aviso de privacidad'),
      ),
    ),
  );
}

// ------------------------------------------------------------------ form

function campo(id: string, etiqueta: string, control: HTMLElement, ayuda?: (string | HTMLElement)[]): HTMLDivElement {
  return h(
    'div',
    { class: 'field' },
    h('label', { for: id }, etiqueta),
    control,
    ayuda ? h('p', { class: 'help', id: `${id}-ayuda` }, ...ayuda) : null,
  );
}

export function renderForm(root: HTMLElement, e: Estado, ambitos: string[], hd: Handlers, notificacionCambiada = false): void {
  const aut = autoridad(e.autoridad);
  const sur = aut.surtimientos.find((s) => s.id === e.notificacion) ?? aut.surtimientos[0];
  const autSel = h(
    'select',
    { id: 'f-autoridad', 'aria-describedby': 'f-autoridad-ayuda', onchange: (ev: Event) => hd.onChange({ autoridad: (ev.target as HTMLSelectElement).value as Estado['autoridad'] }) },
    ...ORDEN.map((id) => h('option', { value: id, selected: id === e.autoridad }, AUTORIDADES[id].opcion)),
  );
  const actoActual = acto(e.acto);
  const actoSel = h(
    'select',
    { id: 'f-acto', 'aria-describedby': 'f-acto-ayuda', onchange: (ev: Event) => hd.onChange({ acto: (ev.target as HTMLSelectElement).value }) },
    ...actosDe(e.autoridad).map((a) => h('option', { value: a.id, selected: a.id === e.acto }, `${a.nombre}: ${a.cantidad} ${a.unidad === 'meses' ? (a.cantidad === 1 ? 'mes' : 'meses') : 'días'}`)),
    h('option', { value: '', selected: e.acto === '' }, 'Otro plazo (lo capturo yo)'),
  );
  const notSel = h(
    'select',
    { id: 'f-notificacion', 'aria-describedby': 'f-notificacion-ayuda', onchange: (ev: Event) => hd.onChange({ notificacion: (ev.target as HTMLSelectElement).value }) },
    ...surtimientosDe(e).map((s) => h('option', { value: s.id, selected: s.id === e.notificacion }, s.nombre)),
  );
  const fecha = h('input', {
    id: 'f-fecha',
    type: 'date',
    value: e.fecha,
    min: '2026-01-01',
    max: '2027-12-31',
    required: true,
    onchange: (ev: Event) => hd.onChange({ fecha: (ev.target as HTMLInputElement).value }),
  });
  const cantidad = h('input', {
    id: 'f-cantidad',
    type: 'number',
    inputmode: 'numeric',
    min: 1,
    max: 1000,
    step: 1,
    value: e.cantidad,
    'aria-label': 'Plazo',
    oninput: (ev: Event) => hd.onChange({ cantidad: (ev.target as HTMLInputElement).value }),
  });
  const unidad = h(
    'select',
    { id: 'f-unidad', 'aria-label': 'Unidad del plazo', onchange: (ev: Event) => hd.onChange({ unidad: (ev.target as HTMLSelectElement).value as Unidad }) },
    ...(Object.keys(UNIDADES) as Unidad[]).map((u) => h('option', { value: u, selected: u === e.unidad }, UNIDADES[u].varios)),
  );
  const sat = aut.declaracionPago
    ? h(
        'fieldset',
        { class: 'checks' },
        h('legend', {}, 'Solo SAT'),
        h(
          'label',
          { class: 'check' },
          h('input', { type: 'checkbox', checked: e.declaracionPago, onchange: (ev: Event) => hd.onChange({ declaracionPago: (ev.target as HTMLInputElement).checked }) }),
          h('span', {}, 'Es un plazo para presentar declaraciones o pagar contribuciones (las vacaciones del SAT cuentan como hábiles, CFF art. 12)'),
        ),
        h(
          'label',
          { class: 'check' },
          h('input', { type: 'checkbox', checked: e.pagoBancos, disabled: !e.declaracionPago, onchange: (ev: Event) => hd.onChange({ pagoBancos: (ev.target as HTMLInputElement).checked }) }),
          h('span', {}, 'El pago se hace en banco autorizado (si vence en viernes, se prorroga al hábil siguiente). Solo aplica a plazos de pago'),
        ),
      )
    : null;
  const notificador = usaNotificador(e)
    ? campo(
        'f-notificador',
        '¿Quién te notificó el acto?',
        h(
          'select',
          { id: 'f-notificador', 'aria-describedby': 'f-notificador-ayuda', onchange: (ev: Event) => hd.onChange({ notificador: (ev.target as HTMLSelectElement).value as Notificador }) },
          ...(Object.keys(NOTIFICADORES) as Notificador[]).map((x) => h('option', { value: x, selected: x === e.notificador }, NOTIFICADORES[x])),
        ),
        ['La notificación surte efectos el siguiente día hábil de esa autoridad, no del tribunal donde demandas. Si fue el INFONAVIT, el IMSS, la CONAGUA, Aduanas o una autoridad local, elige "Otra": pueden tener su propio calendario. En ese caso se toma el siguiente día de lunes a viernes. Si la ley del acto dice que surte el mismo día (por ejemplo, la LFPA), elígelo en el tipo de notificación. Con el IMPI la app ya aplica su regla: el mismo día, salvo la Gaceta.'],
      )
    : null;
  const responsable =
    actoActual?.porResponsable === true
      ? h(
          'fieldset',
          { class: 'checks' },
          h('legend', {}, 'Autoridad responsable'),
          campo(
            'f-responsable',
            '¿Ante quién presentas la demanda?',
            h(
              'select',
              { id: 'f-responsable', 'aria-describedby': 'f-responsable-ayuda', onchange: (ev: Event) => hd.onChange({ responsable: (ev.target as HTMLSelectElement).value as Responsable }) },
              ...(Object.keys(RESPONSABLES) as Responsable[]).map((x) => h('option', { value: x, selected: x === e.responsable }, RESPONSABLES[x])),
            ),
            ['Se descuentan los días en que esta autoridad suspendió labores, no los del tribunal colegiado.'],
          ),
          campo(
            'f-dias',
            e.responsable === 'otra' ? 'Días en que suspendió labores' : 'Otros días en que suspendió labores (opcional)',
            h('input', {
              id: 'f-dias',
              type: 'text',
              autocomplete: 'off',
              maxlength: 2000,
              value: e.diasResponsable,
              placeholder: '02/11/2026, 16/12/2026 a 04/01/2027',
              'aria-describedby': 'f-dias-ayuda',
              onchange: (ev: Event) => hd.onChange({ diasResponsable: (ev.target as HTMLInputElement).value }),
            }),
            ['Fechas día/mes/año separadas por comas, o periodos con "a". Tómalos del acuerdo de la autoridad o de su certificación.'],
          ),
        )
      : null;
  const delPjf = e.autoridad === 'pjf' && !(actoActual?.porResponsable === true && e.responsable === 'tfja');
  const amb =
    ambitos.length > 0
      ? h(
          'fieldset',
          { class: 'checks ambitos' },
          h('legend', {}, delPjf ? 'Días propios de tu órgano' : 'Días propios de tu sede o sala'),
          h(
            'p',
            { class: 'help' },
            delPjf
              ? 'Las vacaciones de cada juzgado son escalonadas y algunas suspensiones son solo para un circuito. Marca solo lo que aplica a tu órgano; si no lo sabes, consúltalo en el calendario de vacaciones del OAJ.'
              : 'Algunas suspensiones son solo para ciertas salas, oficinas o sistemas. Marca solo las que aplican a tu asunto.',
          ),
          ...ambitos.map((a) =>
            h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: e.ambitos.includes(a), onchange: (ev: Event) => hd.onAmbito(a, (ev.target as HTMLInputElement).checked) }), h('span', {}, a)),
          ),
        )
      : null;
  replaceChildren(
    root,
    h(
      'form',
      { class: 'card form', novalidate: true, onsubmit: (ev: Event) => ev.preventDefault(), 'aria-label': 'Datos del plazo' },
      h('h2', {}, 'Datos'),
      campo('f-autoridad', 'Autoridad', autSel, [aut.materia]),
      campo(
        'f-acto',
        '¿Qué vas a presentar?',
        actoSel,
        actoActual
          ? [actoActual.fundamento, '. ', ext(actoActual.url, 'Texto de la ley'), ...(actoActual.nota ? [' ', ...conEtiquetas(actoActual.nota)] : [])]
          : ['Captura abajo el plazo que fija la ley o el acuerdo.'],
      ),
      campo('f-notificacion', 'Tipo de notificación', notSel, sur ? [...(notificacionCambiada ? [h('strong', {}, 'Cambió al elegir el acto: revísalo. ')] : []), sur.fundamento, ...(sur.nota ? [' ', ...conEtiquetas(sur.nota)] : [])] : undefined),
      notificador,
      campo('f-fecha', sur?.fecha ?? 'Fecha', fecha),
      h(
        'div',
        { class: 'field' },
        h('label', { for: 'f-cantidad' }, 'Plazo'),
        h('div', { class: 'row' }, cantidad, unidad),
        h('p', { class: 'help' }, actoActual?.mismoDia !== undefined ? 'Cámbialo solo si la ley fija otro plazo para tu caso.' : 'Si cambias el plazo, pasa a "Otro plazo".'),
      ),
      responsable,
      sat,
      amb,
    ),
  );
}

// ------------------------------------------------------------------ result

function fuenteLink(f: Fuente): HTMLElement {
  return ext(f.url, f.publicacion ?? 'fuente');
}

function motivoNodo(m: Motivo): HTMLElement {
  if (m.tipo === 'fin_de_semana') return h('span', { class: 'muted' }, m.motivo);
  return h(
    'span',
    {},
    m.motivo,
    m.ambito !== undefined ? h('span', { class: 'chip' }, m.ambito) : null,
    m.estatus === 'por_verificar' ? h('span', { class: 'chip chip-warn' }, 'por verificar') : null,
    h('span', { class: 'fuente' }, ' · ', m.fuente.titulo, m.fuente.publicacion ? ' · ' : ' ', fuenteLink(m.fuente)),
  );
}

function filaClase(f: Fila): string {
  if (f.roles.includes('vencimiento')) return 'r-vence';
  if (f.roles.includes('surte') || f.roles.includes('notificacion') || f.roles.includes('hecha')) return 'r-hito';
  if (!f.habil) return 'r-inhabil';
  return 'r-cuenta';
}

function desglose(r: Resultado): HTMLElement {
  const filas = r.filas.map((f) =>
    h(
      'tr',
      { class: filaClase(f) },
      h('td', { class: 'mono nowrap' }, formatoCorto(f.fecha)),
      h('td', { class: 'estado' }, estadoFila(f)),
      h(
        'td',
        { class: 'motivo' },
        f.habil ? (f.roles.includes('computado') || f.roles.includes('natural') ? h('span', { class: 'muted' }, f.roles.includes('natural') ? 'Corre (natural)' : 'Hábil') : h('span', { class: 'muted' }, 'Hábil')) : null,
        ...f.motivos.map((m) => h('div', {}, motivoNodo(m))),
        ...f.avisos.map((a) => h('div', { class: 'aviso-fila' }, a)),
      ),
    ),
  );
  return h(
    'details',
    { class: 'card', open: r.filas.length <= 60 },
    h('summary', {}, h('h2', { class: 'inline' }, `Desglose día por día (${r.filas.length} días)`)),
    h(
      'div',
      { class: 'table-wrap', tabindex: 0, role: 'region', 'aria-label': 'Desglose día por día' },
      h('table', { class: 'tabla' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Fecha'), h('th', { scope: 'col' }, 'Cómputo'), h('th', { scope: 'col' }, 'Por qué'))), h('tbody', {}, ...filas)),
    ),
  );
}

/** Barra fija en celular: el resultado queda abajo del formulario. */
export function renderBarra(root: HTMLElement, r: Resultado | { error: string }): void {
  if ('error' in r) {
    replaceChildren(root);
    root.hidden = true;
    return;
  }
  root.hidden = false;
  replaceChildren(root, h('a', { href: '#res-titulo', class: 'barra-link' }, h('span', { class: 'muted' }, 'Vence '), h('strong', {}, formatoCorto(r.vencimiento)), h('span', { 'aria-hidden': 'true' }, ' ↓')));
}

export function renderResult(root: HTMLElement, r: Resultado | { error: string }, hd: Handlers): void {
  if ('error' in r) {
    replaceChildren(root, h('div', { class: 'card error', role: 'alert' }, r.error));
    return;
  }
  const aut = autoridad(r.entrada.autoridad);
  const inhabilesNoFin = r.filas.filter((f) => f.roles.includes('descontado') && f.motivos.some((m) => m.tipo !== 'fin_de_semana')).length;
  replaceChildren(
    root,
    h(
      'section',
      { class: 'card result', 'aria-labelledby': 'res-titulo' },
      h('h2', { id: 'res-titulo' }, 'Vencimiento'),
      h('p', { class: 'vence' }, formatoLargo(r.vencimiento)),
      h(
        'p',
        { class: 'sub' },
        `${r.entrada.acto !== undefined ? `${acto(r.entrada.acto)?.nombre ?? ''}: ` : ''}${plazoTexto(r.entrada.cantidad, r.entrada.unidad)} ante ${aut.corto}. `,
        r.entrada.unidad === 'habiles' ? `No contaron ${r.descontados} días: ${r.descontados - inhabilesNoFin} sábados y domingos, y ${inhabilesNoFin} inhábiles por ley o acuerdo.` : '',
      ),
      r.advertencias.length > 0
        ? h('div', { class: 'callout warn' }, h('strong', {}, 'Revisa antes de usar esta fecha'), h('ul', {}, ...r.advertencias.map((x) => h('li', {}, x))))
        : null,
      r.ampliado
        ? h(
            'div',
            { class: 'callout warn' },
            h('strong', {}, `Si además se confirman ${r.ampliado.dias.length === 1 ? 'el día por verificar' : `los ${r.ampliado.dias.length} días por verificar`}, vencería el ${formatoLargo(r.ampliado.vencimiento)}.`),
            h('p', {}, 'Mientras no se confirmen con la fuente oficial, usa la fecha de arriba, que es la más temprana.'),
            h('ul', {}, ...r.ampliado.dias.map((d) => h('li', {}, `${formatoCorto(d.fecha)}: `, ...conEtiquetas(d.motivo)))),
          )
        : null,
      r.estrictas.length > 0
        ? h(
            'div',
            { class: 'callout warn' },
            h('strong', {}, 'Lectura más estricta de la ley'),
            h('p', {}, 'La regla usada es la que se considera correcta, pero hay una lectura posible que adelantaría el vencimiento. Si no quieres correr el riesgo, presenta a más tardar en esta fecha:'),
            h('ul', {}, ...r.estrictas.map((x) => h('li', {}, h('strong', {}, formatoLargo(x.vencimiento)), '. ', x.regla))),
          )
        : null,
      r.brechas.length > 0 ? h('div', { class: 'callout brecha' }, h('strong', {}, 'Datos que faltan'), h('ul', {}, ...r.brechas.map((b) => h('li', {}, ...conEtiquetas(b))))) : null,
      r.otrosAmbitos.length > 0
        ? h(
            'div',
            { class: 'callout info' },
            h('strong', {}, 'En el periodo hay días inhábiles solo para ciertas sedes u órganos'),
            h('p', {}, 'No se descontaron. Si alguno es el tuyo, márcalo en "Días propios" y el cálculo se actualiza.'),
            h('ul', {}, ...r.otrosAmbitos.slice(0, 12).map((o) => h('li', {}, `${formatoCorto(o.fecha)}: ${o.ambito}`)), r.otrosAmbitos.length > 12 ? h('li', {}, `y ${r.otrosAmbitos.length - 12} más`) : null),
          )
        : null,
      h(
        'div',
        { class: 'ics' },
        h('label', { for: 'f-asunto' }, 'Expediente o asunto (opcional, solo va al archivo de calendario)'),
        h('input', { id: 'f-asunto', type: 'text', maxlength: 120, autocomplete: 'off', placeholder: 'p. ej. Amparo 123/2026' }),
      ),
      h(
        'div',
        { class: 'actions' },
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn-primary',
            onclick: () => {
              const i = document.getElementById('f-asunto');
              hd.onIcs(i instanceof HTMLInputElement ? i.value : '');
            },
          },
          'Agregar a mi calendario (.ics)',
        ),
        h('button', { type: 'button', class: 'btn', onclick: hd.onCopiar }, 'Copiar resumen'),
        h('button', { type: 'button', class: 'btn', onclick: hd.onEnlace }, 'Copiar enlace'),
        h('button', { type: 'button', class: 'btn', onclick: hd.onImprimir }, 'Imprimir'),
      ),
    ),
    h(
      'section',
      { class: 'card', 'aria-labelledby': 'pasos-titulo' },
      h('h2', { id: 'pasos-titulo' }, 'Cómo se calculó'),
      h('ol', { class: 'pasos' }, ...r.pasos.map((p) => h('li', {}, h('span', { class: 'paso-t' }, p.titulo), h('span', { class: 'paso-f mono' }, formatoLargo(p.fecha)), h('span', { class: 'paso-x' }, ...conEtiquetas(p.fundamento))))),
      r.supuestos.length > 0 ? h('div', { class: 'callout supuesto' }, h('strong', {}, 'Reglas por validar'), h('ul', {}, ...r.supuestos.map((s) => h('li', {}, ...conEtiquetas(s))))) : null,
    ),
    desglose(r),
    h(
      'section',
      { class: 'card', 'aria-labelledby': 'fuentes-titulo' },
      h('h2', { id: 'fuentes-titulo' }, 'Fuentes de los días descontados'),
      r.fuentes.length === 0
        ? h('p', { class: 'muted' }, 'Solo se descontaron sábados y domingos.')
        : h('ul', { class: 'fuentes' }, ...r.fuentes.map((f) => h('li', {}, f.titulo, f.publicacion ? `, ${f.publicacion}` : '', '. ', ext(f.url, f.url.replace(/^https:\/\//, ''))))),
      h('p', { class: 'small muted' }, 'Verifica también en: ', ext(aut.verificarEn.url, aut.verificarEn.titulo), '.'),
    ),
  );
}
