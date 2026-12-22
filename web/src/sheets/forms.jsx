/* Hojas de detalle y formularios. */
import { useState } from 'react';
import { Mic, Check, Copy, Trash2, ArrowLeftRight, MessageCircle, Phone, ChevronRight, CircleCheck, Clock, TriangleAlert } from 'lucide-react';
import {
  S, uid, num, r2, money, todayISO, fmtDay, fmtDate, acc, accName, project, client, debt, balances, pendingCash, pendingAvail, distPlan, confirmDist,
  activeRules, addIncome, deleteTx, clientPending, memberPaid, debtStats, colorFor, initials, sortTx, waLink, PALETTE, save, MIN_META,
  personalMetas, personalPct, priorityFor, liveRows, autoPriority, setPriority, reminderText, addDays, PRIO_SHARE, jobsOf, INV_TYPES, invValue, numx,
  monthlyInterest, rateOf, sendToInvestment, withdrawFromInvestment, norm, cashFlowKind, momAccount, momState, addWithdrawal, addFromMom,
} from '@/core/core.js';
import { openSheet, closeSheet, toast, go, useData } from '@/lib/app-state.js';
import { Ico, ACCOUNT_ICONS } from '@/lib/icons.jsx';
import { SheetHead, TxRow, Bar, Empty } from '@/components/kit.jsx';
import { startWizard } from '@/sheets/wizard.jsx';
import { openVoice } from '@/sheets/voice.jsx';
import { NamePicker } from '@/components/NamePicker.jsx';

const Avatar = ({ name }) => <div className="avatar" aria-hidden="true" style={{ background: colorFor(name) }}>{initials(name)}</div>;
const AccOptions = () => S.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>);

/* ---------- detalle de movimiento ---------- */
export function TxDetail({ id }) {
  useData();
  const t = S.tx.find(x => x.id === id);
  if (!t) return <><SheetHead>Movimiento</SheetHead><Empty e="🧾">Este movimiento ya no existe.</Empty></>;
  const kids = S.tx.filter(x => x.parent === id);
  const isFlow = !!cashFlowKind(t), parent = t.parent && S.tx.find(x => x.id === t.parent), ofFlow = parent && !!cashFlowKind(parent);
  const del = () => { if (!confirm('¿Eliminar este movimiento?')) return; deleteTx(id); save(); closeSheet(); toast('Eliminado'); };
  return <>
    <SheetHead>Movimiento</SheetHead>
    <div className="tx-list"><TxRow t={t} /></div>
    <p className="muted small">{fmtDay(t.date)}{t.note ? ' · ' + t.note : ''}</p>
    {(t.merchant || t.tags?.length > 0) && <div className="row wrap" style={{ gap: 6, marginBottom: 8 }}>{t.merchant && <span className="pill">{t.merchant}</span>}{(t.tags || []).map(x => <span className="pill gold" key={x}>#{x}</span>)}</div>}
    {kids.length > 0 && <><div className="group-label">{isFlow ? 'Comisión de este retiro' : 'Págate primero aplicado'}</div><div className="tx-list">{kids.map(k => <TxRow key={k.id} t={k} />)}</div></>}
    {t.parent && <p className="faint small">{ofFlow ? 'Es la comisión de un retiro. Si eliminas el retiro, también se eliminará.' : 'Este movimiento se generó a partir de un ingreso. Si eliminas el ingreso, también se eliminará.'}</p>}
    <div className="sheet-foot"><button className="btn btn-danger" onClick={del}><Trash2 />Eliminar{kids.length ? (isFlow ? ' con su comisión' : ' con su reparto') : ''}</button></div>
  </>;
}

/* ---------- prioridad de las metas personales ---------- */
export function PriorityPicker({ onChange }) {
  useData();
  const metas = personalMetas(); const pct = personalPct();
  if (metas.length < 2 || pct <= 0) return null;
  const { id: cur, manual } = priorityFor(); const auto = autoPriority();
  const pick = id => { setPriority(id); onChange?.(); };
  const other = r2(pct * (1 - PRIO_SHARE) / (metas.length - 1));
  return (
    <div className="card" style={{ marginBottom: 12, padding: 16 }}>
      <h3><Ico e="🎯" size={17} />Prioridad de este mes</h3>
      <p className="muted small" style={{ margin: '-4px 0 10px' }}>
        Tus metas personales reciben el {pct}% que queda después de las reglas fijas. La meta prioritaria recibe {r2(pct * PRIO_SHARE)}% y las demás, {other}% cada una.
        {manual ? ' La seleccionaste manualmente solo para este mes; el próximo mes vuelve a ser automática y lo tendrá en cuenta para equilibrar.' : ' Se asigna de forma automática a la meta que lleva más tiempo sin ser prioritaria. Elegir una a mano es opcional.'}
      </p>
      <div className="chips">
        <button className={'chip ' + (!manual ? 'sel' : '')} onClick={() => pick(null)}>Automática · {accName(auto)}</button>
        {metas.map(a => <button key={a.id} className={'chip ' + (manual && cur === a.id ? 'sel' : '')} onClick={() => pick(a.id)}><Ico e={a.icon} size={14} />{a.name}</button>)}
      </div>
    </div>
  );
}

/* ---------- págate primero: plan que se recalcula en vivo ---------- */
/** campo de porcentaje: mientras escribes se respeta tu texto; al salir se muestra con hasta 2 decimales */
function PctInput({ value, onChange, label, dim }) {
  const [txt, setTxt] = useState(null);
  const show = String(r2(value)).replace(/\.?0+$/, m => m.startsWith('.') ? '' : m);
  return (
    <span className="pct-in" style={dim ? { opacity: 0.45 } : undefined}>
      <input type="text" inputMode="decimal" value={txt ?? show} aria-label={label}
        onFocus={e => { setTxt(show); requestAnimationFrame(() => e.target.select()); }}
        onChange={e => { const t = e.target.value.replace(/[^0-9.,]/g, ''); setTxt(t); onChange(t); }}
        onBlur={() => setTxt(null)} />
      <span aria-hidden="true">%</span>
    </span>
  );
}
export function DistPlan() {
  useData();
  const P = distPlan();
  const [edits, setEdits] = useState({});
  if (!P.pend.length) return <><SheetHead>Asignar a metas</SheetHead><Empty e="🎯">No tienes ingresos pendientes de asignar.</Empty></>;
  if (!P.groups.some(g => g.base > 0)) return <><SheetHead>Asignar a metas</SheetHead><Empty e="🎯">No hay dinero disponible para asignar: lo que estaba pendiente ya no está en la cuenta.</Empty></>;
  const live = Object.fromEntries(P.groups.map(g => [g.accId, liveRows(g, edits)]));
  const set = (g, x, patch) => setEdits(s => ({ ...s, [`${g.accId}:${x.r.id}`]: { ...s[`${g.accId}:${x.r.id}`], ...patch } }));
  const over = P.groups.find(g => live[g.accId].over > 0.004);
  const done = () => {
    const sel = {};
    for (const g of P.groups) for (const o of live[g.accId].rows) sel[`${g.accId}:${o.x.r.id}`] = { on: o.on, amount: o.amount };
    const r = confirmDist(sel);
    if (r.error) return toast(r.error);
    closeSheet(); toast(`${money(r.total)} asignados a tus metas`, true);
  };
  return <>
    <SheetHead><Ico e="🎯" />Asignar a metas</SheetHead>
    <p className="muted" style={{ marginTop: -6 }}>Tienes <b className="num">{money(P.groups.reduce((a, g) => a + g.base, 0))}</b> por asignar.</p>
    <ol className="muted small" style={{ paddingLeft: 18, margin: '0 0 16px' }}><li>Ingresa a tu banco y transfiere estos montos a cada meta (mínimo {money(MIN_META)}).</li><li>Si cambias un porcentaje, los demás se recalculan para que todo sume 100% de tu saldo. Lo que dé menos de {money(MIN_META)} se reparte entre las demás metas.</li><li>Luego regresa y selecciona «Confirmar transferencias».</li></ol>
    <PriorityPicker onChange={() => setEdits({})} />
    {P.groups.map(g => {
      const a = acc(g.accId); const L = live[g.accId];
      return (
        <div className="card" key={g.accId} style={{ marginBottom: 12, padding: 16 }}>
          <h3><Ico e={a.icon} size={17} />Desde {a.name} <span className="num" style={{ marginLeft: 'auto' }}>{money(g.base)}</span></h3>
          {g.capped && <p className="small" style={{ margin: '-4px 0 8px', color: 'var(--gold)' }}>Ingresos pendientes: {money(g.pendSum)}, pero tuyos en {a.name} hay {money(g.avail)} (ya descontados tus gastos{g.momHeld > 0 ? ` y sin ${money(g.momHeld)} de tu madre` : ''}). Se reparte solo lo tuyo.</p>}
          {a.kind === 'cash' && <p className="muted small" style={{ margin: '-4px 0 8px' }}>Este dinero está en efectivo: deposítalo en tu banco y luego transfiérelo a cada meta.</p>}
          {L.rows.map(o => (
            <label className="toggle-row" key={o.x.r.id}>
              <input type="checkbox" checked={o.on} onChange={e => set(g, o.x, { on: e.target.checked, pct: undefined })} />
              <div className="grow"><b style={{ fontWeight: 500 }}>{o.x.r.name}</b>{o.x.r.prio && <span className="pill gold" style={{ marginLeft: 6 }}>Prioridad</span>}
                <div className="muted small">{!o.on ? 'No se transfiere' : o.small ? `Menos de ${money(MIN_META)}: se reparte entre las demás` : o.edited ? 'Porcentaje fijado por ti' : o.x.r.personal ? 'Meta personal' : 'Regla fija'}{o.x.carryIn ? ` · incluye ${money(o.x.carryIn)} acumulado` : ''}</div></div>
              <PctInput value={o.pct} dim={!o.on} label={'Porcentaje para ' + o.x.r.name} onChange={t => set(g, o.x, { on: true, pct: t })} />
              <b className={'num dist-amt ' + (o.small || !o.on ? 'faint' : '')}>{money(o.on && !o.small ? o.amount : 0)}</b>
            </label>
          ))}
          <div className="row between small" style={{ marginTop: 8 }}><span className="muted">A transferir</span><b className="num">{money(L.total)}</b></div>
          <div className="row between small" style={{ marginTop: 4 }}><span className="muted">{L.pctSum > 100.004 ? 'Los porcentajes suman' : `Queda en ${a.name}`}</span><b className={'num ' + (L.over > 0.004 ? 'neg' : 'pos')}>{L.pctSum > 100.004 ? `${L.pctSum}%, máximo 100%` : money(Math.max(0, L.free))}</b></div>
          {Object.keys(edits).some(k => k.startsWith(g.accId + ':')) && <button className="btn btn-sm mt" onClick={() => setEdits(s => Object.fromEntries(Object.entries(s).filter(([k]) => !k.startsWith(g.accId + ':'))))}>Volver al reparto sugerido</button>}
        </div>
      );
    })}
    <div className="sheet-foot"><button className="btn" onClick={closeSheet}>Más tarde</button><button className="btn btn-primary" disabled={!!over} onClick={done}><Check />Confirmar transferencias</button></div>
  </>;
}

/* ---------- ingresos fijos de hoy ---------- */
export function FixedIncome() {
  const fixed = S.sources.filter(s => s.type === 'fijo');
  const doneToday = new Set(S.tx.filter(t => t.type === 'income' && t.date === todayISO()).map(t => t.sourceId));
  const [v, setV] = useState(() => Object.fromEntries(fixed.map(s => [s.id, { on: !doneToday.has(s.id), amount: s.amount || '' }])));
  const [to, setTo] = useState('principal');
  const [date, setDate] = useState(todayISO());
  const saveIt = () => {
    let total = 0, n = 0;
    for (const s of fixed) {
      if (!v[s.id]?.on) continue; const a = num(v[s.id].amount); if (a <= 0) continue;
      addIncome({ amount: a, sourceId: s.id, to, date, rules: activeRules().map(r => r.id) }); total += a; n++;
    }
    if (!n) return toast('Selecciona al menos uno con monto');
    save(); closeSheet(); toast(`+${money(total)} de ${n} ${n === 1 ? 'fijo' : 'fijos'}`, true);
  };
  return <>
    <SheetHead><Ico e="📌" />Ingresos fijos de hoy</SheetHead>
    <p className="muted" style={{ marginTop: -6 }}>Selecciona los ingresos que ya recibiste.</p>
    {fixed.length ? fixed.map(s => (
      <label className="toggle-row" key={s.id}>
        <input type="checkbox" checked={v[s.id].on} onChange={e => setV(p => ({ ...p, [s.id]: { ...p[s.id], on: e.target.checked } }))} />
        <div className="grow"><b style={{ fontWeight: 500 }}>{s.name}</b>{doneToday.has(s.id) && <div className="small" style={{ color: 'var(--gold)' }}>Ya registrado hoy</div>}</div>
        <input type="number" inputMode="decimal" value={v[s.id].amount} onChange={e => setV(p => ({ ...p, [s.id]: { ...p[s.id], amount: e.target.value } }))} aria-label={'Monto de ' + s.name} />
      </label>
    )) : <p className="muted">No tienes fuentes fijas. Puedes agregarlas en Ajustes.</p>}
    <div className="field-row mt">
      <label className="field"><span>Cuenta</span><select value={to} onChange={e => setTo(e.target.value)}><AccOptions /></select></label>
      <label className="field"><span>Fecha</span><input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
    </div>
    <div className="sheet-foot"><button className="btn btn-primary" onClick={saveIt}><Check />Registrar</button></div>
  </>;
}

/* ---------- cuenta / meta ---------- */
export function AccountForm({ id }) {
  useData();
  const a0 = id ? acc(id) : null; const isNew = !a0;
  const b = balances();
  const [name, setName] = useState(a0?.name || '');
  const [icon, setIcon] = useState(a0?.icon || '🎯');
  const [goal, setGoal] = useState(a0?.goal || '');
  const [goalDate, setGoalDate] = useState(a0?.goalDate || '');
  const [rate, setRate] = useState(a0?.rate || '');
  const [bal, setBal] = useState(isNew ? '' : String(b[a0.id]));
  const isMeta = isNew || a0.kind === 'meta';
  const mom = !isNew && a0.id === momAccount()?.id ? momState(b) : null;
  const canInvest = !isNew && S.mods?.invest && S.investments.length > 0 && a0.kind === 'meta';
  const txs = isNew ? [] : sortTx(S.tx.filter(t => t.to === a0.id || t.from === a0.id)).slice(0, 12);
  const pend = !isNew && (a0.kind === 'cash' || a0.kind === 'main') ? pendingAvail(a0.id, b) : 0;
  const saveIt = () => {
    if (!name.trim()) return toast('Ingresa un nombre');
    let a = acc(id);
    if (!a) { a = { id: uid(), kind: 'meta', color: PALETTE[S.accounts.length % PALETTE.length] }; S.accounts.push(a); }
    a.name = name.trim(); a.icon = icon; a.goal = num(goal);
    if (goalDate && a.goal > 0) a.goalDate = goalDate; else delete a.goalDate;
    if (num(rate) > 0) a.rate = num(rate); else delete a.rate;
    if (bal !== '') { const diff = r2(num(bal) - (balances()[a.id] || 0)); if (Math.abs(diff) >= 0.01) S.tx.push({ id: uid(), type: 'adjust', amount: diff, to: a.id, date: todayISO(), note: '' }); }
    save(); closeSheet(); toast('Guardado');
  };
  const del = () => {
    if (S.tx.some(t => t.to === id || t.from === id)) return toast('La cuenta tiene movimientos: deja su saldo en 0 y elimínalos primero');
    if (!confirm('¿Eliminar esta cuenta?')) return;
    S.accounts = S.accounts.filter(x => x.id !== id); S.rules.forEach(r => { if (r.accountId === id) r.accountId = 'principal'; });
    save(); closeSheet();
  };
  return <>
    <SheetHead>{isNew ? 'Nueva meta' : <><Ico e={a0.icon} />{a0.name}</>}</SheetHead>
    {!isNew && (
      <div className="card" style={{ marginBottom: 16, padding: 16 }}>
        <div className="muted small">{mom ? mom.label : 'Saldo'}</div>
        <div className="num" style={{ fontSize: 34, fontWeight: 600, letterSpacing: '-.025em' }}>{money(mom ? mom.v : b[a0.id])}</div>
        {mom && <p className="faint small" style={{ margin: '6px 0 0' }}>Sale de comparar lo que ella te transfirió con lo que le entregaste. Si no es correcto, escribe 0 en «Saldo real» y guarda: empiezan de cero.</p>}
        {pend > 0 && <button className="btn btn-sm btn-blue mt" onClick={() => openSheet(() => <DistPlan />)}><Ico e="🎯" />Asignar {money(pend)}</button>}
        <div className="row wrap mt">
          <button className="btn btn-sm btn-primary" onClick={() => startWizard('transfer', { to: a0.id, _toTouched: true })}><ArrowLeftRight />Transferir aquí</button>
          {a0.kind === 'main'
            ? <button className="btn btn-sm" onClick={() => startWizard('retiro', { from: a0.id })}><Ico e="💵" />Registrar retiro</button>
            : <button className="btn btn-sm" onClick={() => startWizard('transfer', { from: a0.id })}>Retirar de aquí</button>}
          {canInvest && <button className="btn btn-sm" onClick={() => openSheet(() => <SendToInvest accId={a0.id} />)}><Ico e="📈" />Pasar a inversión</button>}
        </div>
        {rateOf(a0) > 0 && b[a0.id] > 0 && <p className="faint small" style={{ margin: '12px 0 0' }}>Con {rateOf(a0)}% anual, este saldo gana ≈ {money(monthlyInterest(a0))} al mes.</p>}
      </div>
    )}
    <label className="field"><span>Nombre</span><input value={name} onChange={e => setName(e.target.value)} placeholder="Ej: Fondo de emergencia" /></label>
    <div className="field"><span>Ícono</span><div className="chips">{ACCOUNT_ICONS.map(i => <button key={i} className={'chip ' + (icon === i ? 'sel' : '')} style={{ padding: '0 11px' }} onClick={() => setIcon(i)} aria-label="Ícono"><Ico e={i} /></button>)}</div></div>
    <div className="field-row">
      {a0?.kind !== 'external' && <label className="field"><span>Monto objetivo (opcional)</span><input type="number" inputMode="decimal" value={goal} onChange={e => setGoal(e.target.value)} placeholder="0" /></label>}
      <label className="field"><span>{isNew ? 'Saldo inicial' : 'Saldo real (para ajustar)'}</span><input type="number" inputMode="decimal" value={bal} onChange={e => setBal(e.target.value)} placeholder="0" /></label>
    </div>
    {isMeta && <div className="field-row">
      <label className="field"><span>Fecha objetivo (opcional)</span><input type="date" value={goalDate} onChange={e => setGoalDate(e.target.value)} disabled={!(num(goal) > 0)} /></label>
      <label className="field"><span>Interés anual, % (vacío = el de todas las metas)</span><input type="number" inputMode="decimal" value={rate} onChange={e => setRate(e.target.value)} placeholder={S.metaRate ? String(S.metaRate) : '0'} /></label>
    </div>}
    {isMeta && <p className="faint small" style={{ marginTop: -4 }}>Con monto y fecha, la pestaña Plan te dice cuánto aportar cada mes. El interés solo sirve para estimar lo que gana; el banco lo suma por su cuenta.</p>}
    {txs.length > 0 && <><div className="group-label">Movimientos recientes</div><div className="tx-list">{txs.map(t => <TxRow key={t.id} t={t} />)}</div></>}
    <div className="sheet-foot">
      {!isNew && a0.kind !== 'main' && <button className="btn btn-danger" onClick={del}>Eliminar</button>}
      <button className="btn btn-primary" onClick={saveIt}>Guardar</button>
    </div>
  </>;
}

/* ---------- proyecto ---------- */
export function ProjectForm({ id }) {
  const p = id ? project(id) : null; const isNew = !p;
  const [name, setName] = useState(p?.name || '');
  const [price, setPrice] = useState(p?.price || '');
  const [accId, setAccId] = useState(p?.accountId || '__new');
  const saveIt = () => {
    if (!name.trim()) return toast('Ingresa un nombre');
    let pp = project(id);
    if (!pp) { pp = { id: uid(), members: [], color: PALETTE[S.projects.length % PALETTE.length], archived: false, created: todayISO() }; S.projects.push(pp); }
    pp.name = name.trim(); pp.price = num(price);
    let a = accId;
    if (a === '__new') { const na = { id: uid(), name: pp.name, kind: 'project', icon: '📁', color: pp.color, goal: 0 }; S.accounts.push(na); a = na.id; }
    pp.accountId = a;
    save(); closeSheet(); go('proyecto', pp.id); toast('Proyecto guardado');
  };
  const archive = () => { p.archived = !p.archived; save(); closeSheet(); };
  return <>
    <SheetHead>{isNew ? 'Nuevo proyecto' : 'Editar proyecto'}</SheetHead>
    <label className="field"><span>Nombre del proyecto</span><input value={name} onChange={e => setName(e.target.value)} placeholder="Ej: Curso atención al ciudadano" /></label>
    <label className="field"><span>Precio por cliente</span><input type="number" inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} placeholder="0" /></label>
    <label className="field"><span>¿A qué cuenta entra el dinero?</span>
      <select value={accId} onChange={e => setAccId(e.target.value)}>{isNew && <option value="__new">Crear una cuenta propia para este proyecto</option>}<AccOptions /></select></label>
    <p className="faint small">El dinero del proyecto se mantiene separado de tu cuenta principal, igual que tus metas.</p>
    <div className="sheet-foot">{!isNew && <button className="btn" onClick={archive}>{p.archived ? 'Desarchivar' : 'Archivar'}</button>}<button className="btn btn-primary" onClick={saveIt}>Guardar</button></div>
  </>;
}

export function MemberEdit({ pid, cid }) {
  const p = project(pid); const m = p.members.find(x => x.clientId === cid); const c = client(cid);
  const [price, setPrice] = useState(m.price);
  const [phone, setPhone] = useState(c.phone || '');
  const [note, setNote] = useState(m.note || '');
  const [done, setDone] = useState(!!m.done);
  const saveIt = () => { m.price = num(price); m.note = note.trim(); m.done = done; c.phone = phone.trim(); save(); closeSheet(); toast('Guardado'); };
  const remove = () => {
    if (memberPaid(p.id, cid) > 0 && !confirm('Este cliente ya tiene pagos registrados. ¿Deseas quitarlo de todas formas? Sus pagos se conservarán en movimientos.')) return;
    p.members = p.members.filter(x => x.clientId !== cid); save(); closeSheet();
  };
  return <>
    <SheetHead>{c.name}</SheetHead>
    <label className="field"><span>Precio para este cliente</span><input type="number" inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} /></label>
    <label className="field"><span>Teléfono o WhatsApp</span><input type="tel" value={phone} onChange={e => setPhone(e.target.value)} /></label>
    <label className="field"><span>Nota (por ejemplo, grupo o fecha del curso)</span><input value={note} onChange={e => setNote(e.target.value)} /></label>
    <label className="toggle-row"><input type="checkbox" checked={done} onChange={e => setDone(e.target.checked)} /><div className="grow"><b style={{ fontWeight: 500 }}>Trabajo hecho</b><div className="muted small">Curso o servicio entregado</div></div></label>
    <div className="sheet-foot"><button className="btn btn-danger" onClick={remove}>Quitar del proyecto</button><button className="btn btn-primary" onClick={saveIt}>Guardar</button></div>
  </>;
}

/* ---------- clientes ---------- */
export function ClientForm({ id }) {
  const c = id ? client(id) : null;
  const [name, setName] = useState(c?.name || '');
  const [phone, setPhone] = useState(c?.phone || '');
  const [note, setNote] = useState(c?.note || '');
  const saveIt = () => {
    if (!name.trim()) return toast('Ingresa un nombre');
    let cc = client(id); if (!cc) { cc = { id: uid() }; S.clients.push(cc); }
    cc.name = name.trim(); cc.phone = phone.trim(); cc.note = note.trim();
    save(); openSheet(() => <ClientDetail id={cc.id} />);
  };
  const del = () => {
    if (S.tx.some(t => t.clientId === id)) return toast('Tiene pagos registrados, no se puede borrar');
    if (!confirm('¿Eliminar cliente?')) return;
    S.clients = S.clients.filter(x => x.id !== id); S.projects.forEach(p => { p.members = p.members.filter(m => m.clientId !== id); }); save(); closeSheet();
  };
  return <>
    <SheetHead>{c ? 'Editar cliente' : 'Nuevo cliente'}</SheetHead>
    <label className="field"><span>Nombre</span><input value={name} onChange={e => setName(e.target.value)} /></label>
    <label className="field"><span>Teléfono o WhatsApp</span><input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="09…" /></label>
    <label className="field"><span>Notas</span><textarea rows={2} value={note} onChange={e => setNote(e.target.value)} /></label>
    <div className="sheet-foot">{c && <button className="btn btn-danger" onClick={del}>Eliminar</button>}<button className="btn btn-primary" onClick={saveIt}>Guardar</button></div>
  </>;
}

export function ClientDetail({ id }) {
  useData();
  const c = client(id);
  if (!c) return <><SheetHead>Cliente</SheetHead><Empty e="👤">Este cliente ya no existe.</Empty></>;
  const { pending, items } = clientPending(id);
  const projs = S.projects.filter(p => p.members.some(m => m.clientId === id));
  const pays = sortTx(S.tx.filter(t => t.clientId === id));
  const total = r2(pays.reduce((a, t) => a + t.amount, 0));
  const wa = pending > 0 ? waLink(c.phone, `Hola ${c.name.split(' ')[0]}, espero que estés bien. Te escribo para recordarte, de manera cordial, el saldo pendiente de ${money(pending)} (${items.map(i => i.p.name).join(', ')}). Quedo atento. Muchas gracias.`) : '';
  return <>
    <SheetHead><Avatar name={c.name} />{c.name}</SheetHead>
    <div className="row wrap" style={{ gap: 8, marginBottom: 12 }}>
      {pending ? <span className="pill red">Debe {money(pending)}</span> : <span className="pill green">Al día</span>}
      <span className="pill">Ha pagado {money(total)}</span>
      {c.phone && <span className="pill"><Phone />{c.phone}</span>}
    </div>
    {c.note && <p className="muted">{c.note}</p>}
    {wa && <a className="btn btn-sm" href={wa} target="_blank" rel="noopener" style={{ marginBottom: 10 }}><MessageCircle />Recordar por WhatsApp</a>}
    {jobsOf(id).length > 0 && <><div className="group-label">Trabajos únicos</div>{jobsOf(id).map(j => { const st = debtStats(j); return (
      <div className="tx" key={j.id} onClick={() => openSheet(() => <DebtDetail id={j.id} />)}>
        <div className="tx-ico"><Ico e="🧩" /></div>
        <div className="tx-main"><div className="tx-title">{j.concept}</div><div className="tx-sub">{[j.category, fmtDate(j.date), money(j.total)].filter(Boolean).join(' · ')}</div></div>
        {st.done ? <span className="pill green"><Check />Pagado</span> : <span className="pill red">Debe {money(st.left)}</span>}
      </div>); })}</>}
    <div className="group-label">Proyectos</div>
    {projs.length ? projs.map(p => {
      const m = p.members.find(x => x.clientId === id); const paid = memberPaid(p.id, id); const owe = r2(Math.max(0, m.price - paid));
      return (
        <div className="tx" key={p.id} style={{ cursor: 'default' }}>
          <div className="tx-main" style={{ cursor: 'pointer' }} onClick={() => go('proyecto', p.id)}><div className="tx-title row" style={{ gap: 4 }}>{p.name}<ChevronRight size={15} className="faint" /></div><div className="tx-sub">{money(paid)} de {money(m.price)}</div></div>
          {owe ? <button className="btn btn-sm btn-primary" onClick={() => startWizard('income', { amount: String(owe), lockProject: true, sourceId: '__project', projectId: p.id, clientId: id, to: p.accountId, _toTouched: true })}>Registrar pago {money(owe)}</button> : <span className="pill green"><Check />Pagado</span>}
        </div>
      );
    }) : <p className="muted small">No pertenece a ningún proyecto.</p>}
    {pays.length > 0 && <><div className="group-label">Pagos</div><div className="tx-list">{pays.map(t => <TxRow key={t.id} t={t} />)}</div></>}
    <div className="sheet-foot"><button className="btn" onClick={() => openSheet(() => <ClientForm id={id} />)}>Editar</button></div>
  </>;
}

/* ---------- trabajo único: algo que hiciste una sola vez para un cliente ---------- */
export function JobForm() {
  const cats = [...new Set(S.debts.filter(d => d.job && d.category).map(d => d.category))];
  const [f, setF] = useState({ client: '', concept: '', category: '', price: '', date: todayISO(), paid: false, acc: 'principal', due: '' });
  const up = k => e => setF(p => ({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const known = S.clients.find(c => norm(c.name).trim() === norm(f.client).trim());
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const saveIt = () => {
    const name = f.client.trim(), price = num(f.price);
    if (!name || !f.concept.trim() || price <= 0) return toast('Elige el cliente e ingresa el trabajo y el precio');
    let c = known; if (!c) { c = { id: uid(), name, phone: '', note: '' }; S.clients.push(c); }
    const d = { id: uid(), dir: 'medeben', job: true, clientId: c.id, person: c.name, concept: f.concept.trim(), category: f.category.trim(), total: price, date: f.date || todayISO(), payments: [], plan: null, sourceId: 's-negocio' };
    if (f.due && !f.paid) d.due = f.due;
    if (c.phone) d.phone = c.phone;
    S.debts.push(d);
    if (f.paid) {
      const tid = addIncome({ amount: price, sourceId: d.sourceId, clientId: c.id, to: f.acc, date: d.date, note: d.concept });
      S.tx.find(x => x.id === tid).debtId = d.id;
      d.payments.push({ id: uid(), amount: price, date: d.date, txId: tid });
    }
    save(); closeSheet(); toast(f.paid ? 'Trabajo y pago registrados' : 'Trabajo registrado: queda por cobrar', f.paid);
  };
  return <>
    <SheetHead>Nuevo trabajo único</SheetHead>
    <p className="muted small" style={{ marginTop: -6 }}>Algo que hiciste una sola vez para un cliente. Si aún no te paga, queda en «Por cobrar».</p>
    <div className="field"><span>Cliente</span>
      <NamePicker items={[...S.clients].sort((a, b) => a.name.localeCompare(b.name))} value={f.client} onPick={c => set('client', c.name)} onCreate={v => set('client', v)} /></div>
    <label className="field"><span>¿Qué trabajo hiciste?</span><input value={f.concept} onChange={up('concept')} placeholder="Ej.: informe de producción" /></label>
    <div className="field"><span>Tipo de trabajo, opcional</span>
      <NamePicker items={cats.map(x => ({ id: x, name: x, ico: '🧩' }))} value={f.category} placeholder="Ej.: informe, diseño, curso" onPick={x => set('category', x.name)} onCreate={v => set('category', v)} onClear={() => set('category', '')} /></div>
    <label className="field"><span>Precio</span><input type="number" inputMode="decimal" value={f.price} onChange={up('price')} placeholder="0" /></label>
    <label className="field"><span>Fecha</span><input type="date" value={f.date} onChange={up('date')} /></label>
    <label className="toggle-row"><input type="checkbox" checked={f.paid} onChange={up('paid')} /><div className="grow"><b style={{ fontWeight: 500 }}>Ya me pagó</b><div className="muted small">Se registra como ingreso y pasa a «Por distribuir»</div></div></label>
    {f.paid ? <label className="field mt"><span>Entra a</span><select value={f.acc} onChange={up('acc')}><AccOptions /></select></label>
      : <label className="field mt"><span>Fecha en que prometió pagar, opcional</span><input type="date" value={f.due} onChange={up('due')} /></label>}
    <div className="sheet-foot"><button className="btn btn-primary" onClick={saveIt}>Guardar</button></div>
  </>;
}

/* ---------- deudas ---------- */
export function DebtForm({ dir: dir0 }) {
  const [dir, setDir] = useState(dir0 || 'medeben');
  const [f, setF] = useState({ person: '', total: '', concept: '', date: todayISO(), cuotas: '', freq: 'mensual', start: todayISO(), move: false, acc: 'principal', due: '', remind: '', phone: '' });
  const up = k => e => setF(p => ({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  // nombres que ya conoces: clientes y personas de otras deudas, sin repetir
  const people = [...new Map([...S.debts.map(d => ({ name: d.person, phone: d.phone })), ...S.clients].filter(x => x.name).map(x => [norm(x.name).trim(), { id: norm(x.name).trim(), name: x.name, phone: x.phone || '' }])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const saveIt = () => {
    const person = f.person.trim(), total = num(f.total);
    if (!person || total <= 0) return toast('Elige o añade el nombre e ingresa el monto');
    const cu = parseInt(f.cuotas) || 0;
    const d = { id: uid(), dir, person, concept: f.concept.trim(), total, date: f.date || todayISO(), payments: [], plan: cu > 0 ? { cuotas: cu, freq: f.freq, start: f.start || todayISO() } : null };
    if (f.due) d.due = f.due;
    if (f.remind) d.remind = f.remind;
    if (f.phone.trim()) d.phone = f.phone.trim();
    S.debts.push(d);
    if (f.move) S.tx.push(dir === 'debo'
      ? { id: uid(), type: 'debt_in', amount: total, to: f.acc, date: d.date, debtId: d.id, kindLabel: 'Préstamo recibido' }
      : { id: uid(), type: 'debt_out', amount: total, from: f.acc, date: d.date, debtId: d.id, kindLabel: 'Préstamo dado' });
    save(); go('deudas', null, dir); toast('Deuda guardada');
  };
  return <>
    <SheetHead>Nueva deuda</SheetHead>
    <div className="seg" style={{ display: 'flex' }}>
      {[['medeben', 'Por cobrar'], ['debo', 'Por pagar']].map(([k, l]) => <button key={k} style={{ flex: 1 }} className={dir === k ? 'active' : ''} onClick={() => setDir(k)}>{dir === k && <span className="seg-bg" />}<span>{l}</span></button>)}
    </div>
    <div className="field"><span>{dir === 'debo' ? 'Acreedor (a quién le debes)' : 'Deudor (quién te debe)'}</span>
      <NamePicker items={people} value={f.person} onPick={x => setF(p => ({ ...p, person: x.name, phone: p.phone || x.phone }))} onCreate={v => setF(p => ({ ...p, person: v }))} /></div>
    <label className="field"><span>Monto total</span><input type="number" inputMode="decimal" value={f.total} onChange={up('total')} /></label>
    <label className="field"><span>Concepto</span><input value={f.concept} onChange={up('concept')} placeholder={dir === 'debo' ? 'Ej.: préstamo para laptop' : 'Ej.: préstamo para pasajes'} /></label>
    <label className="field"><span>Fecha</span><input type="date" value={f.date} onChange={up('date')} /></label>
    <div className="field-row">
      <label className="field"><span>Fecha de pago acordada</span><input type="date" value={f.due} onChange={up('due')} /></label>
      {dir === 'medeben' && <label className="field"><span>Recordatorio de cobro</span><input type="date" value={f.remind} onChange={up('remind')} /></label>}
    </div>
    {dir === 'medeben' && <label className="field"><span>WhatsApp, opcional</span><input type="tel" inputMode="tel" value={f.phone} onChange={up('phone')} placeholder="09…" /></label>}
    <div className="group-label">Plan de pagos, opcional</div>
    <div className="field-row">
      <label className="field"><span>Número de cuotas</span><input type="number" inputMode="numeric" min="0" value={f.cuotas} onChange={up('cuotas')} placeholder="1 es un solo pago" /></label>
      <label className="field"><span>Frecuencia</span><select value={f.freq} onChange={up('freq')}><option value="semanal">Semanal</option><option value="quincenal">Quincenal</option><option value="mensual">Mensual</option></select></label>
    </div>
    <label className="field"><span>Primer pago</span><input type="date" value={f.start} onChange={up('start')} /></label>
    <label className="toggle-row"><input type="checkbox" checked={f.move} onChange={up('move')} /><div className="grow"><b style={{ fontWeight: 500 }}>{dir === 'debo' ? 'El dinero ingresó a mi cuenta' : 'El dinero salió de mi cuenta'}</b><div className="muted small">Actualiza el saldo de la cuenta; no se registra como ingreso ni como gasto</div></div></label>
    {f.move && <label className="field mt"><span>Cuenta</span><select value={f.acc} onChange={up('acc')}><AccOptions /></select></label>}
    <div className="sheet-foot"><button className="btn btn-primary" onClick={saveIt}>Guardar</button></div>
  </>;
}

export function DebtDetail({ id }) {
  useData();
  const d = debt(id);
  const st = d ? debtStats(d) : null;
  const debo = d?.dir === 'debo';
  const [amt, setAmt] = useState(st ? String(st.cuota ? Math.min(st.cuota, st.left) : st.left) : '');
  const [date, setDate] = useState(todayISO());
  const [accId, setAccId] = useState(debo ? 'deudas' : 'principal');
  if (!d) return <><SheetHead>Deuda</SheetHead><Empty e="🤝">Esta deuda ya no existe.</Empty></>;
  const pay = () => {
    const a = num(amt); if (a <= 0) return toast('Pon un monto');
    const p = { id: uid(), amount: a, date, txId: null };
    if (accId && d.job) {
      // un trabajo cobrado es un ingreso: entra a la distribución como cualquier otro
      const tid = addIncome({ amount: a, sourceId: d.sourceId || 's-negocio', clientId: d.clientId, to: accId, date, note: d.concept });
      const t = S.tx.find(x => x.id === tid); t.debtId = d.id; p.txId = tid;
    } else if (accId) {
      const t = debo ? { id: uid(), type: 'debt_out', amount: a, from: accId, date, debtId: d.id, kindLabel: 'Pago de deuda' } : { id: uid(), type: 'debt_in', amount: a, to: accId, date, debtId: d.id, kindLabel: 'Cobro de préstamo' };
      S.tx.push(t); p.txId = t.id;
    }
    d.payments.push(p); save();
    const ok = debtStats(d).done; toast(ok ? 'Deuda saldada' : 'Pago registrado', ok);
  };
  const delPay = pid => { const p = d.payments.find(x => x.id === pid); if (p?.txId) S.tx = S.tx.filter(t => t.id !== p.txId); d.payments = d.payments.filter(x => x !== p); save(); };
  const delDebt = () => { if (!confirm(d.job ? '¿Eliminar este trabajo y sus pagos?' : '¿Eliminar esta deuda y sus movimientos?')) return; S.tx = S.tx.filter(t => t.debtId !== id); S.debts = S.debts.filter(x => x.id !== id); save(); closeSheet(); };
  return <>
    <SheetHead><Avatar name={d.person} />{d.person}</SheetHead>
    <p className="muted" style={{ marginTop: -6 }}>{d.job ? 'Trabajo único' : debo ? 'Le debes' : 'Te debe'}{d.concept ? ' · ' + d.concept : ''}{d.category ? ' · ' + d.category : ''} · {fmtDate(d.date)}</p>
    <div className="row between"><span className={'num ' + (debo ? 'neg' : 'pos')} style={{ fontSize: 34, fontWeight: 600, letterSpacing: '-.025em' }}>{money(st.left)}</span><span className="muted">de {money(d.total)}</span></div>
    <div style={{ margin: '10px 0 16px' }}><Bar pct={d.total ? st.paid / d.total * 100 : 0} color={debo ? 'var(--neg)' : 'var(--accent)'} /></div>
    {!st.done ? (
      <div className="card" style={{ padding: 16 }}>
        <div className="group-label" style={{ marginTop: 0 }}>Registrar {debo ? 'pago realizado' : 'pago recibido'}</div>
        <div className="field-row">
          <label className="field"><span>Monto</span><input type="number" inputMode="decimal" value={amt} onChange={e => setAmt(e.target.value)} /></label>
          <label className="field"><span>Fecha</span><input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
        </div>
        <label className="field"><span>{debo ? 'Sale de' : 'Entra a'}</span><select value={accId} onChange={e => setAccId(e.target.value)}><AccOptions /><option value="">Sin movimiento de dinero</option></select></label>
        {d.job && <p className="faint small" style={{ margin: '0 0 10px' }}>Se registra como ingreso y pasa a «Ingresos por asignar».</p>}
        <button className="btn btn-primary btn-block" onClick={pay}><Check />Registrar pago</button>
      </div>
    ) : <div className="card"><Empty e="✅">Deuda saldada</Empty></div>}
    {!st.done && <DebtDates d={d} />}
    {!debo && !st.done && <ReminderCard d={d} />}
    {st.schedule.length > 0 && <>
      <div className="group-label">Plan: {d.plan.cuotas} cuotas de {money(st.cuota)}, {d.plan.freq}</div>
      {st.schedule.map(s => <div className="flow-line" key={s.n}><span className="lbl">{s.done ? <CircleCheck size={15} className="pos" /> : s.date < todayISO() ? <TriangleAlert size={15} className="neg" /> : <Clock size={15} className="faint" />}Cuota {s.n} · {fmtDate(s.date)}</span><span className={'num ' + (s.done ? 'faint' : '')}>{money(s.amount)}</span></div>)}
    </>}
    {d.payments.length > 0 && <>
      <div className="group-label">Pagos registrados</div>
      {[...d.payments].reverse().map(p => <div className="flow-line" key={p.id}><span className="lbl">{fmtDate(p.date)}</span><span className="row"><b className="num" style={{ fontWeight: 500 }}>{money(p.amount)}</b><button className="del-btn" onClick={() => delPay(p.id)} aria-label="Borrar pago"><Trash2 /></button></span></div>)}
    </>}
    <div className="sheet-foot"><button className="btn btn-danger" onClick={delDebt}>{d.job ? 'Eliminar trabajo' : 'Eliminar deuda'}</button></div>
  </>;
}

/* ---------- fechas de una deuda: lo que prometió y cuándo recordarte ---------- */
function DebtDates({ d }) {
  const debo = d.dir === 'debo';
  const set = (k, v) => { if (v) d[k] = v; else delete d[k]; save(); };
  return (
    <div className="field-row mt">
      <label className="field"><span>Fecha de pago acordada</span><input type="date" value={d.due || ''} onChange={e => set('due', e.target.value)} /></label>
      {!debo && <label className="field"><span>Recordatorio de cobro</span><input type="date" value={d.remind || ''} onChange={e => set('remind', e.target.value)} /></label>}
    </div>
  );
}

/** mensaje listo para recordar el pago, con copiar y WhatsApp */
export function ReminderCard({ d, generic }) {
  const text = generic || reminderText(d);
  const phone = d && (d.phone || S.clients.find(c => c.phone && c.name.trim().toLowerCase() === d.person.trim().toLowerCase())?.phone);
  const copy = async () => { try { await navigator.clipboard.writeText(text); toast('Mensaje copiado'); } catch { toast('No se pudo copiar'); } };
  const later = () => { d.remind = addDays(todayISO(), 3); save(); toast(`Recordatorio programado para el ${fmtDate(d.remind)}`); };
  return (
    <div className="card mt" style={{ padding: 16 }}>
      <div className="group-label" style={{ marginTop: 0 }}>{generic ? 'Mensaje de cobro general' : 'Mensaje de recordatorio'}</div>
      <p style={{ margin: '0 0 12px', lineHeight: 1.5 }}>{text}</p>
      <div className="row wrap">
        <button className="btn btn-sm btn-primary" onClick={copy}><Copy />Copiar</button>
        {phone && <a className="btn btn-sm" href={waLink(phone, text)} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a>}
        {d && <button className="btn btn-sm" onClick={later}><Clock />Recordar en 3 días</button>}
      </div>
    </div>
  );
}

/* ---------- menú rápido ---------- */
export function QuickMenu() {
  const item = (e, label, fn) => <button onClick={fn}><span className="qi"><Ico e={e} /></span>{label}</button>;
  const more = (e, label, fn) => <button className="chip" onClick={fn}><Ico e={e} />{label}</button>;
  return <>
    <SheetHead>¿Qué quieres registrar?</SheetHead>
    <button className="voice-cta" onClick={openVoice}><span className="voice-cta-ico"><Mic size={20} /></span><span><b>Dictar</b><small>Di «gasté 5 en comida» y lo registro</small></span></button>
    <div className="quick">
      {item('💸', 'Ingreso', () => startWizard('income'))}
      {item('🛒', 'Gasto', () => startWizard('expense'))}
      {item('💵', 'Retiro', () => startWizard('retiro'))}
      {item('⇄', 'Transferir', () => startWizard('transfer'))}
    </div>
    <div className="group-label">Más</div>
    <div className="chips">
      {momAccount() && more('👩', 'Me transfirió mi madre', () => startWizard('mom'))}
      {more('📌', 'Ingresos fijos', () => openSheet(() => <FixedIncome />))}
      {more('🤝', 'Deuda o préstamo', () => openSheet(() => <DebtForm />))}
      {more('🧩', 'Trabajo único', () => openSheet(() => <JobForm />))}
      {more('📁', 'Proyecto', () => openSheet(() => <ProjectForm />))}
    </div>
  </>;
}

/* ---------- confirmar lo escrito ---------- */
export function SayConfirm({ r, text }) {
  const line = (k, v) => <div className="flow-line"><span className="lbl muted">{k}</span><b style={{ fontWeight: 500 }}>{v}</b></div>;
  const flow = r.kind === 'withdraw' || r.kind === 'fromMom';
  const [byMom, setByMom] = useState(true);
  const main = S.accounts.find(a => a.kind === 'main')?.id;
  const short = r.kind === 'withdraw' && r2(r.amount + r.fee) > (balances()[main] || 0) + 0.004;
  const saveIt = () => {
    if (r.kind === 'transfer') {
      if (r.amount < MIN_META) return toast(`Tu banco pide mínimo ${money(MIN_META)} para sacar de una meta`);
      S.tx.push({ id: uid(), type: 'transfer', amount: r.amount, from: r.from, to: r.to, date: todayISO(), note: r.note });
    } else if (flow) {
      const res = r.kind === 'withdraw'
        ? addWithdrawal({ amount: r.amount, forMom: r.forMom, fee: r.fee, feeByMom: r.forMom && byMom, note: r.note })
        : addFromMom({ amount: r.amount, to: r.to, note: r.note });
      if (res.error) return toast(res.error);
    } else if (r.kind === 'income') addIncome({ amount: r.amount, sourceId: r.sourceId, projectId: r.projectId, clientId: r.clientId, to: r.to, date: todayISO(), note: r.note, rules: activeRules().map(x => x.id) });
    else S.tx.push({ id: uid(), type: 'expense', amount: r.amount, categoryId: r.categoryId, from: r.from, date: todayISO(), note: r.note, ...(r.tags?.length ? { tags: r.tags } : {}), ...(r.merchant ? { merchant: r.merchant } : {}) });
    save(); closeSheet(); toast('Registrado', r.kind === 'income');
  };
  const fix = () => r.kind === 'transfer' ? startWizard('transfer', { amount: String(r.amount), from: r.from, to: r.to, note: r.note })
    : flow ? startWizard(r.kind === 'withdraw' ? 'retiro' : 'mom', r.kind === 'withdraw'
    ? { amount: String(r.amount), forMom: r.forMom, fee: r.fee ? String(r.fee) : '', feeByMom: byMom, note: r.note, _step: 1 }
    : { amount: String(r.amount), to: r.to, note: r.note, _step: 1 }) : startWizard(r.kind, r.kind === 'income'
    ? { amount: String(r.amount), sourceId: r.projectId ? '__project' : r.sourceId, projectId: r.projectId, clientId: r.clientId, to: r.to, _toTouched: true, note: r.note }
    : { amount: String(r.amount), categoryId: r.categoryId, from: r.from, note: r.note, tagsText: (r.tags || []).join(' ') });
  const catName = S.categories.find(c => c.id === r.categoryId)?.name || 'Sin categoría';
  return <>
    <SheetHead>Confirma el registro</SheetHead>
    <p className="muted" style={{ marginTop: -6 }}>«{text}»</p>
    <div className="summary-box">
      {r.kind === 'withdraw' ? <>
        {line('Tipo', 'Retiro del banco')}{line('Monto', money(r.amount))}
        {line('Para', r.forMom ? 'Mi madre (no es gasto tuyo)' : 'Mí (queda en efectivo)')}
        {r.fee > 0 && line('Comisión', `${money(r.fee)} · ${r.forMom && byMom ? 'la cubre tu madre' : 'gasto tuyo'}`)}
      </> : r.kind === 'transfer' ? <>
        {line('Tipo', 'Sacar de una meta')}{line('Monto', money(r.amount))}
        {line('Sale de', accName(r.from))}{line('Entra a', accName(r.to))}
      </> : r.kind === 'fromMom' ? <>
        {line('Tipo', 'Me transfirió mi madre')}{line('Monto', money(r.amount))}
        {line('Entra a', accName(r.to))}
      </> : r.kind === 'income' ? <>
        {line('Tipo', 'Ingreso')}{line('Monto', money(r.amount))}
        {line('De', r.projectId ? `${client(r.clientId)?.name} · ${project(r.projectId)?.name}` : S.sources.find(s => s.id === r.sourceId)?.name || 'Sin fuente')}
        {line('Entra a', accName(r.to))}
      </> : <>
        {line('Tipo', 'Gasto')}{line('Monto', money(r.amount))}
        {line('En', <>{catName}{r.guessed && <span className="pill gold" style={{ marginLeft: 6 }}>Revisa</span>}{r.ruleName === undefined ? null : r.ruleName ? <span className="pill green" style={{ marginLeft: 6 }}>Regla automática</span> : null}</>)}
        {(r.merchant || r.tags?.length > 0) && line('Etiquetas', <>{r.merchant && <span className="pill" style={{ marginRight: 4 }}>{r.merchant}</span>}{(r.tags || []).map(x => <span className="pill gold" style={{ marginRight: 4 }} key={x}>#{x}</span>)}</>)}
        {line('Sale de', accName(r.from))}
      </>}
    </div>
    {r.kind === 'withdraw' && r.forMom && r.fee > 0 && <div className="field mt"><span>¿Quién paga la comisión?</span>
      <div className="chips">
        <button type="button" className={'chip ' + (byMom ? 'sel' : '')} aria-pressed={byMom} onClick={() => setByMom(true)}>La cubre mi madre</button>
        <button type="button" className={'chip ' + (!byMom ? 'sel' : '')} aria-pressed={!byMom} onClick={() => setByMom(false)}>La pago yo</button>
      </div></div>}
    {short && <p className="small neg" style={{ margin: '10px 2px 0' }}>En {accName(main)} solo hay {money(balances()[main] || 0)}. Revisa el monto antes de guardar.</p>}
    <div className="sheet-foot"><button className="btn" onClick={fix}>Corregir</button><button className="btn btn-primary" onClick={saveIt}><Check />Guardar</button></div>
  </>;
}

/* ---------- pasar dinero de una cuenta de paso a una inversión (y devolverlo) ---------- */
export function SendToInvest({ accId }) {
  useData();
  const a = acc(accId); const bal = Math.max(0, balances()[accId] || 0);
  const [mode, setMode] = useState('in');
  const [invId, setInvId] = useState(S.investments[0]?.id || '');
  const [amt, setAmt] = useState(String(bal || ''));
  const x = S.investments.find(i => i.id === invId);
  const max = mode === 'in' ? bal : x ? invValue(x) : 0;
  const go2 = () => {
    const r = (mode === 'in' ? sendToInvestment : (i, ac, v) => withdrawFromInvestment(i, ac, v))(...(mode === 'in' ? [accId, invId, num(amt)] : [invId, accId, num(amt)]));
    if (r.error) return toast(r.error);
    closeSheet(); toast(mode === 'in' ? `${money(num(amt))} pasaron a ${x.name}` : `${money(num(amt))} volvieron a ${a.name}`, mode === 'in');
  };
  return <>
    <SheetHead><Ico e="📈" />{mode === 'in' ? 'Pasar a inversión' : 'Traer de vuelta'}</SheetHead>
    <div className="seg" style={{ display: 'flex', marginBottom: 14 }}>
      {[['in', `De ${a.name} a la inversión`], ['out', 'De la inversión a la cuenta']].map(([k, l]) => <button key={k} style={{ flex: 1 }} className={mode === k ? 'active' : ''} onClick={() => { setMode(k); setAmt(''); }}>{mode === k && <span className="seg-bg" />}<span>{l}</span></button>)}
    </div>
    <p className="muted small" style={{ marginTop: -2, marginBottom: 14 }}>El dinero sigue siendo tuyo: sale de {a.name} y aparece en la inversión, así tu patrimonio no cambia. Haz primero la transferencia real en tu banco o app.</p>
    <label className="field"><span>Inversión</span><select value={invId} onChange={e => setInvId(e.target.value)}>{S.investments.map(i => <option key={i.id} value={i.id}>{i.name} · {money(invValue(i))}</option>)}</select></label>
    <label className="field"><span>Monto (máximo {money(max)})</span><input type="number" inputMode="decimal" value={amt} onChange={e => setAmt(e.target.value)} placeholder="0,00" /></label>
    <div className="chips"><button className="chip" onClick={() => setAmt(String(max))}>Todo · {money(max)}</button></div>
    <div className="sheet-foot"><button className="btn btn-primary" disabled={!(num(amt) > 0) || !x} onClick={go2}><Check />Confirmar</button></div>
  </>;
}

/* ---------- inversiones (módulo opcional) ---------- */
const CURRENCIES = ['USD', 'EUR', 'COP', 'PEN', 'MXN', 'BTC', 'ETH', 'USDT'];
export function InvestForm({ id }) {
  useData();
  const x0 = S.investments.find(x => x.id === id);
  const [f, setF] = useState(x0 ? { ...x0, units: String(x0.units), cost: String(x0.cost), price: String(x0.price), fx: String(x0.fx) } : { name: '', type: 'acciones', currency: 'USD', units: '', cost: '', price: '', fx: '1', date: todayISO() });
  const up = k => e => setF(v => ({ ...v, [k]: e.target.value, ...(k === 'currency' && e.target.value === 'USD' ? { fx: '1' } : {}) }));
  const value = invValue({ units: numx(f.units), price: numx(f.price), fx: numx(f.fx) || 1 });
  const gain = r2(value - num(f.cost));
  const saveIt = () => {
    if (!f.name.trim()) return toast('Ingresa un nombre');
    const x = x0 || { id: uid() }; if (!x0) S.investments.push(x);
    Object.assign(x, { name: f.name.trim(), type: f.type, currency: f.currency.toUpperCase(), units: numx(f.units), cost: num(f.cost), price: numx(f.price), fx: numx(f.fx) || 1, date: f.date, updated: todayISO() });
    save(); closeSheet(); toast('Inversión guardada');
  };
  const del = () => { S.investments = S.investments.filter(x => x.id !== id); save(); closeSheet(); toast('Inversión eliminada'); };
  return <>
    <SheetHead>{x0 ? x0.name : 'Nueva inversión'}</SheetHead>
    <label className="field"><span>Nombre o ticker</span><input value={f.name} onChange={up('name')} placeholder="Ej: VOO, Bitcoin, Póliza Banco Pichincha" /></label>
    <div className="field-row">
      <label className="field"><span>Tipo de activo</span><select value={f.type} onChange={up('type')}>{Object.entries(INV_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="field"><span>Moneda de cotización</span><input list="inv-cur" value={f.currency} onChange={up('currency')} /><datalist id="inv-cur">{CURRENCIES.map(c => <option key={c} value={c} />)}</datalist></label>
    </div>
    <div className="field-row">
      <label className="field"><span>Unidades</span><input type="number" inputMode="decimal" value={f.units} onChange={up('units')} placeholder="0" /></label>
      <label className="field"><span>Costo total invertido (USD)</span><input type="number" inputMode="decimal" value={f.cost} onChange={up('cost')} placeholder="0,00" /></label>
    </div>
    <div className="field-row">
      <label className="field"><span>Precio actual por unidad ({f.currency || 'USD'})</span><input type="number" inputMode="decimal" value={f.price} onChange={up('price')} placeholder="0,00" /></label>
      <label className="field"><span>Tipo de cambio a USD</span><input type="number" inputMode="decimal" value={f.fx} onChange={up('fx')} disabled={f.currency === 'USD'} /></label>
    </div>
    <div className="card inv-sum">
      <div><span className="muted small">Valor de mercado</span><b className="num">{money(value)}</b></div>
      <div><span className="muted small">Rendimiento</span><b className={'num ' + (gain >= 0 ? 'pos' : 'neg')}>{gain >= 0 ? '+' : ''}{money(gain)}{num(f.cost) > 0 ? ` (${(gain / num(f.cost) * 100).toFixed(1)}%)` : ''}</b></div>
    </div>
    <p className="faint small">El precio y el tipo de cambio se actualizan a mano: NURVIA no se conecta a tu bróker ni a exchanges.</p>
    <div className="sheet-foot">
      {x0 && <button className="btn btn-danger" onClick={() => confirm('¿Eliminar esta inversión?') && del()}><Trash2 />Eliminar</button>}
      <button className="btn btn-primary" onClick={saveIt}><Check />Guardar</button>
    </div>
  </>;
}
