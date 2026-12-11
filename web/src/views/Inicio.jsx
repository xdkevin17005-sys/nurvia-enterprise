import { MeshGradient } from '@paper-design/shaders-react';
import { Search, ArrowRight } from 'lucide-react';
import { S, r2, money, balances, totalOwn, monthSummary, pendingCash, fixedStatus, ymOf, todayISO, periodRange, acc, accName, cat, debtStats, clientPending, sortTx, SRC_TYPES, dueCollections, fmtDate } from '@/core/core.js';
import { useData, go, openSheet, useMedia } from '@/lib/app-state.js';
import { Ico } from '@/lib/icons.jsx';
import { MoneyTicker, TxRow, Empty, MonthNav, Bar, BlurFade } from '@/components/kit.jsx';
import { startWizard } from '@/sheets/wizard.jsx';
import { DistPlan, FixedIncome, AccountForm, DebtDetail } from '@/sheets/forms.jsx';
import { openPalette } from '@/sheets/palette.jsx';
import SpotlightCard from '@/components/SpotlightCard.jsx';

const typeNames = { fijo: 'Fijos', variable: 'Variables', negocio: 'Negocio', regalo: 'Regalos', proyecto: 'Proyectos y clientes' };

export default function Inicio() {
  useData();
  const reduce = useMedia('(prefers-reduced-motion: reduce)');
  const b = balances();
  const total = totalOwn(b);
  const metas = S.accounts.filter(a => a.kind === 'meta');
  const metasSum = r2(metas.reduce((a, m) => a + b[m.id], 0));
  const projAccs = S.accounts.filter(a => a.kind === 'project');
  const pend = r2(pendingCash().reduce((a, t) => a + t.amount, 0));
  const fixed = fixedStatus(ymOf(todayISO()));
  const m = monthSummary(S.month);
  const meDeben = r2(S.debts.filter(d => d.dir === 'medeben').reduce((a, d) => a + debtStats(d).left, 0) + S.clients.reduce((a, c) => a + clientPending(c.id).pending, 0));
  const debo = r2(S.debts.filter(d => d.dir === 'debo').reduce((a, d) => a + debtStats(d).left, 0));
  const recent = sortTx(S.tx).slice(0, 7);
  const neto = r2(total + meDeben - debo); // patrimonio: tu dinero + lo que te deben − lo que debes
  const cobros = dueCollections();
  const segs = [...m.byRule.filter(r => r.amount > 0).map(r => ({ c: acc(r.accountId)?.color || '#4d8dff', v: r.amount })), ...m.byGroup.map(g => ({ c: g.color, v: g.amount })), { c: 'rgba(255,255,255,.12)', v: Math.max(0, m.saldo) }].filter(s => s.v > 0);
  let d = 0; const dl = () => (d += 0.05);

  return (
    <div className="page">
      <div className="page-head"><div><p className="eyebrow">Periodo {periodRange(S.month)}</p><h1>Resumen financiero</h1></div></div>
      <div className="grid grid-2">
        <div className="grid">
          <BlurFade delay={dl()} offset={10} blur="10px">
            <section className="hero">
              <div className="hero-bg">
                <MeshGradient
                  style={{ width: '100%', height: '100%' }}
                  colors={['#0b111e', '#16306b', '#2a5bd7', '#0e1a36', '#c9a24f']}
                  distortion={0.8} swirl={0.35} speed={reduce ? 0 : 0.18}
                />
              </div>
              <div className="label">Patrimonio total</div>
              <div className="total"><MoneyTicker value={neto} id="total" /></div>
              <div className="small" style={{ opacity: 0.75, margin: '2px 0 16px' }}>{money(total)} en tus cuentas{meDeben > 0 ? ` · +${money(meDeben)} por cobrar` : ''}{debo > 0 ? ` · −${money(debo)} por pagar` : ''}</div>
              <div className="hero-split">
                <div><b><MoneyTicker value={b.principal ?? 0} id="principal" /></b><span>{accName('principal')}</span></div>
                <div><b><MoneyTicker value={metasSum} id="metas" /></b><span>En {metas.length} metas</span></div>
                {projAccs.length > 0 && <div><b className="num">{money(r2(projAccs.reduce((a, p) => a + b[p.id], 0)))}</b><span>En proyectos</span></div>}
                {b.efectivo !== undefined && <div><b className="num">{money(b.efectivo)}</b><span>Efectivo</span></div>}
                {meDeben > 0 && <div><b className="num">+{money(meDeben)}</b><span>Por cobrar</span></div>}
                {debo > 0 && <div><b className="num">−{money(debo)}</b><span>Por pagar</span></div>}
              </div>
            </section>
          </BlurFade>

          <BlurFade delay={dl()}>
            <div className="quick">
              <button onClick={() => startWizard('income')}><span className="qi"><Ico e="💸" /></span>Ingreso</button>
              <button onClick={() => startWizard('expense')}><span className="qi"><Ico e="🛒" /></span>Gasto</button>
              <button onClick={() => startWizard('transfer')}><span className="qi"><Ico e="⇄" /></span>Transferir</button>
              <button onClick={() => openSheet(() => <FixedIncome />)}><span className="qi"><Ico e="📌" /></span>Ingresos fijos</button>
            </div>
          </BlurFade>

          <BlurFade delay={dl()}>
            <button className="searchbar" onClick={openPalette}><Search /><span>Buscar o registrar, por ejemplo «gasté 5 en comida»</span><kbd>Ctrl K</kbd></button>
          </BlurFade>

          {pend > 0 && (
            <BlurFade delay={dl()}>
              <SpotlightCard className="card" style={{ "--spotlight-card-surface": "rgba(59,130,246,.07)", "--spotlight-card-border": "rgba(96,165,250,.28)", "--spotlight-card-shadow": "none" }} spotlightColor="#60a5fa" intensity={0.12}>
                <h2><Ico e="🎯" />Por distribuir <span className="end num pos">{money(pend)}</span></h2>
                <p className="muted small" style={{ margin: '-6px 0 14px' }}>Revisa cuánto corresponde a cada meta, haz las transferencias en tu banco y confírmalas aquí.</p>
                <button className="btn btn-primary" onClick={() => openSheet(() => <DistPlan />)}>Ver distribución</button>
              </SpotlightCard>
            </BlurFade>
          )}

          {cobros.length > 0 && (
            <BlurFade delay={dl()}>
              <div className="card">
                <h2><Ico e="🤝" />Cobros pendientes <span className="end num pos">{money(r2(cobros.reduce((a, x) => a + x.st.left, 0)))}</span></h2>
                {cobros.map(({ d, st }) => (
                  <div className="tx" key={d.id} onClick={() => openSheet(() => <DebtDetail id={d.id} />)}>
                    <div className="tx-ico"><Ico e="🔔" /></div>
                    <div className="tx-main"><div className="tx-title">{d.person}</div><div className="tx-sub">{d.concept ? d.concept + ' · ' : ''}{st.next ? (st.overdue ? `Vencido: acordado para el ${fmtDate(st.next)}` : `Pago acordado para el ${fmtDate(st.next)}`) : `Recordatorio programado: ${fmtDate(d.remind)}`}</div></div>
                    <span className="tx-amt num pos">{money(st.left)}</span>
                  </div>
                ))}
              </div>
            </BlurFade>
          )}

          {fixed.length > 0 && (
            <BlurFade delay={dl()}>
              <div className="card">
                <h2><Ico e="📅" />Gastos fijos de este mes <span className="end faint small">{fixed.filter(x => x.paid).length} de {fixed.length} pagados</span></h2>
                {fixed.map(({ f, paid }) => (
                  <div className="tx" key={f.id} style={{ cursor: 'default' }}>
                    <div className="tx-ico"><Ico e={cat(f.categoryId)?.icon || '📅'} /></div>
                    <div className="tx-main"><div className="tx-title">{f.name}</div><div className="tx-sub">Cada día {f.day} · {money(f.amount)}</div></div>
                    {paid ? <span className="pill green">Pagado</span> : <button className="btn btn-sm btn-primary" onClick={() => startWizard('expense', { amount: String(f.amount), categoryId: f.categoryId, fixedId: f.id, note: f.name })}>Pagar</button>}
                  </div>
                ))}
              </div>
            </BlurFade>
          )}

          {S.tx.length === 0 && (
            <BlurFade delay={dl()}>
              <div className="card">
                <h2>Configuración inicial</h2>
                <p className="muted" style={{ margin: '0 0 14px' }}>Registra el saldo actual de cada cuenta para que coincida con tu banco.</p>
                <button className="btn btn-primary" onClick={() => go('cuentas')}>Registrar saldos</button>
              </div>
            </BlurFade>
          )}

          <BlurFade delay={dl()}>
            <div className="card">
              <h2>Resumen del mes <MonthNav /></h2>
              <p className="faint small" style={{ margin: '-8px 0 12px' }}>Periodo {periodRange(S.month)}{S.month === ymOf(todayISO()) ? ' · en curso' : ''}</p>
              <div className="stackbar">{segs.map((s, i) => <span key={i} style={{ flexGrow: s.v, background: s.c }} />)}</div>
              <div className="flow-line" style={{ paddingTop: 2 }}><span className="lbl">Ingresos</span><span className="num pos">{money(m.incomeA)}</span></div>
              {Object.entries(m.byType).map(([k, v]) => <div className="flow-line sub" key={k}><span className="lbl">{typeNames[k] || SRC_TYPES[k]?.name || k}</span><span className="num">{money(v)}</span></div>)}
              <div className="flow-line total"><span className="lbl">Págate primero</span><span className="num">-{money(m.dist)}</span></div>
              {m.byRule.filter(r => r.pct > 0 || r.amount > 0).map(r => <div className="flow-line sub" key={r.id}><span className="lbl"><i className="dot" style={{ background: acc(r.accountId)?.color || '#888' }} />{r.name} <span className="faint">{r.pct}%</span></span><span className="num">{money(r.amount)}</span></div>)}
              <div className="flow-line total"><span className="lbl">Ingreso neto</span><span className="num">{money(m.neto)}</span></div>
              <div className="flow-line total"><span className="lbl">Gastos</span><span className="num">-{money(m.expTotal)}</span></div>
              {m.byGroup.map(g => <div className="flow-line sub" key={g.g}><span className="lbl"><i className="dot" style={{ background: g.color }} />{g.name}</span><span className="num">{money(g.amount)}</span></div>)}
              <div className="flow-line grand"><span className="lbl">Saldo del mes</span><span className={'num ' + (m.saldo >= 0 ? 'pos' : 'neg')}>{money(m.saldo)}</span></div>
              {m.viaExternal > 0 && <p className="faint small" style={{ margin: '8px 2px 0' }}>{money(m.viaExternal)} cobrados a la cuenta de mami, no suman a tus ingresos.</p>}
              {m.fromMetas > 0 && <p className="faint small" style={{ margin: '8px 2px 0' }}>{money(m.fromMetas)} gastados desde metas o proyectos, no restan al saldo.</p>}
            </div>
          </BlurFade>
        </div>

        <div className="grid" style={{ alignContent: 'start' }}>
          <BlurFade delay={dl()}>
            <div className="card">
              <h2>Metas <a className="link end" href="#cuentas" onClick={e => { e.preventDefault(); go('cuentas'); }}>Ver todas <ArrowRight size={14} /></a></h2>
              <div className="grid" style={{ gap: 16 }}>
                {metas.length ? metas.map(a => {
                  const pct = a.goal > 0 ? Math.min(100, b[a.id] / a.goal * 100) : 0;
                  return (
                    <div key={a.id} className="tap" style={{ borderRadius: 12, margin: -6, padding: 6 }} onClick={() => openSheet(() => <AccountForm id={a.id} />)}>
                      <div className="row between"><span className="row" style={{ gap: 8 }}><Ico e={a.icon} size={16} className="faint" /><span style={{ fontWeight: 500 }}>{a.name}</span></span><span className="num">{money(b[a.id])}{a.goal ? <span className="faint small"> / {money(a.goal)}</span> : null}</span></div>
                      {a.goal ? <div style={{ marginTop: 8 }}><Bar pct={pct} color={a.color} /></div> : null}
                    </div>
                  );
                }) : <p className="muted">Todavía no tienes metas registradas.</p>}
              </div>
            </div>
          </BlurFade>
          <BlurFade delay={dl()}>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <div className="card tap" onClick={() => go('deudas', null, 'medeben')}><div className="muted small">Por cobrar</div><div className="num pos" style={{ fontSize: 24, fontWeight: 600, letterSpacing: '-.02em' }}>{money(meDeben)}</div></div>
              <div className="card tap" onClick={() => go('deudas', null, 'debo')}><div className="muted small">Por pagar</div><div className={'num ' + (debo > 0 ? 'neg' : '')} style={{ fontSize: 24, fontWeight: 600, letterSpacing: '-.02em' }}>{money(debo)}</div></div>
            </div>
          </BlurFade>
          <BlurFade delay={dl()}>
            <div className="card">
              <h2>Últimos movimientos <a className="link end" href="#movimientos" onClick={e => { e.preventDefault(); go('movimientos'); }}>Ver todo <ArrowRight size={14} /></a></h2>
              <div className="tx-list">{recent.length ? recent.map(t => <TxRow key={t.id} t={t} />) : <Empty e="🌱">Registra tu primer ingreso con el botón «Registrar».</Empty>}</div>
            </div>
          </BlurFade>
        </div>
      </div>
    </div>
  );
}
