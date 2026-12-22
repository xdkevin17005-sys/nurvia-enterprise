/* NURVIA Enterprise — lógica y datos. Mismo formato que la versión anterior (clave 'nubia-v1') para que el MCP y la sincronización sigan funcionando. */

/* ================= utilidades ================= */
export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-5);
export const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
export const num = v => r2(parseFloat(String(v ?? '').replace(',', '.')) || 0);
/** sin redondear: unidades de cripto o acciones fraccionadas (0,00012 BTC) */
export const numx = v => parseFloat(String(v ?? '').replace(',', '.')) || 0;
export const money = n => (n < -0.004 ? '-' : '') + '$' + Math.abs(n || 0).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
export const parseDate = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
export const shiftMonth = (ym, d) => { const [y, m] = ym.split('-').map(Number); const dt = new Date(y, m - 1 + d, 1); return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`; };
export const ymOf = iso => { const d = parseDate(iso); const ym = iso.slice(0, 7); return d.getDate() < ((S && S.cutDay) || 5) ? shiftMonth(ym, -1) : ym; };
export const periodRange = ym => { const c = S.cutDay || 5; const [y, m] = ym.split('-').map(Number); const a = new Date(y, m - 1, c), b = new Date(y, m, c - 1); const f = d => d.toLocaleDateString('es-EC', { day: 'numeric', month: 'short' }); return `${f(a)} – ${f(b)}`; };
export const fmtDate = iso => parseDate(iso).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' });
export const fmtDay = iso => {
  const t = todayISO(); if (iso === t) return 'Hoy';
  const y = new Date(parseDate(t) - 864e5); const yi = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  if (iso === yi) return 'Ayer';
  const s = parseDate(iso).toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
  return s[0].toUpperCase() + s.slice(1);
};
export const monthLabel = ym => { const [y, m] = ym.split('-').map(Number); const s = new Date(y, m - 1, 1).toLocaleDateString('es-EC', { month: 'long', year: 'numeric' }).replace(' de ', ' '); return s[0].toUpperCase() + s.slice(1); };
export const isoAdd = (iso, freq, k) => {
  const d = parseDate(iso);
  if (freq === 'semanal') d.setDate(d.getDate() + 7 * k);
  else if (freq === 'quincenal') d.setDate(d.getDate() + 15 * k);
  else d.setMonth(d.getMonth() + k);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
export const PALETTE = ['#0a84ff', '#ffd60a', '#64d2ff', '#ff453a', '#bf5af2', '#63e6e2', '#ff9f0a', '#ff375f', '#30d158', '#5e5ce6'];
/* colores anteriores → colores del sistema de Apple */
const APPLE = { '#4d8dff': '#0a84ff', '#f2c45a': '#ffd60a', '#74b9ff': '#64d2ff', '#ff7f6e': '#ff453a', '#b59cff': '#bf5af2', '#5fd4d0': '#63e6e2', '#ffa94d': '#ff9f0a', '#f78fb3': '#ff375f', '#5fa8ff': '#5e5ce6', '#e5bf63': '#ff9f0a' };
export const colorFor = s => PALETTE[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];
export const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/* ================= estado ================= */
export const KEY = 'nubia-v1';
export const GROUPS = {
  indispensable: { name: 'Indispensables', color: '#64d2ff', icon: '🧱' },
  necesario: { name: 'Necesarios', color: '#ff9f0a', icon: '🧰' },
  innecesario: { name: 'Innecesarios', color: '#ff453a', icon: '🎈' },
};
export const SRC_TYPES = {
  fijo: { name: 'Fijo', color: '#34d399' },
  variable: { name: 'Variable', color: '#74b9ff' },
  negocio: { name: 'Negocio', color: '#b59cff' },
  regalo: { name: 'Regalo', color: '#f78fb3' },
};
export const KIND_NAMES = { main: 'Principal', meta: 'Meta', cash: 'Efectivo', project: 'Proyecto', external: 'Externa · no suma a tu dinero' };

export function defaults() {
  return {
    version: 1,
    month: todayISO().slice(0, 7),
    accounts: [
      { id: 'principal', name: 'Cuenta principal', kind: 'main', icon: '🏦', color: '#0a84ff', goal: 0 },
      { id: 'efectivo', name: 'Efectivo', kind: 'cash', icon: '💵', color: '#64d2ff', goal: 0 },
      { id: 'estabilidad', name: 'Fondo de emergencia', kind: 'meta', icon: '🛡️', color: '#30d158', goal: 0 },
      { id: 'deudas', name: 'Fondo para deudas', kind: 'meta', icon: '🧾', color: '#ff453a', goal: 0 },
    ],
    cutDay: 1,
    fixedExp: [],
    sources: [
      { id: 's-sueldo', name: 'Sueldo', type: 'fijo', amount: 0 },
      { id: 's-negocio', name: 'Trabajos y clientes', type: 'negocio', amount: 0 },
      { id: 's-otros', name: 'Otros ingresos', type: 'variable', amount: 0 },
      { id: 's-regalo', name: 'Regalo', type: 'regalo', amount: 0 },
    ],
    rules: [
      { id: 'r-estab', name: 'Fondo de emergencia', pct: 10, accountId: 'estabilidad', on: true },
      { id: 'r-deudas', name: 'Pago de deudas', pct: 0, accountId: 'deudas', on: true },
    ],
    categories: [
      { id: 'c-aporte', name: 'Casa / arriendo', group: 'indispensable', icon: '🏠' },
      { id: 'c-comida', name: 'Comida', group: 'indispensable', icon: '🍲' },
      { id: 'c-transporte', name: 'Transporte', group: 'indispensable', icon: '🚌' },
      { id: 'c-servicios', name: 'Servicios / plan', group: 'indispensable', icon: '📱' },
      { id: 'c-salud', name: 'Salud', group: 'indispensable', icon: '💊' },
      { id: 'c-personal', name: 'Cuidado personal', group: 'necesario', icon: '💈' },
      { id: 'c-material', name: 'Material de trabajo', group: 'necesario', icon: '🛠️' },
      { id: 'c-hormiga', name: 'Gastos hormiga', group: 'innecesario', icon: '🐜' },
      { id: 'c-entret', name: 'Entretenimiento', group: 'innecesario', icon: '🎮' },
      { id: 'c-salidas', name: 'Salidas', group: 'innecesario', icon: '🍕' },
    ],
    tx: [], clients: [], projects: [], debts: [],
  };
}

export let S = null;
try { S = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('caudal-v1')) || defaults(); } catch { S = defaults(); }
export function migrate() {
  for (const k of ['tx', 'clients', 'projects', 'debts', 'accounts', 'sources', 'rules', 'categories', 'fixedExp', 'investments', 'autoRules', 'recurringIgnored']) S[k] = S[k] || [];
  if (!S.budgets) S.budgets = {}; // presupuesto mensual por categoría: { [categoryId]: monto }
  if (!S.mods) S.mods = { invest: false }; // módulos opcionales: apagados hasta que el usuario los active
  if (!S.cutDay) S.cutDay = 5; // datos antiguos: el 5 era el valor de siempre
  if (!S.carry) S.carry = {};
  if (!S.prio) S.prio = {};
  if (!S.prioLog) S.prioLog = {};
  for (const x of [...S.accounts, ...S.projects]) if (x.color && APPLE[x.color.toLowerCase()]) x.color = APPLE[x.color.toLowerCase()];
}
migrate();
S.month = ymOf(todayISO()); // cada vez que abres, arranca en el periodo actual

/* ---- suscripción para React ---- */
let version = 0;
const listeners = new Set();
export const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const getVersion = () => version;
export const emit = () => { version++; listeners.forEach(f => f()); };
let _afterSave = null;
export const onSave = fn => { _afterSave = fn; };
/** guarda en el dispositivo, programa la sincronización y avisa a la interfaz */
export function save() { localStorage.setItem(KEY, JSON.stringify(S)); _afterSave?.(); emit(); }
export function replaceState(next) { S = next; migrate(); }

/* ================= lógica ================= */
export const acc = id => S.accounts.find(a => a.id === id);
export const accName = id => acc(id)?.name || '—';
export const src = id => S.sources.find(s => s.id === id);
export const cat = id => S.categories.find(c => c.id === id);
export const client = id => S.clients.find(c => c.id === id);
export const project = id => S.projects.find(p => p.id === id);
export const debt = id => S.debts.find(d => d.id === id);

export function balances() {
  const b = Object.fromEntries(S.accounts.map(a => [a.id, 0]));
  const add = (id, v) => { if (id in b) b[id] = r2(b[id] + v); };
  for (const t of S.tx) {
    if (t.type === 'income' || t.type === 'debt_in' || t.type === 'adjust') add(t.to, t.amount);
    else if (t.type === 'expense' || t.type === 'debt_out' || t.type === 'invest') add(t.from, -t.amount); // 'invest': sale de la cuenta hacia una inversión
    else if (t.type === 'divest') add(t.to, t.amount); // 'divest': vuelve de una inversión a una cuenta
    else if (t.type === 'transfer') { add(t.from, -t.amount); add(t.to, t.amount); }
  }
  return b;
}

/* ---------- dinero de tu madre que aún guardas ----------
   Es lo que salió de su cuenta hacia las tuyas y todavía no le has entregado (saldo negativo de su cuenta).
   Sigue estando en tu banco o en tu efectivo, pero no es tuyo: no cuenta en tu total ni se puede asignar. */
export const momAccount = () => S.accounts.find(a => a.id === 'mami' && a.kind === 'external') || S.accounts.find(a => a.kind === 'external') || null;
export const momOwed = (b = balances()) => { const m = momAccount(); return m ? r2(Math.max(0, -(b[m.id] || 0))) : 0; };
/** en qué cuentas tuyas está ese dinero: primero a las que ella transfirió */
export function momReserve(b = balances()) {
  const out = {}; let left = momOwed(b); if (!left) return out;
  const mom = momAccount().id, net = {};
  for (const t of S.tx) if (t.type === 'transfer') { if (t.from === mom) net[t.to] = (net[t.to] || 0) + t.amount; else if (t.to === mom) net[t.from] = (net[t.from] || 0) - t.amount; }
  const order = S.accounts.filter(a => a.kind === 'main' || a.kind === 'cash').sort((x, y) => (net[y.id] || 0) - (net[x.id] || 0) || (x.kind === 'cash') - (y.kind === 'cash'));
  for (const a of order) { const take = r2(Math.min(left, Math.max(0, b[a.id] || 0))); if (take > 0) { out[a.id] = take; left = r2(left - take); } }
  return out;
}
/** lo que hay en una cuenta sin contar el dinero de tu madre */
const ownIn = (id, b, res) => r2(Math.max(0, (b[id] || 0) - (res[id] || 0)));
/** cómo estás con tu madre, en palabras */
export function momState(b = balances()) {
  const m = momAccount(); if (!m) return null;
  const v = r2(b[m.id] || 0);
  if (v < -0.004) return { v: r2(-v), label: 'Te queda por entregarle', text: `Te queda por entregarle ${money(-v)}` };
  if (v > 0.004) return S.tx.some(t => t.type === 'income' && t.to === m.id)
    ? { v, label: 'Tiene dinero tuyo', text: `Tiene ${money(v)} tuyos` }
    : { v, label: 'Le diste de más', text: `Le diste ${money(v)} más de lo que te envió` };
  return { v: 0, label: 'Están a mano', text: 'Están a mano: no le debes nada' };
}
export const totalOwn = (b = balances()) => r2(S.accounts.filter(a => a.kind !== 'external').reduce((s, a) => s + b[a.id], 0) - momOwed(b));

export function monthSummary(ym) {
  const txs = S.tx.filter(t => ymOf(t.date) === ym);
  const isExt = id => acc(id)?.kind === 'external';
  const viaExternal = r2(txs.filter(t => t.type === 'income' && isExt(t.to)).reduce((a, t) => a + t.amount, 0));
  const inc = txs.filter(t => t.type === 'income' && !isExt(t.to));
  const incomeA = r2(inc.reduce((a, t) => a + t.amount, 0));
  const byType = {};
  for (const t of inc) { const ty = t.projectId ? 'proyecto' : (src(t.sourceId)?.type || 'variable'); byType[ty] = r2((byType[ty] || 0) + t.amount); }
  const pr = Object.fromEntries(personalRules(ym).map(r => [r.id, r]));
  const pIds = [...new Set([...Object.keys(pr), ...txs.filter(t => t.type === 'transfer' && String(t.ruleId || '').startsWith('p-')).map(t => t.ruleId)])];
  const byRule = [...S.rules, ...pIds.map(id => pr[id] || { id, name: accName(id.slice(2)), pct: 0, accountId: id.slice(2), personal: true })]
    .map(r => ({ ...r, amount: r2(txs.filter(t => t.type === 'transfer' && t.ruleId === r.id).reduce((a, t) => a + t.amount, 0)) }));
  const dist = r2(byRule.reduce((a, r) => a + r.amount, 0));
  const neto = r2(incomeA - dist);
  const exps = txs.filter(t => t.type === 'expense');
  const spendable = t => { const k = acc(t.from)?.kind; return k === 'main' || k === 'cash' || !k; };
  const byGroup = Object.keys(GROUPS).map(g => ({ g, ...GROUPS[g], amount: r2(exps.filter(t => spendable(t) && (cat(t.categoryId)?.group || 'necesario') === g).reduce((a, t) => a + t.amount, 0)) }));
  const fromMetas = r2(exps.filter(t => !spendable(t)).reduce((a, t) => a + t.amount, 0));
  const expTotal = r2(byGroup.reduce((a, g) => a + g.amount, 0));
  return { viaExternal, incomeA, byType, byRule, dist, neto, byGroup, expTotal, fromMetas, saldo: r2(neto - expTotal) };
}

export function memberPaid(pid, cid) { return r2(S.tx.filter(t => t.type === 'income' && t.projectId === pid && t.clientId === cid).reduce((a, t) => a + t.amount, 0)); }
export function projectStats(p) {
  const total = r2(p.members.reduce((a, m) => a + (Number(m.price) || 0), 0));
  const paid = r2(p.members.reduce((a, m) => a + memberPaid(p.id, m.clientId), 0));
  return { total, paid, pending: r2(Math.max(0, total - paid)) };
}
export function clientPending(cid) {
  let pending = 0; const items = [];
  for (const p of S.projects) for (const m of p.members) if (m.clientId === cid) {
    const owe = r2(Math.max(0, (Number(m.price) || 0) - memberPaid(p.id, cid)));
    if (owe > 0) { pending += owe; items.push({ p, owe }); }
  }
  return { pending: r2(pending), items };
}
export function debtStats(d) {
  const paid = r2(d.payments.reduce((a, p) => a + p.amount, 0));
  const left = r2(Math.max(0, d.total - paid));
  let cuota = 0, next = null, overdue = false; const schedule = [];
  if (d.plan && d.plan.cuotas > 0) {
    cuota = r2(d.total / d.plan.cuotas);
    let acc2 = 0;
    for (let k = 0; k < d.plan.cuotas; k++) {
      const date = isoAdd(d.plan.start || d.date, d.plan.freq, k);
      acc2 = r2(acc2 + cuota);
      schedule.push({ n: k + 1, date, amount: cuota, done: paid + 0.009 >= acc2 });
    }
    const nx = schedule.find(s => !s.done);
    if (nx) { next = nx.date; overdue = nx.date < todayISO(); }
  } else if (d.due && left > 0) { next = d.due; overdue = d.due < todayISO(); }
  return { paid, left, cuota, next, overdue, schedule, done: left <= 0.004 };
}
/* ---- cobros: mensaje para recordar y avisos ---- */
export const GENERIC_REMINDER = 'Hola, espero que estés bien. Te escribo para recordarte, de manera cordial, que tenemos un pago pendiente. ¿Me podrías indicar en qué fecha podrás realizarlo? Quedo atento. Muchas gracias.';
export function reminderText(d) {
  const st = debtStats(d); const first = String(d.person || '').trim().split(/\s+/)[0];
  const concept = d.concept ? `, correspondiente a ${d.concept.charAt(0).toLowerCase() + d.concept.slice(1)}` : '';
  const promise = !d.due ? ' ¿Me podrías indicar en qué fecha podrás realizarlo?'
    : d.due < todayISO() ? ` Habíamos acordado el ${fmtDate(d.due)} como fecha de pago. ¿Me podrías confirmar cuándo podrás realizarlo?`
    : ` Habíamos acordado el ${fmtDate(d.due)} como fecha de pago; te lo comento solo como recordatorio.`;
  return `Hola ${first}, espero que estés bien. Te escribo para recordarte, de manera cordial, el pago pendiente de ${money(st.left)}${concept}.${promise} Quedo atento. Muchas gracias.`;
}
export const addDays = (iso, n) => { const d = parseDate(iso); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** deudas a tu favor que toca cobrar: si tiene recordatorio, cuando llega su día; si no, cuando la fecha prometida está a 2 días o ya pasó */
export function dueCollections() {
  const t = todayISO(), soon = addDays(t, 2);
  return S.debts.filter(d => d.dir === 'medeben').map(d => ({ d, st: debtStats(d) })).filter(({ d, st }) => !st.done && (d.remind ? d.remind <= t : !!st.next && st.next <= soon))
    .sort((a, b) => String(a.st.next || a.d.remind).localeCompare(String(b.st.next || b.d.remind)));
}
export function memberRows(p) {
  return p.members.map(m => {
    const c = client(m.clientId); if (!c) return null;
    const paid = memberPaid(p.id, c.id); const owe = r2(Math.max(0, (Number(m.price) || 0) - paid));
    return { m, c, paid, owe, status: owe <= 0.004 ? 'pagado' : paid > 0 ? 'abono' : 'debe' };
  }).filter(Boolean);
}

/* ---------- retiros y dinero de la madre ----------
   Todo son transferencias normales (mismo formato): lo de tu madre entra y sale de tu cuenta
   sin contar como ingreso ni gasto tuyo. Solo la comisión que pagas tú se anota como gasto. */
const mainAccountId = () => (S.accounts.find(a => a.kind === 'main') || S.accounts[0]).id;
const cashAccount = () => S.accounts.find(a => a.id === 'efectivo') || S.accounts.find(a => a.kind === 'cash') || null;
/** 'mine': retiro para ti · 'mom': retiro para tu madre · 'fromMom': ella te transfirió · null: otra cosa */
export function cashFlowKind(t) {
  if (t.type !== 'transfer' || t.ruleId) return null;
  const mom = momAccount()?.id, from = acc(t.from)?.kind, to = acc(t.to)?.kind;
  if (from === 'main' && to === 'cash') return 'mine';
  if ((from === 'main' || from === 'cash') && mom && t.to === mom) return 'mom';
  if (mom && t.from === mom && (to === 'main' || to === 'cash')) return 'fromMom';
  return null;
}
export const feeCategory = () => S.categories.find(c => norm(c.name).includes('comision')) || null;
/** registra un retiro. fee = comisión + IVA del cajero. Devuelve un texto de error o el id del retiro. */
export function addWithdrawal({ amount, forMom = false, fee = 0, feeByMom = false, date = todayISO(), note = '', from = mainAccountId() }) {
  const dest = forMom ? momAccount() : cashAccount();
  if (!dest) return { error: forMom ? 'No tienes la cuenta de tu madre' : 'No tienes una cuenta de efectivo' };
  amount = r2(amount); fee = r2(Math.max(0, fee));
  if (amount <= 0) return { error: 'Pon un monto' };
  const id = uid();
  // si tu madre cubre la comisión, sale junto con su dinero: no es gasto tuyo
  const herFee = forMom && feeByMom ? fee : 0;
  const notes = [note, herFee ? `Incluye ${money(herFee)} de comisión` : ''].filter(Boolean).join(' · ');
  S.tx.push({ id, type: 'transfer', amount: r2(amount + herFee), from, to: dest.id, date, note: notes });
  if (fee && !herFee) {
    let c = feeCategory();
    if (!c) { c = { id: uid(), name: 'Comisiones bancarias', group: 'necesario', icon: '🏦' }; S.categories.push(c); }
    // parent: si borras el retiro, su comisión se borra con él
    S.tx.push({ id: uid(), type: 'expense', amount: fee, categoryId: c.id, from, date, note: 'Comisión del retiro', parent: id });
  }
  return { id };
}
/** tu madre te transfirió: entra a tu cuenta sin contar como ingreso tuyo */
export function addFromMom({ amount, to = mainAccountId(), date = todayISO(), note = '' }) {
  const mom = momAccount();
  if (!mom) return { error: 'No tienes la cuenta de tu madre' };
  const id = uid();
  S.tx.push({ id, type: 'transfer', amount: r2(amount), from: mom.id, to, date, note });
  return { id };
}
/** totales de retiros y transferencias de tu madre en un periodo */
export function cashFlowTotals(txs) {
  const out = { mine: 0, mom: 0, fromMom: 0 };
  for (const t of txs) { const k = cashFlowKind(t); if (k) out[k] = r2(out[k] + t.amount); }
  return out;
}

export function addIncome({ amount, sourceId, projectId, clientId, to, date, note, rules }) {
  const id = uid();
  const k = acc(to)?.kind;
  S.tx.push({ id, type: 'income', amount, sourceId: sourceId || null, projectId: projectId || null, clientId: clientId || null, to, date, note: note || '', pendingDist: (k === 'cash' || k === 'main') && rules !== false });
  return id;
}
export const pendingCash = accId => S.tx.filter(t => t.type === 'income' && t.pendingDist && (!accId || t.to === accId));
/** lo que de verdad queda por distribuir: nunca más de lo que hay en la cuenta (si ya gastaste parte, eso no se reparte) */
export const pendingAvail = (accId, b = balances()) => {
  const res = momReserve(b); // el dinero de tu madre no se reparte
  return r2([...new Set(pendingCash(accId).map(t => t.to))].reduce((s, id) => s + Math.min(r2(pendingCash(id).reduce((a, t) => a + t.amount, 0)), ownIn(id, b, res)), 0));
};
export const MIN_META = 1; // tu banco: mínimo $1 para meter o sacar de una meta
export const activeRules = () => S.rules.filter(r => r.on !== false && r.pct > 0 && acc(r.accountId));
/* ---- metas personales: reparten lo que dejan las reglas fijas, con una prioridad que rota cada mes ---- */
export const PRIO_SHARE = 0.5; // la prioridad se lleva la mitad del porcentaje personal; el resto se reparte igual
/** metas sin regla fija (Diezmo, Ahorro estabilidad e Inversión quedan igual) */
export const personalMetas = () => { const fixed = new Set(S.rules.map(r => r.accountId)); return S.accounts.filter(a => a.kind === 'meta' && !fixed.has(a.id)); };
export const personalPct = () => r2(Math.max(0, 100 - activeRules().reduce((a, r) => a + Number(r.pct || 0), 0)));
const atGoal = (a, b) => a.goal > 0 && b[a.id] >= a.goal;
/** último periodo (AAAA-MM) en que la meta fue prioridad, antes de `before` */
const lastPrio = (id, before) => Object.entries(S.prioLog || {}).filter(([ym, v]) => v === id && ym < before).map(([ym]) => ym).sort().pop() || '';
/** prioridad automática: la que lleva más tiempo sin serlo; si empatan, la que va más atrás respecto a su meta */
export function autoPriority(ym = ymOf(todayISO())) {
  const b = balances(); const all = personalMetas(); if (!all.length) return null;
  const open = all.filter(a => !atGoal(a, b)); const pool = open.length ? open : all;
  const prog = a => a.goal > 0 ? b[a.id] / a.goal : b[a.id] / 1000;
  return [...pool].sort((x, y) => lastPrio(x.id, ym).localeCompare(lastPrio(y.id, ym)) || prog(x) - prog(y))[0].id;
}
/** prioridad del periodo: la que elegiste a mano, la que ya se usó este mes o la automática */
export function priorityFor(ym = ymOf(todayISO())) {
  const ids = new Set(personalMetas().map(a => a.id));
  if (S.prio?.[ym] && ids.has(S.prio[ym])) return { id: S.prio[ym], manual: true };
  if (S.prioLog?.[ym] && ids.has(S.prioLog[ym])) return { id: S.prioLog[ym], manual: false };
  return { id: autoPriority(ym), manual: false };
}
export function setPriority(id, ym = ymOf(todayISO())) { S.prio = S.prio || {}; if (id) S.prio[ym] = id; else delete S.prio[ym]; save(); }
/** reglas «virtuales» de las metas personales para este periodo */
export function personalRules(ym = ymOf(todayISO())) {
  const metas = personalMetas(); const pct = personalPct(); if (!metas.length || pct <= 0) return [];
  const pid = priorityFor(ym).id; const n = metas.length;
  return metas.map(a => {
    const w = n === 1 ? 1 : a.id === pid ? PRIO_SHARE : (1 - PRIO_SHARE) / (n - 1);
    return { id: 'p-' + a.id, name: a.name, pct: r2(pct * w), accountId: a.id, on: true, personal: true, prio: a.id === pid };
  });
}
export const distRules = () => [...activeRules(), ...personalRules()];

export function distPlan() {
  const pend = pendingCash().filter(t => acc(t.to));
  const byAcc = {}; for (const t of pend) (byAcc[t.to] = byAcc[t.to] || []).push(t);
  const ids = Object.keys(byAcc); const mainId = ids.find(id => acc(id).kind === 'main') || ids[0];
  const rules = distRules(); const carry = S.carry || {}; const bal = balances(); const res = momReserve(bal);
  const groups = ids.map(accId => {
    const pendSum = r2(byAcc[accId].reduce((a, t) => a + t.amount, 0));
    // nunca repartir más de lo que hay de verdad en la cuenta (ya gastado fuera, y sin el dinero de tu madre)
    const avail = ownIn(accId, bal, res);
    const base = r2(Math.min(pendSum, avail));
    let rows = rules.map(r => { const c = accId === mainId ? r2(carry[r.id] || 0) : 0; return { r, raw: r2(base * r.pct / 100 + c), carryIn: c }; });
    // ajusta los centavos de redondeo en la meta prioritaria (o la mayor) para que la suma cuadre exacto
    const want = r2(Math.min(avail, base + rows.reduce((a, x) => a + x.carryIn, 0)));
    const pctSum = rules.reduce((a, r) => a + Number(r.pct || 0), 0);
    const sum = r2(rows.reduce((a, x) => a + x.raw, 0));
    if (rows.length && (Math.abs(pctSum - 100) < 0.01 || sum > want)) {
      const k = rows.findIndex(x => x.r.prio) >= 0 ? rows.findIndex(x => x.r.prio) : rows.reduce((m, x, i) => x.raw > rows[m].raw ? i : m, 0);
      rows[k] = { ...rows[k], raw: r2(Math.max(0, rows[k].raw + want - sum)) };
    }
    rows = rows.map(x => ({ ...x, big: x.raw >= MIN_META }));
    const sent = r2(rows.filter(x => x.big).reduce((a, x) => a + x.raw, 0));
    return { accId, pendSum, avail, base, capped: base < pendSum, momHeld: res[accId] || 0, rows, n: byAcc[accId].length, free: r2(base - sent), limit: want };
  });
  return { pend, groups, mainId, total: r2(pend.reduce((a, t) => a + t.amount, 0)) };
}
/** recalcula en vivo: los porcentajes que editaste quedan fijos y el resto se reparte lo que falta para llegar a 100%, en proporción */
export function liveRows(g, edits = {}) {
  const key = x => `${g.accId}:${x.r.id}`;
  const isFixed = x => { const e = edits[key(x)]; return !!e && (e.on === false || e.pct !== undefined); };
  const totalPct = g.rows.reduce((a, x) => a + Number(x.r.pct || 0), 0);
  const fixedPct = g.rows.filter(isFixed).reduce((a, x) => a + (edits[key(x)].on === false ? 0 : num(edits[key(x)].pct)), 0);
  const loose = g.rows.filter(x => !isFixed(x));
  const w = loose.reduce((a, x) => a + Number(x.r.pct || 0), 0);
  const restPct = Math.max(0, totalPct - fixedPct);
  let out = g.rows.map(x => {
    const e = edits[key(x)]; const on = !(e && e.on === false);
    const pct = !on ? 0 : isFixed(x) ? num(e.pct) : (w ? restPct * x.r.pct / w : 0);
    return { x, on, pct, edited: isFixed(x), small: false };
  });
  // lo que dé menos de $1 no se transfiere: su porcentaje se reparte en ese momento entre las demás metas
  for (let guard = 0; guard < 20; guard++) {
    const amt = o => g.base * o.pct / 100 + o.x.carryIn;
    const tiny = out.filter(o => o.on && !o.small && o.pct > 0 && amt(o) < MIN_META);
    if (!tiny.length) break;
    const freed = tiny.reduce((a, o) => a + o.pct, 0);
    out = out.map(o => tiny.includes(o) ? { ...o, pct: 0, small: true } : o);
    const live = out.filter(o => o.on && !o.small && o.pct > 0);
    const recv = live.filter(o => !o.edited).length ? live.filter(o => !o.edited) : live;
    const rw = recv.reduce((a, o) => a + o.pct, 0);
    if (!rw) break;
    out = out.map(o => recv.includes(o) ? { ...o, pct: o.pct + freed * o.pct / rw } : o);
  }
  out = out.map(o => ({ ...o, pct: r2(o.pct), amount: o.on && !o.small ? r2(g.base * o.pct / 100 + o.x.carryIn) : 0 }));
  // los centavos del redondeo van a la fila mayor, para que la suma cuadre exacto con lo disponible
  const pctSum = out.reduce((a, o) => a + o.pct, 0);
  if (Math.abs(pctSum - 100) < 0.01 && out.every(o => o.on) && out.some(o => o.amount > 0)) {
    const sum = r2(out.reduce((a, o) => a + o.amount, 0));
    const k = out.reduce((m, o, i) => o.amount > out[m].amount ? i : m, 0);
    out[k] = { ...out[k], amount: r2(Math.max(0, out[k].amount + g.limit - sum)) };
  }
  const total = r2(out.reduce((a, o) => a + (o.on && !o.small ? o.amount : 0), 0));
  return { rows: out, total, pctSum: r2(pctSum), free: r2(g.limit - total), over: r2(Math.max(0, pctSum - 100, total - g.avail)) };
}
/** sel: { [`${accId}:${ruleId}`]: { on, amount } } — devuelve el total movido o un texto de error */
export function confirmDist(sel) {
  const P = distPlan(); const carry = {}; const moves = [];
  for (const g of P.groups) {
    const tot = r2(g.rows.reduce((a, x) => { const v = sel[`${g.accId}:${x.r.id}`] || { on: true, amount: x.raw }; const n = v.on ? num(v.amount) : 0; return a + (n >= MIN_META ? n : 0); }, 0));
    if (tot > g.avail + 0.004) return { error: `En ${accName(g.accId)} solo hay ${money(g.avail)}: estás repartiendo ${money(tot)}` };
  }
  for (const g of P.groups) for (const x of g.rows) {
    const v = sel[`${g.accId}:${x.r.id}`] || { on: true, amount: x.raw };
    if (!v.on) continue; // una regla omitida no se acumula
    const a = num(v.amount);
    if (a <= 0) continue;
    if (a < MIN_META) return { error: `${x.r.name}: el banco pide mínimo ${money(MIN_META)} por transferencia` };
    moves.push({ from: g.accId, r: x.r, a });
  }
  const date = todayISO(); const batch = uid();
  for (const m of moves) S.tx.push({ id: uid(), type: 'transfer', amount: m.a, from: m.from, to: m.r.accountId, date, ruleId: m.r.id, batch, note: m.r.name });
  P.pend.forEach(t => { t.pendingDist = false; });
  S.carry = carry; // ya no se acumula: lo menor a $1 se reparte entre las demás
  const pr = personalRules().find(r => r.prio);
  if (pr && moves.some(m => m.r.personal)) { S.prioLog = S.prioLog || {}; S.prioLog[ymOf(date)] = pr.accountId; }
  save();
  return { total: r2(moves.reduce((a, m) => a + m.a, 0)) };
}
export function deleteTx(id) {
  const t = S.tx.find(x => x.id === id); if (!t) return;
  if (t.type === 'invest' || t.type === 'divest') undoInvestMove(t);
  S.tx = S.tx.filter(x => x.id !== id && x.parent !== id);
  if (t.debtId) { const d = debt(t.debtId); if (d) d.payments = d.payments.filter(p => p.txId !== id); }
}
export function fixedStatus(ym) {
  return S.fixedExp.map(f => ({ f, paid: S.tx.some(t => t.type === 'expense' && t.fixedId === f.id && ymOf(t.date) === ym) }));
}
export const sortTx = list => [...list].sort((a, b) => b.date.localeCompare(a.date) || (S.tx.indexOf(b) - S.tx.indexOf(a)));

/** describe un movimiento para mostrarlo en una fila */
export function txInfo(t) {
  let ico = '•', title = '', sub = '', amt = '', tone = '';
  if (t.type === 'income') {
    const p = project(t.projectId), c = client(t.clientId), s = src(t.sourceId), j = t.debtId ? debt(t.debtId) : null;
    ico = p ? '📁' : j ? '🧩' : (s?.type === 'regalo' ? '🎁' : s?.type === 'fijo' ? '📌' : '💸');
    title = p ? `${c?.name || 'Cliente'} · ${p.name}` : j ? `${j.person} · ${j.concept || 'Trabajo único'}` : (s?.name || c?.name || 'Ingreso');
    sub = `Ingreso → ${accName(t.to)}`; amt = '+' + money(t.amount); tone = 'pos';
  } else if (t.type === 'expense') {
    const c = cat(t.categoryId); ico = c?.icon || '🧾'; title = c?.name || 'Gasto';
    sub = `${GROUPS[c?.group]?.name || 'Gasto'} · ${accName(t.from)}`; amt = '-' + money(t.amount); tone = 'neg';
  } else if (t.type === 'transfer') {
    const flow = cashFlowKind(t);
    ico = t.ruleId ? '🎯' : flow === 'mine' ? '💵' : flow === 'mom' ? '↗' : flow === 'fromMom' ? '↙' : '⇄';
    title = t.ruleId ? (t.note || 'Págate primero') : flow === 'mine' ? 'Retiro para mí' : flow === 'mom' ? 'Entregado a mi madre' : flow === 'fromMom' ? 'Me transfirió mi madre' : 'Movimiento entre cuentas';
    sub = `${accName(t.from)} → ${accName(t.to)}`; amt = money(t.amount);
    // lo de tu madre se lee de un vistazo: qué entró y qué salió
    if (flow === 'mom') { sub = acc(t.from)?.kind === 'cash' ? 'Salió de tu efectivo' : 'Salió del banco'; amt = '-' + amt; tone = 'momout'; }
    else if (flow === 'fromMom') { sub = acc(t.to)?.kind === 'cash' ? 'Entró en efectivo' : 'Entró al banco'; amt = '+' + amt; tone = 'momin'; }
  } else if (t.type === 'invest' || t.type === 'divest') {
    const h = S.investments.find(x => x.id === (t.type === 'invest' ? t.to : t.from));
    ico = '📈'; title = t.type === 'invest' ? `A inversión · ${h?.name || 'Inversión'}` : `Retiro de inversión · ${h?.name || 'Inversión'}`;
    sub = t.type === 'invest' ? `${accName(t.from)} → ${h?.name || 'Inversión'}` : `${h?.name || 'Inversión'} → ${accName(t.to)}`; amt = money(t.amount);
  } else if (t.type === 'adjust') {
    ico = '✏️'; title = t.note === 'Saldo inicial' ? 'Saldo inicial' : 'Ajuste de saldo'; sub = accName(t.to); amt = (t.amount >= 0 ? '+' : '') + money(t.amount); tone = t.amount >= 0 ? 'pos' : 'neg';
  } else if (t.type === 'debt_in' || t.type === 'debt_out') {
    const d = debt(t.debtId); ico = '🤝';
    title = d ? `${d.person}${d.concept ? ' · ' + d.concept : ''}` : 'Deuda';
    const inn = t.type === 'debt_in';
    sub = (t.kindLabel || (inn ? 'Entrada por deuda' : 'Salida por deuda')) + ' · ' + accName(inn ? t.to : t.from);
    amt = (inn ? '+' : '-') + money(t.amount); tone = inn ? 'pos' : 'neg';
  }
  if (t.note && (t.type !== 'transfer' || cashFlowKind(t))) sub += ` · ${t.note}`;
  return { ico, title, sub, amt, tone };
}

/* ---------- series para las gráficas ---------- */
const own = id => { const k = acc(id)?.kind; return !!k && k !== 'external'; };
/** efecto de un movimiento en tu dinero propio (las transferencias internas no cambian el total) */
export function txDelta(t) {
  if (t.type === 'income' || t.type === 'debt_in' || t.type === 'adjust') return own(t.to) ? t.amount : 0;
  if (t.type === 'expense' || t.type === 'debt_out') return own(t.from) ? -t.amount : 0;
  if (t.type === 'transfer') return (own(t.to) ? t.amount : 0) - (own(t.from) ? t.amount : 0);
  if (t.type === 'invest') return own(t.from) ? -t.amount : 0;
  if (t.type === 'divest') return own(t.to) ? t.amount : 0;
  return 0;
}
/** efecto de un movimiento en la cuenta de tu madre */
function momDelta(t) {
  const id = momAccount()?.id; if (!id) return 0;
  if (t.type === 'income' || t.type === 'debt_in' || t.type === 'adjust' || t.type === 'divest') return t.to === id ? t.amount : 0;
  if (t.type === 'transfer') return (t.to === id ? t.amount : 0) - (t.from === id ? t.amount : 0);
  return t.from === id ? -t.amount : 0;
}
/** saldo total día a día entre dos fechas ISO (incluidas) */
export function balanceSeries(fromISO, toISO) {
  const byDay = {}, momDay = {}; let start = 0, momStart = 0;
  for (const t of S.tx) {
    const v = txDelta(t), m = momDelta(t); if (!v && !m) continue;
    if (t.date < fromISO) { start = r2(start + v); momStart = r2(momStart + m); }
    else if (t.date <= toISO) { byDay[t.date] = r2((byDay[t.date] || 0) + v); momDay[t.date] = r2((momDay[t.date] || 0) + m); }
  }
  const out = []; let cur = start, mom = momStart;
  for (let d = fromISO; d <= toISO; d = addDays(d, 1)) { cur = r2(cur + (byDay[d] || 0)); mom = r2(mom + (momDay[d] || 0)); out.push({ date: d, v: r2(cur - Math.max(0, -mom)) }); }
  return out;
}
/** primer día del periodo (según el día de corte) */
export const periodStart = ym => `${ym}-${String(S.cutDay || 5).padStart(2, '0')}`;
export const periodEnd = ym => addDays(periodStart(shiftMonth(ym, 1)), -1);
/** ingresos y gastos de los últimos n periodos, del más antiguo al actual */
export function periodTotals(n = 6, last = ymOf(todayISO())) {
  const out = [];
  // empieza en el primer mes con datos (mínimo 3 barras) para no mostrar meses vacíos
  const first = S.tx.reduce((m, t) => { const y = ymOf(t.date); return !m || y < m ? y : m; }, '') || last;
  let span = 1; while (span < n && shiftMonth(last, -span) >= first) span++;
  n = Math.max(3, span);
  for (let k = n - 1; k >= 0; k--) {
    const ym = shiftMonth(last, -k); const txs = S.tx.filter(t => ymOf(t.date) === ym);
    out.push({ ym, inc: r2(txs.filter(t => t.type === 'income' && own(t.to)).reduce((a, t) => a + t.amount, 0)), exp: r2(txs.filter(t => t.type === 'expense').reduce((a, t) => a + t.amount, 0)), saved: r2(txs.filter(t => t.type === 'transfer' && acc(t.to)?.kind === 'meta').reduce((a, t) => a + t.amount, 0)) });
  }
  return out;
}
/** gastos del periodo por categoría, de mayor a menor */
export function expenseByCat(ym) {
  const g = {};
  for (const t of S.tx) if (t.type === 'expense' && ymOf(t.date) === ym) { const c = cat(t.categoryId); const k = c?.id || '?'; g[k] = g[k] || { name: c?.name || 'Sin categoría', ico: c?.icon || '🧾', color: GROUPS[c?.group]?.color || '#888', v: 0 }; g[k].v = r2(g[k].v + t.amount); }
  return Object.values(g).sort((a, b) => b.v - a.v);
}
/** trabajos únicos de un cliente (se guardan como cuentas por cobrar marcadas como trabajo) */
export const jobsOf = cid => S.debts.filter(d => d.job && d.clientId === cid);

export function periodReport(ym) {
  const txs = S.tx.filter(t => ymOf(t.date) === ym);
  const m = monthSummary(ym);
  const spent = r2(txs.filter(t => t.type === 'expense').reduce((a, t) => a + t.amount, 0));
  const top = (list, key, label) => { const g = {}; for (const t of list) { const k = key(t); g[k] = g[k] || { ...label(t), v: 0 }; g[k].v = r2(g[k].v + t.amount); } return Object.values(g).sort((a, b) => b.v - a.v).slice(0, 3); };
  const topExp = top(txs.filter(t => t.type === 'expense'), t => t.categoryId, t => ({ ico: cat(t.categoryId)?.icon || '🧾', name: cat(t.categoryId)?.name || 'Gasto' }));
  const topInc = top(txs.filter(t => t.type === 'income' && acc(t.to)?.kind !== 'external'), t => t.projectId || t.sourceId || (t.clientId ? '__cli' : '__otro'), t => t.projectId ? { ico: '📁', name: project(t.projectId)?.name || 'Proyecto' } : t.sourceId ? { ico: '💸', name: src(t.sourceId)?.name || 'Ingreso' } : t.clientId ? { ico: '👥', name: 'Pagos de clientes' } : { ico: '💸', name: 'Otros ingresos' });
  const topMeta = top(txs.filter(t => t.type === 'transfer' && acc(t.to)?.kind === 'meta'), t => t.to, t => ({ ico: acc(t.to)?.icon || '🎯', name: accName(t.to) }));
  return { m, spent, topExp, topInc, topMeta, n: txs.length };
}

/* ---------- registro tipo chat ---------- */
export function parseSay(text) {
  const t = spokenNumbers(norm(text));
  const m = t.match(/(\d+(?:[.,]\d{1,2})?)/); if (!m) return null;
  const has = name => { const n = norm(name).trim(); return n.length > 2 && new RegExp('\\b' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(t); };
  const mom = momAccount();
  // «retiré 20 para mi mamá con comisión 0.45 e iva 0.07»
  const fees = []; let rest = t;
  // «…y pagué 1 de comisión»: ese «pagué» es parte de la comisión, no un gasto aparte
  for (const re of [/(?:\b(?:pague|me cobraron|cobraron)\s+)?(?:comision(?:es)?|iva)(?:\s+(?:de|del|es))?\s+\$?(\d+(?:[.,]\d{1,2})?)/g, /(?:\b(?:pague|me cobraron|cobraron)\s+)?\$?(\d+(?:[.,]\d{1,2})?)\s+(?:de\s+)?(?:comision(?:es)?|iva)\b/g]) {
    rest = rest.replace(re, (_, n) => { fees.push(num(n)); return ' '; });
  }
  const main = rest.match(/(\d+(?:[.,]\d{1,2})?)/);
  // «retiré 3 de la meta viajes»: vuelve de la meta a tu cuenta, no es un gasto
  if (main && /\b(retire|retiro|retiramos|retirar|saque)\b/.test(rest) && /\bmetas?\b/.test(rest) && !/(gaste|pague|compre)/.test(rest)) {
    const meta = S.accounts.find(a => a.kind === 'meta' && (has(a.name) || norm(a.name).split(/\s+/).some(w => w.length > 3 && has(w))));
    if (meta) return { kind: 'transfer', amount: num(main[1]), from: meta.id, to: mainAccountId(), note: text.trim() };
  }
  if (/\b(retire|retiro|retiramos|retirar)\b|\bsaque\b.*\b(cajero|banco)\b/.test(t) && !/(gaste|pague|compre|\bmetas?\b|inversion)/.test(rest) && main) {
    const forMom = !!mom && /\b(mami|mama|madre)\b/.test(t);
    return { kind: 'withdraw', amount: num(main[1]), forMom, fee: r2(fees.reduce((a, x) => a + x, 0)), note: text.trim() };
  }
  const amount = num((main || m)[1]);
  const momSent = /\b(mami|mama|madre)\s+me\s+(transfi|deposit|paso|envio|mando)|\bme\s+(transfi\w*|deposit\w*|paso|envio|mando)\s+(mi\s+)?(mami|mama|madre)\b/.test(t);
  if (mom && momSent && !/regal/.test(t)) return { kind: 'fromMom', amount, to: /efectivo|cash/.test(t) ? cashAccount()?.id || mainAccountId() : mainAccountId(), note: text.trim() };
  const gift = /\bme regal(o|aron)\b/.test(t); // «mi mamá me regaló 20»: es un ingreso tuyo
  const isIncome = (gift || /(recib|entr[oa]|me pag|me dio|me transfi|me deposit|cobr|ingres|gane)/.test(t)) && !/(gaste|pague|compre)/.test(t);
  // «un regalo para mi mamá» es un gasto tuyo: no sale de la cuenta de ella
  const accWord = /efectivo|cash/.test(t) ? 'efectivo' : /mami|mama|madre/.test(t) && !gift && !/\bpara\s+(mi\s+)?(mami|mama|madre)\b/.test(t) ? mom?.id : null;
  if (isIncome) {
    const c = S.clients.find(c => has(c.name) || has(c.name.split(' ')[0]));
    let projectId = null; if (c) projectId = (S.projects.find(p => !p.archived && p.members.some(x => x.clientId === c.id) && has(p.name)) || S.projects.find(p => !p.archived && p.members.some(x => x.clientId === c.id && x.price - memberPaid(p.id, c.id) > 0)) || S.projects.find(p => p.members.some(x => x.clientId === c.id)))?.id || null;
    const sItem = !projectId && (S.sources.find(s => has(s.name)) || (/regal/.test(t) && S.sources.find(s => s.type === 'regalo')));
    const to = accWord || (projectId ? project(projectId).accountId : 'principal');
    return { kind: 'income', amount, clientId: projectId ? c.id : null, projectId, sourceId: sItem ? sItem.id : (projectId ? null : S.sources.find(s => s.type === 'variable')?.id), to, note: text.trim() };
  }
  const ar = matchAutoRule(text); // una regla automática tuya gana sobre la categoría adivinada
  const ct = S.categories.find(c => has(c.name) || norm(c.name).split(/\s+/).some(w => w.length > 3 && t.includes(w)));
  const arCat = ar && cat(ar.categoryId);
  return { kind: 'expense', amount, categoryId: arCat?.id || ct?.id || S.categories.find(c => c.group === 'innecesario')?.id, guessed: !arCat && !ct, ruleName: ar ? (ar.merchant || ar.words?.[0] || 'regla') : '', tags: [...new Set([...(ar?.tags || []), ...extractTags(text)])], merchant: ar?.merchant || '', from: accWord || 'principal', note: text.trim() };
}

export function waLink(phone, text) {
  let p = String(phone || '').replace(/\D/g, ''); if (!p) return '';
  if (p.startsWith('0')) p = '593' + p.slice(1);
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
}

/* ---------- dictado: montos dichos en palabras («cinco con cincuenta», «veinte dólares») ---------- */
const UNI = { cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900 };
export function spokenNumbers(t) {
  const words = t.split(/\s+/); const out = []; let i = 0;
  const readNum = () => { // lee «ciento veinte y cinco», «mil doscientos», «dos mil»
    let total = 0, cur = 0, used = 0;
    while (i < words.length) {
      const w = words[i];
      if (w in UNI) { cur += UNI[w]; i++; used++; }
      else if (w === 'mil' && (used || true)) { total += (cur || 1) * 1000; cur = 0; i++; used++; }
      else if (w === 'y' && used && words[i + 1] in UNI) { i++; }
      else break;
    }
    return used ? total + cur : null;
  };
  while (i < words.length) {
    const start = i; const n = readNum();
    if (n === null) { out.push(words[i]); i++; continue; }
    let val = n;
    if (/^(dolares?|usd|\$)$/.test(words[i] || '')) i++;
    if (words[i] === 'con' || (words[i] === 'y' && words[i + 1] === 'medio')) { // decimales: «con cincuenta», «y medio»
      if (words[i + 1] === 'medio') { val += 0.5; i += 2; }
      else { const save = i; i++; const c = readNum(); if (c !== null && c < 100) { val += c / 100; if (/^centavos?$/.test(words[i] || '')) i++; } else i = save; }
    }
    if (start === i - 1 && (words[start] === 'un' || words[start] === 'una') && !/^(dolar|usd)/.test(words[i] || '')) { out.push(words[start]); continue; } // «un café» no es un monto
    out.push(String(Math.round(val * 100) / 100));
  }
  return out.join(' ');
}

/* ---------- módulo opcional: inversiones y multimoneda ---------- */
export const INV_TYPES = { acciones: 'Acciones', fondos: 'ETF / fondos', cripto: 'Criptomonedas', plazo: 'Plazo fijo / póliza', inmueble: 'Bienes raíces', otro: 'Otro' };
export const invValue = x => r2((Number(x.units) || 0) * (Number(x.price) || 0) * (Number(x.fx) || 1)); // valor de mercado en USD
export const invGain = x => r2(invValue(x) - (Number(x.cost) || 0));
export const investTotal = () => (S.mods?.invest ? r2(S.investments.reduce((a, x) => a + invValue(x), 0)) : 0);

/** Balance general: activos, cuentas por cobrar, pasivos y patrimonio neto */
export function netWorth() {
  const b = balances();
  const sumK = (...k) => r2(S.accounts.filter(a => k.includes(a.kind)).reduce((x, a) => x + (b[a.id] || 0), 0));
  const liquid = sumK('main', 'cash'), saved = sumK('meta', 'project'), invest = investTotal();
  const open = dir => S.debts.filter(d => d.dir === dir).map(d => debtStats(d)).filter(st => !st.done);
  const cobrar = r2(open('medeben').reduce((x, st) => x + st.left, 0) + S.clients.reduce((x, c) => x + clientPending(c.id).pending, 0));
  const pasivos = r2(open('debo').reduce((x, st) => x + st.left, 0));
  const activos = r2(liquid + saved + invest);
  const madre = momOwed(b); // está en tus cuentas, pero es de tu madre
  return { liquid, saved, invest, activos, cobrar, pasivos, madre, neto: r2(activos + cobrar - pasivos - madre) };
}

/* ================= reglas automáticas, etiquetas y comercios ================= */
export const extractTags = text => [...new Set((String(text || '').match(/#[\p{L}\d_-]+/gu) || []).map(s => s.slice(1).toLowerCase()))];
export const parseTagList = txt => [...new Set(String(txt || '').split(/[,\s]+/).map(s => s.replace(/^#/, '').trim().toLowerCase()).filter(Boolean))];
export const splitWords = txt => [...new Set(String(txt || '').split(/[,\n]+/).map(s => s.trim()).filter(Boolean))];
/** primera regla automática (activa) cuyas palabras aparecen en el texto */
export function matchAutoRule(text) {
  const n = norm(text); if (!n) return null;
  return S.autoRules.find(r => r.on !== false && (r.words || []).some(w => { const k = norm(w).trim(); return k.length > 1 && n.includes(k); })) || null;
}
/** completa un gasto con su regla: la categoría solo si falta (o con force), etiquetas y comercio si faltan */
export function enrichExpense(t, { force = false } = {}) {
  const r = matchAutoRule([t.note, t.merchant].filter(Boolean).join(' '));
  const tags = new Set([...(t.tags || []), ...extractTags(t.note)]);
  if (r) {
    if ((force || !t.categoryId) && cat(r.categoryId)) t.categoryId = r.categoryId;
    (r.tags || []).forEach(x => tags.add(x));
    if (!t.merchant && r.merchant) t.merchant = r.merchant;
  }
  if (tags.size) t.tags = [...tags];
  return r;
}
export const allTags = () => [...new Set(S.tx.flatMap(t => t.tags || []))].sort();
/** aplica las reglas a gastos ya registrados (solo rellena lo que falta). Devuelve cuántos cambió. */
export function reapplyAutoRules() {
  let n = 0;
  for (const t of S.tx) if (t.type === 'expense' && t.note) { const before = JSON.stringify([t.categoryId, t.tags, t.merchant]); if (enrichExpense(t)) { if (before !== JSON.stringify([t.categoryId, t.tags, t.merchant])) n++; } }
  if (n) save();
  return n;
}

/* ================= presupuesto por categoría ================= */
export const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 864e5);
export function periodElapsed(ym) {
  const a = periodStart(ym), b = periodEnd(ym), t = todayISO();
  const days = daysBetween(a, b) + 1;
  return { days, el: t < a ? 0 : t > b ? days : daysBetween(a, t) + 1 };
}
export function setBudget(catId, amount) { const v = r2(amount); if (v > 0) S.budgets[catId] = v; else delete S.budgets[catId]; save(); }
export function budgetRows(ym = S.month) {
  const spent = {};
  for (const t of S.tx) if (t.type === 'expense' && ymOf(t.date) === ym) { const k = t.categoryId || '?'; spent[k] = r2((spent[k] || 0) + t.amount); }
  const { days, el } = periodElapsed(ym);
  const rows = Object.entries(S.budgets).filter(([id, v]) => cat(id) && v > 0).map(([id, limit]) => {
    const sp = spent[id] || 0; const expected = r2(limit * el / days);
    return { c: cat(id), limit, spent: sp, left: r2(limit - sp), pct: sp / limit * 100, over: sp > limit + 0.004, fast: el > 0 && el < days && sp > expected * 1.2 && sp <= limit, expected };
  }).sort((a, b) => b.pct - a.pct);
  const sum = k => r2(rows.reduce((a, r) => a + r[k], 0));
  const unbudgeted = r2(Object.entries(spent).filter(([id]) => !(S.budgets[id] > 0)).reduce((a, [, v]) => a + v, 0));
  return { rows, totalLimit: sum('limit'), totalSpent: sum('spent'), unbudgeted, days, el };
}
/** promedio de gasto por categoría en los últimos periodos cerrados, redondeado hacia arriba al dólar */
export function suggestBudgets(n = 3) {
  const cur = ymOf(todayISO()); const per = {}; let used = 0;
  for (let k = 1; k <= n; k++) { const ym = shiftMonth(cur, -k); const txs = S.tx.filter(t => t.type === 'expense' && ymOf(t.date) === ym); if (!txs.length) continue; used++; for (const t of txs) if (t.categoryId) per[t.categoryId] = (per[t.categoryId] || 0) + t.amount; }
  if (!used) return {};
  return Object.fromEntries(Object.entries(per).filter(([id]) => cat(id)).map(([id, v]) => [id, Math.max(1, Math.ceil(v / used))]));
}

/* ================= pagos recurrentes: detectar y avisar ================= */
const median = a => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const FREQS = [['semanal', 6, 8], ['quincenal', 13, 17], ['mensual', 26, 35]];
/** busca gastos que se repiten (3 o más veces, con un ritmo regular) y que aún no son un gasto fijo */
export function detectRecurring() {
  const today = todayISO(); const fixedNames = S.fixedExp.map(f => norm(f.name));
  const groups = {};
  for (const t of S.tx) {
    if (t.type !== 'expense') continue;
    const label = String(t.merchant || t.note || '').trim(); if (!label) continue;
    const key = norm(label).replace(/\d+/g, '').replace(/\s+/g, ' ').trim(); if (key.length < 3) continue;
    (groups[key] = groups[key] || { label, items: [] }).items.push(t);
  }
  const out = [];
  for (const [key, g] of Object.entries(groups)) {
    if (S.recurringIgnored.includes(key) || g.items.length < 3 || g.items.some(t => t.fixedId)) continue;
    if (fixedNames.some(n => n && (n.includes(key) || key.includes(n)))) continue;
    const items = [...g.items].sort((a, b) => a.date.localeCompare(b.date));
    const gaps = []; for (let i = 1; i < items.length; i++) { const d = daysBetween(items[i - 1].date, items[i].date); if (d > 0) gaps.push(d); }
    if (gaps.length < 2) continue;
    const gm = median(gaps); const f = FREQS.find(([, lo, hi]) => gm >= lo && gm <= hi); if (!f) continue;
    if (gaps.filter(d => d >= f[1] - 2 && d <= f[2] + 2).length / gaps.length < 0.7) continue;
    const amts = items.map(t => t.amount); const mAmt = median(amts);
    if (amts.filter(a => Math.abs(a - mAmt) <= Math.max(0.5, mAmt * 0.2)).length / amts.length < 0.6) continue;
    const lastTx = items[items.length - 1];
    if (daysBetween(lastTx.date, today) > gm * 3) continue; // ya dejó de repetirse
    const prev = median(amts.slice(0, -1)); const change = Math.abs(lastTx.amount - prev) >= 0.25 && Math.abs(lastTx.amount - prev) / prev > 0.05 ? { from: r2(prev), to: r2(lastTx.amount) } : null;
    let next = isoAdd(lastTx.date, f[0], 1); while (next < today) next = isoAdd(next, f[0], 1);
    const cats = {}; items.forEach(t => { if (t.categoryId) cats[t.categoryId] = (cats[t.categoryId] || 0) + 1; });
    const categoryId = Object.entries(cats).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    out.push({ key, name: g.label.charAt(0).toUpperCase() + g.label.slice(1), amount: r2(lastTx.amount), freq: f[0], day: parseDate(lastTx.date).getDate(), categoryId, count: items.length, last: lastTx.date, next, change });
  }
  return out.sort((a, b) => a.next.localeCompare(b.next));
}
export function addRecurringAsFixed(s) {
  S.fixedExp.push({ id: uid(), name: s.name, amount: s.amount, categoryId: s.categoryId || 'c-servicios', day: s.day });
  save();
}
export function ignoreRecurring(key) { if (!S.recurringIgnored.includes(key)) S.recurringIgnored.push(key); save(); }
/** lo que viene: gastos fijos, cuotas de deudas, cobros y recurrentes detectados dentro de los próximos días */
export function upcomingItems(days = 30) {
  const today = todayISO(), end = addDays(today, days), out = [];
  const paid = new Set(fixedStatus(ymOf(today)).filter(x => x.paid).map(x => x.f.id));
  const td = parseDate(today); const dim = (y, m) => new Date(y, m, 0).getDate();
  const mk = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(Math.min(d, dim(y, m))).padStart(2, '0')}`;
  for (const f of S.fixedExp) {
    let y = td.getFullYear(), m = td.getMonth() + 1;
    if (paid.has(f.id)) { m++; if (m > 12) { m = 1; y++; } }
    const date = mk(y, m, f.day);
    if (date <= end) out.push({ id: 'f' + f.id, date, title: f.name, amount: f.amount, kind: 'gasto', ico: cat(f.categoryId)?.icon || '📅', overdue: date < today });
  }
  for (const d of S.debts) {
    const st = debtStats(d); if (st.done || !st.next || st.next > end) continue;
    const amount = st.cuota ? Math.min(st.cuota, st.left) : st.left;
    out.push({ id: 'd' + d.id, date: st.next, title: d.person + (d.concept ? ' · ' + d.concept : ''), amount, kind: d.dir === 'debo' ? 'deuda' : 'cobro', ico: d.dir === 'debo' ? '⬆️' : '🤝', overdue: st.overdue });
  }
  for (const s of detectRecurring()) if (s.next <= end) out.push({ id: 'r' + s.key, date: s.next, title: s.name, amount: s.amount, kind: 'recurrente', ico: cat(s.categoryId)?.icon || '📅', overdue: false });
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/* ================= metas con fecha y aportes ================= */
export function goalPlan(a) {
  if (!(a.goal > 0)) return null;
  const bal = balances()[a.id] || 0; const left = r2(Math.max(0, a.goal - bal)); const today = todayISO();
  const since = addDays(today, -90);
  const flow = S.tx.filter(t => t.type === 'transfer' && t.date >= since && t.date <= today).reduce((s, t) => s + (t.to === a.id ? t.amount : 0) - (t.from === a.id ? t.amount : 0), 0);
  const pace = r2(Math.max(0, flow) / 3); // aporte mensual de los últimos 3 meses
  const pledges = sortTx(S.tx.filter(t => t.type === 'transfer' && t.to === a.id)).slice(0, 5);
  const out = { bal, left, done: left <= 0.004, pace, needed: null, late: false, eta: null, onTrack: null, pledges };
  if (out.done) return out;
  if (a.goalDate) {
    const dd = daysBetween(today, a.goalDate);
    out.late = dd < 0; out.needed = out.late ? left : r2(left / Math.max(1, Math.ceil(dd / 30.4)));
    out.onTrack = !out.late && pace >= out.needed - 0.5;
  }
  if (pace > 0) out.eta = isoAdd(today, 'mensual', Math.ceil(left / pace));
  return out;
}
/** intereses estimados por mes de una cuenta con tasa anual (por ejemplo, el 5,5 % del banco) */
// interés anual que gana una cuenta: el propio si lo tiene; si no, el general de las metas (S.metaRate)
export const rateOf = a => (Number(a.rate) > 0 ? Number(a.rate) : a.kind === 'meta' ? Number(S.metaRate) || 0 : 0);
export const monthlyInterest = a => r2(Math.max(0, balances()[a.id] || 0) * rateOf(a) / 100 / 12);

/* ================= patrimonio mes a mes ================= */
export function netWorthTrend(n = 6) {
  const today = todayISO(), last = ymOf(today);
  const delta = t => txDelta(t) + (t.type === 'invest' ? t.amount : t.type === 'divest' ? -t.amount : 0); // lo invertido sigue siendo tuyo
  const first = S.tx.reduce((m, t) => { const y = ymOf(t.date); return !m || y < m ? y : m; }, '') || last;
  // lo que ya había invertido antes de usar NURVIA no tiene historial: se toma como constante
  const base = r2(investTotal() - S.tx.reduce((a, t) => a + (t.type === 'invest' ? t.amount : t.type === 'divest' ? -t.amount : 0), 0));
  const out = [];
  for (let k = n - 1; k >= 0; k--) {
    const ym = shiftMonth(last, -k); if (ym < first) continue;
    const end = periodEnd(ym) < today ? periodEnd(ym) : today;
    const past = S.tx.filter(t => t.date <= end);
    out.push({ ym, date: end, v: r2(base + past.reduce((a, t) => a + delta(t), 0) - Math.max(0, -past.reduce((a, t) => a + momDelta(t), 0))) });
  }
  if (out.length) out[out.length - 1].v = r2(totalOwn() + investTotal());
  return out;
}

/* ================= inversión: dinero que pasa de una cuenta de paso a una inversión ================= */
const r8 = n => Math.round(n * 1e8) / 1e8;
export function sendToInvestment(accId, invId, amount, date = todayISO()) {
  const x = S.investments.find(i => i.id === invId), a = acc(accId); amount = r2(amount);
  if (!x || !a) return { error: 'Falta la cuenta o la inversión' };
  if (amount <= 0) return { error: 'Pon un monto' };
  const have = balances()[accId] || 0;
  if (amount > have + 0.004) return { error: `En ${a.name} solo hay ${money(have)}` };
  const px = (Number(x.price) || 0) * (Number(x.fx) || 1);
  const units = r8(px > 0 ? amount / px : amount);
  S.tx.push({ id: uid(), type: 'invest', amount, from: accId, to: invId, date, units, note: '' });
  x.units = r8((Number(x.units) || 0) + units); x.cost = r2((Number(x.cost) || 0) + amount); x.updated = date;
  save(); return { ok: true };
}
export function withdrawFromInvestment(invId, accId, amount, date = todayISO()) {
  const x = S.investments.find(i => i.id === invId), a = acc(accId); amount = r2(amount);
  if (!x || !a) return { error: 'Falta la cuenta o la inversión' };
  const value = invValue(x);
  if (amount <= 0) return { error: 'Pon un monto' };
  if (amount > value + 0.004) return { error: `En ${x.name} solo hay ${money(value)}` };
  const frac = value > 0 ? amount / value : 0; const units = r8((Number(x.units) || 0) * frac); const costOut = r2((Number(x.cost) || 0) * frac);
  S.tx.push({ id: uid(), type: 'divest', amount, from: invId, to: accId, date, units, costOut, note: '' });
  x.units = r8((Number(x.units) || 0) - units); x.cost = r2((Number(x.cost) || 0) - costOut); x.updated = date;
  save(); return { ok: true };
}
function undoInvestMove(t) {
  const x = S.investments.find(i => i.id === (t.type === 'invest' ? t.to : t.from)); if (!x) return;
  if (t.type === 'invest') { x.units = r8((Number(x.units) || 0) - (t.units || 0)); x.cost = r2((Number(x.cost) || 0) - t.amount); }
  else { x.units = r8((Number(x.units) || 0) + (t.units || 0)); x.cost = r2((Number(x.cost) || 0) + (t.costOut || 0)); }
}

/* ================= CSV: exportar e importar movimientos ================= */
export function txToCSV() {
  const q = v => { const s = String(v ?? ''); return /[",;\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const holding = id => S.investments.find(i => i.id === id)?.name;
  const head = ['fecha', 'tipo', 'monto', 'desde', 'hacia', 'categoria', 'fuente', 'cliente', 'proyecto', 'etiquetas', 'comercio', 'nota'];
  const rows = [...S.tx].sort((a, b) => a.date.localeCompare(b.date)).map(t => [t.date, t.type, t.amount, t.from ? (accName(t.from) !== '—' ? accName(t.from) : holding(t.from) || '') : '', t.to ? (accName(t.to) !== '—' ? accName(t.to) : holding(t.to) || '') : '', cat(t.categoryId)?.name || '', src(t.sourceId)?.name || '', client(t.clientId)?.name || '', project(t.projectId)?.name || '', (t.tags || []).join(' '), t.merchant || '', t.note || '']);
  return '\uFEFF' + [head, ...rows].map(r => r.map(q).join(',')).join('\r\n');
}
export function parseCSV(text) {
  text = String(text || '').replace(/^\uFEFF/, '');
  const first = text.split(/\r?\n/)[0] || '';
  const delim = [';', '\t', ','].map(d => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x.trim() !== '')) rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur); if (row.some(x => x.trim() !== '')) rows.push(row);
  return rows;
}
const isoOf = (y, m, d) => { y = +y; m = +m; d = +d; if (m < 1 || m > 12 || d < 1 || d > 31) return null; return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };
export function parseDateLoose(s) {
  s = String(s || '').trim(); let m;
  if ((m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/))) return isoOf(m[1], m[2], m[3]);
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/))) { let [, d, mo, y] = m; if (y.length === 2) y = '20' + y; if (+mo > 12 && +d <= 12) [d, mo] = [mo, d]; return isoOf(y, mo, d); }
  return null;
}
export function parseMoney(s) {
  let t = String(s ?? '').trim(); if (!t) return NaN;
  const neg = /^\(.*\)$/.test(t) || /^-/.test(t) || /-$/.test(t);
  t = t.replace(/[^0-9.,]/g, ''); const lc = t.lastIndexOf(','), ld = t.lastIndexOf('.');
  if (lc > -1 && ld > -1) t = lc > ld ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (lc > -1) t = /,\d{1,2}$/.test(t) ? t.replace(',', '.') : t.replace(/,/g, '');
  const v = parseFloat(t); return isNaN(v) ? NaN : (neg ? -v : v);
}
/** convierte filas de un CSV de tu banco en movimientos. map = { date, amount, desc, type? } (índices de columna). Sin type: negativo = gasto. */
export function importCSVRows(rows, { map, accId, flip = false, dryRun = false }) {
  const seen = new Set(S.tx.map(t => `${t.date}|${Math.abs(t.amount)}|${norm(t.note || '')}`));
  const res = { added: 0, skipped: 0, bad: 0, income: 0, expense: 0, auto: 0, loose: 0 };
  let fallback = null;
  const fallbackCat = () => { if (fallback) return fallback; fallback = S.categories.find(c => c.name === 'Sin clasificar'); if (!fallback && !dryRun) { fallback = { id: uid(), name: 'Sin clasificar', group: 'necesario', icon: '🏷️' }; S.categories.push(fallback); } return fallback || { id: null }; };
  const varSrc = S.sources.find(s => s.type === 'variable')?.id || null;
  for (const r of rows) {
    const date = parseDateLoose(r[map.date]); let v = parseMoney(r[map.amount]); const desc = String(r[map.desc] ?? '').trim();
    if (!date || isNaN(v) || v === 0) { res.bad++; continue; }
    let isIncome;
    if (map.type !== undefined && map.type !== null && map.type >= 0) isIncome = /ingres|abono|cr[eé]dit|deposit|income|entrada|credit/i.test(String(r[map.type] || ''));
    else isIncome = flip ? v < 0 : v > 0;
    const amount = r2(Math.abs(v)); const key = `${date}|${amount}|${norm(desc)}`;
    if (seen.has(key)) { res.skipped++; continue; }
    seen.add(key);
    if (isIncome) { res.income++; res.added++; if (!dryRun) addIncome({ amount, sourceId: varSrc, to: accId, date, note: desc, rules: false }); continue; }
    const t = { id: uid(), type: 'expense', amount, categoryId: null, from: accId, date, note: desc };
    const ar = dryRun ? matchAutoRule(desc) : enrichExpense(t);
    if (ar && cat(ar.categoryId)) res.auto++; else { res.loose++; if (!dryRun) t.categoryId = fallbackCat().id; }
    res.expense++; res.added++;
    if (!dryRun) S.tx.push(t);
  }
  if (!dryRun && res.added) save();
  return res;
}
