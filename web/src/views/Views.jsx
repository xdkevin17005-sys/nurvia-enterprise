import { Plus, ArrowLeftRight, ArrowLeft, MessageCircle, Ellipsis, CircleCheck, Hourglass } from 'lucide-react';
import { useState } from 'react';
import {
  S, r2, money, balances, totalOwn, KIND_NAMES, GENERIC_REMINDER, projectStats, clientPending, debtStats, colorFor, initials, fmtDate, periodReport,
  ymOf, todayISO, monthLabel, periodRange, sortTx, fmtDay, accName, project, memberRows, waLink, norm, save, uid, num,
} from '@/core/core.js';
import { useData, useUI, ui, go, openSheet, toast } from '@/lib/app-state.js';
import { Ico } from '@/lib/icons.jsx';
import { TxRow, Empty, MonthNav, Seg, Bar, BlurFade, MoneyTicker } from '@/components/kit.jsx';
import SpotlightCard from '@/components/SpotlightCard.jsx';
import { startWizard } from '@/sheets/wizard.jsx';
import { AccountForm, ProjectForm, ClientForm, ClientDetail, DebtForm, DebtDetail, MemberEdit, ReminderCard } from '@/sheets/forms.jsx';

const spot = { '--spotlight-card-surface': 'rgba(255,255,255,.035)', '--spotlight-card-border': 'rgba(238,241,247,.08)', '--spotlight-card-shadow': 'none' };
const Avatar = ({ name, size }) => <div className="avatar" style={{ background: colorFor(name), ...(size ? { width: size, height: size, fontSize: size * 0.38, borderRadius: size / 3 } : {}) }}>{initials(name)}</div>;

/* ---------- Cuentas ---------- */
export function Cuentas() {
  useData();
  const b = balances();
  const card = (a, i) => {
    const pct = a.goal > 0 ? Math.min(100, b[a.id] / a.goal * 100) : 0;
    const rule = S.rules.find(r => r.accountId === a.id && r.on && r.pct > 0);
    return (
      <BlurFade key={a.id} delay={0.03 * i}>
        <SpotlightCard className="card tap" style={spot} spotlightColor={a.color} intensity={0.1} onClick={() => openSheet(() => <AccountForm id={a.id} />)}>
          <div className="acc-top">
            <div className="acc-ico" style={{ background: a.color + '1f', color: a.color }}><Ico e={a.icon} /></div>
            <div><div className="acc-name">{a.name}</div><div className="faint small">{KIND_NAMES[a.kind]}{rule ? ` · recibe ${rule.pct}%` : ''}</div></div>
          </div>
          <div className={'acc-bal ' + (b[a.id] < 0 ? 'neg' : '')}><MoneyTicker value={b[a.id]} id={'acc-' + a.id} /></div>
          {a.goal ? <><div className="row between small muted" style={{ margin: '10px 0 6px' }}><span>Meta {money(a.goal)}</span><span className="num">{Math.round(pct)}%</span></div><Bar pct={pct} color={a.color} /></> : null}
        </SpotlightCard>
      </BlurFade>
    );
  };
  const sec = (title, list) => list.length ? <><div className="section-label">{title}</div><div className="cards">{list.map(card)}</div></> : null;
  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Cuentas y metas</h1><p>Total <b className="num">{money(totalOwn(b))}</b></p></div>
        <div className="row"><button className="btn btn-sm" onClick={() => startWizard('transfer')}><ArrowLeftRight />Mover</button><button className="btn btn-sm btn-primary" onClick={() => openSheet(() => <AccountForm />)}><Plus />Meta</button></div>
      </div>
      {sec('Cuenta principal y efectivo', S.accounts.filter(a => a.kind === 'main' || a.kind === 'cash'))}
      {sec('Metas', S.accounts.filter(a => a.kind === 'meta'))}
      {sec('Cuentas de proyectos', S.accounts.filter(a => a.kind === 'project'))}
      {sec('Cuentas externas, no suman a tu total', S.accounts.filter(a => a.kind === 'external'))}
      <p className="faint small mt">Selecciona una cuenta para ajustar su saldo, modificar la meta o consultar sus movimientos.</p>
    </div>
  );
}

/* ---------- Clientes y proyectos ---------- */
export function Clientes() {
  useData();
  const { peopleTab: tab } = useUI();
  const pcard = (p, i) => {
    const st = projectStats(p); const pct = st.total ? st.paid / st.total * 100 : 0;
    return (
      <BlurFade key={p.id} delay={0.03 * i}>
        <SpotlightCard className="card tap" style={spot} spotlightColor={p.color || '#60a5fa'} intensity={0.1} onClick={() => go('proyecto', p.id)}>
          <div className="row between"><b style={{ fontSize: 16, fontWeight: 600 }}>{p.name}</b><span className="pill">{p.members.filter(m => m.done).length} de {p.members.length} hechos</span></div>
          <div className="muted small" style={{ margin: '2px 0 14px' }}>{money(p.price)} por cliente · entra a {accName(p.accountId)}</div>
          <div className="row between small" style={{ marginBottom: 8 }}><span>Cobrado <b className="num pos">{money(st.paid)}</b></span><span>Falta <b className={'num ' + (st.pending ? 'neg' : '')}>{money(st.pending)}</b></span></div>
          <Bar pct={pct} color={p.color} />
        </SpotlightCard>
      </BlurFade>
    );
  };
  let body;
  if (tab === 'proyectos') {
    const list = S.projects.filter(p => !p.archived), arch = S.projects.filter(p => p.archived);
    body = <>
      {list.length ? <div className="cards">{list.map(pcard)}</div> : <div className="card"><Empty e="📁">Crea un proyecto, por ejemplo <b>Curso atención al ciudadano</b>, y agrega a los clientes que lo tomaron.<div className="mt"><button className="btn btn-primary" onClick={() => openSheet(() => <ProjectForm />)}><Plus />Nuevo proyecto</button></div></Empty></div>}
      {arch.length > 0 && <><div className="section-label">Archivados</div><div className="cards">{arch.map(pcard)}</div></>}
    </>;
  } else {
    const list = [...S.clients].sort((a, b) => a.name.localeCompare(b.name));
    body = list.length ? (
      <div className="card"><div className="tx-list">{list.map(c => {
        const pend = clientPending(c.id).pending; const nproj = S.projects.filter(p => p.members.some(m => m.clientId === c.id)).length;
        return (
          <div className="tx" key={c.id} onClick={() => openSheet(() => <ClientDetail id={c.id} />)}>
            <Avatar name={c.name} />
            <div className="tx-main"><div className="tx-title">{c.name}</div><div className="tx-sub">{nproj} {nproj === 1 ? 'proyecto' : 'proyectos'}{c.phone ? ' · ' + c.phone : ''}</div></div>
            {pend ? <span className="pill red">Debe {money(pend)}</span> : <span className="pill green">Al día</span>}
          </div>
        );
      })}</div></div>
    ) : <div className="card"><Empty e="👥">Aún no tienes clientes.<div className="mt"><button className="btn btn-primary" onClick={() => openSheet(() => <ClientForm />)}><Plus />Nuevo cliente</button></div></Empty></div>;
  }
  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Clientes</h1><p>Proyectos, pagos recibidos y saldos pendientes</p></div>
        <button className="btn btn-sm btn-primary" onClick={() => openSheet(() => tab === 'proyectos' ? <ProjectForm /> : <ClientForm />)}><Plus />{tab === 'proyectos' ? 'Proyecto' : 'Cliente'}</button>
      </div>
      <Seg id="people" value={tab} onChange={v => ui.set({ peopleTab: v })} options={[['proyectos', 'Proyectos'], ['clientes', 'Clientes']]} />
      {body}
    </div>
  );
}

/* ---------- Página de un proyecto ---------- */
export function Proyecto() {
  useData();
  const { projectId, memberFilter: f } = useUI();
  const [q, setQ] = useState('');
  const [mName, setMName] = useState('');
  const p = project(projectId);
  const [mPrice, setMPrice] = useState(p?.price || '');
  if (!p) return <Clientes />;
  const st = projectStats(p); const rows = memberRows(p);
  const done = rows.filter(r => r.m.done).length;
  const cnt = { todos: rows.length, faltan: rows.filter(r => r.status !== 'pagado').length, pagados: rows.filter(r => r.status === 'pagado').length, pend: rows.filter(r => !r.m.done).length, hechos: done };
  const ord = { debe: 0, abono: 1, pagado: 2 };
  const vis = rows.filter(r => f === 'todos' || (f === 'faltan' && r.status !== 'pagado') || (f === 'pagados' && r.status === 'pagado') || (f === 'pend' && !r.m.done) || (f === 'hechos' && r.m.done))
    .filter(r => !q || norm(r.c.name).includes(norm(q)))
    .sort((a, b) => ord[a.status] - ord[b.status] || a.c.name.localeCompare(b.c.name));
  const others = S.clients.filter(c => !p.members.some(m => m.clientId === c.id)).sort((a, b) => a.name.localeCompare(b.name));
  const pays = sortTx(S.tx.filter(t => t.projectId === p.id));
  const toggleDone = m => { m.done = !m.done; save(); toast(m.done ? 'Trabajo marcado como hecho' : 'Trabajo pendiente'); };
  const addMember = () => {
    const name = mName.trim(); if (!name) return toast('Escribe un nombre');
    let c = S.clients.find(x => x.name.toLowerCase() === name.toLowerCase());
    if (!c) { c = { id: uid(), name, phone: '', note: '' }; S.clients.push(c); }
    if (p.members.some(m => m.clientId === c.id)) return toast('Ya está en el proyecto');
    p.members.push({ clientId: c.id, price: num(mPrice) || p.price, done: false }); save(); setMName(''); toast(`${c.name} agregado`);
  };
  const addExisting = c => { if (!p.members.some(m => m.clientId === c.id)) p.members.push({ clientId: c.id, price: num(mPrice) || p.price, done: false }); save(); toast(`${c.name} agregado`); };
  const pill = r => r.status === 'pagado' ? <span className="pill green">Cobrado {money(r.paid)}</span> : r.status === 'abono' ? <span className="pill gold">Abonó {money(r.paid)} · falta {money(r.owe)}</span> : <span className="pill red">Sin pagar · {money(r.owe)}</span>;
  const fl = (k, n) => <button key={k} className={'chip ' + (f === k ? 'sel' : '')} onClick={() => ui.set({ memberFilter: k })}>{n} <small>{cnt[k]}</small></button>;

  return (
    <div className="page">
      <button className="back" onClick={() => { ui.set({ peopleTab: 'proyectos' }); go('clientes'); }}><ArrowLeft />Proyectos</button>
      <div className="page-head">
        <div><h1>{p.name}</h1><p>{money(p.price)} por cliente · el dinero entra a <b>{accName(p.accountId)}</b>{p.archived ? ' · archivado' : ''}</p></div>
        <button className="btn btn-sm" onClick={() => openSheet(() => <ProjectForm id={p.id} />)}>Editar</button>
      </div>
      <div className="stats">
        <div className="stat"><span className="muted small">Clientes</span><b className="num">{rows.length}</b></div>
        <div className="stat"><span className="muted small">Cobrado</span><b className="num pos">{money(st.paid)}</b></div>
        <div className="stat"><span className="muted small">Falta cobrar</span><b className={'num ' + (st.pending ? 'neg' : '')}>{money(st.pending)}</b></div>
        <div className="stat"><span className="muted small">Trabajos hechos</span><b className="num">{done} de {rows.length}</b></div>
      </div>
      <div style={{ margin: '14px 0 18px' }}><Bar pct={st.total ? st.paid / st.total * 100 : 0} height={8} color={p.color} /></div>
      <div className="grid grid-2">
        <div className="card">
          <h2>Clientes del proyecto</h2>
          <div className="chips" style={{ marginBottom: 12 }}>{fl('todos', 'Todos')}{fl('faltan', 'Faltan pagar')}{fl('pagados', 'Pagados')}{fl('pend', 'Trabajo pendiente')}{fl('hechos', 'Trabajo hecho')}</div>
          {rows.length > 5 && <div className="row" style={{ marginBottom: 6 }}><input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar cliente en este proyecto" aria-label="Buscar cliente" /></div>}
          {vis.length ? vis.map(r => {
            const wa = r.owe > 0 && r.c.phone ? waLink(r.c.phone, `Hola ${r.c.name.split(' ')[0]}, espero que estés bien. Te escribo para recordarte, de manera cordial, el saldo pendiente de ${money(r.owe)} por «${p.name}». Quedo atento. Muchas gracias.`) : '';
            return (
              <div className="mrow" key={r.c.id}>
                <div className="who" onClick={() => openSheet(() => <ClientDetail id={r.c.id} />)}><Avatar name={r.c.name} /><div className="tx-main"><div className="tx-title">{r.c.name}</div><div className="tx-sub">{money(r.m.price)}{r.c.phone ? ' · ' + r.c.phone : ''}{r.m.note ? ' · ' + r.m.note : ''}</div></div></div>
                <div className="acts">
                  <button className={'state-btn ' + (r.m.done ? 'ok' : '')} onClick={() => toggleDone(r.m)}>{r.m.done ? <><CircleCheck />Trabajo hecho</> : <><Hourglass />Trabajo pendiente</>}</button>
                  {pill(r)}
                  {r.owe > 0 && <button className="btn btn-sm btn-primary" onClick={() => startWizard('income', { amount: String(r.owe), lockProject: true, sourceId: '__project', projectId: p.id, clientId: r.c.id, to: p.accountId, _toTouched: true })}><Plus />Registrar pago</button>}
                  {wa && <a className="btn btn-sm" href={wa} target="_blank" rel="noopener" aria-label="Recordar por WhatsApp"><MessageCircle /></a>}
                  <button className="btn btn-sm btn-ghost" onClick={() => openSheet(() => <MemberEdit pid={p.id} cid={r.c.id} />)} aria-label="Editar"><Ellipsis /></button>
                </div>
              </div>
            );
          }) : <Empty e="👥">{rows.length ? 'Nadie en este filtro.' : 'Agrega a los clientes de este curso o servicio.'}</Empty>}
        </div>
        <div className="grid" style={{ alignContent: 'start' }}>
          <div className="card">
            <h2>Agregar clientes</h2>
            <div className="row">
              <input value={mName} onChange={e => setMName(e.target.value)} onKeyDown={e => e.key === 'Enter' && addMember()} placeholder="Nombre de cliente nuevo" aria-label="Nombre" />
              <input value={mPrice} onChange={e => setMPrice(e.target.value)} type="number" inputMode="decimal" style={{ width: 96 }} aria-label="Precio" />
              <button className="btn btn-primary" style={{ height: 44 }} onClick={addMember} aria-label="Agregar"><Plus /></button>
            </div>
            {others.length > 0 && <><div className="group-label" style={{ marginTop: 16 }}>Clientes registrados: selecciona para agregar</div>
              <div className="chips">{others.map(c => <button key={c.id} className="chip" onClick={() => addExisting(c)}><Avatar name={c.name} size={22} />{c.name}</button>)}</div></>}
          </div>
          <div className="card"><h2>Pagos recibidos</h2><div className="tx-list">{pays.length ? pays.map(t => <TxRow key={t.id} t={t} />) : <p className="muted small">Aún no hay pagos.</p>}</div></div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Deudas ---------- */
export function Deudas() {
  useData();
  const { debtTab: tab } = useUI();
  const list = S.debts.filter(d => d.dir === tab).map(d => ({ d, st: debtStats(d) })).sort((a, b) => (a.st.done - b.st.done) || String(a.st.next || '9').localeCompare(String(b.st.next || '9')));
  const totalLeft = r2(list.reduce((a, x) => a + x.st.left, 0));
  const projPend = tab === 'medeben' ? S.clients.map(c => ({ c, ...clientPending(c.id) })).filter(x => x.pending > 0) : [];
  const projTotal = r2(projPend.reduce((a, x) => a + x.pending, 0));
  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Deudas</h1><p>Cuentas por cobrar y por pagar, con plan de pagos</p></div>
        <button className="btn btn-sm btn-primary" onClick={() => openSheet(() => <DebtForm dir={tab} />)}><Plus />Deuda</button>
      </div>
      <Seg id="debts" value={tab} onChange={v => ui.set({ debtTab: v })} options={[['medeben', 'Por cobrar'], ['debo', 'Por pagar']]} />
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="muted small">{tab === 'debo' ? 'Total por pagar' : 'Total por cobrar'}</div>
        <div className={'num ' + (tab === 'debo' ? 'neg' : 'pos')} style={{ fontSize: 34, fontWeight: 600, letterSpacing: '-.025em' }}><MoneyTicker value={r2(totalLeft + projTotal)} id={'debt-' + tab} /></div>
        {projTotal > 0 && <div className="muted small">{money(totalLeft)} en préstamos · {money(projTotal)} pendiente de proyectos</div>}
      </div>
      {tab === 'medeben' && <div style={{ marginBottom: 14 }}><ReminderCard generic={GENERIC_REMINDER} /></div>}
      {list.length ? <div className="cards">{list.map(({ d, st }, i) => (
        <BlurFade key={d.id} delay={0.03 * i}>
          <div className="card tap" style={st.done ? { opacity: 0.6 } : undefined} onClick={() => openSheet(() => <DebtDetail id={d.id} />)}>
            <div className="row between">
              <div className="row"><Avatar name={d.person} /><div><b style={{ fontWeight: 600 }}>{d.person}</b><div className="muted small">{d.concept || (tab === 'debo' ? 'Le debo' : 'Me debe')}</div></div></div>
              {st.done ? <span className="pill green">Pagada</span> : st.overdue ? <span className="pill red">Vencida</span> : st.next ? <span className="pill">{fmtDate(st.next)}</span> : null}
            </div>
            <div className="row between" style={{ margin: '16px 0 8px' }}><span className="num" style={{ fontSize: 24, fontWeight: 600, letterSpacing: '-.02em' }}>{money(st.left)}</span><span className="muted small">de {money(d.total)}</span></div>
            <Bar pct={d.total ? st.paid / d.total * 100 : 0} color={tab === 'debo' ? 'var(--neg)' : 'var(--accent)'} />
            {!st.done && !d.plan && d.due && <div className={'small ' + (st.overdue ? 'neg' : 'muted')} style={{ marginTop: 10 }}>{tab === 'debo' ? 'Fecha de pago acordada' : 'Fecha de pago acordada'}: {fmtDate(d.due)}{st.overdue ? ' · vencida' : ''}</div>}
            {!st.done && d.remind && <div className="muted small" style={{ marginTop: 4 }}>Recordatorio: {fmtDate(d.remind)}</div>}
            {st.cuota > 0 && !st.done && <div className="muted small" style={{ marginTop: 10 }}>Cuota {d.plan.freq}: <b className="num">{money(st.cuota)}</b> · {st.schedule.filter(s => s.done).length} de {d.plan.cuotas} pagadas</div>}
          </div>
        </BlurFade>
      ))}</div> : (projPend.length ? null : <div className="card"><Empty e={tab === 'debo' ? '✅' : '🤝'}>{tab === 'debo' ? 'No tienes deudas pendientes' : 'No tienes cobros pendientes'}</Empty></div>)}
      {projPend.length > 0 && <><div className="section-label">Saldos pendientes de clientes</div>
        <div className="card"><div className="tx-list">{projPend.map(x => (
          <div className="tx" key={x.c.id} onClick={() => openSheet(() => <ClientDetail id={x.c.id} />)}>
            <Avatar name={x.c.name} /><div className="tx-main"><div className="tx-title">{x.c.name}</div><div className="tx-sub">{x.items.map(i => i.p.name).join(', ')}</div></div><span className="tx-amt num pos">{money(x.pending)}</span>
          </div>))}</div></div></>}
    </div>
  );
}

/* ---------- Informes ---------- */
export function Informes() {
  useData();
  const cur = ymOf(todayISO());
  const periods = [...new Set(S.tx.map(t => ymOf(t.date)))].sort().reverse();
  const list3 = (title, items, cls) => (
    <div><div className="group-label">{title}</div>
      {items.length ? items.map((x, i) => <div className="flow-line" key={i}><span className="lbl"><span className="faint num" style={{ width: 14 }}>{i + 1}</span><Ico e={x.ico} size={15} className="faint" />{x.name}</span><span className={'num ' + cls}>{money(x.v)}</span></div>) : <p className="faint small">Sin datos</p>}
    </div>
  );
  return (
    <div className="page">
      <div className="page-head"><div><h1>Informes</h1><p>Cada mes se cierra el día {S.cutDay} y su resumen queda aquí</p></div></div>
      <div className="grid">{periods.length ? periods.map((ym, i) => {
        const r = periodReport(ym);
        return (
          <BlurFade key={ym} delay={0.04 * i}>
            <div className="card">
              <h2>{monthLabel(ym)} {ym === cur ? <span className="pill gold">En curso</span> : <span className="pill">Cerrado</span>}</h2>
              <p className="faint small" style={{ margin: '-8px 0 14px' }}>{periodRange(ym)} · {r.n} movimientos</p>
              <div className="row wrap" style={{ gap: 28, marginBottom: 8 }}>
                <div><div className="muted small">Ingresos</div><div className="num pos" style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-.02em' }}>{money(r.m.incomeA)}</div></div>
                <div><div className="muted small">Gastos</div><div className="num" style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-.02em' }}>{money(r.spent)}</div></div>
                <div><div className="muted small">Ahorro en metas</div><div className="num" style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-.02em' }}>{money(r.m.dist)}</div></div>
              </div>
              <div className="grid grid-3">{list3('Mayores ingresos', r.topInc, 'pos')}{list3('Mayores gastos', r.topExp, '')}{list3('Metas que más recibieron', r.topMeta, '')}</div>
            </div>
          </BlurFade>
        );
      }) : <div className="card"><Empty e="📊">Aquí aparecerá el resumen mensual cuando registres movimientos.</Empty></div>}</div>
    </div>
  );
}

/* ---------- Movimientos ---------- */
export function Movimientos() {
  useData();
  const { txFilter: f } = useUI();
  const match = t => f === 'todo' || (f === 'ingresos' && t.type === 'income') || (f === 'gastos' && t.type === 'expense') || (f === 'mover' && (t.type === 'transfer' || t.type === 'adjust')) || (f === 'deudas' && t.type.startsWith('debt'));
  const list = sortTx(S.tx.filter(t => ymOf(t.date) === S.month && match(t)));
  const out = []; let day = '';
  for (const t of list) { if (t.date !== day) { day = t.date; out.push(<div className="day-head" key={'d' + day}>{fmtDay(day)}</div>); } out.push(<TxRow key={t.id} t={t} />); }
  const fl = (k, n) => <button key={k} className={'chip ' + (f === k ? 'sel' : '')} onClick={() => ui.set({ txFilter: k })}>{n}</button>;
  return (
    <div className="page">
      <div className="page-head"><div><h1>Movimientos</h1><p>{list.length} en {monthLabel(S.month)}</p></div><MonthNav /></div>
      <div className="chips" style={{ marginBottom: 14 }}>{fl('todo', 'Todo')}{fl('ingresos', 'Ingresos')}{fl('gastos', 'Gastos')}{fl('mover', 'Movimientos')}{fl('deudas', 'Deudas')}</div>
      <div className="card"><div className="tx-list">{out.length ? out : <Empty e="🗓️">No hay movimientos registrados en este mes.</Empty>}</div></div>
    </div>
  );
}

