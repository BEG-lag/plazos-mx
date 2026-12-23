import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './styles.css';
import { calcular, ErrorEntrada, type Resultado } from '../core/calcular.ts';
import { diasPara } from '../core/responsable.ts';
import { CALENDARIOS } from '../core/datos.ts';
import { crear } from '../core/fechas.ts';
import { resumen } from '../core/resumen.ts';
import { generarIcs, nombreArchivo } from '../core/ics.ts';
import { aEntrada, aHash, aplicar, deHash, estadoInicial, type Estado } from './estado.ts';
import { renderBarra, renderFooter, renderForm, renderHeader, renderHero, renderResult, type Handlers } from './view.ts';

function hoy(): string {
  const d = new Date();
  return crear(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

function el(id: string): HTMLElement {
  const x = document.getElementById(id);
  if (!x) throw new Error(`Falta #${id}`);
  return x;
}

let estado: Estado = deHash(location.hash, estadoInicial(hoy()));
let ultimo: Resultado | null = null;

function anunciar(texto: string): void {
  el('live').textContent = texto;
}

async function copiar(texto: string, ok: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(texto);
    anunciar(ok);
  } catch {
    window.prompt('Copia el texto:', texto);
  }
}

const handlers: Handlers = {
  onChange(cambio) {
    const antes = estado.notificacion;
    estado = aplicar(estado, cambio);
    const notificacionCambiada = cambio.acto !== undefined && estado.notificacion !== antes;
    // Redibuja el formulario solo si cambia lo que él ofrece; al teclear el plazo no, para no perder el foco.
    render(cambio.autoridad !== undefined || cambio.acto !== undefined || cambio.notificacion !== undefined || cambio.declaracionPago !== undefined || cambio.responsable !== undefined, notificacionCambiada);
    if (notificacionCambiada) anunciar('El tipo de notificación cambió con el acto elegido: revísalo.');
    const sel = document.getElementById('f-acto');
    if (sel instanceof HTMLSelectElement && sel.value !== estado.acto) {
      sel.value = estado.acto;
      const ayuda = document.getElementById('f-acto-ayuda');
      if (ayuda) ayuda.textContent = 'Captura abajo el plazo que fija la ley o el acuerdo.';
    }
  },
  onAmbito(ambito, marcado) {
    const s = new Set(estado.ambitos);
    if (marcado) s.add(ambito);
    else s.delete(ambito);
    estado = { ...estado, ambitos: [...s] };
    render(false);
  },
  onCopiar() {
    if (ultimo) void copiar(resumen(ultimo, location.href), 'Resumen copiado.');
  },
  onIcs(asunto) {
    if (!ultimo) return;
    const ics = generarIcs(ultimo, { asunto, enlace: location.href, ahora: new Date() });
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreArchivo(ultimo);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
    anunciar('Archivo de calendario descargado.');
  },
  onEnlace() {
    void copiar(location.href, 'Enlace copiado.');
  },
  onImprimir() {
    window.print();
  },
};

function render(redibujarForm: boolean, notificacionCambiada = false): void {
  history.replaceState(null, '', aHash(estado));
  if (redibujarForm) renderForm(el('form-root'), estado, diasPara(estado.autoridad, estado.acto === '' ? undefined : estado.acto, estado.responsable, [], CALENDARIOS).ambitos(), handlers, notificacionCambiada);
  const entrada = aEntrada(estado);
  if ('error' in entrada) {
    ultimo = null;
    renderResult(el('result-root'), entrada, handlers);
    renderBarra(el('barra'), entrada);
    return;
  }
  try {
    ultimo = calcular(entrada, CALENDARIOS);
    renderResult(el('result-root'), ultimo, handlers);
    renderBarra(el('barra'), ultimo);
  } catch (err) {
    ultimo = null;
    const error = { error: err instanceof ErrorEntrada ? err.message : 'No se pudo calcular con esos datos.' };
    renderResult(el('result-root'), error, handlers);
    renderBarra(el('barra'), error);
  }
}

renderHeader(el('header-root'));
renderHero(el('hero-root'));
renderFooter(el('footer-root'), CALENDARIOS.map((c) => c.revisado).sort().at(-1) ?? '2026-12-14');
render(true);
window.addEventListener('hashchange', () => {
  estado = deHash(location.hash, estado);
  render(true);
});
