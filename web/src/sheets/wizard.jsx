/* Asistente paso a paso: pregunta por pregunta (cuánto, de dónde, a qué cuenta). */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import {
  S, uid, num, r2, money, todayISO, acc, accName, project, client, balances, memberPaid, projectStats, addIncome, activeRules,
  SRC_TYPES, GROUPS, MIN_META, save, parseTagList, enrichExpense,
} from '@/core/core.js';
import { openSheet, closeSheet, toast } from '@/lib/app-state.js';
import { Ico } from '@/lib/icons.jsx';
import { SheetHead } from '@/components/kit.jsx';

const KINDS = { income: 'Ingreso', expense: 'Gasto', transfer: 'Transferir dinero' };

export function startWizard(kind, preset = {}) {
  const d = { kind, date: todayISO(), note: '', to: 'principal', from: 'principal', rules: activeRules().map(r => r.id), newSourceType: 'variable', newCatGroup: 'necesario', ...preset };
  if (kind === 'transfer') { d.from = preset.from || 'principal'; d.to = preset.to || null; }
  openSheet(() => <Wizard kind={kind} init={d} />);
}

function AccChips({ d, field, exclude, pick }) {
  const b = balances();
  const order = { main: 0, cash: 1, external: 2, project: 3, meta: 4 };
  const list = S.accounts.filter(a => a.id !== exclude).sort((x, y) => (order[x.kind] ?? 9) - (order[y.kind] ?? 9));
  const s = acc(d[field]);
  const hint = (s?.kind === 'cash' || s?.kind === 'main') && field === 'to'
    ? `Quedará pendiente de asignar: la app te indicará cuánto transferir a cada meta y lo confirmas cuando lo hagas en tu banco.${s.kind === 'cash' ? ' Al ser efectivo, primero debes depositarlo.' : ''}`
    : s?.kind === 'external' ? 'Este dinero no ingresa a tus cuentas: se registra como cobrado, pero no suma a tu total.'
      : s?.kind === 'project' && field === 'to' ? 'Queda separado en la cuenta del proyecto.' : '';
  return <>
    <div className="chips">{list.map(a => <button key={a.id} className={'chip ' + (d[field] === a.id ? 'sel' : '')} onClick={() => pick(field, a.id)}><Ico e={a.icon} />{a.name} <small className="num">{money(b[a.id])}</small></button>)}</div>
    {hint && <p className="muted small" style={{ margin: '12px 2px 0' }}>{hint}</p>}
  </>;
}
const Details = ({ d, bind }) => (
  <div className="field-row mt">
    <label className="field"><span>Fecha</span><input type="date" value={d.date} onChange={e => bind('date', e.target.value)} /></label>
    <label className="field"><span>Nota, opcional</span><input value={d.note || ''} onChange={e => bind('note', e.target.value)} placeholder="Ej: semana 2" /></label>
    {d.kind === 'expense' && <label className="field" style={{ gridColumn: '1 / -1' }}><span>Etiquetas, opcional</span><input value={d.tagsText || ''} onChange={e => bind('tagsText', e.target.value)} placeholder="Ej: viaje trabajo" /></label>}
  </div>
);

function amountStep(q) {
  return {
    key: 'amount', q,
    body: (d, { bind, pick }) => <>
      <div className="amount-input"><span>$</span><input data-autofocus type="text" inputMode="decimal" placeholder="0" autoComplete="off" value={d.amount || ''} onChange={e => bind('amount', e.target.value)} aria-label="Monto" /></div>
      {<div className="presets">{(d.kind === 'income' ? [5, 10, 15, 20, 50] : [1, 2, 5, 10, 20]).map(v => <button key={v} className={'chip ' + (num(d.amount) === v ? 'sel' : '')} onClick={() => pick('amount', String(v), true)}>${v}</button>)}</div>}
    </>,
    ok: d => num(d.amount) > 0,
  };
}

const WIZ = {
  income: [
    amountStep('¿Cuánto dinero recibiste?'),
    {
      key: 'source', q: '¿De dónde viene?', when: d => !d.lockProject,
      body: (d, { bind, pick }) => <>
        {S.projects.some(p => !p.archived) && <><div className="group-label">Clientes</div><div className="chips"><button className={'chip ' + (d.sourceId === '__project' ? 'sel' : '')} onClick={() => pick('sourceId', '__project', true)}><Ico e="📁" />Pago de un cliente o proyecto</button></div></>}
        {Object.entries(SRC_TYPES).map(([k, v]) => {
          const list = S.sources.filter(s => s.type === k); if (!list.length) return null;
          return <div key={k}><div className="group-label">{k === 'fijo' ? 'Fijos' : k === 'variable' ? 'Variables' : v.name}</div><div className="chips">{list.map(s => <button key={s.id} className={'chip ' + (d.sourceId === s.id ? 'sel' : '')} onClick={() => pick('sourceId', s.id, true)}>{s.name}</button>)}</div></div>;
        })}
        <div className="group-label">Otra fuente</div>
        <div className="row"><input placeholder="Nombre de la nueva fuente" value={d.newSource || ''} onChange={e => bind('newSource', e.target.value, { sourceId: e.target.value ? null : d.sourceId })} /><select style={{ width: 130 }} value={d.newSourceType} onChange={e => bind('newSourceType', e.target.value)}>{Object.entries(SRC_TYPES).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select></div>
      </>,
      ok: d => !!d.sourceId || !!(d.newSource || '').trim(),
      leave: d => {
        if (!d.sourceId && d.newSource?.trim()) { const s = { id: uid(), name: d.newSource.trim(), type: d.newSourceType || 'variable', amount: 0 }; S.sources.push(s); d.sourceId = s.id; d.newSource = ''; }
        if (d.sourceId !== '__project') { d.projectId = null; d.clientId = null; if (!d._toTouched) d.to = 'principal'; }
      },
    },
    {
      key: 'project', q: '¿De qué proyecto?', when: d => d.sourceId === '__project' && !d.lockProject,
      body: (d, { pick }) => <div className="chips">{S.projects.filter(p => !p.archived).map(p => <button key={p.id} className={'chip ' + (d.projectId === p.id ? 'sel' : '')} onClick={() => pick('projectId', p.id, true)}>{p.name} <small>falta {money(projectStats(p).pending)}</small></button>)}</div>,
      ok: d => !!d.projectId,
      leave: d => { const p = project(d.projectId); if (p && !d._toTouched) d.to = p.accountId; },
    },
    {
      key: 'client', q: '¿Quién pagó?', when: d => d.sourceId === '__project' && d.projectId && !d.lockProject,
      body: (d, { bind, pick }) => {
        const p = project(d.projectId);
        const ms = p.members.map(m => ({ m, c: client(m.clientId), owe: r2(Math.max(0, m.price - memberPaid(p.id, m.clientId))) })).filter(x => x.c).sort((a, b) => b.owe - a.owe);
        return <>
          {ms.length ? <div className="chips">{ms.map(x => <button key={x.c.id} className={'chip ' + (d.clientId === x.c.id ? 'sel' : '')} onClick={() => pick('clientId', x.c.id, true)}>{x.c.name} <small>{x.owe ? 'debe ' + money(x.owe) : 'al día'}</small></button>)}</div> : <p className="muted">Este proyecto aún no tiene clientes.</p>}
          <div className="group-label">Cliente nuevo</div>
          <input placeholder="Nombre del cliente" value={d.newClient || ''} onChange={e => bind('newClient', e.target.value, { clientId: e.target.value ? null : d.clientId })} />
        </>;
      },
      ok: d => !!d.clientId || !!(d.newClient || '').trim(),
      leave: d => {
        const p = project(d.projectId);
        if (!d.clientId && d.newClient?.trim()) { const c = { id: uid(), name: d.newClient.trim(), phone: '', note: '' }; S.clients.push(c); d.clientId = c.id; d.newClient = ''; }
        if (p && d.clientId && !p.members.some(m => m.clientId === d.clientId)) p.members.push({ clientId: d.clientId, price: p.price });
      },
    },
    { key: 'to', q: '¿A qué cuenta entra?', body: (d, h) => <><AccChips d={d} field="to" pick={h.pick} /><Details d={d} bind={h.bind} /></>, ok: d => !!acc(d.to) },
  ],
  expense: [
    amountStep('¿Cuánto gastaste?'),
    {
      key: 'cat', q: '¿En qué?', when: d => !d.fixedId,
      body: (d, { bind, pick }) => <>
        {Object.entries(GROUPS).map(([g, v]) => <div key={g}><div className="group-label row" style={{ gap: 6 }}><i className="dot" style={{ background: v.color }} />{v.name}</div><div className="chips">{S.categories.filter(c => c.group === g).map(c => <button key={c.id} className={'chip ' + (d.categoryId === c.id ? 'sel' : '')} onClick={() => pick('categoryId', c.id, true)}><Ico e={c.icon} />{c.name}</button>)}</div></div>)}
        <div className="group-label">Otra categoría</div>
        <div className="row"><input placeholder="Nueva categoría" value={d.newCat || ''} onChange={e => bind('newCat', e.target.value, { categoryId: e.target.value ? null : d.categoryId })} /><select style={{ width: 150 }} value={d.newCatGroup} onChange={e => bind('newCatGroup', e.target.value)}>{Object.entries(GROUPS).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select></div>
      </>,
      ok: d => !!d.categoryId || !!(d.newCat || '').trim(),
      leave: d => { if (!d.categoryId && d.newCat?.trim()) { const c = { id: uid(), name: d.newCat.trim(), group: d.newCatGroup || 'necesario', icon: '🏷️' }; S.categories.push(c); d.categoryId = c.id; d.newCat = ''; } },
    },
    { key: 'from', q: '¿De qué cuenta salió?', body: (d, h) => <><AccChips d={d} field="from" pick={h.pick} /><Details d={d} bind={h.bind} /></>, ok: d => !!acc(d.from) },
  ],
  transfer: [
    amountStep('¿Cuánto vas a transferir?'),
    { key: 'from', q: '¿Desde qué cuenta?', auto: true, body: (d, h) => <AccChips d={d} field="from" pick={h.pick} />, ok: d => !!acc(d.from) },
    {
      key: 'to', q: '¿A qué cuenta?',
      body: (d, h) => {
        const low = (acc(d.to)?.kind === 'meta' || acc(d.from)?.kind === 'meta') && num(d.amount) < MIN_META;
        return <><AccChips d={d} field="to" exclude={d.from} pick={h.pick} /><Details d={d} bind={h.bind} />{low && <p className="small neg" style={{ marginTop: 8 }}>Tu banco pide mínimo {money(MIN_META)} para mover a o desde una meta.</p>}</>;
      },
      ok: d => !!acc(d.to) && d.to !== d.from && !((acc(d.to)?.kind === 'meta' || acc(d.from)?.kind === 'meta') && num(d.amount) < MIN_META),
    },
  ],
};

function Wizard({ kind, init }) {
  const [d, setD] = useState(init);
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const dRef = useRef(d); dRef.current = d;
  const steps = WIZ[kind].filter(s => !s.when || s.when(d));
  const s = steps[Math.min(i, steps.length - 1)];
  const last = i >= steps.length - 1;
  const bodyRef = useRef(null);

  useEffect(() => {
    // en el teléfono espera a que termine de abrirse la hoja y abre el teclado en el monto
    const desk = matchMedia('(min-width: 900px)').matches;
    const t = setTimeout(() => bodyRef.current?.querySelector('[data-autofocus]')?.focus({ preventScroll: true }), desk ? 80 : 380);
    return () => clearTimeout(t);
  }, [i]);

  const finish = dd => {
    const amount = num(dd.amount);
    if (kind === 'income') {
      addIncome({ amount, sourceId: dd.sourceId === '__project' ? null : dd.sourceId, projectId: dd.projectId, clientId: dd.clientId, to: dd.to, date: dd.date, note: dd.note, rules: dd.rules });
      const k = acc(dd.to)?.kind;
      save(); closeSheet();
      toast(k === 'cash' ? `+${money(amount)} en efectivo, sin asignar` : k === 'external' ? `${money(amount)} registrado en ${accName(dd.to)}` : `+${money(amount)} registrado`, true);
    } else if (kind === 'expense') {
      const tags = parseTagList(dd.tagsText);
      const t = { id: uid(), type: 'expense', amount, categoryId: dd.categoryId, from: dd.from, date: dd.date, note: dd.note, fixedId: dd.fixedId || null, ...(tags.length ? { tags } : {}) };
      enrichExpense(t); // las reglas automáticas completan etiquetas y comercio; la categoría que elegiste no se toca
      S.tx.push(t);
      save(); closeSheet(); toast(`Gasto de ${money(amount)} registrado`);
    } else {
      S.tx.push({ id: uid(), type: 'transfer', amount, from: dd.from, to: dd.to, date: dd.date, note: dd.note });
      save(); closeSheet(); toast(`${money(amount)} transferidos a ${accName(dd.to)}`);
    }
  };
  const next = (dd = dRef.current) => {
    const st = WIZ[kind].filter(x => !x.when || x.when(dd));
    const cur = st[Math.min(i, st.length - 1)];
    if (!cur.ok(dd)) return;
    const copy = { ...dd }; cur.leave?.(copy);
    const after = WIZ[kind].filter(x => !x.when || x.when(copy));
    setD(copy);
    if (i >= after.length - 1) return finish(copy);
    setDir(1); setI(i + 1);
  };
  const back = () => { setDir(-1); setI(Math.max(0, i - 1)); };
  const bind = (k, v, extra) => setD(p => ({ ...p, [k]: v, ...(extra || {}) }));
  const pick = (k, v, advance) => {
    const nd = { ...dRef.current, [k]: v, ...(k === 'to' ? { _toTouched: true } : {}), ...(k === 'sourceId' ? { newSource: '' } : {}), ...(k === 'categoryId' ? { newCat: '' } : {}), ...(k === 'clientId' ? { newClient: '' } : {}) };
    setD(nd); dRef.current = nd;
    if (advance || s.auto) setTimeout(() => next(nd), 140);
  };

  return (
    <div onKeyDown={e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); next(); } }}>
      <SheetHead><span className="wz-kind">{KINDS[kind]}{i > 0 && num(d.amount) ? ` · ${money(num(d.amount))}` : ''}</span></SheetHead>
      <div className="wz-progress">{steps.map((_, j) => <span key={j}><motion.i initial={false} animate={{ scaleX: j <= i ? 1 : 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.45 }} /></span>)}</div>
      <div ref={bodyRef} style={{ position: 'relative', overflow: 'hidden' }}>
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={s.key}
            custom={dir}
            variants={{ in: c => ({ opacity: 0, x: 28 * c, filter: 'blur(4px)' }), on: { opacity: 1, x: 0, filter: 'blur(0px)' }, out: c => ({ opacity: 0, x: -28 * c, filter: 'blur(4px)' }) }}
            initial="in" animate="on" exit="out"
            transition={{ type: 'spring', bounce: 0, duration: 0.38 }}
          >
            <div className="wz-q">{s.q}</div>
            <div>{s.body(d, { bind, pick })}</div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="sheet-foot">
        {i > 0 && <button className="btn" onClick={back}>Atrás</button>}
        <button className="btn btn-primary" onClick={() => next()} disabled={!s.ok(d)}>{last ? <><Check />Guardar</> : <>Siguiente<ArrowRight /></>}</button>
      </div>
    </div>
  );
}
