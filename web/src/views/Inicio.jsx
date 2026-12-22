import { useEffect, useState } from 'react';
import { MeshGradient } from '@paper-design/shaders-react';
import { ArrowRight, ChevronRight, ChevronDown, Check, Lock } from 'lucide-react';
import { SY } from '@/core/sync.js';
import { Bienvenida } from '@/sheets/onboarding.jsx';
import { Term } from '@/components/Term.jsx';
import { S, r2, money, balances, totalOwn, monthSummary, pendingCash, pendingAvail, fixedStatus, ymOf, todayISO, periodRange, investTotal, INV_TYPES, acc, cat, debtStats, clientPending, SRC_TYPES, dueCollections, fmtDate, momOwed } from '@/core/core.js';
import { useData, go, openSheet, useMedia } from '@/lib/app-state.js';
import { Ico } from '@/lib/icons.jsx';
import { MoneyTicker, Empty, MonthNav, BlurFade } from '@/components/kit.jsx';
import { Donut, Ring } from '@/components/charts.jsx';
import InlineSearch from '@/components/InlineSearch.jsx';
import { startWizard } from '@/sheets/wizard.jsx';
import { DistPlan, FixedIncome, AccountForm, DebtDetail, ClientDetail } from '@/sheets/forms.jsx';
import SpotlightCard from '@/components/SpotlightCard.jsx';

const typeNames = { fijo: 'Fijos', variable: 'Variables', negocio: 'Negocio', regalo: 'Regalos', proyecto: 'Proyectos y clientes' };

function useScrolled(px = 70) {
  const [v, setV] = useState(() => window.scrollY > px);
  useEffect(() => { const f = () => setV(window.scrollY > px); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, [px]);
  return v;
}

export default function Inicio() {
  useData();
  const reduce = useMedia('(prefers-reduced-motion: reduce)');
  const scrolled = useScrolled();
  // primera vez: abrir la bienvenida guiada una sola vez
  useEffect(() => { if (!S.onboarded && S.tx.length === 0) { const t = setTimeout(() => openSheet(() => <Bienvenida />), 600); return () => clearTimeout(t); } }, []);
  const [detail, setDetail] = useState(false);
  const b = balances();
  const total = totalOwn(b);
  const metas = S.accounts.filter(a => a.kind === 'meta');
  const metasSum = r2(metas.reduce((a, m) => a + b[m.id], 0));
  const projAccs = S.accounts.filter(a => a.kind === 'project');
  const projSum = r2(projAccs.reduce((a, p) => a + b[p.id], 0));
  const liquid = S.accounts.filter(a => a.kind === 'main' || a.kind === 'cash');
  const liquidSum = r2(liquid.reduce((a, x) => a + b[x.id], 0));
  const pend = pendingAvail(undefined, b);
  const fixed = fixedStatus(ymOf(todayISO()));
  const m = monthSummary(S.month);
  const owedDebts = S.debts.filter(d => d.dir === 'medeben').map(d => ({ d, st: debtStats(d) })).filter(x => !x.st.done);
  const myDebts = S.debts.filter(d => d.dir === 'debo').map(d => ({ d, st: debtStats(d) })).filter(x => !x.st.done);
  const clientOwed = S.clients.map(c => ({ c, ...clientPending(c.id) })).filter(x => x.pending > 0);
  const meDeben = r2(owedDebts.reduce((a, x) => a + x.st.left, 0) + clientOwed.reduce((a, x) => a + x.pending, 0));
  const debo = r2(myDebts.reduce((a, x) => a + x.st.left, 0));
  const invest = investTotal();
  const neto = r2(total + invest + meDeben - debo); // patrimonio neto: activos + cuentas por cobrar − pasivos
  const cobros = new Set(dueCollections().map(x => x.d.id));
  const people = [
    ...owedDebts.map(({ d, st }) => ({ k: d.id, name: d.person, sub: d.concept || (d.job ? 'Trabajo único' : 'Te debe'), v: st.left, dir: 'in', alert: cobros.has(d.id) || st.overdue, when: st.next, open: () => openSheet(() => <DebtDetail id={d.id} />) })),
    ...clientOwed.map(x => ({ k: 'c' + x.c.id, name: x.c.name, sub: x.items.map(i => i.p.name).join(', '), v: x.pending, dir: 'in', open: () => openSheet(() => <ClientDetail id={x.c.id} />) })),
    ...myDebts.map(({ d, st }) => ({ k: d.id, name: d.person, sub: d.concept || 'Le debes', v: st.left, dir: 'out', alert: st.overdue, when: st.next, open: () => openSheet(() => <DebtDetail id={d.id} />) })),
  ].sort((a, b) => (b.alert ? 1 : 0) - (a.alert ? 1 : 0) || b.v - a.v);

  // a dónde fue el dinero del mes
  const toMetas = m.byRule.filter(r => r.amount > 0).map(r => ({ name: r.name, v: r.amount, color: acc(r.accountId)?.color || '#4d8dff' }));
  const spentG = m.byGroup.filter(g => g.amount > 0).map(g => ({ name: g.name, v: g.amount, color: g.color }));
  const free = Math.max(0, m.saldo);
  const flow = [...toMetas, ...spentG, ...(free > 0 ? [{ name: 'Disponible', v: free, color: 'rgba(238,241,247,.35)' }] : [])];
  const pctOf = v => m.incomeA > 0 ? Math.round(v / m.incomeA * 100) : 0;
  let d = 0; const dl = () => (d += 0.04);

  const heroCard = (
    <BlurFade delay={dl()} offset={10} blur="10px" style={{ order: 1 }}>
      <div className="hero tap-hero" onClick={() => go('movimientos')}>
        <div className="hero-bg">
          <MeshGradient style={{ width: '100%', height: '100%' }} colors={['#000000', '#0a2a66', '#0a84ff', '#1b1464', '#5e5ce6']} distortion={0.7} swirl={0.3} speed={reduce ? 0 : 0.12} />
        </div>
        <div className="row between"><div className="label"><Term>Patrimonio neto</Term></div><button className="hero-go" onClick={e => { e.stopPropagation(); go('movimientos'); }}>Historial <ChevronRight size={15} /></button></div>
        <div className="total"><MoneyTicker value={neto} id="total" /></div>
        <div className="hero-groups">
          <div className="hg">
            <div className="hg-h"><span><Term>Activos líquidos</Term></span><b className="num">{money(liquidSum)}</b></div>
            {liquid.map(a => <div className="hg-r" key={a.id}><span><Ico e={a.icon} size={14} />{a.name}</span><span className="num">{money(b[a.id])}</span></div>)}
          </div>
          <div className="hg">
            <div className="hg-h"><span>Ahorro e inversión</span><b className="num">{money(r2(metasSum + projSum + invest))}</b></div>
            <div className="hg-r"><span><Ico e="🎯" size={14} />En {metas.length} metas</span><span className="num">{money(metasSum)}</span></div>
            {projAccs.length > 0 && <div className="hg-r"><span><Ico e="📁" size={14} />En proyectos</span><span className="num">{money(projSum)}</span></div>}
            {S.mods?.invest && <div className="hg-r"><span><Ico e="📈" size={14} />Inversiones</span><span className="num">{money(invest)}</span></div>}
          </div>
        </div>
        <p className="hero-note">Activos {money(r2(total + invest + momOwed(b)))}{meDeben > 0 ? ` + por cobrar ${money(meDeben)}` : ''}{debo > 0 ? ` − pasivos ${money(debo)}` : ''}{momOwed(b) > 0 ? ` − ${money(momOwed(b))} de tu madre` : ''}</p>
      </div>
    </BlurFade>
  );

  const quickCard = (
    <BlurFade delay={dl()} style={{ order: 2 }}>
      <div className="quick quick-5">
        <button onClick={() => startWizard('income')}><span className="qi"><Ico e="💸" /></span>Ingreso</button>
        <button onClick={() => startWizard('expense')}><span className="qi"><Ico e="🛒" /></span>Gasto</button>
        <button onClick={() => startWizard('retiro')}><span className="qi"><Ico e="💵" /></span>Retiro</button>
        <button onClick={() => startWizard('transfer')}><span className="qi"><Ico e="⇄" /></span>Transferir</button>
        <button onClick={() => openSheet(() => <FixedIncome />)}><span className="qi"><Ico e="📌" /></span>Ingresos fijos</button>
      </div>
    </BlurFade>
  );

  const distCard = pend > 0 && (
    <BlurFade delay={dl()} style={{ order: 3 }}>
      <SpotlightCard className="card" style={{ '--spotlight-card-surface': 'rgba(59,130,246,.07)', '--spotlight-card-border': 'rgba(96,165,250,.28)', '--spotlight-card-shadow': 'none' }} spotlightColor="#60a5fa" intensity={0.12}>
        <h2><Ico e="🎯" /><Term>Ingresos por asignar</Term> <span className="end num pos">{money(pend)}</span></h2>
        <p className="muted small" style={{ margin: '-6px 0 14px' }}>Según tus reglas de «págate primero»: revisa el monto de cada meta, haz las transferencias en tu banco y confírmalas aquí.</p>
        <button className="btn btn-primary" onClick={() => openSheet(() => <DistPlan />)}>Asignar ahora</button>
      </SpotlightCard>
    </BlurFade>
  );

  const owesCard = (
    <BlurFade delay={dl()} style={{ order: 4 }}>
      <div className="card">
        <h2><Ico e="🤝" />Cuentas por cobrar y pasivos <a className="link end" href="#deudas" onClick={e => { e.preventDefault(); go('deudas'); }}>Deudas <ArrowRight size={14} /></a></h2>
        <div className="owe-tiles">
          <button className="owe-tile" onClick={() => go('deudas', null, 'medeben')}><span className="muted small">Cuentas por cobrar</span><b className={'num ' + (meDeben > 0 ? 'neg' : '')}><MoneyTicker value={meDeben} id="medeben" /></b><span className="faint xs">{owedDebts.length + clientOwed.length} {owedDebts.length + clientOwed.length === 1 ? 'persona' : 'personas'}</span></button>
          <button className="owe-tile" onClick={() => go('deudas', null, 'debo')}><span className="muted small">Pasivos</span><b className={'num ' + (debo > 0 ? 'neg' : '')}><MoneyTicker value={debo} id="debo" /></b><span className="faint xs">{myDebts.length ? `${myDebts.length} pendiente${myDebts.length > 1 ? 's' : ''}` : 'Sin deudas'}</span></button>
        </div>
        {people.length > 0 && <div className="tx-list" style={{ marginTop: 10 }}>{people.slice(0, 5).map(x => (
          <div className="tx" key={x.k} onClick={x.open}>
            <div className={'tx-ico ' + (x.alert ? 'warn' : '')}><Ico e={x.alert ? '🔔' : x.dir === 'in' ? '⬇️' : '⬆️'} /></div>
            <div className="tx-main"><div className="tx-title">{x.name}</div><div className="tx-sub">{x.dir === 'in' ? 'Te debe' : 'Le debes'} · {x.sub}{x.when ? ` · ${x.alert ? 'vence' : 'acordado'} ${fmtDate(x.when)}` : ''}</div></div>
            <span className="tx-amt num neg">{money(x.v)}</span>
          </div>
        ))}</div>}
        {people.length > 5 && <button className="link mt" onClick={() => go('deudas')}>Ver {people.length - 5} más <ArrowRight size={14} /></button>}
      </div>
    </BlurFade>
  );

  const fixedCard = fixed.length > 0 && (
    <BlurFade delay={dl()} style={{ order: 5 }}>
      <div className="card card-tight">
        <div className="row between" style={{ marginBottom: 10 }}><span className="row small" style={{ gap: 8, fontWeight: 600 }}><Ico e="📅" size={16} />Gastos fijos</span><span className="faint xs">{fixed.filter(x => x.paid).length} de {fixed.length} pagados</span></div>
        <div className="chips">{fixed.map(({ f, paid }) => paid
          ? <span key={f.id} className="fixed-chip paid"><Ico e={cat(f.categoryId)?.icon || '📅'} size={14} />{f.name} <span className="num">{money(f.amount)}</span><Check size={14} /></span>
          : <button key={f.id} className="fixed-chip" onClick={() => startWizard('expense', { amount: String(f.amount), categoryId: f.categoryId, fixedId: f.id, note: f.name })}><Ico e={cat(f.categoryId)?.icon || '📅'} size={14} />{f.name} <span className="num">{money(f.amount)}</span><span className="fixed-pay">Pagar · día {f.day}</span></button>)}</div>
      </div>
    </BlurFade>
  );

  const metasCard = (
    <BlurFade delay={dl()} style={{ order: 6 }}>
      <div className="card">
        <h2>Metas <span className="faint small num">{money(metasSum)}</span><a className="link end" href="#cuentas" onClick={e => { e.preventDefault(); go('cuentas'); }}>Ver todas <ArrowRight size={14} /></a></h2>
        {metas.length ? <div className="meta-grid">{metas.map(a => {
          const pct = a.goal > 0 ? Math.min(100, b[a.id] / a.goal * 100) : null;
          return (
            <button key={a.id} className="meta-tile" onClick={() => openSheet(() => <AccountForm id={a.id} />)}>
              {pct !== null ? <Ring pct={pct} color={a.color} /> : <div className="acc-ico" style={{ background: a.color + '1f', color: a.color, width: 44, height: 44 }}><Ico e={a.icon} /></div>}
              <div className="tx-main"><div className="meta-name">{a.name}</div><div className="num meta-v">{money(b[a.id])}</div>{a.goal > 0 && <div className="faint xs">{b[a.id] >= a.goal ? `Meta cumplida · ${money(a.goal)}` : `de ${money(a.goal)} · faltan ${money(r2(a.goal - b[a.id]))}`}</div>}</div>
            </button>
          );
        })}</div> : <p className="muted">Todavía no tienes metas registradas.</p>}
      </div>
    </BlurFade>
  );

  const monthCard = (
    <BlurFade delay={dl()} style={{ order: 7 }}>
      <div className="card">
        <h2>Resumen del mes <MonthNav /></h2>
        <p className="faint small" style={{ margin: '-8px 0 14px' }}><Term>Periodo</Term> {periodRange(S.month)}{S.month === ymOf(todayISO()) ? ' · en curso' : ''}</p>
        <div className="kpis">
          <div className="kpi"><span>Ingresos</span><b className="num pos">{money(m.incomeA)}</b></div>
          <div className="kpi"><span>Ahorro</span><b className="num" style={{ color: 'var(--sys-blue)' }}>{money(m.dist)}</b><small className="faint"><Term>Tasa de ahorro</Term> {pctOf(m.dist)}%</small></div>
          <div className="kpi"><span><Term>Egresos</Term></span><b className="num neg">{money(m.expTotal)}</b><small className="faint">{pctOf(m.expTotal)}% de los ingresos</small></div>
        </div>
        {flow.length ? <Donut items={flow} center={money(m.incomeA)} sub="ingresos del periodo" size={156} /> : <Empty e="📊">Aún no hay movimientos en este mes.</Empty>}
        <div className={'month-saldo ' + (m.saldo >= 0 ? 'ok' : 'bad')}>
          <span>{m.saldo >= 0 ? <><Term>Flujo neto</Term> del periodo</> : <><Term>Flujo neto</Term> negativo: egresos mayores a ingresos, cubierto con saldo anterior</>}</span><b className="num">{money(m.saldo)}</b>
        </div>
        <button className="link mt" onClick={() => setDetail(v => !v)}>{detail ? 'Ocultar detalle' : 'Ver detalle'} <ChevronDown size={14} style={{ transform: detail ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} /></button>
        {detail && <div style={{ marginTop: 8 }}>
          <div className="flow-line"><span className="lbl">Ingresos</span><span className="num pos">{money(m.incomeA)}</span></div>
          {Object.entries(m.byType).map(([k, v]) => <div className="flow-line sub" key={k}><span className="lbl">{typeNames[k] || SRC_TYPES[k]?.name || k}</span><span className="num">{money(v)}</span></div>)}
          <div className="flow-line total"><span className="lbl">Págate primero (ahorro programado)</span><span className="num">-{money(m.dist)}</span></div>
          {m.byRule.filter(r => r.pct > 0 || r.amount > 0).map(r => <div className="flow-line sub" key={r.id}><span className="lbl"><i className="dot" style={{ background: acc(r.accountId)?.color || '#888' }} />{r.name} <span className="faint">{r.pct}%</span></span><span className="num">{money(r.amount)}</span></div>)}
          <div className="flow-line total"><span className="lbl">Gastos</span><span className="num">-{money(m.expTotal)}</span></div>
          {m.byGroup.map(g => <div className="flow-line sub" key={g.g}><span className="lbl"><i className="dot" style={{ background: g.color }} />{g.name}</span><span className="num">{money(g.amount)}</span></div>)}
          {m.viaExternal > 0 && <p className="faint small" style={{ margin: '8px 2px 0' }}>{money(m.viaExternal)} cobrados en «{S.accounts.find(a => a.kind === 'external')?.name || 'cuenta externa'}», no suman a tus ingresos.</p>}
          {m.fromMetas > 0 && <p className="faint small" style={{ margin: '8px 2px 0' }}>{money(m.fromMetas)} gastados desde metas o proyectos, no restan al saldo.</p>}
        </div>}
      </div>
    </BlurFade>
  );

  return (
    <div className="page">
      <div className={'home-head ' + (scrolled ? 'stuck' : '')}>
        <div className="home-title"><p className="eyebrow">Periodo {periodRange(S.month)}</p><h1>Resumen financiero</h1></div>
        <InlineSearch compact={scrolled} />
      </div>
      {S.tx.length === 0 && (
        <div className="card" style={{ marginBottom: 14 }}>
          <h2>Empecemos</h2>
          <p className="muted" style={{ margin: '0 0 14px' }}>3 preguntas y la app queda lista con tu dinero de hoy. Toma un minuto.</p>
          <button className="btn btn-primary" onClick={() => openSheet(() => <Bienvenida />)}>Empezar</button>
        </div>
      )}
      <div className="home">
        <div className="home-col">{heroCard}{quickCard}{distCard}{owesCard}{monthCard}</div>
        <div className="home-col">{fixedCard}{metasCard}</div>
      </div>
      <p className="privacy-note"><Lock size={13} />{SY ? 'Tus datos están en este dispositivo y en tu copia privada.' : 'Tus datos se guardan solo en este dispositivo. Nadie más los ve.'}</p>
    </div>
  );
}
