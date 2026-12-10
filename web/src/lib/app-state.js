/* Estado de la interfaz: vista actual (hash), hoja abierta y avisos. */
import { useSyncExternalStore } from 'react';
import { toast as sonner } from 'sonner';
import confetti from 'canvas-confetti';
import { subscribe as subData, getVersion } from '@/core/core.js';

/* ---- datos: vuelve a pintar cuando cambian ---- */
export const useData = () => useSyncExternalStore(subData, getVersion);

/* ---- tienda mínima para la UI ---- */
function createStore(initial) {
  let state = initial; const ls = new Set();
  return {
    get: () => state,
    set: patch => { state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }; ls.forEach(f => f()); },
    sub: f => { ls.add(f); return () => ls.delete(f); },
  };
}

const [hv, hid] = (location.hash.slice(1) || 'inicio').split('/');
export const ui = createStore({ view: hv || 'inicio', projectId: hid || null, peopleTab: 'proyectos', debtTab: 'medeben', txFilter: 'todo', memberFilter: 'todos' });
export const useUI = () => useSyncExternalStore(ui.sub, ui.get);

export function go(view, id, tab) {
  const cur = ui.get();
  const same = cur.view === view && (!id || id === cur.projectId);
  closeSheet();
  ui.set({ view, ...(id ? { projectId: id } : {}), ...(tab ? { debtTab: tab } : {}) });
  const h = view === 'proyecto' ? `proyecto/${id || cur.projectId}` : view;
  if (location.hash.slice(1) !== h) { if (view === 'proyecto' && !same) history.pushState(null, '', '#' + h); else history.replaceState(null, '', '#' + h); }
  if (!same) window.scrollTo({ top: 0 });
}
window.addEventListener('popstate', () => {
  const [v, id] = (location.hash.slice(1) || 'inicio').split('/');
  ui.set({ view: v, ...(id ? { projectId: id } : {}) }); closeSheet();
});

/* ---- hojas (Vaul en el teléfono, diálogo en PC) ---- */
export const sheets = createStore({ open: false, key: 0, render: null });
export const useSheet = () => useSyncExternalStore(sheets.sub, sheets.get);
/** abre una hoja: render es una función que devuelve el contenido */
export function openSheet(render) { sheets.set(s => ({ open: true, key: s.key + 1, render })); }
export function closeSheet() { if (sheets.get().open) sheets.set({ open: false }); }

/* ---- avisos: isla en PC, Sonner en el teléfono ---- */
export const island = createStore({ msg: null, tone: 'ok', n: 0 });
export const useIsland = () => useSyncExternalStore(island.sub, island.get);
const isDesk = () => matchMedia('(min-width: 900px)').matches;
let islTimer;
export function toast(msg, burst) {
  if (burst) { try { navigator.vibrate?.(12); } catch { /* sin vibración */ } celebrate(); }
  if (isDesk()) {
    island.set(s => ({ msg, n: s.n + 1 }));
    clearTimeout(islTimer); islTimer = setTimeout(() => island.set({ msg: null }), 2600);
  } else sonner(msg);
}
export function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  confetti({ particleCount: 70, spread: 62, startVelocity: 34, origin: { y: 0.75 }, colors: ['#f3ead7', '#e5bf63', '#60a5fa', '#4ade80'], scalar: 0.9, ticks: 180 });
}

export const useMedia = q => useSyncExternalStore(
  f => { const m = matchMedia(q); m.addEventListener('change', f); return () => m.removeEventListener('change', f); },
  () => matchMedia(q).matches,
);
