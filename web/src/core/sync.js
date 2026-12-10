/* Sincronización con un repositorio privado de GitHub (data.json). Mismo formato y clave que antes. */
import { S, KEY, replaceState, emit, onSave } from './core.js';

const SYNC_KEY = 'nurvia-sync';
const ARR_KEYS = ['tx', 'clients', 'projects', 'debts', 'accounts', 'sources', 'rules', 'categories', 'fixedExp'];
export let SY = (() => { try { return JSON.parse(localStorage.getItem(SYNC_KEY)); } catch { return null; } })();
export let syncState = SY ? 'idle' : 'off';
let syncTimer = null, syncing = false;
let notify = () => {};
export const setSyncNotifier = fn => { notify = fn; };

const saveSY = () => localStorage.setItem(SYNC_KEY, JSON.stringify(SY));
const setState = s => { syncState = s; emit(); };
const docOf = st => { const d = JSON.parse(JSON.stringify(st)); delete d.month; return d; };
const b64e = str => { const b = new TextEncoder().encode(str); let s2 = ''; for (let i = 0; i < b.length; i += 0x8000) s2 += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s2); };
const b64d = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));

async function gh(method, body) {
  const r = await fetch(`https://api.github.com/repos/${SY.repo}/contents/data.json${method === 'GET' ? '?ref=main&t=' + Date.now() : ''}`, {
    method, cache: 'no-store', headers: { Authorization: `Bearer ${SY.token}`, Accept: 'application/vnd.github+json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (method === 'GET' && r.status === 404) return null;
  if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; throw e; }
  return r.json();
}

export function mergeDocs(base, loc, rem) {
  base = base || {}; const out = { ...rem };
  const changed = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
  for (const k of Object.keys(loc)) if (!ARR_KEYS.includes(k)) out[k] = changed(loc[k], base[k]) ? loc[k] : (k in rem ? rem[k] : loc[k]);
  for (const k of ARR_KEYS) {
    const B = new Map((base[k] || []).map(x => [x.id, x])), L = new Map((loc[k] || []).map(x => [x.id, x])), Rm = new Map((rem[k] || []).map(x => [x.id, x]));
    const order = [...(rem[k] || []).map(x => x.id), ...(loc[k] || []).map(x => x.id).filter(id => !Rm.has(id))];
    const res = [];
    for (const id of order) {
      const l = L.get(id), r = Rm.get(id), b = B.get(id);
      if (b && (!l || !r)) { if ((l && changed(l, b)) || (r && changed(r, b))) res.push(l || r); continue; } // borrado en un lado (salvo que el otro lo editó)
      if (l && r) res.push(!b ? l : (changed(l, b) ? l : r)); else res.push(l || r);
    }
    if (k === 'rules' && changed((loc.rules || []).map(x => x.id), (base.rules || []).map(x => x.id))) { const idx = id => { const i = (loc.rules || []).findIndex(x => x.id === id); return i < 0 ? 999 : i; }; res.sort((a, b2) => idx(a.id) - idx(b2.id)); }
    out[k] = res;
  }
  return out;
}

export async function syncNow(manual) {
  if (!SY || syncing) return; syncing = true; setState('busy');
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const remote = await gh('GET');
      let sha = remote?.sha;
      if (remote && SY.prev && sha === SY.prev && SY.sha) sha = SY.sha; // GitHub devolvió una copia vieja (caché)
      if (remote && sha !== SY.sha) {
        const rdoc = JSON.parse(b64d(remote.content));
        const merged = mergeDocs(SY.base, docOf(S), rdoc);
        const month = S.month; replaceState({ ...merged, month });
        localStorage.setItem(KEY, JSON.stringify(S));
        SY.sha = sha; SY.base = rdoc; saveSY();
        emit();
      }
      const local = docOf(S);
      if (remote && JSON.stringify(local) === JSON.stringify(SY.base)) break;
      try {
        local.updatedAt = Date.now();
        const res = await gh('PUT', { message: 'NURVIA sync', content: b64e(JSON.stringify(local)), branch: 'main', ...(sha ? { sha } : {}) });
        SY.prev = sha || null; SY.sha = res.content.sha; SY.base = local; S.updatedAt = local.updatedAt; localStorage.setItem(KEY, JSON.stringify(S)); saveSY();
        break;
      } catch (e) { if ((e.status === 409 || e.status === 422) && attempt < 2) { SY.sha = null; continue; } throw e; }
    }
    SY.last = Date.now(); saveSY(); setState('ok');
    if (manual) notify('Sincronizado');
  } catch (e) {
    setState('err'); console.warn('sync', e);
    if (manual || e.status === 401) notify(e.status === 401 ? 'Token inválido o vencido: revisa Ajustes, Sincronización' : 'No se pudo sincronizar. Revisa tu conexión');
  } finally { syncing = false; emit(); }
}
export function scheduleSync() { if (!SY) return; clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(), 1500); }
export async function connectSync(repo, token) {
  SY = { repo, token, sha: null, base: null }; saveSY(); setState('idle');
  await syncNow(true);
}
export function disconnectSync() { SY = null; localStorage.removeItem(SYNC_KEY); setState('off'); }

let started = false;
export function startSync() {
  if (started) return; started = true;
  onSave(scheduleSync);
  if (SY) { syncNow(); setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 60000); }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
}
