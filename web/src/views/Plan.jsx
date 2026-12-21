/* Plan: presupuesto por categoría, lo que viene, pagos recurrentes detectados y metas con fecha. */
import { useState } from 'react';
import { Check, Pencil, Sparkles, X } from 'lucide-react';
import {
  S, r2, num, money, fmtDate, todayISO, budgetRows, setBudget, suggestBudgets, upcomingItems, detectRecurring, addRecurringAsFixed, ignoreRecurring,
  goalPlan, balances, monthLabel, periodRange, GROUPS, monthlyInterest, ymOf,
} from '@/core/core.js';
import { useData, openSheet, closeSheet, toast, go } from '@/lib/app-state.js';
import { Ico } from '@/lib/icons.jsx';
import { Bar, BlurFade, Empty, MonthNav, SheetHead } from '@/components/kit.jsx';
import { AccountForm } from '@/sheets/forms.jsx';

const KIND = { gasto: ['Gasto fijo', ''], deuda: ['Deuda', 'red'], cobro: ['Por cobrar', 'green'], recurrente: ['Recurrente', 'gold'] };
const barColor = r => (r.over ? 'var(--neg)' : r.fast ? 'var(--gold)' : 'var(--pos)');

/* hoja para fijar el límite de cada categoría */
function BudgetEdit() {
  const [v, setV] = useState(() => Object.fromEntries(S.categories.map(c => [c.id, S.budgets[c.id] ? String(S.budgets[c.id]) : ''])));
  const sug = suggestBudgets();
  const hasSug = Object.keys(sug).length > 0;
  const done = () => { for (const c of S.categories) setBudget(c.id, num(v[c.id])); closeSheet(); toast('Presupuesto guardado'); };
  return <>
    <SheetHead>Presupuesto mensual</SheetHead>
    <p className="muted small" style={{ marginTop: -6 }}>Cuánto quieres gastar como máximo en cada categoría cada mes. Déjalo vacío si no quieres límite.</p>
    {hasSug && <button className="btn btn-sm" style={{ marginBottom: 12 }} onClick={() => setV(p => ({ ...p, ...Object.fromEntries(Object.entries(sug).map(([id, x]) => [id, String(x)])) }))}><Sparkles />Sugerir según mis últimos meses</button>}
    {Object.entries(GROUPS).map(([g, info]) => {
      const list = S.categories.filter(c => c.group === g); if (!list.length) return null;
      return <div key={g}>
        <div className="group-label row" style={{ gap: 6 }}><i className="dot" style={{ background: info.color }} />{info.name}</div>
        {list.map(c => (
          <label className="toggle-row" key={c.id}>
            <span className="tx-ico" style={{ width: 34, height: 34 }}><Ico e={c.icon} /></span>
            <div className="grow"><b style={{ fontWeight: 500 }}>{c.name}</b></div>
            <input type="number" inputMode="decimal" placeholder="Sin límite" value={v[c.id]} onChange={e => setV(p => ({ ...p, [c.id]: e.target.value }))} aria-label={'Límite para ' + c.name} style={{ width: 110 }} />
          </label>
        ))}
      </div>;
    })}
    <div className="sheet-foot"><button className="btn btn-primary" onClick={done}><Check />Guardar</button></div>
  </>;
}

function Presupuesto() {
  const B = budgetRows(S.month);
  const pct = B.totalLimit ? B.totalSpent / B.totalLimit * 100 : 0;
  return (
    <BlurFade><div className="card" style={{ marginBottom: 14 }}>
      <h2>Presupuesto <MonthNav /></h2>
      <p className="faint small" style={{ margin: '-8px 0 14px' }}>{periodRange(S.month)}{S.month === ymOf(todayISO()) ? ` · día ${B.el} de ${B.days}` : ''}</p>
      {B.rows.length ? <>
        <div className="row between small" style={{ marginBottom: 8 }}><span>Gastado <b className="num">{money(B.totalSpent)}</b> de <b className="num">{money(B.totalLimit)}</b></span><span className={'num ' + (B.totalSpent > B.totalLimit ? 'neg' : 'muted')}>{Math.round(pct)}%</span></div>
        <Bar pct={pct} height={8} color={B.totalSpent > B.totalLimit ? 'var(--neg)' : 'var(--pos)'} />
        <div style={{ marginTop: 14 }}>
          {B.rows.map(r => (
            <div className="bud-row" key={r.c.id}>
              <div className="row between"><span className="row" style={{ gap: 8 }}><Ico e={r.c.icon} size={16} className="faint" />{r.c.name}</span>
                <span className="small">{r.over ? <span className="pill red">Te pasaste {money(-r.left)}</span> : r.fast ? <span className="pill gold">Vas rápido</span> : null} <b className="num">{money(r.spent)}</b> <span className="faint">/ {money(r.limit)}</span></span></div>
              <Bar pct={r.pct} color={barColor(r)} />
              {!r.over && <div className="faint xs" style={{ marginTop: 4 }}>Quedan {money(r.left)}</div>}
            </div>
          ))}
        </div>
        {B.unbudgeted > 0 && <p className="faint small" style={{ margin: '10px 0 0' }}>{money(B.unbudgeted)} gastados en categorías sin límite.</p>}
        <button className="btn btn-sm mt" onClick={() => openSheet(() => <BudgetEdit />)}><Pencil />Editar presupuesto</button>
      </> : <Empty e="🎯">Pon un tope mensual a tus categorías y mira cuánto te queda en cada una.
        <div className="mt"><button className="btn btn-primary" onClick={() => openSheet(() => <BudgetEdit />)}>Crear presupuesto</button></div></Empty>}
    </div></BlurFade>
  );
}

function Proximos() {
  const list = upcomingItems(30);
  const out = r2(list.filter(x => x.kind !== 'cobro').reduce((a, x) => a + x.amount, 0));
  const inn = r2(list.filter(x => x.kind === 'cobro').reduce((a, x) => a + x.amount, 0));
  return (
    <BlurFade delay={0.05}><div className="card" style={{ marginBottom: 14 }}>
      <h2>Próximos 30 días</h2>
      {list.length ? <>
        <div className="tx-list">{list.map(x => (
          <div className="tx" key={x.id} style={{ cursor: 'default' }}>
            <div className={'tx-ico ' + (x.overdue ? 'warn' : '')}><Ico e={x.ico} /></div>
            <div className="tx-main"><div className="tx-title">{x.title}</div><div className="tx-sub">{x.overdue ? 'Vencido · ' : ''}{fmtDate(x.date)} · {KIND[x.kind][0]}</div></div>
            <span className={'tx-amt num ' + (x.kind === 'cobro' ? 'pos' : '')}>{x.kind === 'cobro' ? '+' : ''}{money(x.amount)}</span>
          </div>
        ))}</div>
        <div className="row between small" style={{ marginTop: 10 }}><span className="muted">Por pagar</span><b className="num">{money(out)}</b></div>
        {inn > 0 && <div className="row between small" style={{ marginTop: 4 }}><span className="muted">Por cobrar</span><b className="num pos">{money(inn)}</b></div>}
      </> : <Empty e="📅">No tienes pagos ni cobros en los próximos 30 días.</Empty>}
    </div></BlurFade>
  );
}

function Recurrentes() {
  const list = detectRecurring();
  if (!list.length) return null;
  return (
    <BlurFade delay={0.1}><div className="card" style={{ marginBottom: 14 }}>
      <h2>Pagos que se repiten <span className="end faint small">detectados solos</span></h2>
      <p className="muted small" style={{ margin: '-6px 0 10px' }}>Los encontré mirando tus gastos. Agrégalos a «Gastos fijos» para que Inicio te recuerde pagarlos.</p>
      {list.map(s => (
        <div className="rec-row" key={s.key}>
          <div className="tx-main"><div className="tx-title">{s.name} {s.change && <span className={'pill ' + (s.change.to > s.change.from ? 'red' : 'green')}>{s.change.to > s.change.from ? 'Subió' : 'Bajó'} de {money(s.change.from)} a {money(s.change.to)}</span>}</div>
            <div className="tx-sub">{money(s.amount)} {s.freq === 'mensual' ? 'cada mes' : s.freq === 'semanal' ? 'cada semana' : 'cada quincena'} · {s.count} veces · próximo {fmtDate(s.next)}</div></div>
          <div className="acts">
            {s.freq === 'mensual' && <button className="btn btn-sm btn-primary" onClick={() => { addRecurringAsFixed(s); toast(`${s.name} ahora es un gasto fijo`); }}><Check />Gasto fijo</button>}
            <button className="btn btn-sm btn-ghost" onClick={() => { ignoreRecurring(s.key); toast('No te lo vuelvo a sugerir'); }} aria-label={'Ignorar ' + s.name}><X /></button>
          </div>
        </div>
      ))}
    </div></BlurFade>
  );
}

function Metas() {
  const metas = S.accounts.filter(a => a.kind === 'meta' && a.goal > 0);
  const b = balances();
  return (
    <BlurFade delay={0.15}><div className="card">
      <h2>Metas con plan</h2>
      {metas.length ? metas.map(a => {
        const g = goalPlan(a); const pct = Math.min(100, b[a.id] / a.goal * 100); const intr = monthlyInterest(a);
        return (
          <div className="bud-row" key={a.id} style={{ cursor: 'pointer' }} onClick={() => openSheet(() => <AccountForm id={a.id} />)}>
            <div className="row between"><span className="row" style={{ gap: 8 }}><Ico e={a.icon} size={16} className="faint" />{a.name}</span><span className="small"><b className="num">{money(b[a.id])}</b> <span className="faint">/ {money(a.goal)}</span></span></div>
            <Bar pct={pct} color={a.color} />
            <div className="faint xs" style={{ marginTop: 5, lineHeight: 1.5 }}>
              {g.done ? 'Meta cumplida' : <>
                Faltan {money(g.left)}
                {a.goalDate && (g.late ? <span className="neg"> · la fecha ya pasó ({fmtDate(a.goalDate)})</span> : <> · para el {fmtDate(a.goalDate)} necesitas <b className="num">{money(g.needed)}</b> al mes {g.onTrack ? <span className="pos">· vas bien</span> : <span style={{ color: 'var(--gold)' }}>· vas atrasado</span>}</>)}
                {g.pace > 0 ? <> · ahorras {money(g.pace)} al mes{g.eta ? `, llegarías en ${monthLabel(g.eta.slice(0, 7))}` : ''}</> : ' · sin aportes en los últimos 3 meses'}
              </>}
              {intr > 0 && <> · gana ≈ {money(intr)} al mes</>}
            </div>
          </div>
        );
      }) : <Empty e="🎯">Ponle un monto objetivo y una fecha a una meta y aquí verás cuánto aportar cada mes.<div className="mt"><button className="btn btn-primary" onClick={() => go('cuentas')}>Ir a Cuentas</button></div></Empty>}
    </div></BlurFade>
  );
}

export default function Plan() {
  useData();
  return (
    <div className="page">
      <div className="page-head"><div><h1>Plan</h1><p>Presupuesto, lo que viene y tus metas</p></div></div>
      <Presupuesto />
      <Proximos />
      <Recurrentes />
      <Metas />
    </div>
  );
}
