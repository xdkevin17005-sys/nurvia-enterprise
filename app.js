/* NURVIA Enterprise — finanzas personales + clientes + metas + deudas. Todo se guarda en este dispositivo (localStorage). */
'use strict';

/* ================= utilidades ================= */
const $ = (s, el = document) => el.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-5);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ================= iconos (Lucide) ================= */
const EMO = {
  '✓':'Check','＋':'Plus','🎯':'Target','→':'ArrowRight','📁':'Folder','💸':'ArrowDownLeft','🛒':'ShoppingBag','✕':'X','⇄':'ArrowLeftRight',
  '🤝':'Handshake','🧾':'ReceiptText','📌':'Pin','🔍':'Search','👩':'UserRound','🏦':'Landmark','💵':'Banknote','🏠':'House','👥':'Users',
  '📊':'ChartColumn','📅':'Calendar','🎉':'PartyPopper','☁️':'Cloud','☁':'Cloud','✅':'CircleCheck','🙏':'HandHeart','🛡️':'ShieldCheck','🛡':'ShieldCheck',
  '📈':'TrendingUp','🤖':'Bot','🎮':'Gamepad2','🎁':'Gift','✨':'Sparkles','🗓️':'CalendarDays','🗓':'CalendarDays','↑':'ArrowUp','⬇':'Download',
  '🏷️':'Tag','🏷':'Tag','👤':'User','💬':'MessageCircle','🧱':'Blocks','🧰':'BriefcaseBusiness','🎈':'Popcorn','🍲':'Soup','🚌':'Bus',
  '📱':'Smartphone','💈':'Scissors','🛠️':'Hammer','🛠':'Hammer','🐜':'Bug','🍕':'Pizza','⚙️':'Settings','⚙':'Settings','✏️':'Pencil','✏':'Pencil',
  '💰':'Wallet','🌱':'Sprout','🥇':'Medal','🥈':'Medal','🥉':'Medal','💾':'Save','⬆':'Upload','➤':'SendHorizontal','🚗':'Car','✈️':'Plane','✈':'Plane',
  '🎓':'GraduationCap','💻':'Laptop','🐷':'PiggyBank','💍':'Gem','🏥':'Hospital','⋯':'Ellipsis','←':'ArrowLeft','📞':'Phone','⚠️':'TriangleAlert','⚠':'TriangleAlert',
  '☰':'List','👋':'',
};
const EMO_RE = new RegExp(Object.keys(EMO).sort((a, b) => b.length - a.length).join('|'), 'g'); // las claves no tienen caracteres especiales de regex
const _svgCache = {};
function svgIcon(name) {
  if (!name) return '';
  if (_svgCache[name]) return _svgCache[name];
  const L = window.lucide, node = L && L.icons && L.icons[name];
  if (!node) return null;
  const el = L.createElement(node); el.setAttribute('class', 'i'); el.setAttribute('aria-hidden', 'true');
  el.setAttribute('width', '1em'); el.setAttribute('height', '1em'); el.setAttribute('stroke-width', '1.6');
  return (_svgCache[name] = el.outerHTML);
}
const icon = name => svgIcon(name) || '';
// cambia los emojis del texto (no dentro de etiquetas) por iconos SVG de Lucide
function iconize(html) {
  if (!window.lucide) return html;
  return String(html).split(/(<[^>]*>)/).map((part, i) => {
    if (i % 2) return part;
    return part.replace(EMO_RE, m => { const sv = svgIcon(EMO[m]); return sv === null ? m : sv; });
  }).join('');
}
function setHTML(el, html) { el.innerHTML = iconize(html); return el; }
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const num = v => r2(parseFloat(String(v ?? '').replace(',', '.')) || 0);
const money = n => (n < -0.004 ? '-' : '') + '$' + Math.abs(n).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const ymOf = iso => { const d = parseDate(iso); const ym = iso.slice(0, 7); return d.getDate() < ((typeof S !== 'undefined' && S.cutDay) || 5) ? shiftMonth(ym, -1) : ym; };
const periodRange = ym => { const c = S.cutDay || 5; const [y, m] = ym.split('-').map(Number); const a = new Date(y, m - 1, c), b = new Date(y, m, c - 1); const f = d => d.toLocaleDateString('es-EC', { day: 'numeric', month: 'short' }); return `${f(a)} – ${f(b)}`; };
const parseDate = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtDate = iso => parseDate(iso).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' });
const fmtDay = iso => {
  const t = todayISO(); if (iso === t) return 'Hoy';
  const y = new Date(parseDate(t) - 864e5); const yi = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  if (iso === yi) return 'Ayer';
  return parseDate(iso).toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
};
const monthLabel = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('es-EC', { month: 'long', year: 'numeric' }); };
function shiftMonth(ym, d) { return _shift(ym, d); }
const _shift = (ym, d) => { const [y, m] = ym.split('-').map(Number); const dt = new Date(y, m - 1 + d, 1); return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`; };
const isoAdd = (iso, freq, k) => {
  const d = parseDate(iso);
  if (freq === 'semanal') d.setDate(d.getDate() + 7 * k);
  else if (freq === 'quincenal') d.setDate(d.getDate() + 15 * k);
  else d.setMonth(d.getMonth() + k);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const PALETTE = ['#4d8dff', '#f2c45a', '#74b9ff', '#ff7f6e', '#b59cff', '#5fd4d0', '#ffa94d', '#f78fb3'];
const colorFor = s => PALETTE[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];

/* ================= estado ================= */
const KEY = 'nubia-v1';
const GROUPS = {
  indispensable: { name: 'Indispensables', color: '#74b9ff', icon: '🧱' },
  necesario: { name: 'Necesarios', color: '#f2c45a', icon: '🧰' },
  innecesario: { name: 'Innecesarios', color: '#ff7f6e', icon: '🎈' },
};
const SRC_TYPES = {
  fijo: { name: 'Fijo', color: '#34d399' },
  variable: { name: 'Variable', color: '#74b9ff' },
  negocio: { name: 'Negocio', color: '#b59cff' },
  regalo: { name: 'Regalo', color: '#f78fb3' },
};
const KIND_NAMES = { main: 'Principal', meta: 'Meta', cash: 'Efectivo', project: 'Proyecto', external: 'Externa · no suma a tu dinero' };

function defaults() {
  return {
    version: 1,
    month: todayISO().slice(0, 7),
    accounts: [
      { id: 'principal', name: 'Banco Guayaquil', kind: 'main', icon: '🏦', color: '#4d8dff', goal: 0 },
      { id: 'diezmo', name: 'Diezmo', kind: 'meta', icon: '🙏', color: '#f2c45a', goal: 0 },
      { id: 'estabilidad', name: 'Ahorro estabilidad', kind: 'meta', icon: '🛡️', color: '#74b9ff', goal: 500 },
      { id: 'inversion', name: 'Inversión', kind: 'meta', icon: '📈', color: '#b59cff', goal: 0 },
      { id: 'deudas', name: 'Fondo para deudas', kind: 'meta', icon: '🧾', color: '#ff7f6e', goal: 0 },
      { id: 'efectivo', name: 'Efectivo', kind: 'cash', icon: '💵', color: '#5fd4d0', goal: 0 },
      { id: 'mami', name: 'Cuenta de mami', kind: 'external', icon: '👩', color: '#f78fb3', goal: 0 },
    ],
    cutDay: 5,
    fixedExp: [{ id: 'f-claude', name: 'Claude', amount: 23, categoryId: 'c-claude', day: 5 }],
    sources: [
      { id: 's-tania', name: 'Tania', type: 'fijo', amount: 15 },
      { id: 's-yomaira', name: 'Yomaira', type: 'fijo', amount: 15 },
      { id: 's-paola', name: 'Paola', type: 'fijo', amount: 15 },
      { id: 's-papi', name: 'Papi', type: 'variable', amount: 0 },
      { id: 's-kleber', name: 'Kleber', type: 'variable', amount: 0 },
      { id: 's-negocio', name: 'Negocio Kevin', type: 'negocio', amount: 0 },
      { id: 's-regalo', name: 'Regalo', type: 'regalo', amount: 0 },
    ],
    rules: [
      { id: 'r-diezmo', name: 'Diezmo', pct: 10, accountId: 'diezmo', on: true },
      { id: 'r-estab', name: 'Ahorro estabilidad', pct: 25, accountId: 'estabilidad', on: true },
      { id: 'r-deudas', name: 'Pago de deudas', pct: 0, accountId: 'deudas', on: true },
      { id: 'r-inv', name: 'Inversión', pct: 10, accountId: 'inversion', on: true },
    ],
    categories: [
      { id: 'c-aporte', name: 'Aporte casa', group: 'indispensable', icon: '🏠' },
      { id: 'c-comida', name: 'Comida', group: 'indispensable', icon: '🍲' },
      { id: 'c-transporte', name: 'Transporte', group: 'indispensable', icon: '🚌' },
      { id: 'c-servicios', name: 'Servicios / plan', group: 'indispensable', icon: '📱' },
      { id: 'c-pelo', name: 'Corte de pelo', group: 'necesario', icon: '💈' },
      { id: 'c-claude', name: 'Claude', group: 'necesario', icon: '🤖' },
      { id: 'c-material', name: 'Material de trabajo', group: 'necesario', icon: '🛠️' },
      { id: 'c-hormiga', name: 'Gastos hormiga', group: 'innecesario', icon: '🐜' },
      { id: 'c-entret', name: 'Entretenimiento', group: 'innecesario', icon: '🎮' },
      { id: 'c-salidas', name: 'Salidas', group: 'innecesario', icon: '🍕' },
    ],
    tx: [], clients: [], projects: [], debts: [],
  };
}

let S;
try { S = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('caudal-v1')) || defaults(); } catch { S = defaults(); }
function migrate() {
  for (const k of ['tx', 'clients', 'projects', 'debts', 'accounts', 'sources', 'rules', 'categories', 'fixedExp']) S[k] = S[k] || [];
  if (!S.cutDay) S.cutDay = 5;
  if (!S.carry) S.carry = {};
  if (!S.accounts.some(a => a.kind === 'external')) S.accounts.push({ id: 'mami', name: 'Cuenta de mami', kind: 'external', icon: '👩', color: '#f78fb3', goal: 0 });
}
migrate();
const save = () => { localStorage.setItem(KEY, JSON.stringify(S)); if (typeof scheduleSync === 'function') scheduleSync(); };

S.month = ymOf(todayISO()); // cada vez que abres, arranca en el periodo actual (se reinicia solo el día de corte)
const [_hv, _hid] = (location.hash.slice(1) || 'inicio').split('/');
const UI = { view: _hv, projectId: _hid || null, memberFilter: 'todos', peopleTab: 'proyectos', debtTab: 'medeben', txFilter: 'todo' };

/* ================= lógica ================= */
const acc = id => S.accounts.find(a => a.id === id);
const accName = id => acc(id)?.name || '—';
const src = id => S.sources.find(s => s.id === id);
const cat = id => S.categories.find(c => c.id === id);
const client = id => S.clients.find(c => c.id === id);
const project = id => S.projects.find(p => p.id === id);
const debt = id => S.debts.find(d => d.id === id);

function balances() {
  const b = Object.fromEntries(S.accounts.map(a => [a.id, 0]));
  const add = (id, v) => { if (id in b) b[id] = r2(b[id] + v); };
  for (const t of S.tx) {
    if (t.type === 'income' || t.type === 'debt_in' || t.type === 'adjust') add(t.to, t.amount);
    else if (t.type === 'expense' || t.type === 'debt_out') add(t.from, -t.amount);
    else if (t.type === 'transfer') { add(t.from, -t.amount); add(t.to, t.amount); }
  }
  return b;
}

function monthSummary(ym) {
  const txs = S.tx.filter(t => ymOf(t.date) === ym);
  const isExt = id => acc(id)?.kind === 'external';
  const viaExternal = r2(txs.filter(t => t.type === 'income' && isExt(t.to)).reduce((a, t) => a + t.amount, 0));
  const inc = txs.filter(t => t.type === 'income' && !isExt(t.to));
  const incomeA = r2(inc.reduce((a, t) => a + t.amount, 0));
  const byType = {};
  for (const t of inc) { const ty = t.projectId ? 'proyecto' : (src(t.sourceId)?.type || 'variable'); byType[ty] = r2((byType[ty] || 0) + t.amount); }
  const byRule = S.rules.map(r => ({ ...r, amount: r2(txs.filter(t => t.type === 'transfer' && t.ruleId === r.id).reduce((a, t) => a + t.amount, 0)) }));
  const dist = r2(byRule.reduce((a, r) => a + r.amount, 0));
  const neto = r2(incomeA - dist);
  const exps = txs.filter(t => t.type === 'expense');
  const spendable = t => { const k = acc(t.from)?.kind; return k === 'main' || k === 'cash' || !k; };
  const byGroup = Object.keys(GROUPS).map(g => ({ g, ...GROUPS[g], amount: r2(exps.filter(t => spendable(t) && (cat(t.categoryId)?.group || 'necesario') === g).reduce((a, t) => a + t.amount, 0)) }));
  const fromMetas = r2(exps.filter(t => !spendable(t)).reduce((a, t) => a + t.amount, 0));
  const expTotal = r2(byGroup.reduce((a, g) => a + g.amount, 0));
  return { viaExternal, incomeA, byType, byRule, dist, neto, byGroup, expTotal, fromMetas, saldo: r2(neto - expTotal) };
}

function memberPaid(pid, cid) { return r2(S.tx.filter(t => t.type === 'income' && t.projectId === pid && t.clientId === cid).reduce((a, t) => a + t.amount, 0)); }
function projectStats(p) {
  const total = r2(p.members.reduce((a, m) => a + (Number(m.price) || 0), 0));
  const paid = r2(p.members.reduce((a, m) => a + memberPaid(p.id, m.clientId), 0));
  return { total, paid, pending: r2(Math.max(0, total - paid)) };
}
function clientPending(cid) {
  let pending = 0; const items = [];
  for (const p of S.projects) for (const m of p.members) if (m.clientId === cid) {
    const owe = r2(Math.max(0, (Number(m.price) || 0) - memberPaid(p.id, cid)));
    if (owe > 0) { pending += owe; items.push({ p, owe }); }
  }
  return { pending: r2(pending), items };
}
function debtStats(d) {
  const paid = r2(d.payments.reduce((a, p) => a + p.amount, 0));
  const left = r2(Math.max(0, d.total - paid));
  let cuota = 0, next = null, overdue = false, schedule = [];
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

function addIncome({ amount, sourceId, projectId, clientId, to, date, note, rules }) {
  const id = uid();
  const k = acc(to)?.kind;
  S.tx.push({ id, type: 'income', amount, sourceId: sourceId || null, projectId: projectId || null, clientId: clientId || null, to, date, note: note || '', pendingDist: (k === 'cash' || k === 'main') && rules !== false });
  return id;
}
function applyRules(id, amount, from, date, rules) {
  const ordered = S.rules.filter(r => (rules || []).includes(r.id));
  for (const r of ordered) {
    const a = r2(amount * r.pct / 100);
    if (a > 0) S.tx.push({ id: uid(), type: 'transfer', amount: a, from, to: r.accountId, date, ruleId: r.id, parent: id, note: r.name });
  }
}
const pendingCash = accId => S.tx.filter(t => t.type === 'income' && t.pendingDist && (!accId || t.to === accId));
const MIN_META = 1; // tu banco: mínimo $1 para meter o sacar de una meta
function distPlan() {
  const pend = pendingCash().filter(t => acc(t.to));
  const byAcc = {}; for (const t of pend) (byAcc[t.to] = byAcc[t.to] || []).push(t);
  const ids = Object.keys(byAcc); const mainId = ids.find(id => acc(id).kind === 'main') || ids[0];
  const rules = activeRules(); const carry = S.carry || {};
  const groups = ids.map(accId => {
    const base = r2(byAcc[accId].reduce((a, t) => a + t.amount, 0));
    const rows = rules.map(r => { const c = accId === mainId ? r2(carry[r.id] || 0) : 0; const raw = r2(base * r.pct / 100 + c); return { r, raw, carryIn: c, big: raw >= MIN_META }; });
    const sent = r2(rows.filter(x => x.big).reduce((a, x) => a + x.raw, 0));
    return { accId, base, rows, n: byAcc[accId].length, free: r2(base - sent) };
  });
  return { pend, groups, mainId, total: r2(pend.reduce((a, t) => a + t.amount, 0)) };
}
function openDistPlan() {
  const P = distPlan();
  if (!P.pend.length) return toast('No tienes ingresos pendientes de distribuir');
  const grp = g => {
    const a = acc(g.accId);
    return `<div class="card" style="background:var(--surface);margin-bottom:12px">
      <h3>${a.icon} Desde ${esc(a.name)} <span class="num">${money(g.base)}</span></h3>
      ${a.kind === 'cash' ? '<p class="muted small" style="margin:-6px 0 10px">💵 Es efectivo: deposítalo en tu banco y luego muévelo a cada meta.</p>' : ''}
      ${g.rows.map(x => x.big ? `<label class="toggle-row" style="cursor:default"><input type="checkbox" name="dpc-${g.accId}-${x.r.id}" checked style="width:22px;height:22px;accent-color:#4d8dff"><div class="grow"><b>${esc(x.r.name)}</b> <span class="faint">${x.r.pct}%</span><div class="muted small">→ ${esc(accName(x.r.accountId))}${x.carryIn ? ` · incluye ${money(x.carryIn)} acumulado` : ''}</div></div><input name="dpa-${g.accId}-${x.r.id}" type="number" inputmode="decimal" step="0.01" min="1" value="${x.raw}" style="width:100px;text-align:right"></label>`
        : `<div class="toggle-row" style="opacity:.7;cursor:default"><div class="grow"><b>${esc(x.r.name)}</b> <span class="faint">${x.r.pct}%</span><div class="muted small">Menos de $1: se acumula para la próxima</div></div><span class="num">${money(x.raw)}</span></div>`).join('')}
      <div class="row between small" style="margin-top:6px"><span class="muted">Te queda libre en ${esc(a.name)}</span><b class="num pos">${money(g.free)}</b></div>
    </div>`;
  };
  openSheet(`${sheetHead('🎯 Págate primero')}
    <p class="muted" style="margin-top:-6px">Tienes <b>${money(P.total)}</b> de ${P.pend.length} ingreso(s) por distribuir.</p>
    <ol class="muted small" style="padding-left:18px;margin:0 0 14px"><li>Entra a tu banco y mueve estos montos a cada meta (mínimo $1).</li><li>Vuelve aquí y toca <b>«Ya lo hice»</b>. Puedes ajustar un monto o desmarcar lo que no moviste.</li></ol>
    ${P.groups.map(grp).join('')}
    <div class="sheet-foot"><button class="btn" data-action="close-sheet">Más tarde</button><button class="btn btn-primary" data-action="dist-done">✓ Ya lo hice en el banco</button></div>`);
}
function confirmDist() {
  const P = distPlan(); const carry = {}; const moves = [];
  for (const g of P.groups) for (const x of g.rows) {
    if (!x.big) { carry[x.r.id] = r2((carry[x.r.id] || 0) + x.raw); continue; }
    if (!fchk(`dpc-${g.accId}-${x.r.id}`)) continue;
    const a = num(fval(`dpa-${g.accId}-${x.r.id}`));
    if (a > 0 && a < MIN_META) return toast(`${x.r.name}: el banco pide mínimo ${money(MIN_META)}`);
    if (a > 0) moves.push({ from: g.accId, r: x.r, a });
  }
  const date = todayISO(); const batch = uid();
  for (const m of moves) S.tx.push({ id: uid(), type: 'transfer', amount: m.a, from: m.from, to: m.r.accountId, date, ruleId: m.r.id, batch, note: m.r.name });
  P.pend.forEach(t => t.pendingDist = false);
  S.carry = carry;
  save(); closeSheet(); render();
  toast(`🎯 ${money(r2(moves.reduce((a, m) => a + m.a, 0)))} distribuidos a tus metas`, true);
}
function deleteTx(id) {
  const t = S.tx.find(x => x.id === id); if (!t) return;
  S.tx = S.tx.filter(x => x.id !== id && x.parent !== id);
  if (t.debtId) { const d = debt(t.debtId); if (d) d.payments = d.payments.filter(p => p.txId !== id); }
}
const activeRules = () => S.rules.filter(r => r.on !== false && r.pct > 0 && acc(r.accountId));
function fixedStatus(ym) {
  return S.fixedExp.map(f => ({ f, paid: S.tx.some(t => t.type === 'expense' && t.fixedId === f.id && ymOf(t.date) === ym) }));
}


/* ================= movimiento (Motion · estilo Apple) ================= */
const REDUCED = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const IS_DESK = () => matchMedia('(min-width: 900px)').matches;
const SPRING = { type: 'spring', bounce: 0, duration: 0.45 };          // críticamente amortiguado
const SPRING_SOFT = { type: 'spring', bounce: 0.18, duration: 0.5 };  // solo tras un gesto con impulso
let _lastView = null, _firstPaint = true;
const _counts = {};
function enterView(changed) {
  const M = window.Motion;
  // números: cuentan desde su último valor (o desde 0 la primera vez)
  document.querySelectorAll('#view [data-count]').forEach((el, i) => {
    const key = el.dataset.key || 'c' + i, to = +el.dataset.count || 0;
    const from = _counts[key] ?? (_firstPaint ? 0 : to); _counts[key] = to;
    if (!M || REDUCED() || Math.abs(from - to) < 0.005) return;
    el.textContent = money(from);
    setTimeout(() => { if (el.isConnected) el.textContent = money(to); }, 1400);
    M.animate(from, to, { duration: _firstPaint ? 1.1 : 0.7, ease: [0.16, 1, 0.3, 1], onUpdate: v => { el.textContent = money(v); } });
  });
  if (!M || REDUCED()) { _firstPaint = false; return; }
  if (_firstPaint) {
    // entrada de apertura: la tarjeta principal se enfoca y lo demás sube en cascada
    const hero = document.querySelector('#view .hero');
    if (hero) {
      M.animate(hero, { opacity: [0, 1], scale: [0.96, 1], filter: ['blur(10px)', 'blur(0px)'] }, { duration: 0.9, ease: [0.16, 1, 0.3, 1] });
      const line = hero.querySelector('.hero-line'); if (line) M.animate(line, { scaleX: [0, 1] }, { duration: 1.1, delay: 0.25, ease: [0.65, 0, 0.35, 1] });
    }
    const els = [...document.querySelectorAll('#view .page-head, #view .card:not(.hero), #view .stat, #view .quick > button')];
    M.animate(els, { opacity: [0, 1], y: [14, 0], filter: ['blur(6px)', 'blur(0px)'] }, { duration: 0.6, delay: M.stagger(0.035, { startDelay: 0.12 }), ease: [0.16, 1, 0.3, 1] });
    const side = document.querySelectorAll('.sidebar .nav-item'); if (side.length) M.animate(side, { opacity: [0, 1], x: [-8, 0] }, { duration: 0.45, delay: M.stagger(0.03, { startDelay: 0.1 }), ease: [0.16, 1, 0.3, 1] });
    _firstPaint = false;
  } else if (changed && !document.startViewTransition) {
    const els = document.querySelectorAll('#view .page-head, #view .card, #view .stat');
    M.animate(els, { opacity: [0, 1], y: [8, 0] }, { duration: 0.35, delay: M.stagger(0.02), ease: [0.16, 1, 0.3, 1] });
  }
}

/* ---- hoja: resorte al abrir/cerrar y arrastrar para cerrar (celular) ---- */
let _sheetTok = 0;
function sheetIn(sh) {
  const M = window.Motion; if (!M || REDUCED()) return;
  const tok = ++_sheetTok;
  setTimeout(() => { if (tok === _sheetTok && sh.classList.contains('open') && !_sheetClosing) { sh.style.opacity = ''; sh.style.filter = ''; sh.style.transform = 'none'; } }, 700);
  if (IS_DESK() || matchMedia('(min-width: 700px)').matches) M.animate(sh, { opacity: [0, 1], scale: [0.94, 1], filter: ['blur(8px)', 'blur(0px)'] }, SPRING);
  else M.animate(sh, { y: [sh.offsetHeight || 600, 0] }, { type: 'spring', bounce: 0, duration: 0.5 });
}
let _sheetClosing = false;
function sheetOut(sh, velocity = 0) {
  const M = window.Motion, tok = ++_sheetTok; _sheetClosing = true;
  let fin = false;
  const done = () => { if (fin || tok !== _sheetTok) return; fin = true; _sheetClosing = false; sh.classList.remove('open'); sh.style.transform = ''; sh.style.opacity = ''; sh.style.filter = ''; };
  setTimeout(done, 520); // respaldo por si el navegador pausa los cuadros
  if (!M || REDUCED()) return done();
  const wide = matchMedia('(min-width: 700px)').matches;
  const anim = wide ? M.animate(sh, { opacity: 0, scale: 0.96, filter: 'blur(6px)' }, { duration: 0.2, ease: [0.4, 0, 1, 1] })
                    : M.animate(sh, { y: sh.offsetHeight + 40 }, { type: 'spring', bounce: 0, duration: 0.4, velocity });
  anim.then(done);
}
function projectMomentum(v, d = 0.998) { return (v / 1000) * d / (1 - d); }
function rubber(x, dim, c = 0.55) { return (x * dim * c) / (dim + c * Math.abs(x)); }
function setupSheetDrag() {
  if (window.Motion && !REDUCED()) document.documentElement.classList.add('has-motion');
  const sh = $('#sheet'); let st = null;
  sh.addEventListener('pointerdown', e => {
    if (matchMedia('(min-width: 700px)').matches || !window.Motion || e.button > 0) return;
    const top = sh.getBoundingClientRect().top;
    if (e.clientY - top > 56 || sh.scrollTop > 0 || e.target.closest('input,textarea,select')) return;
    st = { y0: e.clientY, hist: [[e.clientY, e.timeStamp]], id: e.pointerId, moved: false };
  });
  sh.addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.id) return;
    const dy = e.clientY - st.y0;
    if (!st.moved && Math.abs(dy) < 8) return;
    if (!st.moved) { st.moved = true; try { sh.setPointerCapture(e.pointerId); } catch (_) {} }
    st.hist.push([e.clientY, e.timeStamp]); if (st.hist.length > 5) st.hist.shift();
    const y = dy >= 0 ? dy : rubber(dy, sh.offsetHeight);
    sh.style.transform = `translateY(${y}px)`;
    $('#backdrop').style.opacity = String(Math.max(0.2, 1 - Math.max(0, dy) / (sh.offsetHeight * 1.2)));
  });
  const end = e => {
    if (!st || e.pointerId !== st.id) return;
    const s0 = st; st = null; if (!s0.moved) return;
    const [[y1, t1]] = s0.hist, [y2, t2] = s0.hist[s0.hist.length - 1];
    const v = t2 > t1 ? (y2 - y1) / (t2 - t1) * 1000 : 0;
    const dy = e.clientY - s0.y0;
    $('#backdrop').style.opacity = '';
    if (dy + projectMomentum(v) > sh.offsetHeight * 0.4) { closeSheet(v); return; }
    window.Motion.animate(sh, { y: 0 }, { ...SPRING_SOFT, velocity: v });
  };
  sh.addEventListener('pointerup', end); sh.addEventListener('pointercancel', end);
}

/* ---- isla flotante (PC) ---- */
const ISL = { open: false, msg: false, t: null, hov: null };
function islandData() {
  const b = balances();
  return {
    total: r2(S.accounts.filter(a => a.kind !== 'external').reduce((s, a) => s + b[a.id], 0)),
    pend: r2(pendingCash().reduce((a, t) => a + t.amount, 0)),
    fx: fixedStatus(ymOf(todayISO())).filter(x => !x.paid),
  };
}
const SYNC_TXT = { off: 'Sin sincronizar', idle: 'Sincronizado', ok: 'Sincronizado', busy: 'Sincronizando', err: 'Error al sincronizar' };
function renderIsland() {
  const el = $('#island'); if (!el || ISL.msg) return;
  const d = islandData(), pending = d.pend >= 0.01;
  const compact = pending
    ? `<span class="isl-dot gold"></span><span class="isl-lbl">Por distribuir</span><b class="num">${money(d.pend)}</b>`
    : `<span class="isl-dot ${syncState}"></span><span class="isl-lbl">${esc(periodRange(S.month))}</span><b class="num">${money(d.total)}</b>`;
  const more = `
    <div class="isl-grid">
      <div><small>Patrimonio</small><b class="num">${money(d.total)}</b></div>
      <div><small>Por distribuir</small><b class="num ${pending ? 'gold' : ''}">${money(d.pend)}</b></div>
      <div><small>Gasto fijo pendiente</small><b>${d.fx.length ? esc(d.fx[0].f.name) + ' · ' + money(d.fx[0].f.amount) : 'Al día'}</b></div>
    </div>
    <div class="isl-acts">
      <button class="btn btn-sm btn-primary" data-action="wizard" data-kind="income">＋ Ingreso</button>
      <button class="btn btn-sm" data-action="wizard" data-kind="expense">🛒 Gasto</button>
      ${pending ? '<button class="btn btn-sm" data-action="dist-cash">🎯 Distribuir</button>' : ''}
      <span class="isl-sync"><span class="isl-dot ${syncState}"></span>${SYNC_TXT[syncState] || ''}</span>
    </div>`;
  setHTML(el, `<div class="isl-c">${compact}</div><div class="isl-m">${more}</div>`);
  sizeIsland();
}
function sizeIsland() {
  const el = $('#island'); if (!el) return;
  const box = el.querySelector(ISL.msg ? '.isl-msg' : ISL.open ? '.isl-m' : '.isl-c'); if (!box) return;
  el.classList.toggle('open', ISL.open && !ISL.msg); el.classList.toggle('msg', ISL.msg);
  el.style.width = box.offsetWidth + 'px'; el.style.height = box.offsetHeight + 'px';
}
function islandToast(html) {
  const el = $('#island'); if (!el) return false;
  ISL.msg = true; clearTimeout(ISL.t);
  const old = el.querySelector('.isl-msg'); if (old) old.remove();
  el.insertAdjacentHTML('beforeend', `<div class="isl-msg">${iconize(html)}</div>`);
  requestAnimationFrame(sizeIsland);
  ISL.t = setTimeout(() => { ISL.msg = false; sizeIsland(); setTimeout(() => { if (!ISL.msg) renderIsland(); }, 450); }, 2400);
  return true;
}
function setupIsland() {
  const el = $('#island'); if (!el) return;
  const set = v => { if (ISL.open === v) return; ISL.open = v; sizeIsland(); };
  el.addEventListener('mouseenter', () => { clearTimeout(ISL.hov); ISL.hov = setTimeout(() => set(true), 90); });
  el.addEventListener('mouseleave', () => { clearTimeout(ISL.hov); ISL.hov = setTimeout(() => set(false), 220); });
  el.addEventListener('focusin', () => set(true));
  el.addEventListener('focusout', e => { if (!el.contains(e.relatedTarget)) set(false); });
  el.addEventListener('click', e => { if (!e.target.closest('[data-action]')) set(!ISL.open); else set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  renderIsland();
}

/* ================= render principal ================= */
const NAV = [
  { v: 'inicio', ico: '🏠', name: 'Inicio' },
  { v: 'cuentas', ico: '🏦', name: 'Cuentas' },
  { v: 'clientes', ico: '👥', name: 'Clientes', also: 'proyecto' },
  { v: 'deudas', ico: '🤝', name: 'Deudas' },
  { v: 'informes', ico: '📊', name: 'Informes', desktopOnly: true },
  { v: 'movimientos', ico: '🧾', name: 'Movimientos', desktopOnly: true },
  { v: 'ajustes', ico: '⚙️', name: 'Ajustes', desktopOnly: true },
];
function renderNav() {
  const item = n => `<button class="nav-item ${UI.view === n.v || UI.view === n.also ? 'active' : ''}" data-action="go" data-view="${n.v}"><span class="ico">${n.ico}</span>${n.name}</button>`;
  setHTML($('#sideNav'), NAV.map(item).join(''));
  const mob = NAV.filter(n => !n.desktopOnly);
  setHTML($('#bottomNav'), item(mob[0]) + item(mob[1]) + `<button class="nav-fab" data-action="quick" aria-label="Registrar">＋</button>` + item(mob[2]) + item(mob[3]));
}
function render() {
  const v = VIEWS[UI.view] ? UI.view : 'inicio';
  const key = v + ':' + (UI.projectId || ''), changed = _lastView !== null && key !== _lastView;
  _lastView = key;
  const paint = () => { renderNav(); setHTML($('#view'), VIEWS[v]()); enterView(changed); if (changed) window.scrollTo(0, 0); };
  if (changed && document.startViewTransition && !REDUCED()) document.startViewTransition(paint); else paint();
  renderIsland();
  document.title = `NURVIA · ${v === 'proyecto' ? (project(UI.projectId)?.name || 'Proyecto') : NAV.find(n => n.v === v)?.name || ''}`;
  renderSyncDot();
}
const monthNav = () => `<div class="month-nav"><button data-action="month" data-d="-1" aria-label="Mes anterior">‹</button><span title="${periodRange(S.month)}">${monthLabel(S.month)}</span><button data-action="month" data-d="1" aria-label="Mes siguiente">›</button></div>`;

function txRow(t) {
  let ico = '•', title = '', sub = '', amt = '', cls = '';
  if (t.type === 'income') {
    const p = project(t.projectId), c = client(t.clientId), s = src(t.sourceId);
    ico = p ? '📁' : (s?.type === 'regalo' ? '🎁' : s?.type === 'fijo' ? '📌' : '💸');
    title = p ? `${c?.name || 'Cliente'} · ${p.name}` : (s?.name || 'Ingreso');
    sub = `Ingreso → ${accName(t.to)}`; amt = '+' + money(t.amount); cls = 'pos';
  } else if (t.type === 'expense') {
    const c = cat(t.categoryId); ico = c?.icon || '🧾'; title = c?.name || 'Gasto';
    sub = `${GROUPS[c?.group]?.name || 'Gasto'} · ${accName(t.from)}`; amt = '-' + money(t.amount); cls = 'neg';
  } else if (t.type === 'transfer') {
    ico = t.ruleId ? '🎯' : '⇄'; title = t.ruleId ? (t.note || 'Págate primero') : 'Movimiento entre cuentas';
    sub = `${accName(t.from)} → ${accName(t.to)}`; amt = money(t.amount);
  } else if (t.type === 'adjust') {
    ico = '✏️'; title = 'Ajuste de saldo'; sub = accName(t.to); amt = (t.amount >= 0 ? '+' : '') + money(t.amount); cls = t.amount >= 0 ? 'pos' : 'neg';
  } else if (t.type === 'debt_in' || t.type === 'debt_out') {
    const d = debt(t.debtId); ico = '🤝';
    title = d ? `${d.person}${d.concept ? ' · ' + d.concept : ''}` : 'Deuda';
    const inn = t.type === 'debt_in';
    sub = (t.kindLabel || (inn ? 'Entrada por deuda' : 'Salida por deuda')) + ' · ' + accName(inn ? t.to : t.from);
    amt = (inn ? '+' : '-') + money(t.amount); cls = inn ? 'pos' : 'neg';
  }
  if (t.note && t.type !== 'transfer') sub += ` · ${t.note}`;
  return `<div class="tx" data-action="tx" data-id="${t.id}"><div class="tx-ico ${cls}">${ico}</div><div class="tx-main"><div class="tx-title">${esc(title)}</div><div class="tx-sub">${esc(sub)}</div></div><div class="tx-amt ${cls}">${amt}</div></div>`;
}
const sortTx = list => [...list].sort((a, b) => b.date.localeCompare(a.date) || (S.tx.indexOf(b) - S.tx.indexOf(a)));

const VIEWS = {};

/* ---------- Inicio ---------- */
VIEWS.inicio = () => {
  const b = balances();
  const total = r2(S.accounts.filter(a => a.kind !== 'external').reduce((s, a) => s + b[a.id], 0));
  const metas = S.accounts.filter(a => a.kind === 'meta');
  const pend = r2(pendingCash().reduce((a, t) => a + t.amount, 0));
  const fixed = fixedStatus(ymOf(todayISO()));
  const projAccs = S.accounts.filter(a => a.kind === 'project');
  const metasSum = r2(metas.reduce((a, m) => a + b[m.id], 0));
  const m = monthSummary(S.month);
  const meDeben = r2(S.debts.filter(d => d.dir === 'medeben').reduce((a, d) => a + debtStats(d).left, 0) + S.clients.reduce((a, c) => a + clientPending(c.id).pending, 0));
  const debo = r2(S.debts.filter(d => d.dir === 'debo').reduce((a, d) => a + debtStats(d).left, 0));
  const recent = sortTx(S.tx).slice(0, 7);
  const hour = new Date().getHours();
  const hi = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  const firstRun = S.tx.length === 0;

  const segs = [...m.byRule.filter(r => r.amount > 0).map(r => ({ c: acc(r.accountId)?.color || '#4d8dff', v: r.amount })), ...m.byGroup.map(g => ({ c: g.color, v: g.amount })), { c: '#2a3833', v: Math.max(0, m.saldo) }];
  const segTotal = segs.reduce((a, s) => a + s.v, 0);
  const typeNames = { ...Object.fromEntries(Object.entries(SRC_TYPES).map(([k, v]) => [k, v.name + 's'])), proyecto: 'Proyectos / clientes' };
  typeNames.fijo = 'Fijos'; typeNames.variable = 'Variables'; typeNames.negocio = 'Negocio'; typeNames.regalo = 'Regalos';

  return `
  <div class="page-head"><div><p>Periodo ${periodRange(S.month)}</p><h1>Tu dinero hoy</h1></div></div>
  <div class="grid grid-2">
    <div class="grid">
      <div class="card hero">
        <div class="label">Patrimonio total</div>
        <span class="hero-line"></span>
        <div class="total num" data-count="${total}" data-key="total">${money(total)}</div>
        <div class="hero-split">
          <div><b data-count="${b.principal ?? 0}" data-key="principal">${money(b.principal ?? 0)}</b><span>${esc(accName('principal'))}</span></div>
          <div><b data-count="${metasSum}" data-key="metas">${money(metasSum)}</b><span>En ${metas.length} metas</span></div>
          ${projAccs.length ? `<div><b>${money(r2(projAccs.reduce((a, p) => a + b[p.id], 0)))}</b><span>En proyectos</span></div>` : ''}
          ${b.efectivo !== undefined ? `<div><b>${money(b.efectivo)}</b><span>Efectivo</span></div>` : ''}
        </div>
      </div>
      <div class="quick">
        <button data-action="wizard" data-kind="income"><span class="qi in">💸</span>Ingreso</button>
        <button data-action="wizard" data-kind="expense"><span class="qi out">🛒</span>Gasto</button>
        <button data-action="wizard" data-kind="transfer"><span class="qi mv">⇄</span>Mover</button>
        <button data-action="fixed"><span class="qi fx">📌</span>Fijos de hoy</button>
      </div>
      <button class="searchbar" data-action="palette">🔍 <span>Busca o escribe: «gasté 5 en comida»…</span><kbd>Ctrl K</kbd></button>
      ${pend > 0 ? `<div class="card" style="border-color:#34488a"><h3>🎯 Por distribuir <span class="num pos">${money(pend)}</span></h3><p class="muted small" style="margin:-4px 0 12px">Mira cuánto va a cada meta, hazlo en tu banco y luego confírmalo aquí.</p><button class="btn btn-primary" data-action="dist-cash">Ver cuánto va a cada meta</button></div>` : ''}
      ${fixed.length ? `<div class="card"><h3>📅 Gastos fijos de este mes <span class="faint small">${fixed.filter(x => x.paid).length}/${fixed.length} pagados</span></h3>${fixed.map(({ f, paid }) => `<div class="member"><div class="tx-ico">${cat(f.categoryId)?.icon || '📅'}</div><div class="tx-main"><div class="tx-title">${esc(f.name)}</div><div class="tx-sub">Cada día ${f.day} · ${money(f.amount)}</div></div>${paid ? '<span class="pill green">Pagado ✓</span>' : `<button class="btn btn-sm btn-primary" data-action="pay-fixed" data-id="${f.id}">Pagar</button>`}</div>`).join('')}</div>` : ''}
      ${firstRun ? `<div class="card"><h3>👋 Empecemos</h3><p class="muted" style="margin:0 0 12px">Pon cuánto tienes ahora mismo en cada cuenta para que los saldos cuadren con tu banco.</p><button class="btn btn-primary" data-action="go" data-view="cuentas">Poner mis saldos</button></div>` : ''}
      <div class="card">
        <h2>Tu mes ${monthNav()}</h2><p class="faint small" style="margin:-6px 0 10px">Periodo ${periodRange(S.month)}${S.month === ymOf(todayISO()) ? ' · en curso' : ''}</p>
        <div class="stackbar">${segTotal > 0 ? segs.filter(s => s.v > 0).map(s => `<span style="flex-grow:${s.v};background:${s.c}"></span>`).join('') : ''}</div>
        <div class="flow">
          <div class="flow-line total" style="border:0;margin:0;padding-top:4px"><span class="lbl">💰 Ingresos A</span><span class="num pos">${money(m.incomeA)}</span></div>
          ${Object.entries(m.byType).map(([k, v]) => `<div class="flow-line sub"><span class="lbl">${typeNames[k] || k}</span><span class="num">${money(v)}</span></div>`).join('')}
          <div class="flow-line total"><span class="lbl">🎯 Págate primero</span><span class="num">-${money(m.dist)}</span></div>
          ${m.byRule.filter(r => r.pct > 0 || r.amount > 0).map(r => `<div class="flow-line sub"><span class="lbl"><i class="dot" style="background:${acc(r.accountId)?.color || '#888'}"></i>${esc(r.name)} <span class="faint">${r.pct}%</span></span><span class="num">${money(r.amount)}</span></div>`).join('')}
          <div class="flow-line total"><span class="lbl">✨ Ingreso neto</span><span class="num">${money(m.neto)}</span></div>
          <div class="flow-line total"><span class="lbl">🛒 Gastos</span><span class="num">-${money(m.expTotal)}</span></div>
          ${m.byGroup.map(g => `<div class="flow-line sub"><span class="lbl"><i class="dot" style="background:${g.color}"></i>${g.name}</span><span class="num">${money(g.amount)}</span></div>`).join('')}
          <div class="flow-line grand"><span class="lbl">Saldo del mes</span><span class="num ${m.saldo >= 0 ? 'pos' : 'neg'}">${money(m.saldo)}</span></div>
          ${m.viaExternal > 0 ? `<p class="faint small" style="margin:8px 2px 0">👩 ${money(m.viaExternal)} cobrados a la cuenta de mami (no suman a tus ingresos).</p>` : ''}
          ${m.fromMetas > 0 ? `<p class="faint small" style="margin:8px 2px 0">+ ${money(m.fromMetas)} gastados desde metas o proyectos (no restan al saldo).</p>` : ''}
        </div>
      </div>
    </div>
    <div class="grid">
      <div class="card">
        <h2>Metas <a class="link" href="#cuentas" data-action="go" data-view="cuentas">Ver todas</a></h2>
        <div class="stack">
          ${metas.map(a => metaMini(a, b[a.id])).join('') || '<p class="muted">Aún no tienes metas.</p>'}
        </div>
      </div>
      <div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)">
        <div class="card tap" data-action="go" data-view="deudas" data-tab="medeben"><div class="muted small">Me deben</div><div class="num pos" style="font-size:24px;font-weight:800">${money(meDeben)}</div></div>
        <div class="card tap" data-action="go" data-view="deudas" data-tab="debo"><div class="muted small">Yo debo</div><div class="num ${debo > 0 ? 'neg' : ''}" style="font-size:24px;font-weight:800">${money(debo)}</div></div>
      </div>
      <div class="card">
        <h2>Últimos movimientos <a class="link" href="#movimientos" data-action="go" data-view="movimientos">Ver todo</a></h2>
        <div class="tx-list">${recent.map(txRow).join('') || '<div class="empty"><span class="big">🌱</span>Registra tu primer ingreso con el botón ＋</div>'}</div>
      </div>
    </div>
  </div>`;
};
function metaMini(a, bal) {
  const pct = a.goal > 0 ? Math.min(100, bal / a.goal * 100) : 0;
  return `<div class="tap" data-action="account" data-id="${a.id}" style="cursor:pointer">
    <div class="row between"><span class="row"><span>${a.icon}</span><b>${esc(a.name)}</b></span><span class="num">${money(bal)}${a.goal ? `<span class="faint small"> / ${money(a.goal)}</span>` : ''}</span></div>
    ${a.goal ? `<div class="bar" style="margin-top:7px"><span style="width:${pct}%;background:${a.color}"></span></div>` : ''}
  </div>`;
}

/* ---------- Cuentas ---------- */
VIEWS.cuentas = () => {
  const b = balances();
  const card = a => {
    const pct = a.goal > 0 ? Math.min(100, b[a.id] / a.goal * 100) : 0;
    const rule = S.rules.find(r => r.accountId === a.id && r.on && r.pct > 0);
    return `<div class="card tap acc ${a.kind === 'main' ? 'main' : ''}" data-action="account" data-id="${a.id}">
      <div class="acc-top"><div class="acc-ico" style="background:${a.color}1c;color:${a.color}">${a.icon}</div><div><div class="acc-name">${esc(a.name)}</div><div class="faint small">${KIND_NAMES[a.kind]}${rule ? ` · recibe ${rule.pct}%` : ''}</div></div></div>
      <div class="acc-bal num ${b[a.id] < 0 ? 'neg' : ''}">${money(b[a.id])}</div>
      ${a.goal ? `<div class="row between small muted" style="margin-top:8px"><span>Meta ${money(a.goal)}</span><span>${Math.round(pct)}%</span></div><div class="bar" style="margin-top:6px"><span style="width:${pct}%;background:${a.color}"></span></div>` : ''}
    </div>`;
  };
  const sec = (title, list) => list.length ? `<div class="group-label" style="margin:20px 2px 10px">${title}</div><div class="cards">${list.map(card).join('')}</div>` : '';
  const total = r2(S.accounts.filter(a => a.kind !== 'external').reduce((s, a) => s + b[a.id], 0));
  return `
  <div class="page-head"><div><h1>Cuentas y metas</h1><p>Total: <b class="num">${money(total)}</b></p></div>
    <div class="row"><button class="btn btn-sm" data-action="wizard" data-kind="transfer">⇄ Mover</button><button class="btn btn-sm btn-primary" data-action="new-account">＋ Meta</button></div></div>
  ${sec('Cuenta principal y efectivo', S.accounts.filter(a => a.kind === 'main' || a.kind === 'cash'))}
  ${sec('Metas (subcuentas)', S.accounts.filter(a => a.kind === 'meta'))}
  ${sec('Cuentas de proyectos', S.accounts.filter(a => a.kind === 'project'))}
  ${sec('Cuentas externas (no suman a tu total)', S.accounts.filter(a => a.kind === 'external'))}
  <p class="faint small mt">Tip: toca una cuenta para ajustar su saldo real, cambiar la meta o ver sus movimientos.</p>`;
};

/* ---------- Clientes y proyectos ---------- */
VIEWS.clientes = () => {
  const tab = UI.peopleTab;
  let body = '';
  if (tab === 'proyectos') {
    const list = S.projects.filter(p => !p.archived);
    const arch = S.projects.filter(p => p.archived);
    const pcard = p => {
      const st = projectStats(p); const pct = st.total ? st.paid / st.total * 100 : 0;
      return `<div class="card tap" data-action="project" data-id="${p.id}">
        <div class="row between"><b style="font-size:16px">${esc(p.name)}</b><span class="pill">${p.members.filter(m => m.done).length}/${p.members.length} hechos</span></div>
        <div class="muted small" style="margin:2px 0 12px">${money(p.price)} c/u · entra a ${esc(accName(p.accountId))}</div>
        <div class="row between small"><span>Cobrado <b class="num pos">${money(st.paid)}</b></span><span>Falta <b class="num ${st.pending ? 'neg' : ''}">${money(st.pending)}</b></span></div>
        <div class="bar" style="margin-top:8px"><span style="width:${pct}%;background:${p.color}"></span></div>
      </div>`;
    };
    body = list.length ? `<div class="cards">${list.map(pcard).join('')}</div>` : `<div class="card empty"><span class="big">📁</span>Crea un proyecto, por ejemplo <b>Curso atención al ciudadano</b>, y agrega a los clientes que lo tomaron.<div class="mt"><button class="btn btn-primary" data-action="new-project">＋ Nuevo proyecto</button></div></div>`;
    if (arch.length) body += `<div class="group-label" style="margin:22px 2px 10px">Archivados</div><div class="cards">${arch.map(pcard).join('')}</div>`;
  } else {
    const list = [...S.clients].sort((a, b) => a.name.localeCompare(b.name));
    body = list.length ? `<div class="card"><div class="tx-list">${list.map(c => {
      const pend = clientPending(c.id).pending;
      const nproj = S.projects.filter(p => p.members.some(m => m.clientId === c.id)).length;
      return `<div class="tx" data-action="client" data-id="${c.id}"><div class="avatar" style="background:${colorFor(c.name)}">${esc(initials(c.name))}</div><div class="tx-main"><div class="tx-title">${esc(c.name)}</div><div class="tx-sub">${nproj} proyecto(s)${c.phone ? ' · ' + esc(c.phone) : ''}</div></div>${pend ? `<span class="pill red">Debe ${money(pend)}</span>` : '<span class="pill green">Al día</span>'}</div>`;
    }).join('')}</div></div>` : `<div class="card empty"><span class="big">👥</span>Aún no tienes clientes.<div class="mt"><button class="btn btn-primary" data-action="new-client">＋ Nuevo cliente</button></div></div>`;
  }
  return `
  <div class="page-head"><div><h1>Clientes</h1><p>Proyectos, quién pagó y quién te debe.</p></div>
    <button class="btn btn-sm btn-primary" data-action="${tab === 'proyectos' ? 'new-project' : 'new-client'}">＋ ${tab === 'proyectos' ? 'Proyecto' : 'Cliente'}</button></div>
  <div class="tabs"><button class="tab ${tab === 'proyectos' ? 'active' : ''}" data-action="ptab" data-tab="proyectos">Proyectos</button><button class="tab ${tab === 'clientes' ? 'active' : ''}" data-action="ptab" data-tab="clientes">Clientes</button></div>
  ${body}`;
};

/* ---------- Deudas ---------- */
VIEWS.deudas = () => {
  const tab = UI.debtTab;
  const list = S.debts.filter(d => d.dir === tab).map(d => ({ d, st: debtStats(d) })).sort((a, b) => (a.st.done - b.st.done) || String(a.st.next || '9').localeCompare(String(b.st.next || '9')));
  const totalLeft = r2(list.reduce((a, x) => a + x.st.left, 0));
  const projPend = tab === 'medeben' ? S.clients.map(c => ({ c, ...clientPending(c.id) })).filter(x => x.pending > 0) : [];
  const projTotal = r2(projPend.reduce((a, x) => a + x.pending, 0));
  const dcard = ({ d, st }) => {
    const pct = d.total ? st.paid / d.total * 100 : 0;
    return `<div class="card tap" data-action="debt" data-id="${d.id}" style="${st.done ? 'opacity:.6' : ''}">
      <div class="row between"><div class="row"><div class="avatar" style="background:${colorFor(d.person)}">${esc(initials(d.person))}</div><div><b>${esc(d.person)}</b><div class="muted small">${esc(d.concept || (tab === 'debo' ? 'Le debo' : 'Me debe'))}</div></div></div>
      ${st.done ? '<span class="pill green">Pagada ✓</span>' : st.overdue ? '<span class="pill red">Atrasada</span>' : st.next ? `<span class="pill">${fmtDate(st.next)}</span>` : ''}</div>
      <div class="row between" style="margin:14px 0 8px"><span class="num" style="font-size:22px;font-weight:800">${money(st.left)}</span><span class="muted small">de ${money(d.total)}</span></div>
      <div class="bar"><span style="width:${pct}%;background:${tab === 'debo' ? 'var(--coral)' : 'var(--accent)'}"></span></div>
      ${st.cuota && !st.done ? `<div class="muted small" style="margin-top:8px">Cuota ${d.plan.freq}: <b>${money(st.cuota)}</b> · ${st.schedule.filter(s => s.done).length}/${d.plan.cuotas} pagadas</div>` : ''}
    </div>`;
  };
  return `
  <div class="page-head"><div><h1>Deudas</h1><p>Lo que debes y lo que te deben, con plan de pagos.</p></div>
    <button class="btn btn-sm btn-primary" data-action="new-debt">＋ Deuda</button></div>
  <div class="tabs"><button class="tab ${tab === 'medeben' ? 'active' : ''}" data-action="dtab" data-tab="medeben">Me deben</button><button class="tab ${tab === 'debo' ? 'active' : ''}" data-action="dtab" data-tab="debo">Yo debo</button></div>
  <div class="card" style="margin-bottom:14px"><div class="muted small">${tab === 'debo' ? 'Total que debes' : 'Total que te deben'}</div><div class="num ${tab === 'debo' ? 'neg' : 'pos'}" style="font-size:32px;font-weight:800">${money(r2(totalLeft + projTotal))}</div>
    ${projTotal ? `<div class="muted small">${money(totalLeft)} en préstamos · ${money(projTotal)} pendiente de proyectos</div>` : ''}</div>
  ${list.length ? `<div class="cards">${list.map(dcard).join('')}</div>` : (projPend.length ? '' : `<div class="card empty"><span class="big">${tab === 'debo' ? '🎉' : '🤝'}</span>${tab === 'debo' ? 'No debes nada' : 'Nadie te debe por ahora.'}</div>`)}
  ${projPend.length ? `<div class="group-label" style="margin:22px 2px 10px">Pendiente de clientes (proyectos)</div><div class="card"><div class="tx-list">${projPend.map(x => `<div class="tx" data-action="client" data-id="${x.c.id}"><div class="avatar" style="background:${colorFor(x.c.name)}">${esc(initials(x.c.name))}</div><div class="tx-main"><div class="tx-title">${esc(x.c.name)}</div><div class="tx-sub">${x.items.map(i => esc(i.p.name)).join(', ')}</div></div><span class="tx-amt pos">${money(x.pending)}</span></div>`).join('')}</div></div>` : ''}`;
};

/* ---------- Informes ---------- */
function periodReport(ym) {
  const txs = S.tx.filter(t => ymOf(t.date) === ym);
  const m = monthSummary(ym);
  const spent = r2(txs.filter(t => t.type === 'expense').reduce((a, t) => a + t.amount, 0));
  const top = (list, key, label) => { const g = {}; for (const t of list) { const k = key(t); g[k] = g[k] || { name: label(t), v: 0 }; g[k].v = r2(g[k].v + t.amount); } return Object.values(g).sort((a, b) => b.v - a.v).slice(0, 3); };
  const topExp = top(txs.filter(t => t.type === 'expense'), t => t.categoryId, t => `${cat(t.categoryId)?.icon || '🧾'} ${cat(t.categoryId)?.name || 'Gasto'}`);
  const topInc = top(txs.filter(t => t.type === 'income' && acc(t.to)?.kind !== 'external'), t => t.projectId || t.sourceId, t => t.projectId ? `📁 ${project(t.projectId)?.name || 'Proyecto'}` : `💸 ${src(t.sourceId)?.name || 'Ingreso'}`);
  const topMeta = top(txs.filter(t => t.type === 'transfer' && acc(t.to)?.kind === 'meta'), t => t.to, t => `${acc(t.to)?.icon || '🎯'} ${accName(t.to)}`);
  return { m, spent, topExp, topInc, topMeta, n: txs.length };
}
VIEWS.informes = () => {
  const cur = ymOf(todayISO());
  const periods = [...new Set(S.tx.map(t => ymOf(t.date)))].sort().reverse();
  const list3 = (title, items, cls) => `<div><div class="group-label">${title}</div>${items.length ? items.map((x, i) => `<div class="flow-line"><span class="lbl">${['🥇', '🥈', '🥉'][i]} ${esc(x.name)}</span><span class="num ${cls}">${money(x.v)}</span></div>`).join('') : '<p class="faint small">—</p>'}</div>`;
  const card = ym => {
    const r = periodReport(ym);
    return `<div class="card">
      <h2><span style="text-transform:capitalize">${monthLabel(ym)}</span> ${ym === cur ? '<span class="pill gold">En curso</span>' : '<span class="pill">Cerrado</span>'}</h2>
      <p class="faint small" style="margin:-6px 0 12px">${periodRange(ym)} · ${r.n} movimientos</p>
      <div class="row wrap" style="gap:18px;margin-bottom:6px">
        <div><div class="muted small">Conseguiste</div><div class="num pos" style="font-size:24px;font-weight:800">${money(r.m.incomeA)}</div></div>
        <div><div class="muted small">Gastaste</div><div class="num neg" style="font-size:24px;font-weight:800">${money(r.spent)}</div></div>
        <div><div class="muted small">A metas</div><div class="num" style="font-size:24px;font-weight:800">${money(r.m.dist)}</div></div>
      </div>
      <div class="grid grid-3">${list3('Mayores ingresos', r.topInc, 'pos')}${list3('Mayores gastos', r.topExp, 'neg')}${list3('Metas que más recibieron', r.topMeta, '')}</div>
    </div>`;
  };
  return `<div class="page-head"><div><h1>Informes</h1><p>Cada mes se cierra el día ${S.cutDay} y su resumen queda aquí.</p></div></div>
    <div class="grid">${periods.length ? periods.map(card).join('') : '<div class="card empty"><span class="big">📊</span>Cuando registres movimientos, aquí verás el resumen de cada mes.</div>'}</div>`;
};

/* ---------- Movimientos ---------- */
VIEWS.movimientos = () => {
  const f = UI.txFilter;
  const match = t => f === 'todo' || (f === 'ingresos' && t.type === 'income') || (f === 'gastos' && t.type === 'expense') || (f === 'mover' && (t.type === 'transfer' || t.type === 'adjust')) || (f === 'deudas' && t.type.startsWith('debt'));
  const list = sortTx(S.tx.filter(t => ymOf(t.date) === S.month && match(t)));
  let html = '', day = '';
  for (const t of list) { if (t.date !== day) { day = t.date; html += `<div class="day-head">${fmtDay(day)}</div>`; } html += txRow(t); }
  const fl = (k, n) => `<button class="chip ${f === k ? 'sel' : ''}" data-action="txf" data-f="${k}">${n}</button>`;
  return `
  <div class="page-head"><div><h1>Movimientos</h1><p>${list.length} en ${monthLabel(S.month)}</p></div>${monthNav()}</div>
  <div class="chips" style="margin-bottom:14px">${fl('todo', 'Todo')}${fl('ingresos', 'Ingresos')}${fl('gastos', 'Gastos')}${fl('mover', 'Movimientos')}${fl('deudas', 'Deudas')}</div>
  <div class="card"><div class="tx-list">${html || '<div class="empty"><span class="big">🗓️</span>Nada registrado en este mes.</div>'}</div></div>`;
};

/* ---------- Ajustes ---------- */
VIEWS.ajustes = () => {
  const accOpts = sel => S.accounts.map(a => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${esc(a.icon + ' ' + a.name)}</option>`).join('');
  const totalPct = S.rules.filter(r => r.on).reduce((a, r) => a + Number(r.pct || 0), 0);
  return `
  <div class="page-head"><div><h1>Ajustes</h1><p>Tus reglas, fuentes y categorías.</p></div></div>
  <div class="grid grid-2">
    <div class="grid">
      <div class="card">
        <h2>🎯 Págate primero <span class="pill ${totalPct > 100 ? 'red' : 'green'}">${totalPct}% del ingreso</span></h2>
        <p class="muted small" style="margin-top:-4px">Cada vez que entra dinero, la app te propone mandar estos porcentajes a tus metas. Lo que queda es tu ingreso neto.</p>
        <p class="faint small">Orden = prioridad: se reparte de arriba hacia abajo. Usa ↑ para subir una meta.</p>
        ${S.rules.map((r, i) => `<div class="set-row">
          <input value="${esc(r.name)}" data-set="rule" data-id="${r.id}" data-k="name" aria-label="Nombre">
          <input type="number" inputmode="decimal" min="0" max="100" value="${r.pct}" data-set="rule" data-id="${r.id}" data-k="pct" aria-label="Porcentaje">
          <select class="acc-sel" data-set="rule" data-id="${r.id}" data-k="accountId">${accOpts(r.accountId)}</select>
          <span class="row" style="gap:2px">${i ? `<button class="del-btn" style="width:28px" data-action="mv-rule" data-id="${r.id}" aria-label="Subir prioridad">↑</button>` : ''}<button class="del-btn" style="width:28px" data-action="del-rule" data-id="${r.id}" aria-label="Eliminar">✕</button></span></div>`).join('')}
        <button class="btn btn-sm" data-action="add-rule">＋ Regla</button>
      </div>
      <div class="card">
        <h2>💸 Fuentes de ingreso</h2>
        <p class="muted small" style="margin-top:-4px">Las fuentes <b>fijas</b> con monto aparecen en «Fijos de hoy» para registrarlas de un toque.</p>
        ${S.sources.map(s => `<div class="set-row src">
          <input value="${esc(s.name)}" data-set="source" data-id="${s.id}" data-k="name">
          <select data-set="source" data-id="${s.id}" data-k="type">${Object.entries(SRC_TYPES).map(([k, v]) => `<option value="${k}" ${s.type === k ? 'selected' : ''}>${v.name}</option>`).join('')}</select>
          <input type="number" inputmode="decimal" placeholder="$" value="${s.amount || ''}" data-set="source" data-id="${s.id}" data-k="amount">
          <button class="del-btn" data-action="del-source" data-id="${s.id}">✕</button></div>`).join('')}
        <button class="btn btn-sm" data-action="add-source">＋ Fuente</button>
      </div>
    </div>
    <div class="grid">
      <div class="card">
        <h2>🛒 Categorías de gasto</h2>
        ${S.categories.map(c => `<div class="set-row cat">
          <input value="${esc(c.icon + ' ' + c.name)}" data-set="category" data-id="${c.id}" data-k="label">
          <select data-set="category" data-id="${c.id}" data-k="group">${Object.entries(GROUPS).map(([k, v]) => `<option value="${k}" ${c.group === k ? 'selected' : ''}>${v.name}</option>`).join('')}</select>
          <button class="del-btn" data-action="del-cat" data-id="${c.id}">✕</button></div>`).join('')}
        <button class="btn btn-sm" data-action="add-cat">＋ Categoría</button>
      </div>
      <div class="card">
        <h2>📅 Gastos fijos</h2>
        <p class="muted small" style="margin-top:-4px">Se recuerdan cada mes en Inicio para pagarlos con un toque.</p>
        ${S.fixedExp.map(f => `<div class="set-row cat" style="grid-template-columns:1fr 80px 60px 40px">
          <input value="${esc(f.name)}" data-set="fixed" data-id="${f.id}" data-k="name" aria-label="Nombre">
          <input type="number" inputmode="decimal" value="${f.amount}" data-set="fixed" data-id="${f.id}" data-k="amount" aria-label="Monto">
          <input type="number" min="1" max="31" value="${f.day}" data-set="fixed" data-id="${f.id}" data-k="day" aria-label="Día">
          <button class="del-btn" data-action="del-fixed" data-id="${f.id}">✕</button></div>`).join('')}
        <button class="btn btn-sm" data-action="add-fixed">＋ Gasto fijo</button>
      </div>
      <div class="card">
        <h2>🗓️ Inicio de mes</h2>
        <p class="muted small" style="margin-top:-4px">Tu mes empieza el día <b>${S.cutDay}</b>: del ${S.cutDay} de diciembre al ${S.cutDay - 1} de enero es «diciembre». Al llegar el día ${S.cutDay}, Inicio arranca de cero y el mes anterior queda en Informes.</p>
        <label class="field" style="max-width:140px"><span>Día de inicio</span><input type="number" min="1" max="28" value="${S.cutDay}" data-set="cut"></label>
      </div>
      <div class="card">
        <h2>☁️ Sincronización ${SY ? `<span class="pill ${syncState === 'err' ? 'red' : 'green'}">${syncState === 'err' ? 'Con error' : 'Activa'}</span>` : '<span class="pill">Apagada</span>'}</h2>
        ${SY ? `<p class="muted small" style="margin-top:-4px">Guardando en <b>${esc(SY.repo)}</b> (privado). Última vez: ${SY.last ? new Date(SY.last).toLocaleString('es-EC') : '—'}.<br>Cada cambio se sube solo y al abrir la app se baja lo nuevo de tus otros dispositivos.</p>
          <div class="row wrap"><button class="btn btn-sm btn-primary" data-action="sync">⟳ Sincronizar ahora</button><button class="btn btn-sm" data-action="sync-off">Desconectar</button></div>`
        : `<p class="muted small" style="margin-top:-4px">Conecta tu teléfono, tu PC y Claude a los mismos datos. Se guardan en un repositorio <b>privado</b> de tu GitHub.</p>
          <ol class="muted small" style="padding-left:18px;margin:6px 0 12px">
            <li>Abre <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">crear token de GitHub</a>.</li>
            <li>Nombre: NURVIA · Vencimiento: 1 año · <b>Only select repositories → nurvia-data</b>.</li>
            <li>Permissions → Repository → <b>Contents: Read and write</b> → Generate token.</li>
            <li>Copia el token y pégalo aquí (hazlo una vez en cada dispositivo).</li>
          </ol>
          <label class="field"><span>Repositorio</span><input name="sy-repo" value="xdkevin17005-sys/nurvia-data"></label>
          <label class="field"><span>Token</span><input name="sy-token" type="password" autocomplete="off" placeholder="github_pat_…"></label>
          <button class="btn btn-sm btn-primary" data-action="sync-connect">Conectar</button>`}
      </div>
      <div class="card">
        <h2>💾 Tus datos</h2>
        <p class="muted small" style="margin-top:-4px">Todo se guarda en este dispositivo. Haz una copia de vez en cuando, o úsala para pasar tus datos al teléfono.</p>
        <div class="row wrap"><button class="btn btn-sm btn-primary" data-action="export">⬇ Exportar copia</button><button class="btn btn-sm" data-action="import">⬆ Importar copia</button><button class="btn btn-sm btn-danger" data-action="reset">Borrar todo</button></div>
      </div>
    </div>
  </div>`;
};

/* ================= sheets ================= */
function openSheet(html, keepWizard) {
  if (!keepWizard) W = null;
  const sh = $('#sheet'), was = sh.classList.contains('open') && !_sheetClosing;
  if (_sheetClosing) { _sheetTok++; _sheetClosing = false; }
  setHTML(sh, html); sh.classList.add('open'); $('#backdrop').classList.add('open');
  sh.scrollTop = 0;
  if (!was) sheetIn(sh);
  setTimeout(() => { const f = $('#sheet [autofocus]'); if (f) { f.focus(); if (f.select) f.select(); } }, 330);
}
function closeSheet(velocity) { $('#backdrop').classList.remove('open'); W = null; sheetOut($('#sheet'), typeof velocity === 'number' ? velocity : 0); }
const sheetHead = t => `<div class="sheet-head"><h2>${t}</h2><button class="icon-btn" data-action="close-sheet" aria-label="Cerrar">✕</button></div>`;
const fval = name => $(`#sheet [name="${name}"]`)?.value ?? '';
const fchk = name => !!$(`#sheet [name="${name}"]`)?.checked;

function toast(msg, burst) {
  if (burst && navigator.vibrate) navigator.vibrate(12);
  if (IS_DESK() && islandToast(esc(msg))) { if (burst && !REDUCED()) confetti(); return; }
  const t = $('#toast'); setHTML(t, esc(msg)); t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
  if (burst && !matchMedia('(prefers-reduced-motion: reduce)').matches) confetti();
}
function confetti() {
  if (window.confetti) {
    const o = { particleCount: 70, spread: 70, startVelocity: 32, ticks: 160, scalar: .9, colors: ['#3b82f6', '#60a5fa', '#e9c46a', '#f4ead5', '#34d399'], origin: { y: .85 }, disableForReducedMotion: true };
    window.confetti(o); return;
  }
}

/* ================= asistente paso a paso ================= */
let W = null;
const KINDS = {
  income: { label: 'Ingreso', color: 'var(--pos)' },
  expense: { label: 'Gasto', color: 'var(--coral)' },
  transfer: { label: 'Mover dinero', color: 'var(--sky)' },
};
const amountStep = q => ({
  key: 'amount', q,
  body: d => `<div class="amount-input"><span>$</span><input name="amount" data-bind="amount" type="text" inputmode="decimal" placeholder="0" autocomplete="off" value="${d.amount || ''}" autofocus></div>
    ${d.kind === 'income' ? `<div class="presets">${[5, 10, 15, 20, 50].map(v => `<button class="chip" data-action="wz-set" data-field="amount" data-value="${v}" data-next="1">$${v}</button>`).join('')}</div>` : ''}`,
  ok: d => num(d.amount) > 0,
});
const accChips = (field, sel, exclude) => {
  const b = balances();
  const order = { main: 0, cash: 1, external: 2, project: 3, meta: 4 };
  const list = S.accounts.filter(a => a.id !== exclude).sort((x, y) => (order[x.kind] ?? 9) - (order[y.kind] ?? 9));
  const s = acc(sel);
  const hint = (s?.kind === 'cash' || s?.kind === 'main') && field === 'to' ? `🎯 Queda pendiente de distribuir: la app te dirá cuánto mover a cada meta y lo confirmas cuando lo hagas en tu banco.${s.kind === 'cash' ? ' (Es efectivo: primero deposítalo.)' : ''}` : s?.kind === 'external' ? '👩 Este dinero no entra a tus cuentas: cuenta como cobrado, pero no suma a tu total.' : s?.kind === 'project' && field === 'to' ? '📁 Queda separado en la cuenta del proyecto.' : '';
  return `<div class="chips">${list.map(a => `<button class="chip ${sel === a.id ? 'sel' : ''}" data-action="wz-set" data-field="${field}" data-value="${a.id}">${a.icon} ${esc(a.name)} <small>${money(b[a.id])}</small></button>`).join('')}</div>${hint ? `<p class="muted small" style="margin:10px 2px 0">${hint}</p>` : ''}`;
};
const detailsFields = d => `<div class="field-row mt"><label class="field"><span>Fecha</span><input type="date" data-bind="date" value="${d.date}"></label><label class="field"><span>Nota (opcional)</span><input data-bind="note" value="${esc(d.note || '')}" placeholder="Ej: semana 2"></label></div>`;

const WIZ = {
  income: [
    amountStep('¿Cuánto dinero entró?'),
    {
      key: 'source', q: '¿De dónde viene?', when: d => !d.lockProject,
      body: d => {
        const grp = Object.entries(SRC_TYPES).map(([k, v]) => {
          const list = S.sources.filter(s => s.type === k); if (!list.length) return '';
          return `<div class="group-label">${v.name}${k === 'fijo' ? 's' : k === 'variable' ? 's' : ''}</div><div class="chips">${list.map(s => `<button class="chip ${d.sourceId === s.id ? 'sel' : ''}" data-action="wz-set" data-field="sourceId" data-value="${s.id}" data-next="1">${esc(s.name)}</button>`).join('')}</div>`;
        }).join('');
        return `${S.projects.some(p => !p.archived) ? `<div class="group-label">Clientes</div><div class="chips"><button class="chip ${d.sourceId === '__project' ? 'sel' : ''}" data-action="wz-set" data-field="sourceId" data-value="__project" data-next="1">📁 Pago de un cliente / proyecto</button></div>` : ''}
          ${grp}<div class="group-label">¿Otra?</div><div class="row"><input data-bind="newSource" placeholder="Nombre de nueva fuente" value="${esc(d.newSource || '')}"><select data-bind="newSourceType" style="width:130px">${Object.entries(SRC_TYPES).map(([k, v]) => `<option value="${k}" ${d.newSourceType === k ? 'selected' : ''}>${v.name}</option>`).join('')}</select></div>`;
      },
      ok: d => !!d.sourceId || !!(d.newSource || '').trim(),
      leave: d => {
        if (!d.sourceId && d.newSource?.trim()) {
          const s = { id: uid(), name: d.newSource.trim(), type: d.newSourceType || 'variable', amount: 0 }; S.sources.push(s); d.sourceId = s.id; d.newSource = '';
        }
        if (d.sourceId !== '__project') { d.projectId = null; d.clientId = null; if (!d._toTouched) d.to = 'principal'; }
      },
    },
    {
      key: 'project', q: '¿De qué proyecto?', when: d => d.sourceId === '__project' && !d.lockProject,
      body: d => `<div class="chips">${S.projects.filter(p => !p.archived).map(p => { const st = projectStats(p); return `<button class="chip ${d.projectId === p.id ? 'sel' : ''}" data-action="wz-set" data-field="projectId" data-value="${p.id}" data-next="1">${esc(p.name)} <small>falta ${money(st.pending)}</small></button>`; }).join('')}</div>`,
      ok: d => !!d.projectId,
      leave: d => { const p = project(d.projectId); if (p && !d._toTouched) d.to = p.accountId; },
    },
    {
      key: 'client', q: '¿Quién pagó?', when: d => d.sourceId === '__project' && d.projectId && !d.lockProject,
      body: d => {
        const p = project(d.projectId);
        const ms = p.members.map(m => ({ m, c: client(m.clientId), owe: r2(Math.max(0, m.price - memberPaid(p.id, m.clientId))) })).filter(x => x.c).sort((a, b) => b.owe - a.owe);
        return `${ms.length ? `<div class="chips">${ms.map(x => `<button class="chip ${d.clientId === x.c.id ? 'sel' : ''}" data-action="wz-set" data-field="clientId" data-value="${x.c.id}" data-next="1">${esc(x.c.name)} <small>${x.owe ? 'debe ' + money(x.owe) : 'al día'}</small></button>`).join('')}</div>` : '<p class="muted">Este proyecto aún no tiene clientes.</p>'}
          <div class="group-label">¿Cliente nuevo?</div><div class="row"><input data-bind="newClient" placeholder="Nombre del cliente" value="${esc(d.newClient || '')}"></div>`;
      },
      ok: d => !!d.clientId || !!(d.newClient || '').trim(),
      leave: d => {
        const p = project(d.projectId);
        if (!d.clientId && d.newClient?.trim()) { const c = { id: uid(), name: d.newClient.trim(), phone: '', note: '' }; S.clients.push(c); d.clientId = c.id; d.newClient = ''; }
        if (p && d.clientId && !p.members.some(m => m.clientId === d.clientId)) p.members.push({ clientId: d.clientId, price: p.price });
      },
    },
    {
      key: 'to', q: '¿A qué cuenta entra?',
      body: d => accChips('to', d.to) + detailsFields(d),
      ok: d => !!acc(d.to),
    },
    {
      key: 'dist', q: 'Págate primero 🎯', when: () => false,
      body: d => {
        const a = num(d.amount);
        const rules = S.rules.filter(r => r.pct > 0 && acc(r.accountId)); // en orden de prioridad
        const chosen = rules.filter(r => d.rules.includes(r.id));
        const out = r2(chosen.reduce((s, r) => s + r2(a * r.pct / 100), 0));
        return `<p class="muted" style="margin-top:-6px">De ${money(a)}, separa para tus metas:</p>
          ${rules.map(r => `<div class="toggle-row" data-action="wz-rule" data-id="${r.id}"><div class="grow"><b>${esc(r.name)}</b> <span class="faint">${r.pct}%</span><div class="muted small">→ ${esc(accName(r.accountId))}</div></div><b class="num">${money(r2(a * r.pct / 100))}</b><div class="switch ${d.rules.includes(r.id) ? 'on' : ''}"></div></div>`).join('')}
          <div class="summary-box row between"><span>Te queda libre en <b>${esc(accName(d.to))}</b></span><b class="num pos" style="font-size:20px">${money(r2(a - out))}</b></div>`;
      },
      ok: () => true,
    },
  ],
  expense: [
    amountStep('¿Cuánto gastaste?'),
    {
      key: 'cat', q: '¿En qué?', when: d => !d.fixedId,
      body: d => Object.entries(GROUPS).map(([g, v]) => `<div class="group-label" style="color:${v.color}">${v.icon} ${v.name}</div><div class="chips">${S.categories.filter(c => c.group === g).map(c => `<button class="chip ${d.categoryId === c.id ? 'sel' : ''}" data-action="wz-set" data-field="categoryId" data-value="${c.id}" data-next="1">${c.icon} ${esc(c.name)}</button>`).join('')}</div>`).join('')
        + `<div class="group-label">¿Otra?</div><div class="row"><input data-bind="newCat" placeholder="Nueva categoría" value="${esc(d.newCat || '')}"><select data-bind="newCatGroup" style="width:150px">${Object.entries(GROUPS).map(([k, v]) => `<option value="${k}" ${d.newCatGroup === k ? 'selected' : ''}>${v.name}</option>`).join('')}</select></div>`,
      ok: d => !!d.categoryId || !!(d.newCat || '').trim(),
      leave: d => { if (!d.categoryId && d.newCat?.trim()) { const c = { id: uid(), name: d.newCat.trim(), group: d.newCatGroup || 'necesario', icon: '🏷️' }; S.categories.push(c); d.categoryId = c.id; d.newCat = ''; } },
    },
    { key: 'from', q: '¿De qué cuenta salió?', body: d => accChips('from', d.from) + detailsFields(d), ok: d => !!acc(d.from) },
  ],
  transfer: [
    amountStep('¿Cuánto vas a mover?'),
    { key: 'from', q: '¿Desde qué cuenta?', body: d => accChips('from', d.from), ok: d => !!acc(d.from), auto: true },
    { key: 'to', q: '¿Hacia dónde?', body: d => accChips('to', d.to, d.from) + detailsFields(d) + ((acc(d.to)?.kind === 'meta' || acc(d.from)?.kind === 'meta') && num(d.amount) < MIN_META ? `<p class="small" style="color:var(--coral);margin-top:8px">Tu banco pide mínimo ${money(MIN_META)} para mover a o desde una meta.</p>` : ''), ok: d => !!acc(d.to) && d.to !== d.from && !((acc(d.to)?.kind === 'meta' || acc(d.from)?.kind === 'meta') && num(d.amount) < MIN_META) },
  ],
};

function startWizard(kind, preset = {}) {
  const d = { kind, date: todayISO(), note: '', to: 'principal', from: 'principal', rules: activeRules().map(r => r.id), newSourceType: 'variable', newCatGroup: 'necesario', ...preset };
  if (kind === 'transfer') { d.from = preset.from || 'principal'; d.to = preset.to || null; }
  W = { kind, d, i: 0 };
  renderWizard(true);
}
const wSteps = () => WIZ[W.kind].filter(s => !s.when || s.when(W.d));
function renderWizard(open) {
  const steps = wSteps(); const s = steps[W.i]; const k = KINDS[W.kind]; const last = W.i === steps.length - 1;
  const html = `<div class="sheet-head"><span class="wz-kind" style="color:${k.color}">${k.label}${W.i > 0 && num(W.d.amount) ? ` · ${money(num(W.d.amount))}` : ''}</span><button class="icon-btn" data-action="close-sheet" aria-label="Cerrar">✕</button></div>
    <div class="wz-progress">${steps.map((_, j) => `<span class="${j <= W.i ? 'on' : ''}"></span>`).join('')}</div>
    <div class="wz-q">${s.q}</div>
    <div class="wz-body">${s.body(W.d)}</div>
    <div class="sheet-foot">${W.i > 0 ? '<button class="btn" data-action="wz-back">Atrás</button>' : ''}<button class="btn btn-primary" data-action="wz-next" id="wzNext" ${s.ok(W.d) ? '' : 'disabled'}>${last ? 'Guardar ✓' : 'Siguiente →'}</button></div>`;
  if (open) openSheet(html, true); else { setHTML($('#sheet'), html); const f = $('#sheet [autofocus]'); if (f && matchMedia('(min-width: 700px)').matches) f.focus(); }
}
function wzRefreshOk() { const s = wSteps()[W.i]; const b = $('#wzNext'); if (b) b.disabled = !s.ok(W.d); }
function wzNext() {
  const steps = wSteps(); const s = steps[W.i];
  if (!s.ok(W.d)) return;
  s.leave?.(W.d);
  const after = wSteps();
  if (W.i >= after.length - 1) return wzFinish();
  W.i++; renderWizard();
}
function wzFinish() {
  const d = W.d; const amount = num(d.amount);
  if (W.kind === 'income') {
    addIncome({ amount, sourceId: d.sourceId === '__project' ? null : d.sourceId, projectId: d.projectId, clientId: d.clientId, to: d.to, date: d.date, note: d.note, rules: d.rules });
    const k = acc(d.to)?.kind;
    toast(k === 'cash' ? `+${money(amount)} en efectivo (sin distribuir)` : k === 'external' ? `${money(amount)} registrado en ${accName(d.to)}` : `+${money(amount)} registrado`, true);
  } else if (W.kind === 'expense') {
    S.tx.push({ id: uid(), type: 'expense', amount, categoryId: d.categoryId, from: d.from, date: d.date, note: d.note, fixedId: d.fixedId || null });
    toast(`Gasto de ${money(amount)} registrado`);
  } else {
    S.tx.push({ id: uid(), type: 'transfer', amount, from: d.from, to: d.to, date: d.date, note: d.note });
    toast(`${money(amount)} movidos a ${accName(d.to)}`);
  }
  save(); closeSheet(); render();
}

/* ---------- Fijos de hoy ---------- */
function openFixed() {
  const fixed = S.sources.filter(s => s.type === 'fijo');
  const done = new Set(S.tx.filter(t => t.type === 'income' && t.date === todayISO()).map(t => t.sourceId));
  openSheet(`${sheetHead('📌 Ingresos fijos de hoy')}
    <p class="muted" style="margin-top:-4px">Marca los que ya te pagaron. Se aplicará «Págate primero» a cada uno.</p>
    ${fixed.length ? fixed.map(s => `<label class="toggle-row"><input type="checkbox" name="fx-${s.id}" ${done.has(s.id) ? '' : 'checked'} style="width:22px;height:22px;accent-color:#4d8dff"><div class="grow"><b>${esc(s.name)}</b>${done.has(s.id) ? '<div class="small" style="color:var(--gold)">Ya registrado hoy</div>' : ''}</div><input name="fxa-${s.id}" type="number" inputmode="decimal" value="${s.amount || ''}" style="width:96px;text-align:right"></label>`).join('') : '<p class="muted">No tienes fuentes fijas. Agrégalas en Ajustes.</p>'}
    <div class="field-row mt"><label class="field"><span>Cuenta</span><select name="fx-to">${S.accounts.map(a => `<option value="${a.id}">${esc(a.icon + ' ' + a.name)}</option>`).join('')}</select></label>
    <label class="field"><span>Fecha</span><input type="date" name="fx-date" value="${todayISO()}"></label></div>
    <label class="toggle-row" hidden><input type="checkbox" name="fx-dist" checked  style="width:22px;height:22px;accent-color:#4d8dff"><div class="grow"><b>Págate primero</b><div class="muted small">${activeRules().map(r => `${r.name} ${r.pct}%`).join(' · ') || 'Sin reglas activas'}</div></div></label>
    <div class="sheet-foot"><button class="btn btn-primary" data-action="save-fixed">Registrar ✓</button></div>`);
}
function saveFixed() {
  const to = fval('fx-to'), date = fval('fx-date') || todayISO(), dist = fchk('fx-dist');
  let total = 0, n = 0;
  for (const s of S.sources.filter(x => x.type === 'fijo')) {
    if (!fchk('fx-' + s.id)) continue;
    const a = num(fval('fxa-' + s.id)); if (a <= 0) continue;
    addIncome({ amount: a, sourceId: s.id, to, date, rules: dist ? activeRules().map(r => r.id) : [] });
    total += a; n++;
  }
  if (!n) return toast('Marca al menos uno con monto');
  save(); closeSheet(); render(); toast(`+${money(total)} de ${n} fijo(s)`, true);
}

/* ---------- Escríbelo (registro tipo chat) ---------- */
let SAY = null;
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function parseSay(text) {
  const t = norm(text);
  const m = t.match(/(\d+(?:[.,]\d{1,2})?)/); if (!m) return null;
  const amount = num(m[1]);
  const has = name => { const n = norm(name).trim(); return n.length > 2 && new RegExp('\\b' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(t); };
  const isIncome = /(recib|entr[oa]|me pag|me dio|me transfi|me deposit|cobr|ingres|gane)/.test(t) && !/(gaste|pague|compre)/.test(t);
  const accWord = /efectivo|cash/.test(t) ? 'efectivo' : /mami|mama/.test(t) ? S.accounts.find(a => a.kind === 'external')?.id : null;
  if (isIncome) {
    const c = S.clients.find(c => has(c.name) || has(c.name.split(' ')[0]));
    let projectId = null; if (c) projectId = (S.projects.find(p => !p.archived && p.members.some(x => x.clientId === c.id) && has(p.name)) || S.projects.find(p => !p.archived && p.members.some(x => x.clientId === c.id && x.price - memberPaid(p.id, c.id) > 0)) || S.projects.find(p => p.members.some(x => x.clientId === c.id)))?.id || null;
    const sItem = !projectId && (S.sources.find(s => has(s.name)) || (/regal/.test(t) && S.sources.find(s => s.type === 'regalo')));
    const to = accWord || (projectId ? project(projectId).accountId : 'principal');
    return { kind: 'income', amount, clientId: projectId ? c.id : null, projectId, sourceId: sItem ? sItem.id : (projectId ? null : S.sources.find(s => s.type === 'variable')?.id), to, note: text.trim() };
  }
  const ct = S.categories.find(c => has(c.name) || norm(c.name).split(/\s+/).some(w => w.length > 3 && t.includes(w)));
  return { kind: 'expense', amount, categoryId: ct?.id || S.categories.find(c => c.group === 'innecesario')?.id, guessed: !ct, from: accWord || 'principal', note: text.trim() };
}
function sayConfirm(text) {
  const r = parseSay(text);
  if (!r) return toast('No encontré un monto. Ej: «gasté 5 en comida»');
  SAY = r;
  const line = (k, v) => `<div class="flow-line"><span class="lbl">${k}</span><b>${v}</b></div>`;
  const body = r.kind === 'income'
    ? line('Tipo', '💸 Ingreso') + line('Monto', money(r.amount)) + line('De', esc(r.projectId ? `${client(r.clientId)?.name} · ${project(r.projectId)?.name}` : src(r.sourceId)?.name || '—')) + line('Entra a', esc(accName(r.to))) + (acc(r.to)?.kind === 'main' ? line('Págate primero', 'Sí, automático') : '')
    : line('Tipo', '🛒 Gasto') + line('Monto', money(r.amount)) + line('En', esc((cat(r.categoryId)?.icon || '') + ' ' + (cat(r.categoryId)?.name || '—')) + (r.guessed ? ' <span class="pill gold">¿?</span>' : '')) + line('Sale de', esc(accName(r.from)));
  openSheet(`${sheetHead('Entendí esto 🤖')}<p class="muted" style="margin-top:-6px">«${esc(text)}»</p><div class="summary-box">${body}</div>
    <div class="sheet-foot"><button class="btn" data-action="say-fix">Corregir</button><button class="btn btn-primary" data-action="say-save">Guardar ✓</button></div>`);
}
const sayBox = () => `<div class="card" style="padding:12px"><form class="row" onsubmit="event.preventDefault();ACTIONS.say()"><input id="sayInput" placeholder="Escríbelo: «gasté 5 en comida», «Ana me pagó 25 en efectivo»" autocomplete="off"><button class="btn btn-primary" type="submit" aria-label="Registrar">➤</button></form></div>`;

/* ---------- Buscador y comandos ---------- */
let PAL = [];
const COMMANDS = () => [
  { ico: '💸', t: 'Registrar ingreso', k: 'ingreso entrada cobrar', run: () => startWizard('income') },
  { ico: '🛒', t: 'Registrar gasto', k: 'gasto pagar compra', run: () => startWizard('expense') },
  { ico: '⇄', t: 'Mover dinero entre cuentas', k: 'transferir meta mover', run: () => startWizard('transfer') },
  { ico: '📌', t: 'Ingresos fijos de hoy', k: 'fijos tania yomaira paola', run: openFixed },
  { ico: '🎯', t: 'Distribuir a mis metas (págate primero)', k: 'repartir efectivo pagate primero distribuir', run: () => ACTIONS['dist-cash']({ dataset: {} }) },
  { ico: '📁', t: 'Nuevo proyecto', k: 'curso proyecto crear', run: () => projectForm(null) },
  { ico: '👤', t: 'Nuevo cliente', k: 'cliente crear', run: () => clientForm(null) },
  { ico: '🤝', t: 'Nueva deuda o préstamo', k: 'deuda prestamo debo', run: () => debtForm() },
  { ico: '🎯', t: 'Nueva meta', k: 'meta subcuenta ahorro', run: () => accountForm(null) },
  { ico: '☁️', t: 'Sincronizar ahora', k: 'nube sync sincronizar', run: () => syncNow(true) },
  { ico: '⬇', t: 'Exportar copia de seguridad', k: 'exportar respaldo backup', run: () => ACTIONS.export() },
  ...NAV.map(n => ({ ico: n.ico, t: `Ir a ${n.name}`, k: 'ir abrir ver ' + n.v, run: () => go(n.v) })),
];
function palItems(q) {
  const n = norm(q).trim(); const out = [];
  if (/\d/.test(n) && /[a-z]{3}/.test(n)) { const r = parseSay(q); if (r) out.push({ g: 'Registrar', ico: r.kind === 'income' ? '💸' : '🛒', t: `${r.kind === 'income' ? 'Ingreso' : 'Gasto'} de ${money(r.amount)}`, sub: 'Toca para revisar y guardar', run: () => sayConfirm(q) }); }
  const hit = txt => !n || norm(txt).includes(n);
  COMMANDS().filter(c => hit(c.t + ' ' + c.k)).slice(0, n ? 6 : 12).forEach(c => out.push({ g: 'Comandos', ...c }));
  if (n) {
    S.clients.filter(c => hit(c.name + ' ' + (c.phone || ''))).slice(0, 6).forEach(c => { const pe = clientPending(c.id).pending; out.push({ g: 'Clientes', ico: '👤', t: c.name, sub: pe ? `Debe ${money(pe)}` : 'Al día', run: () => clientDetail(c.id) }); });
    S.projects.filter(p => hit(p.name)).slice(0, 5).forEach(p => { const st = projectStats(p); out.push({ g: 'Proyectos', ico: '📁', t: p.name, sub: `${p.members.length} clientes · falta ${money(st.pending)}`, run: () => projectDetail(p.id) }); });
    S.accounts.filter(a => hit(a.name)).slice(0, 4).forEach(a => out.push({ g: 'Cuentas', ico: a.icon, t: a.name, sub: money(balances()[a.id]), run: () => accountForm(a) }));
    S.debts.filter(d => hit(d.person + ' ' + d.concept)).slice(0, 4).forEach(d => out.push({ g: 'Deudas', ico: '🤝', t: d.person, sub: `${d.dir === 'debo' ? 'Le debes' : 'Te debe'} ${money(debtStats(d).left)}`, run: () => debtDetail(d.id) }));
    const txt = t => [t.note, cat(t.categoryId)?.name, src(t.sourceId)?.name, client(t.clientId)?.name, project(t.projectId)?.name, String(t.amount)].join(' ');
    sortTx(S.tx.filter(t => hit(txt(t)))).slice(0, 6).forEach(t => out.push({ g: 'Movimientos', ico: t.type === 'income' ? '💸' : t.type === 'expense' ? '🛒' : '⇄', t: `${cat(t.categoryId)?.name || src(t.sourceId)?.name || client(t.clientId)?.name || t.note || 'Movimiento'} · ${money(t.amount)}`, sub: fmtDay(t.date), run: () => txDetail(t.id) }));
  }
  return out;
}
function renderPal(q) {
  PAL = palItems(q); let g = '', html = '';
  PAL.forEach((it, i) => { if (it.g !== g) { g = it.g; html += `<div class="pal-group">${g}</div>`; } html += `<button class="pal-item ${i === 0 ? 'first' : ''}" data-action="pal" data-i="${i}"><span class="ico">${it.ico}</span><span><b>${esc(it.t)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span></button>`; });
  const box = $('#palRes'); if (box) setHTML(box, html || '<div class="empty">Sin resultados</div>');
}
function openPalette() {
  openSheet(`<div class="pal-input"><span>🔍</span><input id="palQ" placeholder="Busca clientes, proyectos, movimientos o un comando…" autocomplete="off" autofocus><button class="icon-btn" data-action="close-sheet" aria-label="Cerrar">✕</button></div><div id="palRes"></div><p class="faint small" style="margin:12px 4px 0">Tip: escribe «Ana me pagó 25» o «gasté 4 en pelo» para registrar. Atajo: Ctrl + K</p>`);
  renderPal('');
}

/* ---------- Sincronización (repo privado de GitHub) ---------- */
const SYNC_KEY = 'nurvia-sync';
let SY = (() => { try { return JSON.parse(localStorage.getItem(SYNC_KEY)); } catch { return null; } })();
let syncState = SY ? 'idle' : 'off', syncTimer = null, syncing = false;
const ARR_KEYS = ['tx', 'clients', 'projects', 'debts', 'accounts', 'sources', 'rules', 'categories', 'fixedExp'];
const saveSY = () => localStorage.setItem(SYNC_KEY, JSON.stringify(SY));
const docOf = st => { const d = JSON.parse(JSON.stringify(st)); delete d.month; return d; };
const b64e = str => { const b = new TextEncoder().encode(str); let s2 = ''; for (let i = 0; i < b.length; i += 0x8000) s2 += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s2); };
const b64d = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
function renderSyncDot() {
  if (!ISL.msg) renderIsland();
  document.querySelectorAll('.sync-dot').forEach(b => { b.className = `icon-btn sync-dot ${{ ok: 'ok', busy: 'busy', err: 'err' }[syncState] || ''}`; b.title = { off: 'Sincronización apagada', idle: 'Sincronizado', ok: 'Sincronizado', busy: 'Sincronizando…', err: 'Error al sincronizar' }[syncState]; });
}
async function gh(method, body) {
  const r = await fetch(`https://api.github.com/repos/${SY.repo}/contents/data.json${method === 'GET' ? '?ref=main&t=' + Date.now() : ''}`, {
    method, cache: 'no-store', headers: { Authorization: `Bearer ${SY.token}`, Accept: 'application/vnd.github+json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (method === 'GET' && r.status === 404) return null;
  if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; throw e; }
  return r.json();
}
function mergeDocs(base, loc, rem) {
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
async function syncNow(manual) {
  if (!SY || syncing) return; syncing = true; syncState = 'busy'; renderSyncDot();
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const remote = await gh('GET');
      let sha = remote?.sha;
      if (remote && SY.prev && sha === SY.prev && SY.sha) sha = SY.sha; // GitHub devolvió una copia vieja (caché): usamos la nuestra
      if (remote && sha !== SY.sha) {
        const rdoc = JSON.parse(b64d(remote.content));
        const merged = mergeDocs(SY.base, docOf(S), rdoc);
        const month = S.month; S = { ...merged, month }; migrate();
        localStorage.setItem(KEY, JSON.stringify(S));
        SY.sha = sha; SY.base = rdoc; saveSY();
        render();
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
    SY.last = Date.now(); saveSY(); syncState = 'ok';
    if (manual) toast('☁️ Sincronizado');
  } catch (e) {
    syncState = 'err'; console.warn('sync', e);
    if (manual || e.status === 401) toast(e.status === 401 ? 'Token inválido o vencido: revisa Ajustes → Sincronización' : 'No se pudo sincronizar (¿sin internet?)');
  } finally { syncing = false; renderSyncDot(); }
}
function scheduleSync() { if (!SY) return; clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(), 1500); }
async function connectSync() {
  const repo = fval('sy-repo').trim() || $('[name="sy-repo"]')?.value.trim(); const token = ($('[name="sy-token"]')?.value || '').trim();
  if (!repo || !token) return toast('Pon el repositorio y el token');
  SY = { repo, token, sha: null, base: null }; saveSY(); syncState = 'idle';
  await syncNow(true); render();
}

/* ---------- Registro rápido (menú) ---------- */
function openQuick() {
  openSheet(`${sheetHead('¿Qué quieres registrar?')}
    <div class="quick" style="grid-template-columns:1fr 1fr">
      <button data-action="wizard" data-kind="income"><span class="qi in">💸</span>Ingreso</button>
      <button data-action="wizard" data-kind="expense"><span class="qi out">🛒</span>Gasto</button>
      <button data-action="wizard" data-kind="transfer"><span class="qi mv">⇄</span>Mover a una meta</button>
      <button data-action="fixed"><span class="qi fx">📌</span>Fijos de hoy</button>
      <button data-action="new-debt"><span class="qi" style="background:#2b2340">🤝</span>Deuda / préstamo</button>
      <button data-action="new-project"><span class="qi" style="background:#1f2d3a">📁</span>Proyecto</button>
    </div>`);
}

/* ---------- Cuentas: detalle / nueva ---------- */
const ICONS = ['🏦', '💵', '🎯', '🙏', '🛡️', '📈', '🧾', '🏠', '🚗', '✈️', '🎓', '💻', '🎁', '🐷', '💍', '📁', '🏥', '🎮'];
function accountForm(a) {
  const isNew = !a; a = a || { name: '', icon: '🎯', color: PALETTE[S.accounts.length % PALETTE.length], goal: '', kind: 'meta' };
  const b = balances();
  const txs = isNew ? [] : sortTx(S.tx.filter(t => t.to === a.id || t.from === a.id)).slice(0, 12);
  const used = !isNew && S.tx.some(t => t.to === a.id || t.from === a.id);
  openSheet(`${sheetHead(isNew ? 'Nueva meta' : esc(a.icon + ' ' + a.name))}
    ${!isNew ? `<div class="card" style="margin-bottom:14px;background:var(--surface)"><div class="muted small">Saldo</div><div class="num" style="font-size:34px;font-weight:800">${money(b[a.id])}</div>
      ${(a.kind === 'cash' || a.kind === 'main') && pendingCash(a.id).length ? `<button class="btn btn-sm btn-primary mt" data-action="dist-cash" data-id="${a.id}">🎯 Distribuir ${money(r2(pendingCash(a.id).reduce((s, t) => s + t.amount, 0)))} sin repartir</button>` : ''}
      <div class="row wrap mt"><button class="btn btn-sm btn-primary" data-action="wizard" data-kind="transfer" data-to="${a.id}">⇄ Pasar dinero aquí</button><button class="btn btn-sm" data-action="wizard" data-kind="transfer" data-from="${a.id}">Sacar de aquí</button></div></div>` : ''}
    <label class="field"><span>Nombre</span><input name="a-name" value="${esc(a.name)}" placeholder="Ej: Fondo de emergencia" ${isNew ? 'autofocus' : ''}></label>
    <div class="field"><span>Ícono</span><div class="chips">${ICONS.map(i => `<button class="chip ${a.icon === i ? 'sel' : ''}" data-action="pick-icon" data-v="${i}" style="padding:8px 10px">${i}</button>`).join('')}</div><input type="hidden" name="a-icon" value="${a.icon}"></div>
    <div class="field-row">
      <label class="field"><span>Meta a juntar ($, opcional)</span><input name="a-goal" type="number" inputmode="decimal" value="${a.goal || ''}" placeholder="0"></label>
      <label class="field"><span>${isNew ? 'Saldo inicial' : 'Saldo real (ajustar)'}</span><input name="a-bal" type="number" inputmode="decimal" value="${isNew ? '' : b[a.id]}" placeholder="0"></label>
    </div>
    ${!isNew && txs.length ? `<div class="group-label" style="margin-top:8px">Movimientos recientes</div><div class="tx-list">${txs.map(txRow).join('')}</div>` : ''}
    <div class="sheet-foot">${!isNew && a.kind !== 'main' ? `<button class="btn btn-danger" data-action="del-account" data-id="${a.id}" ${used ? 'title="Tiene movimientos"' : ''}>Eliminar</button>` : ''}<button class="btn btn-primary" data-action="save-account" data-id="${isNew ? '' : a.id}">Guardar</button></div>`);
}
function saveAccount(id) {
  const name = fval('a-name').trim(); if (!name) return toast('Ponle un nombre');
  let a = acc(id);
  if (!a) { a = { id: uid(), kind: 'meta', color: PALETTE[S.accounts.length % PALETTE.length] }; S.accounts.push(a); }
  a.name = name; a.icon = fval('a-icon'); a.goal = num(fval('a-goal'));
  const raw = fval('a-bal');
  if (raw !== '') {
    const diff = r2(num(raw) - (balances()[a.id] || 0));
    if (Math.abs(diff) >= 0.01) S.tx.push({ id: uid(), type: 'adjust', amount: diff, to: a.id, date: todayISO(), note: '' });
  }
  save(); closeSheet(); render(); toast('Guardado ✓');
}
function delAccount(id) {
  if (S.tx.some(t => t.to === id || t.from === id)) return toast('Tiene movimientos: pon su saldo en 0 y bórralos primero');
  if (!confirm('¿Eliminar esta cuenta?')) return;
  S.accounts = S.accounts.filter(a => a.id !== id);
  S.rules.forEach(r => { if (r.accountId === id) r.accountId = 'principal'; });
  save(); closeSheet(); render();
}

/* ---------- Proyectos ---------- */
function projectForm(p) {
  const isNew = !p;
  openSheet(`${sheetHead(isNew ? 'Nuevo proyecto' : 'Editar proyecto')}
    <label class="field"><span>Nombre del proyecto</span><input name="p-name" value="${esc(p?.name || '')}" placeholder="Ej: Curso atención al ciudadano" autofocus></label>
    <label class="field"><span>Precio por cliente ($)</span><input name="p-price" type="number" inputmode="decimal" value="${p?.price || ''}" placeholder="0"></label>
    <label class="field"><span>¿A qué cuenta entra el dinero?</span><select name="p-acc">
      ${isNew ? '<option value="__new" selected>✨ Crear una cuenta propia para este proyecto</option>' : ''}
      ${S.accounts.map(a => `<option value="${a.id}" ${p?.accountId === a.id ? 'selected' : ''}>${esc(a.icon + ' ' + a.name)}</option>`).join('')}</select></label>
    <p class="faint small">Así el dinero del proyecto queda separado de tu cuenta principal, como en tus metas del banco.</p>
    <div class="sheet-foot">${!isNew ? `<button class="btn" data-action="archive-project" data-id="${p.id}">${p.archived ? 'Desarchivar' : 'Archivar'}</button>` : ''}<button class="btn btn-primary" data-action="save-project" data-id="${p?.id || ''}">Guardar</button></div>`);
}
function saveProject(id) {
  const name = $('#sheet [name="p-name"]').value.trim(); if (!name) return toast('Ponle un nombre');
  let p = project(id);
  if (!p) { p = { id: uid(), members: [], color: PALETTE[S.projects.length % PALETTE.length], archived: false, created: todayISO() }; S.projects.push(p); }
  p.name = name; p.price = num(fval('p-price'));
  let accId = fval('p-acc');
  if (accId === '__new') { const a = { id: uid(), name, kind: 'project', icon: '📁', color: p.color, goal: 0 }; S.accounts.push(a); accId = a.id; }
  p.accountId = accId;
  save(); render(); projectDetail(p.id); toast('Proyecto guardado ✓');
}
function projectDetail(id) { if (!project(id)) return; closeSheet(); go('proyecto', id); }
function memberRows(p) {
  return p.members.map(m => {
    const c = client(m.clientId); if (!c) return null;
    const paid = memberPaid(p.id, c.id); const owe = r2(Math.max(0, (Number(m.price) || 0) - paid));
    return { m, c, paid, owe, status: owe <= 0.004 ? 'pagado' : paid > 0 ? 'abono' : 'debe' };
  }).filter(Boolean);
}
VIEWS.proyecto = () => {
  const p = project(UI.projectId);
  if (!p) { UI.view = 'clientes'; return VIEWS.clientes(); }
  const st = projectStats(p); const rows = memberRows(p);
  const done = rows.filter(r => r.m.done).length;
  const cnt = { todos: rows.length, faltan: rows.filter(r => r.status !== 'pagado').length, pagados: rows.filter(r => r.status === 'pagado').length, pend: rows.filter(r => !r.m.done).length, hechos: done };
  const f = UI.memberFilter;
  const vis = rows.filter(r => f === 'todos' || (f === 'faltan' && r.status !== 'pagado') || (f === 'pagados' && r.status === 'pagado') || (f === 'pend' && !r.m.done) || (f === 'hechos' && r.m.done))
    .sort((a, b) => ({ debe: 0, abono: 1, pagado: 2 }[a.status] - { debe: 0, abono: 1, pagado: 2 }[b.status]) || a.c.name.localeCompare(b.c.name));
  const payPill = r => r.status === 'pagado' ? `<span class="pill green">✓ Cobrado ${money(r.paid)}</span>` : r.status === 'abono' ? `<span class="pill gold">Abonó ${money(r.paid)} · falta ${money(r.owe)}</span>` : `<span class="pill red">Sin pagar · ${money(r.owe)}</span>`;
  const row = r => {
    const wa = r.owe > 0 && r.c.phone ? waLink(r.c.phone, `Hola ${r.c.name.split(' ')[0]}, te recuerdo el saldo pendiente de ${money(r.owe)} por «${p.name}». ¡Gracias!`) : '';
    return `<div class="mrow" data-name="${esc(norm(r.c.name))}">
      <div class="who" data-action="client" data-id="${r.c.id}"><div class="avatar" style="background:${colorFor(r.c.name)}">${esc(initials(r.c.name))}</div><div class="tx-main"><div class="tx-title">${esc(r.c.name)}</div><div class="tx-sub">${money(r.m.price)}${r.c.phone ? ' · ' + esc(r.c.phone) : ''}${r.m.note ? ' · ' + esc(r.m.note) : ''}</div></div></div>
      <div class="acts">
        <button class="state-btn ${r.m.done ? 'ok' : ''}" data-action="toggle-done" data-c="${r.c.id}" title="Cambiar estado del trabajo">${r.m.done ? '✅ Trabajo hecho' : '⏳ Trabajo pendiente'}</button>
        ${payPill(r)}
        ${r.owe > 0 ? `<button class="btn btn-sm btn-primary" data-action="charge" data-p="${p.id}" data-c="${r.c.id}" data-a="${r.owe}">＋ Registrar pago</button>` : ''}
        ${wa ? `<a class="btn btn-sm" href="${wa}" target="_blank" rel="noopener" aria-label="Recordar por WhatsApp">💬</a>` : ''}
        <button class="btn btn-sm btn-ghost" data-action="member-edit" data-c="${r.c.id}" aria-label="Editar">⋯</button>
      </div></div>`;
  };
  const fl = (k, n) => `<button class="chip ${f === k ? 'sel' : ''}" data-action="mfilter" data-f="${k}">${n} <small>${cnt[k]}</small></button>`;
  const others = S.clients.filter(c => !p.members.some(m => m.clientId === c.id)).sort((a, b) => a.name.localeCompare(b.name));
  const pays = sortTx(S.tx.filter(t => t.projectId === p.id));
  return `
  <button class="back" data-action="go" data-view="clientes">← Proyectos</button>
  <div class="page-head"><div><h1>${esc(p.name)}</h1><p>${money(p.price)} por cliente · el dinero entra a <b>${esc(accName(p.accountId))}</b>${p.archived ? ' · <span class="pill">Archivado</span>' : ''}</p></div>
    <div class="row"><button class="btn btn-sm" data-action="edit-project" data-id="${p.id}">Editar</button></div></div>
  <div class="stats">
    <div class="stat"><span class="muted small">Clientes</span><b>${rows.length}</b></div>
    <div class="stat"><span class="muted small">Cobrado</span><b class="pos">${money(st.paid)}</b></div>
    <div class="stat"><span class="muted small">Falta cobrar</span><b class="${st.pending ? 'neg' : ''}">${money(st.pending)}</b></div>
    <div class="stat"><span class="muted small">Trabajos hechos</span><b>${done}/${rows.length}</b></div>
  </div>
  <div class="bar" style="margin:14px 0 18px;height:10px"><span style="width:${st.total ? st.paid / st.total * 100 : 0}%"></span></div>
  <div class="grid grid-2">
    <div class="card">
      <h2>Clientes del proyecto</h2>
      <div class="chips" style="margin-bottom:10px">${fl('todos', 'Todos')}${fl('faltan', 'Faltan pagar')}${fl('pagados', 'Pagados')}${fl('pend', 'Trabajo pendiente')}${fl('hechos', 'Trabajo hecho')}</div>
      ${rows.length > 5 ? `<input data-filter-members placeholder="🔍 Buscar cliente en este proyecto" style="margin-bottom:6px">` : ''}
      ${vis.map(row).join('') || `<div class="empty"><span class="big">👥</span>${rows.length ? 'Nadie en este filtro.' : 'Agrega a las personas que tomaron este curso o servicio.'}</div>`}
    </div>
    <div class="grid">
      <div class="card">
        <h2>＋ Agregar clientes</h2>
        <div class="row"><input name="m-name" placeholder="Nombre de cliente nuevo"><input name="m-price" type="number" inputmode="decimal" value="${p.price || ''}" style="width:96px" aria-label="Precio"><button class="btn btn-primary" data-action="add-member" data-p="${p.id}" aria-label="Agregar">＋</button></div>
        ${others.length ? `<div class="group-label" style="margin-top:14px">Tus clientes guardados · toca para agregar</div><div class="chips">${others.map(c => `<button class="chip" data-action="add-existing" data-p="${p.id}" data-c="${c.id}"><span class="avatar" style="width:22px;height:22px;font-size:10px;background:${colorFor(c.name)}">${esc(initials(c.name))}</span>${esc(c.name)}</button>`).join('')}</div>` : ''}
      </div>
      <div class="card"><h2>Pagos recibidos</h2><div class="tx-list">${pays.map(txRow).join('') || '<p class="muted small">Aún no hay pagos.</p>'}</div></div>
    </div>
  </div>`;
};
function memberEdit(cid) {
  const p = project(UI.projectId); const m = p.members.find(x => x.clientId === cid); const c = client(cid);
  openSheet(`${sheetHead(esc(c.name))}
    <label class="field"><span>Precio para este cliente ($)</span><input name="me-price" type="number" inputmode="decimal" value="${m.price}"></label>
    <label class="field"><span>Teléfono / WhatsApp</span><input name="me-phone" type="tel" value="${esc(c.phone || '')}"></label>
    <label class="field"><span>Nota (ej: grupo, fecha del curso)</span><input name="me-note" value="${esc(m.note || '')}"></label>
    <label class="toggle-row"><input type="checkbox" name="me-done" ${m.done ? 'checked' : ''} style="width:22px;height:22px;accent-color:#4d8dff"><div class="grow"><b>Trabajo hecho</b><div class="muted small">Ya le entregaste el curso / servicio</div></div></label>
    <div class="sheet-foot"><button class="btn btn-danger" data-action="rm-member" data-p="${p.id}" data-c="${cid}">Quitar del proyecto</button><button class="btn btn-primary" data-action="member-save" data-c="${cid}">Guardar</button></div>`);
}
function addMember(pid) {
  const p = project(pid); const name = ($('[name="m-name"]')?.value || '').trim(); if (!name) return toast('Escribe un nombre');
  let c = S.clients.find(x => x.name.toLowerCase() === name.toLowerCase());
  if (!c) { c = { id: uid(), name, phone: '', note: '' }; S.clients.push(c); }
  if (p.members.some(m => m.clientId === c.id)) return toast('Ya está en el proyecto');
  p.members.push({ clientId: c.id, price: num($('[name="m-price"]')?.value) || p.price, done: false });
  save(); render(); toast(`${c.name} agregado ✓`); setTimeout(() => $('[name="m-name"]')?.focus(), 50);
}

/* ---------- Clientes ---------- */
function clientForm(c) {
  const isNew = !c;
  openSheet(`${sheetHead(isNew ? 'Nuevo cliente' : 'Editar cliente')}
    <label class="field"><span>Nombre</span><input name="c-name" value="${esc(c?.name || '')}" autofocus></label>
    <label class="field"><span>Teléfono / WhatsApp</span><input name="c-phone" type="tel" value="${esc(c?.phone || '')}" placeholder="09..."></label>
    <label class="field"><span>Notas</span><textarea name="c-note" rows="2">${esc(c?.note || '')}</textarea></label>
    <div class="sheet-foot">${!isNew ? `<button class="btn btn-danger" data-action="del-client" data-id="${c.id}">Eliminar</button>` : ''}<button class="btn btn-primary" data-action="save-client" data-id="${c?.id || ''}">Guardar</button></div>`);
}
function saveClient(id) {
  const name = fval('c-name').trim(); if (!name) return toast('Ponle un nombre');
  let c = client(id); if (!c) { c = { id: uid() }; S.clients.push(c); }
  c.name = name; c.phone = fval('c-phone').trim(); c.note = fval('c-note').trim();
  save(); render(); clientDetail(c.id);
}
function waLink(phone, text) {
  let p = String(phone || '').replace(/\D/g, ''); if (!p) return '';
  if (p.startsWith('0')) p = '593' + p.slice(1);
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
}
function clientDetail(id) {
  const c = client(id); if (!c) return;
  const { pending, items } = clientPending(id);
  const projs = S.projects.filter(p => p.members.some(m => m.clientId === id));
  const pays = sortTx(S.tx.filter(t => t.clientId === id));
  const total = r2(pays.reduce((a, t) => a + t.amount, 0));
  const msg = `Hola ${c.name.split(' ')[0]}, te escribo para recordarte el saldo pendiente de ${money(pending)} (${items.map(i => i.p.name).join(', ')}). ¡Gracias!`;
  const wa = pending > 0 ? waLink(c.phone, msg) : '';
  openSheet(`${sheetHead(`<span class="row"><span class="avatar" style="background:${colorFor(c.name)}">${esc(initials(c.name))}</span>${esc(c.name)}</span>`)}
    <div class="row wrap" style="gap:8px;margin-bottom:12px">${pending ? `<span class="pill red">Debe ${money(pending)}</span>` : '<span class="pill green">Al día</span>'}<span class="pill">Ha pagado ${money(total)}</span>${c.phone ? `<span class="pill">📞 ${esc(c.phone)}</span>` : ''}</div>
    ${c.note ? `<p class="muted">${esc(c.note)}</p>` : ''}
    ${wa ? `<a class="btn btn-sm" href="${wa}" target="_blank" rel="noopener" style="margin-bottom:10px">💬 Recordar por WhatsApp</a>` : ''}
    <div class="group-label" style="margin-top:8px">Proyectos</div>
    ${projs.map(p => { const m = p.members.find(x => x.clientId === id); const paid = memberPaid(p.id, id); const owe = r2(Math.max(0, m.price - paid)); return `<div class="member"><div class="tx-main" data-action="project" data-id="${p.id}"><div class="tx-title">${esc(p.name)} ›</div><div class="tx-sub">${money(paid)} de ${money(m.price)}</div></div>${owe ? `<button class="btn btn-sm btn-primary" data-action="charge" data-p="${p.id}" data-c="${id}" data-a="${owe}">Registrar pago ${money(owe)}</button>` : '<span class="pill green">✓</span>'}</div>`; }).join('') || '<p class="muted small">No está en ningún proyecto.</p>'}
    ${pays.length ? `<div class="group-label" style="margin-top:14px">Pagos</div><div class="tx-list">${pays.map(txRow).join('')}</div>` : ''}
    <div class="sheet-foot"><button class="btn" data-action="edit-client" data-id="${id}">Editar</button></div>`);
}

/* ---------- Deudas ---------- */
function debtForm(dir) {
  dir = dir || UI.debtTab;
  openSheet(`${sheetHead('Nueva deuda')}
    <div class="tabs" style="display:flex"><button class="tab ${dir === 'medeben' ? 'active' : ''}" style="flex:1" data-action="debt-dir" data-dir="medeben">Me deben</button><button class="tab ${dir === 'debo' ? 'active' : ''}" style="flex:1" data-action="debt-dir" data-dir="debo">Yo debo</button></div>
    <input type="hidden" name="d-dir" value="${dir}">
    <div class="field-row"><label class="field"><span>${dir === 'debo' ? '¿A quién le debes?' : '¿Quién te debe?'}</span><input name="d-person" autofocus></label>
    <label class="field"><span>Monto total ($)</span><input name="d-total" type="number" inputmode="decimal"></label></div>
    <label class="field"><span>Concepto</span><input name="d-concept" placeholder="${dir === 'debo' ? 'Ej: préstamo para laptop' : 'Ej: le presté para el pasaje'}"></label>
    <label class="field"><span>Fecha</span><input name="d-date" type="date" value="${todayISO()}"></label>
    <div class="group-label" style="margin-top:6px">Plan de pagos</div>
    <div class="field-row"><label class="field"><span>Número de cuotas</span><input name="d-cuotas" type="number" inputmode="numeric" min="0" placeholder="1 = un solo pago"></label>
    <label class="field"><span>Frecuencia</span><select name="d-freq"><option value="semanal">Semanal</option><option value="quincenal">Quincenal</option><option value="mensual" selected>Mensual</option></select></label></div>
    <label class="field"><span>Primer pago</span><input name="d-start" type="date" value="${todayISO()}"></label>
    <label class="toggle-row"><input type="checkbox" name="d-move" style="width:22px;height:22px;accent-color:#4d8dff"><div class="grow"><b>${dir === 'debo' ? 'El dinero entró a mi cuenta' : 'El dinero salió de mi cuenta'}</b><div class="muted small">Actualiza el saldo de la cuenta (no cuenta como ingreso/gasto)</div></div></label>
    <label class="field"><span>Cuenta</span><select name="d-acc">${S.accounts.map(a => `<option value="${a.id}">${esc(a.icon + ' ' + a.name)}</option>`).join('')}</select></label>
    <div class="sheet-foot"><button class="btn btn-primary" data-action="save-debt">Guardar</button></div>`);
}
function saveDebt() {
  const person = fval('d-person').trim(), total = num(fval('d-total'));
  if (!person || total <= 0) return toast('Pon el nombre y el monto');
  const cu = parseInt(fval('d-cuotas')) || 0;
  const d = { id: uid(), dir: fval('d-dir'), person, concept: fval('d-concept').trim(), total, date: fval('d-date') || todayISO(), payments: [], plan: cu > 0 ? { cuotas: cu, freq: fval('d-freq'), start: fval('d-start') || todayISO() } : null };
  S.debts.push(d);
  if (fchk('d-move')) {
    const a = fval('d-acc');
    S.tx.push(d.dir === 'debo'
      ? { id: uid(), type: 'debt_in', amount: total, to: a, date: d.date, debtId: d.id, kindLabel: 'Préstamo recibido' }
      : { id: uid(), type: 'debt_out', amount: total, from: a, date: d.date, debtId: d.id, kindLabel: 'Préstamo dado' });
  }
  UI.debtTab = d.dir; save(); closeSheet(); if (UI.view !== 'deudas') go('deudas'); else render(); toast('Deuda guardada ✓');
}
function debtDetail(id) {
  const d = debt(id); if (!d) return; const st = debtStats(d); const debo = d.dir === 'debo';
  openSheet(`${sheetHead(esc(d.person))}
    <p class="muted" style="margin-top:-6px">${debo ? 'Le debes' : 'Te debe'}${d.concept ? ' · ' + esc(d.concept) : ''} · desde ${fmtDate(d.date)}</p>
    <div class="row between"><span class="num ${debo ? 'neg' : 'pos'}" style="font-size:34px;font-weight:800">${money(st.left)}</span><span class="muted">de ${money(d.total)}</span></div>
    <div class="bar" style="margin:10px 0 16px"><span style="width:${d.total ? st.paid / d.total * 100 : 0}%;background:${debo ? 'var(--coral)' : 'var(--accent)'}"></span></div>
    ${!st.done ? `<div class="card" style="background:var(--surface)"><div class="group-label" style="margin-bottom:10px">Registrar ${debo ? 'pago que hice' : 'pago que recibí'}</div>
      <div class="field-row"><label class="field"><span>Monto</span><input name="pay-amt" type="number" inputmode="decimal" value="${st.cuota ? Math.min(st.cuota, st.left) : st.left}"></label><label class="field"><span>Fecha</span><input name="pay-date" type="date" value="${todayISO()}"></label></div>
      <label class="field"><span>${debo ? 'Sale de' : 'Entra a'}</span><select name="pay-acc">${S.accounts.map(a => `<option value="${a.id}" ${(debo && a.id === 'deudas') || (!debo && a.id === 'principal') ? 'selected' : ''}>${esc(a.icon + ' ' + a.name)}</option>`).join('')}<option value="">— No mover dinero —</option></select></label>
      <button class="btn btn-primary btn-block" data-action="pay-debt" data-id="${d.id}">Registrar pago ✓</button></div>` : '<div class="card empty" style="padding:16px"><span class="big">✓</span>Deuda saldada</div>'}
    ${st.schedule.length ? `<div class="group-label" style="margin-top:16px">Plan: ${d.plan.cuotas} cuotas ${d.plan.freq}es de ${money(st.cuota)}</div>
      ${st.schedule.map(s => `<div class="flow-line"><span class="lbl">${s.done ? '✅' : s.date < todayISO() ? '⚠️' : '⏳'} Cuota ${s.n} · ${fmtDate(s.date)}</span><span class="num ${s.done ? 'faint' : ''}">${money(s.amount)}</span></div>`).join('')}` : ''}
    ${d.payments.length ? `<div class="group-label" style="margin-top:16px">Pagos registrados</div>${[...d.payments].reverse().map(p => `<div class="flow-line"><span class="lbl">${fmtDate(p.date)}</span><span class="row"><b class="num">${money(p.amount)}</b><button class="del-btn" data-action="del-payment" data-d="${d.id}" data-pid="${p.id}" aria-label="Borrar pago">✕</button></span></div>`).join('')}` : ''}
    <div class="sheet-foot"><button class="btn btn-danger" data-action="del-debt" data-id="${d.id}">Eliminar deuda</button></div>`);
}
function payDebt(id) {
  const d = debt(id); const amt = num(fval('pay-amt')); if (amt <= 0) return toast('Pon un monto');
  const date = fval('pay-date') || todayISO(); const a = fval('pay-acc');
  const p = { id: uid(), amount: amt, date, txId: null };
  if (a) {
    const t = d.dir === 'debo'
      ? { id: uid(), type: 'debt_out', amount: amt, from: a, date, debtId: d.id, kindLabel: 'Pago de deuda' }
      : { id: uid(), type: 'debt_in', amount: amt, to: a, date, debtId: d.id, kindLabel: 'Cobro de préstamo' };
    S.tx.push(t); p.txId = t.id;
  }
  d.payments.push(p); save(); render(); debtDetail(id);
  toast(debtStats(d).done ? 'Deuda saldada' : 'Pago registrado ✓', debtStats(d).done);
}

/* ---------- detalle de movimiento ---------- */
function txDetail(id) {
  const t = S.tx.find(x => x.id === id); if (!t) return;
  const kids = S.tx.filter(x => x.parent === id);
  openSheet(`${sheetHead('Movimiento')}
    <div class="tx-list">${txRow(t)}</div>
    <p class="muted small">${fmtDay(t.date)}${t.note ? ' · ' + esc(t.note) : ''}</p>
    ${kids.length ? `<div class="group-label" style="margin-top:12px">Págate primero aplicado</div><div class="tx-list">${kids.map(txRow).join('')}</div>` : ''}
    ${t.parent ? '<p class="faint small">Este movimiento se creó automáticamente con un ingreso. Si borras el ingreso, se borra también.</p>' : ''}
    <div class="sheet-foot"><button class="btn btn-danger" data-action="del-tx" data-id="${id}">Eliminar${kids.length ? ' (con su reparto)' : ''}</button></div>`);
}

/* ================= navegación y eventos ================= */
function go(v, id) {
  const same = UI.view === v && (!id || id === UI.projectId);
  UI.view = v; if (id) UI.projectId = id;
  const h = v === 'proyecto' ? `proyecto/${UI.projectId}` : v;
  if (location.hash.slice(1) !== h) { if (v === 'proyecto' && !same) history.pushState(null, '', '#' + h); else history.replaceState(null, '', '#' + h); }
  render(); if (!same) window.scrollTo({ top: 0 });
}
window.addEventListener('popstate', () => { const [v, id] = (location.hash.slice(1) || 'inicio').split('/'); UI.view = v; if (id) UI.projectId = id; closeSheet(); render(); });

const ACTIONS = {
  go: el => { if (el.dataset.tab) UI.debtTab = el.dataset.tab; closeSheet(); go(el.dataset.view); },
  quick: () => openQuick(),
  month: el => { S.month = shiftMonth(S.month, +el.dataset.d); save(); render(); },
  wizard: el => startWizard(el.dataset.kind, { ...(el.dataset.to ? { to: el.dataset.to, _toTouched: true } : {}), ...(el.dataset.from ? { from: el.dataset.from } : {}) }),
  fixed: () => openFixed(),
  'save-fixed': () => saveFixed(),
  'close-sheet': () => closeSheet(),
  'wz-next': () => wzNext(),
  'wz-back': () => { W.i = Math.max(0, W.i - 1); renderWizard(); },
  'wz-set': el => {
    const f = el.dataset.field; W.d[f] = el.dataset.value;
    if (f === 'to') W.d._toTouched = true;
    if (f === 'sourceId') W.d.newSource = '';
    if (f === 'categoryId') W.d.newCat = '';
    if (f === 'clientId') W.d.newClient = '';
    const step = wSteps()[W.i];
    if (el.dataset.next || step.auto) setTimeout(wzNext, 120); else renderWizard();
    if (el.dataset.next || step.auto) { el.parentElement.querySelectorAll('.chip').forEach(c => c.classList.remove('sel')); el.classList.add('sel'); }
  },
  'wz-rule': el => { const id = el.dataset.id; W.d.rules = W.d.rules.includes(id) ? W.d.rules.filter(x => x !== id) : [...W.d.rules, id]; renderWizard(); },
  account: el => accountForm(acc(el.dataset.id)),
  'new-account': () => accountForm(null),
  'pick-icon': el => { $('#sheet [name="a-icon"]').value = el.dataset.v; el.parentElement.querySelectorAll('.chip').forEach(c => c.classList.toggle('sel', c === el)); },
  'save-account': el => saveAccount(el.dataset.id),
  'del-account': el => delAccount(el.dataset.id),
  ptab: el => { UI.peopleTab = el.dataset.tab; render(); },
  dtab: el => { UI.debtTab = el.dataset.tab; render(); },
  txf: el => { UI.txFilter = el.dataset.f; render(); },
  'new-project': () => projectForm(null),
  'edit-project': el => projectForm(project(el.dataset.id)),
  'save-project': el => saveProject(el.dataset.id),
  project: el => projectDetail(el.dataset.id),
  'archive-project': el => { const p = project(el.dataset.id); p.archived = !p.archived; save(); closeSheet(); render(); },
  'del-project': el => {
    const p = project(el.dataset.id);
    if (S.tx.some(t => t.projectId === p.id)) { if (!confirm('Este proyecto tiene pagos registrados. Se archivará en vez de borrarse. ¿Continuar?')) return; p.archived = true; }
    else { if (!confirm(`¿Eliminar «${p.name}»?`)) return; S.projects = S.projects.filter(x => x.id !== p.id); }
    save(); closeSheet(); render();
  },
  'add-member': el => addMember(el.dataset.p),
  'add-existing': el => { const p = project(el.dataset.p); if (!p.members.some(m => m.clientId === el.dataset.c)) p.members.push({ clientId: el.dataset.c, price: num($('[name="m-price"]')?.value) || p.price, done: false }); save(); render(); toast(`${client(el.dataset.c)?.name} agregado ✓`); },
  'toggle-done': el => { const m = project(UI.projectId)?.members.find(x => x.clientId === el.dataset.c); if (!m) return; m.done = !m.done; save(); render(); toast(m.done ? 'Trabajo marcado como hecho ✅' : 'Trabajo pendiente ⏳'); },
  'member-edit': el => memberEdit(el.dataset.c),
  'member-save': el => { const p = project(UI.projectId); const m = p.members.find(x => x.clientId === el.dataset.c); const c = client(el.dataset.c); m.price = num(fval('me-price')); m.note = fval('me-note').trim(); m.done = fchk('me-done'); c.phone = fval('me-phone').trim(); save(); closeSheet(); render(); toast('Guardado ✓'); },
  mfilter: el => { UI.memberFilter = el.dataset.f; render(); },
  'say': () => { const t = $('#sayInput')?.value || fval('say'); if (t.trim()) sayConfirm(t); },
  'say-save': () => { const r = SAY; if (!r) return; if (r.kind === 'income') { addIncome({ amount: r.amount, sourceId: r.sourceId, projectId: r.projectId, clientId: r.clientId, to: r.to, date: todayISO(), note: r.note, rules: activeRules().map(x => x.id) }); } else { S.tx.push({ id: uid(), type: 'expense', amount: r.amount, categoryId: r.categoryId, from: r.from, date: todayISO(), note: r.note }); } save(); closeSheet(); render(); toast('Registrado ✓', r.kind === 'income'); },
  'say-fix': () => { const r = SAY; closeSheet(); startWizard(r.kind, r.kind === 'income' ? { amount: String(r.amount), sourceId: r.projectId ? '__project' : r.sourceId, projectId: r.projectId, clientId: r.clientId, to: r.to, _toTouched: true, note: r.note } : { amount: String(r.amount), categoryId: r.categoryId, from: r.from, note: r.note }); },
  'rm-member': el => {
    const p = project(el.dataset.p); if (memberPaid(p.id, el.dataset.c) > 0 && !confirm('Este cliente ya pagó algo. ¿Quitarlo igual? (sus pagos se mantienen en movimientos)')) return;
    p.members = p.members.filter(m => m.clientId !== el.dataset.c); save(); closeSheet(); render();
  },
  charge: el => startWizard('income', { amount: el.dataset.a, lockProject: true, sourceId: '__project', projectId: el.dataset.p, clientId: el.dataset.c, to: project(el.dataset.p).accountId, _toTouched: true }),
  'new-client': () => clientForm(null),
  'edit-client': el => clientForm(client(el.dataset.id)),
  'save-client': el => saveClient(el.dataset.id),
  client: el => clientDetail(el.dataset.id),
  'del-client': el => {
    const id = el.dataset.id; if (S.tx.some(t => t.clientId === id)) return toast('Tiene pagos registrados, no se puede borrar');
    if (!confirm('¿Eliminar cliente?')) return;
    S.clients = S.clients.filter(c => c.id !== id); S.projects.forEach(p => p.members = p.members.filter(m => m.clientId !== id)); save(); closeSheet(); render();
  },
  'new-debt': () => debtForm(),
  'debt-dir': el => debtForm(el.dataset.dir),
  'save-debt': () => saveDebt(),
  debt: el => debtDetail(el.dataset.id),
  'pay-debt': el => payDebt(el.dataset.id),
  'del-payment': el => { const d = debt(el.dataset.d); const p = d.payments.find(x => x.id === el.dataset.pid); if (p?.txId) S.tx = S.tx.filter(t => t.id !== p.txId); d.payments = d.payments.filter(x => x !== p); save(); render(); debtDetail(d.id); },
  'del-debt': el => { if (!confirm('¿Eliminar esta deuda y sus movimientos?')) return; const id = el.dataset.id; S.tx = S.tx.filter(t => t.debtId !== id); S.debts = S.debts.filter(d => d.id !== id); save(); closeSheet(); render(); },
  tx: el => txDetail(el.dataset.id),
  'del-tx': el => { if (!confirm('¿Eliminar este movimiento?')) return; deleteTx(el.dataset.id); save(); closeSheet(); render(); toast('Eliminado'); },
  'mv-rule': el => { const i = S.rules.findIndex(r => r.id === el.dataset.id); if (i > 0) { [S.rules[i - 1], S.rules[i]] = [S.rules[i], S.rules[i - 1]]; save(); render(); } },
  'dist-cash': () => openDistPlan(),
  'dist-done': () => confirmDist(),
  'pay-fixed': el => { const f = S.fixedExp.find(x => x.id === el.dataset.id); startWizard('expense', { amount: String(f.amount), categoryId: f.categoryId, fixedId: f.id, note: f.name }); },
  'add-fixed': () => { S.fixedExp.push({ id: uid(), name: 'Nuevo gasto fijo', amount: 0, categoryId: 'c-servicios', day: S.cutDay }); save(); render(); },
  'del-fixed': el => { S.fixedExp = S.fixedExp.filter(f => f.id !== el.dataset.id); save(); render(); },
  palette: () => openPalette(),
  pal: el => { const it = PAL[+el.dataset.i]; if (!it) return; closeSheet(); setTimeout(() => it.run(), 60); },
  sync: () => SY ? syncNow(true) : go('ajustes'),
  'sync-connect': () => connectSync(),
  'sync-off': () => { if (!confirm('¿Desconectar la sincronización en este dispositivo? Tus datos se quedan aquí.')) return; SY = null; localStorage.removeItem(SYNC_KEY); syncState = 'off'; render(); },
  'add-rule': () => { S.rules.push({ id: uid(), name: 'Nueva regla', pct: 5, accountId: 'principal', on: true }); save(); render(); },
  'del-rule': el => { S.rules = S.rules.filter(r => r.id !== el.dataset.id); save(); render(); },
  'add-source': () => { S.sources.push({ id: uid(), name: 'Nueva fuente', type: 'variable', amount: 0 }); save(); render(); },
  'del-source': el => { S.sources = S.sources.filter(s => s.id !== el.dataset.id); save(); render(); },
  'add-cat': () => { S.categories.push({ id: uid(), name: 'Nueva', group: 'necesario', icon: '🏷️' }); save(); render(); },
  'del-cat': el => { S.categories = S.categories.filter(c => c.id !== el.dataset.id); save(); render(); },
  export: () => {
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `nurvia-copia-${todayISO()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Copia descargada ✓');
  },
  import: () => $('#importFile').click(),
  reset: () => { if (confirm('¿Borrar TODOS los datos de este dispositivo? Haz una copia antes.') && confirm('¿Seguro? No se puede deshacer.')) { S = defaults(); S.month = ymOf(todayISO()); save(); render(); toast('Datos borrados'); } },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]'); if (!el) return;
  const fn = ACTIONS[el.dataset.action]; if (!fn) return;
  if (el.tagName === 'A' && el.getAttribute('href')?.startsWith('#')) e.preventDefault();
  fn(el, e);
});
// enlaces de wizard dentro del input
document.addEventListener('input', e => {
  const el = e.target;
  if (el.hasAttribute('data-filter-members')) { const q = norm(el.value); document.querySelectorAll('.mrow').forEach(r => r.style.display = r.dataset.name.includes(q) ? '' : 'none'); return; }
  if (el.id === 'palQ') { renderPal(el.value); return; }
  if (W && el.dataset.bind) {
    W.d[el.dataset.bind] = el.value;
    if (el.dataset.bind === 'newSource' && el.value) { W.d.sourceId = null; $('#sheet').querySelectorAll('[data-field="sourceId"]').forEach(c => c.classList.remove('sel')); }
    if (el.dataset.bind === 'newCat' && el.value) { W.d.categoryId = null; $('#sheet').querySelectorAll('[data-field="categoryId"]').forEach(c => c.classList.remove('sel')); }
    if (el.dataset.bind === 'newClient' && el.value) { W.d.clientId = null; $('#sheet').querySelectorAll('[data-field="clientId"]').forEach(c => c.classList.remove('sel')); }
    wzRefreshOk();
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (W && el.dataset.bind) { W.d[el.dataset.bind] = el.value; wzRefreshOk(); return; }
  const set = el.dataset.set; if (!set) return;
  if (set === 'cut') { S.cutDay = Math.min(28, Math.max(1, parseInt(el.value) || 5)); S.month = ymOf(todayISO()); save(); render(); return; }
  const coll = { rule: S.rules, source: S.sources, category: S.categories, fixed: S.fixedExp }[set];
  const item = coll.find(x => x.id === el.dataset.id); if (!item) return;
  const k = el.dataset.k;
  if (k === 'pct' || k === 'amount') item[k] = Math.max(0, num(el.value));
  else if (k === 'day') item[k] = Math.min(31, Math.max(1, parseInt(el.value) || 1));
  else if (k === 'label') { const m = el.value.trim().match(/^(\p{Extended_Pictographic}️?)\s*(.*)$/u); if (m) { item.icon = m[1]; item.name = m[2] || item.name; } else item.name = el.value.trim() || item.name; }
  else item[k] = el.value;
  save(); if (set === 'rule') render();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#sheet').classList.contains('open')) closeSheet();
  if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) { e.preventDefault(); openPalette(); return; }
  if (e.key === 'Enter' && e.target.id === 'palQ') { e.preventDefault(); ACTIONS.pal({ dataset: { i: 0 } }); return; }
  if (e.key === 'Enter' && W && e.target.tagName === 'INPUT' && e.target.id !== 'sayInput') { e.preventDefault(); if (W) wzNext(); }
});
$('#importFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!data || !Array.isArray(data.tx) || !Array.isArray(data.accounts)) throw new Error('formato');
    if (!confirm('Esto reemplaza los datos de este dispositivo con la copia. ¿Continuar?')) return;
    S = { ...defaults(), ...data }; migrate(); save(); render(); toast('Copia importada ✓');
  } catch { toast('Ese archivo no es una copia válida'); }
  e.target.value = '';
});

setupSheetDrag(); setupIsland();
render();
if (SY) { syncNow(); setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 60000); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
