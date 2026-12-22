/* Asistente paso a paso: pregunta por pregunta (cuánto, de dónde, a qué cuenta). */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import {
  S, uid, num, r2, money, todayISO, acc, accName, project, client, balances, memberPaid, projectStats, addIncome, activeRules,
  SRC_TYPES, GROUPS, MIN_META, save, parseTagList, enrichExpense, norm, clientPending, momAccount, momOwed, addWithdrawal, addFromMom,
} from '@/core/core.js';
import { openSheet, closeSheet, toast } from '@/lib/app-state.js';
import { Ico } from '@/lib/icons.jsx';
import { SheetHead, Seg } from '@/components/kit.jsx';
import { NamePicker } from '@/components/NamePicker.jsx';

const KINDS = { income: 'Ingreso', expense: 'Gasto', transfer: 'Transferir dinero', retiro: 'Retiro del banco', mom: 'Dinero de mi madre' };

export function startWizard(kind, preset = {}) {
  const d = { kind, date: todayISO(), note: '', to: 'principal', from: 'principal', rules: activeRules().map(r => r.id), newSourceType: 'variable', newCatGroup: 'necesario', ...preset };
  if (kind === 'transfer') { d.from = preset.from || 'principal'; d.to = preset.to || null; }
  if (kind === 'retiro' || kind === 'mom') { const main = S.accounts.find(a => a.kind === 'main')?.id || 'principal'; d.from = preset.from || main; d.to = preset.to || main; }
  openSheet(() => <Wizard kind={kind} init={d} />);
}

function AccChips({ d, field, exclude, pick, only, noHint }) {
  const b = balances();
  const order = { main: 0, cash: 1, external: 2, project: 3, meta: 4 };
  const list = S.accounts.filter(a => a.id !== exclude && (!only || only.includes(a.kind))).sort((x, y) => (order[x.kind] ?? 9) - (order[y.kind] ?? 9));
  const s = acc(d[field]);
  const hint = (s?.kind === 'cash' || s?.kind === 'main') && field === 'to'
    ? `Quedará pendiente de asignar: la app te indicará cuánto transferir a cada meta y lo confirmas cuando lo hagas en tu banco.${s.kind === 'cash' ? ' Al ser efectivo, primero debes depositarlo.' : ''}`
    : s?.kind === 'external' ? 'Este dinero no ingresa a tus cuentas: se registra como cobrado, pero no suma a tu total.'
      : s?.kind === 'project' && field === 'to' ? 'Queda separado en la cuenta del proyecto.' : '';
  return <>
    <div className="chips">{list.map(a => <button key={a.id} className={'chip ' + (d[field] === a.id ? 'sel' : '')} onClick={() => pick(field, a.id)}><Ico e={a.icon} />{a.name} {a.kind !== 'external' && <small className="num">{money(b[a.id])}</small>}</button>)}</div>
    {hint && !noHint && <p className="muted small" style={{ margin: '12px 2px 0' }}>{hint}</p>}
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
      {<div className="presets">{({ income: [5, 10, 15, 20, 50], mom: [5, 10, 20, 50, 70], retiro: [10, 20, 40, 50, 100] }[d.kind] || [1, 2, 5, 10, 20]).map(v => <button key={v} className={'chip ' + (num(d.amount) === v ? 'sel' : '')} onClick={() => pick('amount', String(v), true)}>${v}</button>)}</div>}
      {d.kind === 'retiro' && momOwed() > 0 && <div className="mom-hint">
        <span>Tienes <b className="num">{money(momOwed())}</b> de tu madre por entregar.</span>
        <button type="button" className="chip" onClick={() => bind('amount', String(momOwed()), { forMom: true })}>Retirar lo de ella</button>
      </div>}
    </>,
    ok: d => num(d.amount) > 0,
  };
}

const clientItems = list => [...list].sort((a, b) => a.name.localeCompare(b.name)).map(c => { const owe = clientPending(c.id).pending; return { id: c.id, name: c.name, sub: owe ? 'debe ' + money(owe) : '' }; });
/** proyectos en los que ese cliente todavía debe */
const owedProjects = cid => S.projects.filter(p => !p.archived).map(p => ({ p, m: p.members.find(x => x.clientId === cid) })).filter(x => x.m).map(x => ({ p: x.p, owe: r2(Math.max(0, x.m.price - memberPaid(x.p.id, cid))) })).filter(x => x.owe > 0);

function RetiroDetail({ d, bind }) {
  const fee = r2(num(d.fee) + num(d.iva));
  const herFee = !!d.forMom && d.feeByMom !== false;
  const total = r2(num(d.amount) + fee);
  const have = balances()[d.from] || 0;
  // cuadrar con lo que ella te transfirió
  const owed = momOwed();
  const given = r2(num(d.amount) + (herFee ? fee : 0));
  const diff = r2(given - owed);
  const square = r2(owed - (herFee ? fee : 0));
  return <>
    <div className="field-row">
      <label className="field"><span>Comisión del cajero, opcional</span><input type="text" inputMode="decimal" placeholder="0,00" value={d.fee || ''} onChange={e => bind('fee', e.target.value)} /></label>
      <label className="field"><span>IVA de la comisión, opcional</span><input type="text" inputMode="decimal" placeholder="0,00" value={d.iva || ''} onChange={e => bind('iva', e.target.value)} /></label>
    </div>
    {d.forMom && fee > 0 && <div className="field"><span>¿Quién paga la comisión de {money(fee)}?</span>
      <div className="chips">
        <button type="button" className={'chip ' + (herFee ? 'sel' : '')} aria-pressed={herFee} onClick={() => bind('feeByMom', true)}>La cubre mi madre</button>
        <button type="button" className={'chip ' + (!herFee ? 'sel' : '')} aria-pressed={!herFee} onClick={() => bind('feeByMom', false)}>La pago yo</button>
      </div></div>}
    <p className="muted small" style={{ margin: '0 2px' }}>
      Sale de {accName(d.from)}: <b className="num">{money(total)}</b>.{' '}
      {d.forMom ? (fee > 0 && !herFee ? `${money(num(d.amount))} son de tu madre y no cuentan como gasto tuyo; la comisión sí se anota como gasto tuyo.` : 'Es dinero de tu madre: no cuenta como gasto tuyo.')
        : `${money(num(d.amount))} pasan a tu efectivo${fee > 0 ? ' y la comisión se anota como gasto' : ''}.`}
    </p>
    {d.forMom && <div className="mom-hint">
      <span>{owed > 0
        ? <>Tienes <b className="num">{money(owed)}</b> de tu madre por entregar. {diff > 0 ? `Le darás ${money(diff)} más de lo que te envió.` : diff < 0 ? `Te quedarán ${money(-diff)} por entregarle.` : 'Con esto quedan a mano.'}</>
        : 'Ahora mismo no tienes dinero de ella guardado.'}</span>
      {owed > 0 && diff !== 0 && square > 0 && <button type="button" className="chip" onClick={() => bind('amount', String(square))}>Cuadrar: retiré {money(square)}</button>}
    </div>}
    {total > have + 0.004 && <p className="small neg" style={{ margin: '8px 2px 0' }}>En {accName(d.from)} solo hay {money(have)}. Revisa el monto antes de guardar.</p>}
    <Details d={d} bind={bind} />
  </>;
}

const WIZ = {
  retiro: [
    amountStep('¿Cuánto retiraste?'),
    {
      key: 'who', q: '¿Para quién es el efectivo?', when: () => !!momAccount(),
      body: (d, { pick }) => <div className="choices">
        {[[false, '💵', 'Para mí', 'Queda en tu efectivo para que lo uses'], [true, '👩', 'Para mi madre', momOwed() > 0 ? `Tienes ${money(momOwed())} de ella por entregar` : 'No cuenta como gasto tuyo']].map(([v, e, t, sub]) => (
          <button type="button" key={t} className={'choice ' + (d.forMom === v ? 'sel' : '')} aria-pressed={d.forMom === v} onClick={() => pick('forMom', v, true)}>
            <span className="qi"><Ico e={e} /></span><span><b>{t}</b><small>{sub}</small></span>
          </button>
        ))}
      </div>,
      ok: d => d.forMom !== undefined,
    },
    { key: 'fee', q: '¿Te cobraron comisión?', body: (d, h) => <RetiroDetail d={d} bind={h.bind} />, ok: d => !!acc(d.from) },
  ],
  mom: [
    amountStep('¿Cuánto te transfirió tu madre?'),
    {
      key: 'to', q: '¿A qué cuenta llegó?',
      body: (d, h) => <><AccChips d={d} field="to" only={['main', 'cash']} noHint pick={h.pick} /><p className="muted small" style={{ margin: '12px 2px 0' }}>No cuenta como ingreso tuyo: es dinero de tu madre.</p><Details d={d} bind={h.bind} /></>,
      ok: d => !!acc(d.to),
    },
  ],
  income: [
    amountStep('¿Cuánto dinero recibiste?'),
    {
      key: 'source', q: '¿De dónde viene?', when: d => !d.lockProject,
      body: (d, { bind, pick, set }) => {
        // una sola pregunta a la vez: o es un cliente, o es otra fuente
        const mode = d.srcMode || (d.sourceId ? (String(d.sourceId).startsWith('__') ? 'client' : 'other') : S.clients.length ? 'client' : 'other');
        const picked = d.sourceId === '__client' || d.quickProject;
        const owed = picked && d.clientId ? owedProjects(d.clientId) : [];
        return <>
          {momAccount() && <button type="button" className="choice choice-sm" onClick={() => startWizard('mom', { amount: d.amount, date: d.date, note: d.note, _step: 1 })}>
            <span className="tx-ico momin"><Ico e="👩" /></span><span className="grow"><b>Me transfirió mi madre</b><small>No es un ingreso tuyo</small></span><ArrowRight size={16} className="faint" />
          </button>}
          <Seg id="income-src" value={mode} options={[['client', 'Cliente o proyecto'], ['other', 'Otra fuente']]}
            onChange={v => { if (v !== mode) set({ srcMode: v, sourceId: null, clientId: null, newClient: '', newSource: '', projectId: null, quickProject: false, loose: false }); }} />
          {mode === 'client' ? <>
            <NamePicker
              items={clientItems(S.clients)}
              value={picked ? (client(d.clientId)?.name || d.newClient || '') : ''}
              onPick={x => {
                const list = owedProjects(x.id), one = list.length === 1;
                // si solo debe un proyecto, queda elegido: así el pago le descuenta la deuda
                set({ clientId: x.id, newClient: '', newSource: '', loose: false, sourceId: one ? '__project' : '__client', projectId: one ? list[0].p.id : null, quickProject: one }, !list.length);
              }}
              onCreate={name => set({ sourceId: '__client', clientId: null, newClient: name, newSource: '', projectId: null, quickProject: false, loose: false }, true)}
            />
            {owed.length > 0 && <>
              <div className="group-label">¿Es el pago de un proyecto?</div>
              <div className="chips">
                {owed.map(({ p, owe }) => <button key={p.id} className={'chip ' + (d.quickProject && d.projectId === p.id ? 'sel' : '')} aria-pressed={!!d.quickProject && d.projectId === p.id} onClick={() => set({ sourceId: '__project', projectId: p.id, quickProject: true, loose: false }, true)}><Ico e="📁" />{p.name} <small>debe {money(owe)}</small></button>)}
                <button className={'chip ' + (d.loose ? 'sel' : '')} aria-pressed={!!d.loose} onClick={() => set({ sourceId: '__client', projectId: null, quickProject: false, loose: true }, true)}>Pago suelto, sin proyecto</button>
              </div>
            </>}
            {!picked && S.projects.some(p => !p.archived) && <button type="button" className="link mt" onClick={() => pick('sourceId', '__project', true)}>Elegir primero el proyecto</button>}
          </> : <>
            {Object.entries(SRC_TYPES).map(([k, v]) => {
              const list = S.sources.filter(s => s.type === k); if (!list.length) return null;
              return <div key={k}><div className="group-label">{k === 'fijo' ? 'Fijos' : k === 'variable' ? 'Variables' : v.name}</div><div className="chips">{list.map(s => <button key={s.id} className={'chip ' + (d.sourceId === s.id ? 'sel' : '')} onClick={() => pick('sourceId', s.id, true)}>{s.name}</button>)}</div></div>;
            })}
            <div className="group-label">Nueva fuente</div>
            <div className="row"><input placeholder="Nombre de la nueva fuente" value={d.newSource || ''} onChange={e => bind('newSource', e.target.value, { sourceId: e.target.value ? null : d.sourceId, quickProject: false })} /><select style={{ width: 130 }} value={d.newSourceType} onChange={e => bind('newSourceType', e.target.value)}>{Object.entries(SRC_TYPES).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select></div>
          </>}
        </>;
      },
      // con proyectos pendientes hay que decir cuál es, o que es un pago suelto
      ok: d => d.sourceId === '__client' ? !!d.newClient || (!!d.clientId && (!!d.loose || !owedProjects(d.clientId).length)) : !!d.sourceId || !!(d.newSource || '').trim(),
      leave: d => {
        if (!d.sourceId && d.newSource?.trim()) {
          let s = S.sources.find(x => norm(x.name) === norm(d.newSource.trim()));
          if (!s) { s = { id: uid(), name: d.newSource.trim(), type: d.newSourceType || 'variable', amount: 0 }; S.sources.push(s); }
          d.sourceId = s.id; d.newSource = '';
        }
        if (d.sourceId === '__client') {
          if (!d.clientId) { const c = { id: uid(), name: d.newClient, phone: '', note: '' }; S.clients.push(c); d.clientId = c.id; d.newClient = ''; }
          d.projectId = null;
        } else if (d.sourceId !== '__project') { d.projectId = null; d.clientId = null; }
        if (d.sourceId !== '__project' && !d._toTouched) d.to = 'principal';
        if (d.quickProject) { const p = project(d.projectId); if (p && !d._toTouched) d.to = p.accountId; }
      },
    },
    {
      key: 'project', q: '¿De qué proyecto?', when: d => d.sourceId === '__project' && !d.lockProject && !d.quickProject,
      body: (d, { pick }) => <div className="chips">{S.projects.filter(p => !p.archived).map(p => <button key={p.id} className={'chip ' + (d.projectId === p.id ? 'sel' : '')} onClick={() => pick('projectId', p.id, true)}>{p.name} <small>falta {money(projectStats(p).pending)}</small></button>)}</div>,
      ok: d => !!d.projectId,
      leave: d => { const p = project(d.projectId); if (p && !d._toTouched) d.to = p.accountId; },
    },
    {
      key: 'client', q: '¿Quién pagó?', when: d => d.sourceId === '__project' && d.projectId && !d.lockProject && !d.quickProject,
      body: (d, { pick, set }) => {
        const p = project(d.projectId);
        const ms = p.members.map(m => ({ m, c: client(m.clientId), owe: r2(Math.max(0, m.price - memberPaid(p.id, m.clientId))) })).filter(x => x.c).sort((a, b) => b.owe - a.owe);
        return <>
          {ms.length ? <div className="chips">{ms.map(x => <button key={x.c.id} className={'chip ' + (d.clientId === x.c.id ? 'sel' : '')} onClick={() => pick('clientId', x.c.id, true)}>{x.c.name} <small>{x.owe ? 'debe ' + money(x.owe) : 'al día'}</small></button>)}</div> : <p className="muted">Este proyecto aún no tiene clientes.</p>}
          <div className="group-label">Otra persona</div>
          <NamePicker
            items={clientItems(S.clients.filter(c => !p.members.some(m => m.clientId === c.id)))}
            value={d.newClient || (d.clientId && !p.members.some(m => m.clientId === d.clientId) ? client(d.clientId)?.name : '')}
            onPick={x => set({ clientId: x.id, newClient: '' }, true)}
            onCreate={name => { const same = S.clients.find(c => norm(c.name) === norm(name)); set(same ? { clientId: same.id, newClient: '' } : { clientId: null, newClient: name }, true); }}
          />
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
      leave: d => {
        if (d.categoryId || !d.newCat?.trim()) return;
        let c = S.categories.find(x => norm(x.name) === norm(d.newCat.trim()));
        if (!c) { c = { id: uid(), name: d.newCat.trim(), group: d.newCatGroup || 'necesario', icon: '🏷️' }; S.categories.push(c); }
        d.categoryId = c.id; d.newCat = '';
      },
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
  const [i, setI] = useState(init._step || 0);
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
    if (kind === 'retiro' || kind === 'mom') {
      const fee = r2(num(dd.fee) + num(dd.iva));
      const res = kind === 'mom'
        ? addFromMom({ amount, to: dd.to, date: dd.date, note: dd.note })
        : addWithdrawal({ amount, forMom: !!dd.forMom, fee, feeByMom: dd.feeByMom !== false, date: dd.date, note: dd.note, from: dd.from });
      if (res.error) return toast(res.error);
      save(); closeSheet();
      toast(kind === 'mom' ? `${money(amount)} de tu madre registrados. No cuentan como ingreso tuyo`
        : `Retiro de ${money(amount)} ${dd.forMom ? 'para tu madre' : 'para ti'} registrado`);
    } else if (kind === 'income') {
      addIncome({ amount, sourceId: dd.sourceId === '__project' || dd.sourceId === '__client' ? null : dd.sourceId, projectId: dd.projectId, clientId: dd.clientId, to: dd.to, date: dd.date, note: dd.note, rules: dd.rules });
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
  /** cambia varios campos a la vez y, si conviene, pasa a la siguiente pregunta */
  const set = (patch, advance) => {
    const nd = { ...dRef.current, ...patch };
    setD(nd); dRef.current = nd;
    if (advance) setTimeout(() => next(nd), 140);
  };
  const pick = (k, v, advance) => {
    const nd = { ...dRef.current, [k]: v, ...(k === 'to' ? { _toTouched: true } : {}), ...(k === 'sourceId' ? { newSource: '', newClient: '', quickProject: false } : {}), ...(k === 'categoryId' ? { newCat: '' } : {}), ...(k === 'clientId' ? { newClient: '' } : {}) };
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
            <div>{s.body(d, { bind, pick, set })}</div>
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
