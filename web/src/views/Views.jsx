import { Plus, ArrowLeftRight, ArrowLeft, MessageCircle, Ellipsis, CircleCheck, Hourglass } from 'lucide-react';
import { useState } from 'react';
import {
  S, r2, money, balances, totalOwn, KIND_NAMES, GENERIC_REMINDER, projectStats, clientPending, debtStats, colorFor, initials, fmtDate, periodReport,
  ymOf, todayISO, monthLabel, periodRange, sortTx, fmtDay, accName, project, memberRows, waLink, norm, save, uid, num,
  acc, shiftMonth, periodStart, periodEnd, balanceSeries, periodTotals, expenseByCat, jobsOf, INV_TYPES, invValue, invGain, investTotal, netWorth,
  netWorthTrend, allTags, cashFlowKind, cashFlowTotals, momAccount, momState, momOwed,
} from '@/core/core.js';
import { Term } from '@/components/Term.jsx';
import { motion } from 'motion/react';
import { AreaChart, Donut, PairBars } from '@/components/charts.jsx';
import { useData, useUI, ui, go, openSheet, toast } from '@/lib/app-state.js';
import { Ico } from '@/lib/icons.jsx';
import { TxRow, Empty, MonthNav, Seg, Bar, BlurFade, MoneyTicker } from '@/components/kit.jsx';
import SpotlightCard from '@/components/SpotlightCard.jsx';
import { NamePicker } from '@/components/NamePicker.jsx';
import { startWizard } from '@/sheets/wizard.jsx';
import { AccountForm, ProjectForm, ClientForm, ClientDetail, DebtForm, DebtDetail, MemberEdit, ReminderCard, JobForm, InvestForm } from '@/sheets/forms.jsx';

const spot = { '--spotlight-card-surface': 'rgba(255,255,255,.035)', '--spotlight-card-border': 'rgba(238,241,247,.08)', '--spotlight-card-shadow': 'none' };
const Avatar = ({ name, size }) => <div className="avatar" style={{ background: colorFor(name), ...(size ? { width: size, height: size, fontSize: size * 0.38, borderRadius: size / 3 } : {}) }}>{initials(name)}</div>;

/* ---------- Cuentas ---------- */
export function Cuentas() {
  useData();
  const b = balances();
  const momId = momAccount()?.id, mom = momState(b), held = momOwed(b);
  const ruleOf = a => S.rules.find(r => r.accountId === a.id && r.on && r.pct > 0);
  const card = (a, i) => {
    const pct = a.goal > 0 ? Math.min(100, b[a.id] / a.goal * 100) : 0;
    const rule = ruleOf(a);
    return (
      <BlurFade key={a.id} delay={0.03 * i}>
        <SpotlightCard className="card tap acc-card" style={spot} spotlightColor={a.color} intensity={0.1} onClick={() => openSheet(() => <AccountForm id={a.id} />)}>
          <div className="acc-top">
            <div className="acc-ico" style={{ background: a.color + '1f', color: a.color }}><Ico e={a.icon} /></div>
            <div style={{ minWidth: 0 }}><div className="acc-name">{a.name}</div><div className="faint small">{KIND_NAMES[a.kind]}{rule ? ` · recibe ${rule.pct}%` : ''}</div></div>
          </div>
          <div className={'acc-bal ' + (a.id !== momId && b[a.id] < 0 ? 'neg' : '')}><MoneyTicker value={a.id === momId ? mom.v : b[a.id]} id={'acc-' + a.id} /></div>
          <div className="acc-foot">
            {a.id === momId ? <div className="small muted">{mom.text}</div>
              : a.goal ? <><div className="row between small muted"><span>{b[a.id] >= a.goal ? 'Meta cumplida' : `Meta ${money(a.goal)}`}</span><span className="num">{Math.round(pct)}%</span></div><Bar pct={pct} color={a.color} /></>
                : a.kind !== 'external' && <div className="faint small">Sin monto objetivo</div>}
          </div>
        </SpotlightCard>
      </BlurFade>
    );
  };
  const sum = list => r2(list.reduce((x, a) => x + b[a.id], 0));
  const sec = (title, list, total = true) => list.length ? <><div className="acc-sum"><h2>{title}</h2>{total && <span className="num">{money(sum(list))}</span>}</div><div className="acc-cards">{list.map(card)}</div></> : null;
  const main = S.accounts.filter(a => a.kind === 'main'), cash = S.accounts.filter(a => a.kind === 'cash');
  const metas = S.accounts.filter(a => a.kind === 'meta');
  const liquid = [...main, ...cash];
  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Cuentas y metas</h1><p>Total tuyo <b className="num">{money(totalOwn(b))}</b>{held > 0 ? <> · sin {money(held)} de tu madre</> : null}</p></div>
        <div className="row"><button className="btn btn-sm" onClick={() => startWizard('transfer')}><ArrowLeftRight />Mover</button><button className="btn btn-sm btn-primary" onClick={() => openSheet(() => <AccountForm />)}><Plus />Meta</button></div>
      </div>
      <div className="acc-sum"><h2>Activos líquidos</h2><span className="num">{money(sum(liquid))}</span></div>
      <div className="acc-hero-grid">
        {main.map(a => (
          <BlurFade key={a.id}>
            <SpotlightCard className="card tap acc-main" style={spot} spotlightColor={a.color} intensity={0.12} onClick={() => openSheet(() => <AccountForm id={a.id} />)}>
              <div className="acc-top"><div className="acc-ico" style={{ background: a.color + '1f', color: a.color }}><Ico e={a.icon} /></div><div><div className="acc-name">{a.name}</div><div className="faint small">Cuenta principal · aquí entra tu dinero</div></div></div>
              <div className={'acc-bal ' + (b[a.id] < 0 ? 'neg' : '')}><MoneyTicker value={b[a.id]} id={'acc-' + a.id} /></div>
            </SpotlightCard>
          </BlurFade>
        ))}
        <div className="acc-sub-list">
          {cash.map(a => (
            <BlurFade key={a.id} delay={0.04}>
              <div className="card tap" onClick={() => openSheet(() => <AccountForm id={a.id} />)}>
                <div className="row between"><span className="row"><span className="acc-ico" style={{ background: a.color + '1f', color: a.color, width: 34, height: 34 }}><Ico e={a.icon} /></span><span className="acc-name">{a.name}</span></span><b className="num" style={{ fontSize: 20 }}>{money(b[a.id])}</b></div>
              </div>
            </BlurFade>
          ))}
          <BlurFade delay={0.06}>
            <div className="card">
              <div className="row between"><span className="muted small">Ahorro en metas</span><b className="num" style={{ fontSize: 20 }}>{money(sum(metas))}</b></div>
              <div className="stackbar" style={{ margin: '12px 0 0' }}>{metas.filter(a => b[a.id] > 0).map(a => <span key={a.id} title={`${a.name} ${money(b[a.id])}`} style={{ flexGrow: b[a.id], background: a.color }} />)}</div>
            </div>
          </BlurFade>
        </div>
      </div>
      {sec('Metas', metas)}
      {S.mods?.invest && <>
        <div className="acc-sum"><h2>Inversiones</h2><span className="num">{money(investTotal())}</span></div>
        <div className="acc-cards">
          {S.investments.map(x => { const g = invGain(x); return (
            <div key={x.id} className="card tap acc-card" onClick={() => openSheet(() => <InvestForm id={x.id} />)}>
              <div className="acc-top"><div className="acc-ico" style={{ background: '#5e5ce61f', color: '#5e5ce6' }}><Ico e="📈" /></div><div style={{ minWidth: 0 }}><div className="acc-name">{x.name}</div><div className="faint small">{INV_TYPES[x.type]} · {x.units} {x.currency !== 'USD' ? x.currency : 'u.'}</div></div></div>
              <div className="acc-bal">{money(invValue(x))}</div>
              <div className="acc-foot"><span className={'small num ' + (g >= 0 ? 'pos' : 'neg')}>{g >= 0 ? '▲ +' : '▼ '}{money(g)}{x.cost > 0 ? ` · ${(g / x.cost * 100).toFixed(1)}%` : ''}</span></div>
            </div>); })}
          <button className="card acc-card acc-add" onClick={() => openSheet(() => <InvestForm />)}><Plus />Agregar inversión</button>
        </div>
      </>}
      {sec('Cuentas de proyectos', S.accounts.filter(a => a.kind === 'project'))}
      {sec('Cuentas externas · no suman a tu total', S.accounts.filter(a => a.kind === 'external'), false)}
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
  if (tab === 'trabajos') {
    const jobs = S.debts.filter(d => d.job).map(d => ({ d, st: debtStats(d) })).sort((x, y) => (x.st.done - y.st.done) || String(y.d.date).localeCompare(String(x.d.date)));
    const owed = r2(jobs.reduce((a, x) => a + x.st.left, 0));
    body = jobs.length ? (
      <div className="card">
        <h2>Trabajos únicos <span className="end small muted">Por cobrar <b className={'num ' + (owed > 0 ? 'neg' : '')}>{money(owed)}</b></span></h2>
        {jobs.map(({ d, st }) => (
          <div className="job-row" key={d.id}>
            <Avatar name={d.person} />
            <div className="tx-main" style={{ cursor: 'pointer' }} onClick={() => openSheet(() => <DebtDetail id={d.id} />)}><div className="tx-title">{d.person} · {d.concept}</div><div className="tx-sub">{[d.category, fmtDate(d.date), money(d.total)].filter(Boolean).join(' · ')}</div></div>
            <div className="acts">
              {st.done ? <span className="pill green">Pagado</span> : <><span className="pill red">Debe {money(st.left)}</span><button className="btn btn-sm btn-primary" onClick={() => openSheet(() => <DebtDetail id={d.id} />)}>Registrar pago</button></>}
            </div>
          </div>
        ))}
      </div>
    ) : <div className="card"><Empty e="🧩">Un trabajo único es algo que hiciste una sola vez para un cliente, por ejemplo <b>un informe</b> o <b>un diseño</b>.<div className="mt"><button className="btn btn-primary" onClick={() => openSheet(() => <JobForm />)}><Plus />Nuevo trabajo único</button></div></Empty></div>;
  } else if (tab === 'proyectos') {
    const list = S.projects.filter(p => !p.archived), arch = S.projects.filter(p => p.archived);
    body = <>
      {list.length ? <div className="cards">{list.map(pcard)}</div> : <div className="card"><Empty e="📁">Crea un proyecto, por ejemplo <b>Curso atención al ciudadano</b>, y agrega a los clientes que lo tomaron.<div className="mt"><button className="btn btn-primary" onClick={() => openSheet(() => <ProjectForm />)}><Plus />Nuevo proyecto</button></div></Empty></div>}
      {arch.length > 0 && <><div className="section-label">Archivados</div><div className="cards">{arch.map(pcard)}</div></>}
    </>;
  } else {
    const list = [...S.clients].sort((a, b) => a.name.localeCompare(b.name));
    body = list.length ? (
      <div className="card"><div className="tx-list">{list.map(c => {
        const nj = jobsOf(c.id); const pend = r2(clientPending(c.id).pending + nj.reduce((a, d) => a + debtStats(d).left, 0)); const nproj = S.projects.filter(p => p.members.some(m => m.clientId === c.id)).length;
        return (
          <div className="tx" key={c.id} onClick={() => openSheet(() => <ClientDetail id={c.id} />)}>
            <Avatar name={c.name} />
            <div className="tx-main"><div className="tx-title">{c.name}</div><div className="tx-sub">{[nproj ? `${nproj} ${nproj === 1 ? 'proyecto' : 'proyectos'}` : '', nj.length ? `${nj.length} ${nj.length === 1 ? 'trabajo único' : 'trabajos únicos'}` : ''].filter(Boolean).join(' · ') || 'Sin trabajos'}{c.phone ? ' · ' + c.phone : ''}</div></div>
            {pend ? <span className="pill red">Debe {money(pend)}</span> : <span className="pill green">Al día</span>}
          </div>
        );
      })}</div></div>
    ) : <div className="card"><Empty e="👥">Aún no tienes clientes.<div className="mt"><button className="btn btn-primary" onClick={() => openSheet(() => <ClientForm />)}><Plus />Nuevo cliente</button></div></Empty></div>;
  }
  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Clientes</h1><p>Proyectos, trabajos únicos, pagos y saldos pendientes</p></div>
        <div className="row">
          {tab !== 'trabajos' && <button className="btn btn-sm" onClick={() => openSheet(() => <JobForm />)}><Plus />Trabajo único</button>}
          <button className="btn btn-sm btn-primary" onClick={() => openSheet(() => tab === 'proyectos' ? <ProjectForm /> : tab === 'trabajos' ? <JobForm /> : <ClientForm />)}><Plus />{tab === 'proyectos' ? 'Proyecto' : tab === 'trabajos' ? 'Trabajo único' : 'Cliente'}</button>
        </div>
      </div>
      <Seg id="people" value={tab} onChange={v => ui.set({ peopleTab: v })} options={[['trabajos', 'Trabajos únicos'], ['proyectos', 'Proyectos'], ['clientes', 'Clientes']]} />
      {body}
    </div>
  );
}

/* ---------- Página de un proyecto ---------- */
export function Proyecto() {
  useData();
  const { projectId, memberFilter: f } = useUI();
  const [q, setQ] = useState('');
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
  const addMember = name => {
    let c = S.clients.find(x => norm(x.name).trim() === norm(name).trim());
    if (!c) { c = { id: uid(), name, phone: '', note: '' }; S.clients.push(c); }
    if (p.members.some(m => m.clientId === c.id)) return toast('Ya está en el proyecto');
    p.members.push({ clientId: c.id, price: num(mPrice) || p.price, done: false }); save(); toast(`${c.name} agregado`);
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
            <label className="field"><span>Precio para quien agregues</span><input value={mPrice} onChange={e => setMPrice(e.target.value)} type="number" inputMode="decimal" /></label>
            <NamePicker items={others} onPick={addExisting} onCreate={addMember} />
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
        <div><h1>Deudas</h1><p>Cuentas por cobrar y pasivos, con plan de pagos</p></div>
        <button className="btn btn-sm btn-primary" onClick={() => openSheet(() => <DebtForm dir={tab} />)}><Plus />Deuda</button>
      </div>
      <Seg id="debts" value={tab} onChange={v => ui.set({ debtTab: v })} options={[['medeben', 'Por cobrar'], ['debo', 'Pasivos']]} />
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="muted small">{tab === 'debo' ? 'Total de pasivos' : 'Total de cuentas por cobrar'}</div>
        <div className={'num ' + (totalLeft + projTotal > 0 ? 'neg' : '')} style={{ fontSize: 34, fontWeight: 600, letterSpacing: '-.025em' }}><MoneyTicker value={r2(totalLeft + projTotal)} id={'debt-' + tab} /></div>
        {projTotal > 0 && <div className="muted small">{money(totalLeft)} en préstamos · {money(projTotal)} pendiente de proyectos</div>}
      </div>
      {tab === 'medeben' && <div style={{ marginBottom: 14 }}><ReminderCard generic={GENERIC_REMINDER} /></div>}
      {tab === 'debo' && (() => {
        const open = list.filter(x => !x.st.done && x.st.left > 0).sort((x, y) => (y.st.overdue - x.st.overdue) || (x.st.left - y.st.left));
        if (open.length < 2) return null;
        return <div className="card plan-card" style={{ marginBottom: 14 }}>
          <h2>Orden sugerido para pagar</h2>
          <p className="muted small" style={{ margin: '-6px 0 12px' }}>Primero las vencidas y luego de la más pequeña a la más grande. Cerrar deudas rápido da impulso para seguir (método bola de nieve).</p>
          <ol className="plan-list">{open.map(({ d, st }) => <li key={d.id}><span>{d.person}{st.overdue ? <span className="pill red" style={{ marginLeft: 6 }}>Vencida</span> : null}</span><b className="num">{money(st.left)}</b></li>)}</ol>
        </div>;
      })()}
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
  const hist = periodTotals(6);
  const short = ym => monthLabel(ym).split(' ')[0].slice(0, 3);
  const ranking = (title, items, color) => {
    const max = Math.max(1, ...items.map(x => x.v));
    return (
      <div><div className="group-label" style={{ marginTop: 0 }}>{title}</div>
        {items.length ? items.map((x, i) => (
          <div className="hbar-row" key={i}>
            <Ico e={x.ico} size={15} className="faint" /><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.name}</span><span className="num">{money(x.v)}</span>
            <div className="hb"><motion.span style={{ background: x.color || color }} initial={{ width: 0 }} animate={{ width: `${(x.v / max) * 100}%` }} transition={{ type: 'spring', bounce: 0, duration: 0.8, delay: i * 0.05 }} /></div>
          </div>
        )) : <p className="faint small">Sin datos</p>}
      </div>
    );
  };
  const monthCard = (ym, i) => {
    const r = periodReport(ym);
    const byCat = expenseByCat(ym);
    const free = r2(r.m.incomeA - r.m.dist - r.spent);
    const flows = cashFlowTotals(S.tx.filter(t => ymOf(t.date) === ym));
    const pending = ym === cur && momState()?.v > 0;
    const where = [
      ...r.m.byRule.filter(x => x.amount > 0).map(x => ({ name: x.name, v: x.amount, color: acc(x.accountId)?.color || '#4d8dff' })),
      ...(r.spent > 0 ? [{ name: 'Egresos', v: r.spent, color: '#ff453a' }] : []),
      ...(free > 0 ? [{ name: 'Flujo neto', v: free, color: 'rgba(238,241,247,.35)' }] : []),
    ];
    return (
      <BlurFade key={ym} delay={0.04 * i}>
        <div className="card">
          <h2>{monthLabel(ym)} {ym === cur ? <span className="pill gold">En curso</span> : <span className="pill">Cerrado</span>}</h2>
          <p className="faint small" style={{ margin: '-8px 0 14px' }}>{periodRange(ym)} · {r.n} movimientos</p>
          <div className="rep-kpis">
            <div className="kpi"><span>Ingresos</span><b className="num pos">{money(r.m.incomeA)}</b></div>
            <div className="kpi"><span>Ahorro</span><b className="num" style={{ color: 'var(--sys-blue)' }}>{money(r.m.dist)}</b></div>
            <div className="kpi"><span>Egresos</span><b className="num neg">{money(r.spent)}</b></div>
            <div className="kpi"><span>Flujo neto</span><b className={'num ' + (free < 0 ? 'neg' : '')}>{money(free)}</b></div>
          </div>
          <div className="rep-grid">
            <div><div className="group-label" style={{ marginTop: 0 }}>¿A dónde fue tu dinero?</div>{where.length ? <Donut items={where} center={money(r.m.incomeA)} sub="ingresos" size={140} thick={16} /> : <p className="faint small">Sin datos</p>}</div>
            <div><div className="group-label" style={{ marginTop: 0 }}>Gastos por categoría</div>{byCat.length ? <Donut items={byCat} center={money(r.spent)} sub="gastado" size={140} thick={16} /> : <p className="faint small">Sin gastos este mes</p>}</div>
          </div>
          <div className="rep-grid" style={{ marginTop: 18 }}>
            {ranking('De dónde vino tu dinero', r.topInc, '#4ade80')}
            {ranking('Metas que más recibieron', r.topMeta.map(x => ({ ...x, color: S.accounts.find(a => a.name === x.name)?.color })), '#60a5fa')}
          </div>
          {(flows.mine > 0 || flows.mom > 0 || flows.fromMom > 0 || pending) && <FlowTotals f={flows} now={ym === cur} />}
        </div>
      </BlurFade>
    );
  };
  const top = periods.includes(cur) ? cur : periods[0];
  const older = periods.filter(ym => ym !== top);
  return (
    <div className="page">
      <div className="page-head"><div><h1>Informes</h1><p>Cada periodo se cierra el día {S.cutDay} y su resumen queda aquí</p></div></div>
      <div style={{ marginBottom: 14 }}>{top ? monthCard(top, 0) : <div className="card"><Empty e="📊">Aquí aparecerá el resumen mensual cuando registres movimientos.</Empty></div>}</div>
      {(() => { const w = netWorth(); const rows = [['Activos líquidos', w.liquid, ''], ['Ahorro en metas y proyectos', w.saved, ''], ...(S.mods?.invest ? [['Inversiones (valor de mercado)', w.invest, '']] : []), ['Cuentas por cobrar', w.cobrar, ''], ['Pasivos', -w.pasivos, 'neg'], ...(w.madre > 0 ? [['Dinero de tu madre por entregar', -w.madre, 'neg']] : [])];
        return <BlurFade><div className="card bs-card" style={{ marginBottom: 14 }}>
          <h2>Balance general <span className="end faint small">a hoy</span></h2>
          {rows.map(([n, v, c]) => <div className="flow-line" key={n}><span className="lbl"><Term k={n.startsWith('Inversiones') ? 'Valor de mercado' : n}>{n}</Term></span><span className={'num ' + c}>{v < 0 ? '−' : ''}{money(Math.abs(v))}</span></div>)}
          <div className="flow-line total"><span className="lbl"><Term>Patrimonio neto</Term></span><span className={'num ' + (w.neto < 0 ? 'neg' : 'pos')}>{money(w.neto)}</span></div>
          <p className="faint small" style={{ margin: '10px 0 0' }}>Razón de endeudamiento: {w.activos > 0 ? Math.round(w.pasivos / w.activos * 100) : 0}% de tus activos.</p>
        </div></BlurFade>; })()}
      {(() => { const tr = netWorthTrend(6); if (tr.length < 2) return null;
        return <BlurFade><div className="card" style={{ marginBottom: 14 }}>
          <h2>Tu patrimonio mes a mes <span className="end faint small">cuentas, metas e inversiones</span></h2>
          <AreaChart data={tr} color="#30d158" height={170} fmtLabel={d => monthLabel(ymOf(d)).split(' ')[0].slice(0, 3)} />
        </div></BlurFade>; })()}
      {periods.length > 0 && (
        <BlurFade><div className="card" style={{ marginBottom: 14 }}>
          <h2>Últimos 6 meses <span className="end faint small">Ingresos frente a egresos</span></h2>
          <PairBars data={hist} label={d => short(d.ym)} height={160} />
        </div></BlurFade>
      )}
      {older.length > 0 && <><div className="section-label">Meses anteriores</div><div className="grid">{older.map(monthCard)}</div></>}
    </div>
  );
}

/* retiros del periodo, lo que te transfirió tu madre y cómo quedan */
function FlowTotals({ f, now }) {
  const mom = momState();
  const row = (label, v, cls = '') => <div className={'flow-line ' + cls}><span className="lbl">{label}</span><b className="num">{money(v)}</b></div>;
  return (
    <div className="flow-box">
      <div className="group-label">{mom ? 'Efectivo y dinero de tu madre' : 'Efectivo'}</div>
      {row('Retiraste para ti', f.mine)}
      {mom && <>{row('Ella te transfirió', f.fromMom)}{row('Le entregaste', f.mom)}</>}
      {mom && now && row(<>{mom.label}<small className="faint"> · hoy</small></>, mom.v, 'total')}
    </div>
  );
}

/* ---------- Movimientos ---------- */
export function Movimientos() {
  useData();
  const { txFilter: f0 } = useUI();
  const f = ['todo', 'ingresos', 'gastos', 'retiros', 'mover'].includes(f0) ? f0 : 'todo';
  const [range, setRange] = useState('mes');
  const [tag, setTag] = useState('');
  const tags = allTags();
  const today = todayISO();
  const from = range === 'mes' ? periodStart(S.month) : periodStart(shiftMonth(ymOf(today), range === '3m' ? -2 : -5));
  const to = range === 'mes' ? (periodEnd(S.month) < today ? periodEnd(S.month) : today) : today;
  const series = balanceSeries(from, to < from ? from : to);
  const hist = periodTotals(6);
  const short = ym => monthLabel(ym).split(' ')[0].slice(0, 3);
  const match = t => (!tag || (t.tags || []).includes(tag)) && (f === 'todo' || (f === 'ingresos' && t.type === 'income') || (f === 'gastos' && t.type === 'expense') || (f === 'retiros' && !!cashFlowKind(t)) || (f === 'mover' && (t.type === 'transfer' || t.type === 'adjust' || t.type === 'invest' || t.type === 'divest')));
  const monthTx = S.tx.filter(t => ymOf(t.date) === S.month);
  const list = sortTx(monthTx.filter(match));
  const inc = r2(monthTx.filter(t => t.type === 'income' && acc(t.to)?.kind !== 'external').reduce((a, t) => a + t.amount, 0));
  const exp = r2(monthTx.filter(t => t.type === 'expense').reduce((a, t) => a + t.amount, 0));
  const out = []; let day = '';
  for (const t of list) { if (t.date !== day) { day = t.date; out.push(<div className="day-head" key={'d' + day}>{fmtDay(day)}</div>); } out.push(<TxRow key={t.id} t={t} />); }
  return (
    <div className="page">
      <div className="page-head"><div><h1>Historial</h1><p>Todo lo que entra y sale de tu dinero</p></div><MonthNav /></div>
      <div className="mv-charts">
        <BlurFade><div className="card">
          <h2>Tu dinero <span className="range-chips">{[['mes', 'Mes'], ['3m', '3 meses'], ['6m', '6 meses']].map(([k, l]) => <button key={k} className={range === k ? 'on' : ''} onClick={() => setRange(k)}>{l}</button>)}</span></h2>
          <AreaChart data={series} color="#0a84ff" height={190} />
        </div></BlurFade>
        <BlurFade delay={0.05}><div className="card">
          <h2>Ingresos y gastos</h2>
          <PairBars data={hist} label={d => short(d.ym)} height={190} />
        </div></BlurFade>
      </div>
      <BlurFade delay={0.08}><div className="card">
        <div className="seg-scroll">
          <Seg id="txf" value={f} onChange={v => ui.set({ txFilter: v })} options={[['todo', 'Todo'], ['ingresos', 'Ingresos'], ['gastos', 'Gastos'], ['retiros', 'Retiros'], ['mover', 'Traspasos']]} />
        </div>
        {tags.length > 0 && <div className="chips" style={{ marginBottom: 10 }}>
          <button className={'chip ' + (!tag ? 'sel' : '')} onClick={() => setTag('')}>Todas las etiquetas</button>
          {tags.map(x => <button key={x} className={'chip ' + (tag === x ? 'sel' : '')} onClick={() => setTag(tag === x ? '' : x)}>#{x}</button>)}
        </div>}
        {f === 'retiros' ? <div style={{ marginBottom: 12 }}><FlowTotals f={cashFlowTotals(monthTx)} now={S.month === ymOf(today)} /></div>
          : <div className="mv-totals"><span>Ingresos <b className="num pos">{money(inc)}</b></span><span>Egresos <b className="num neg">{money(exp)}</b></span><span>{list.length} movimientos en {monthLabel(S.month)}</span></div>}
        <div className="tx-list">{out.length ? out : <Empty e="🗓️">No hay movimientos de este tipo en este mes.</Empty>}</div>
      </div></BlurFade>
    </div>
  );
}
