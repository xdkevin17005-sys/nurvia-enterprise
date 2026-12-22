/* Plan: presupuesto por categoría, lo que viene, pagos recurrentes detectados y metas con fecha. */
import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { Check, ChevronRight, Pencil, Plus, Sparkles, Trash2, TriangleAlert, X } from 'lucide-react';
import {
  S, r2, num, money, fmtDate, todayISO, budgetRows, setBudget, suggestBudgets, upcomingItems, detectRecurring, addRecurringAsFixed, ignoreRecurring,
  goalPlan, balances, monthLabel, periodRange, GROUPS, monthlyInterest, ymOf, uid, norm, save,
} from '@/core/core.js';
import { useData, openSheet, closeSheet, toast, go } from '@/lib/app-state.js';
import { Ico } from '@/lib/icons.jsx';
import { Bar, BlurFade, Empty, MonthNav, SheetHead } from '@/components/kit.jsx';
import { AccountForm, DebtForm } from '@/sheets/forms.jsx';
import { NamePicker } from '@/components/NamePicker.jsx';
import { Ring } from '@/components/charts.jsx';

const KIND = { gasto: ['Gasto fijo', ''], deuda: ['Deuda', 'red'], cobro: ['Por cobrar', 'green'], recurrente: ['Recurrente', 'gold'] };
const barColor = r => (r.over ? 'var(--neg)' : r.fast ? 'var(--gold)' : 'var(--pos)');
/** un bloque entero que se puede tocar (ratón o teclado) */
const tap = fn => ({ role: 'button', tabIndex: 0, onClick: fn, onKeyDown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });

/* hoja para un presupuesto: elegir (o crear) la categoría y poner su límite */
function BudgetOne({ id }) {
  useData();
  const [catId, setCatId] = useState(id || '');
  const [newName, setNewName] = useState('');
  const [group, setGroup] = useState('necesario');
  const [limit, setLimit] = useState(id && S.budgets[id] ? String(S.budgets[id]) : '');
  const chosen = S.categories.find(c => c.id === catId);
  const sug = suggestBudgets()[catId];
  const free = S.categories.filter(c => !(S.budgets[c.id] > 0)).map(c => ({ id: c.id, name: c.name, ico: c.icon, sub: GROUPS[c.group]?.name }));
  const done = () => {
    const v = num(limit);
    if (!catId && !newName) return toast('Elige una categoría o añade una nueva');
    if (v <= 0) return toast('Pon cuánto quieres gastar como máximo');
    let cid = catId;
    if (!cid) {
      let c = S.categories.find(x => norm(x.name) === norm(newName));
      if (!c) { c = { id: uid(), name: newName, group, icon: '🏷️' }; S.categories.push(c); }
      cid = c.id;
    }
    setBudget(cid, v); closeSheet(); toast('Presupuesto guardado');
  };
  return <>
    <SheetHead>{id ? 'Editar presupuesto' : 'Nuevo presupuesto'}</SheetHead>
    <div className="field"><span>Categoría</span>
      {id ? <div className="np-picked"><span className="np-ico"><Ico e={chosen?.icon} size={15} /></span><span className="grow"><b>{chosen?.name}</b></span></div>
        : <NamePicker items={free} value={chosen?.name || newName} placeholder="Buscar categoría o escribir una nueva" autoFocus={matchMedia('(min-width: 900px)').matches}
          onPick={x => { setCatId(x.id); setNewName(''); }}
          onCreate={v => { const same = S.categories.find(c => norm(c.name) === norm(v)); setCatId(same?.id || ''); setNewName(same ? '' : v); if (same && S.budgets[same.id]) setLimit(String(S.budgets[same.id])); }} />}
    </div>
    {!catId && newName && <div className="field"><span>Tipo de gasto de «{newName}»</span>
      <div className="chips">{Object.entries(GROUPS).map(([k, v]) => <button type="button" key={k} className={'chip ' + (group === k ? 'sel' : '')} aria-pressed={group === k} onClick={() => setGroup(k)}>{v.name}</button>)}</div></div>}
    <label className="field"><span>Máximo al mes</span><input type="number" inputMode="decimal" value={limit} placeholder="0,00" onChange={e => setLimit(e.target.value)} onKeyDown={e => e.key === 'Enter' && done()} /></label>
    {sug && <button type="button" className="chip" onClick={() => setLimit(String(sug))}><Sparkles />Sugerido según tus últimos meses: {money(sug)}</button>}
    <div className="sheet-foot">
      {id && <button className="btn btn-danger" onClick={() => { setBudget(id, 0); closeSheet(); toast('Presupuesto quitado'); }}><Trash2 />Quitar</button>}
      <button className="btn btn-primary" onClick={done}><Check />Guardar</button>
    </div>
  </>;
}
const addBudget = () => openSheet(() => <BudgetOne />);

/* hoja para un gasto fijo nuevo (mismo formato que en Ajustes) */
function FixedNew() {
  const [f, setF] = useState(() => ({ name: '', amount: '', categoryId: S.categories.find(c => c.id === 'c-servicios')?.id || S.categories[0]?.id || '', day: String(Number(todayISO().slice(8))) }));
  const up = k => e => setF(p => ({ ...p, [k]: e.target.value }));
  const done = () => {
    const name = f.name.trim(), amount = num(f.amount);
    if (!name || amount <= 0) return toast('Ingresa el nombre y el monto');
    S.fixedExp.push({ id: uid(), name, amount, categoryId: f.categoryId, day: Math.min(31, Math.max(1, parseInt(f.day) || 1)) });
    save(); closeSheet(); toast('Gasto fijo añadido');
  };
  return <>
    <SheetHead>Nuevo gasto fijo</SheetHead>
    <label className="field"><span>¿Qué pagas cada mes?</span><input value={f.name} onChange={up('name')} placeholder="Ej.: plan del celular" /></label>
    <div className="field-row">
      <label className="field"><span>Monto</span><input type="number" inputMode="decimal" value={f.amount} onChange={up('amount')} placeholder="0,00" /></label>
      <label className="field"><span>Día del mes</span><input type="number" inputMode="numeric" min="1" max="31" value={f.day} onChange={up('day')} /></label>
    </div>
    <label className="field"><span>Categoría</span><select value={f.categoryId} onChange={up('categoryId')}>{S.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <div className="sheet-foot"><button className="btn btn-primary" onClick={done}><Check />Guardar</button></div>
  </>;
}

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
  const passed = B.rows.filter(r => r.over).length;
  return (
    <BlurFade><div className="card" style={{ marginBottom: 14 }}>
      <h2>Presupuesto <MonthNav /></h2>
      <p className="faint small" style={{ margin: '-8px 0 14px' }}>{periodRange(S.month)}{S.month === ymOf(todayISO()) ? ` · día ${B.el} de ${B.days}` : ''}</p>
      {B.rows.length ? <>
        <div className="row between small" style={{ marginBottom: 8 }}><span>Gastado <b className="num">{money(B.totalSpent)}</b> de <b className="num">{money(B.totalLimit)}</b></span><span className={'num ' + (B.totalSpent > B.totalLimit ? 'neg' : 'muted')}>{Math.round(pct)}%</span></div>
        <Bar pct={pct} height={8} color={B.totalSpent > B.totalLimit ? 'var(--neg)' : passed ? 'var(--gold)' : 'var(--pos)'} />
        {passed > 0 && <p className="small neg" style={{ margin: '8px 0 0' }}>{passed === 1 ? '1 categoría pasada' : `${passed} categorías pasadas`} de su límite.</p>}
        <div className="bud-grid">
          {B.rows.map(r => (
            <div className="bud-row bud-tap" key={r.c.id} {...tap(() => openSheet(() => <BudgetOne id={r.c.id} />))} aria-label={`Editar presupuesto de ${r.c.name}: gastado ${money(r.spent)} de ${money(r.limit)}`}>
              <div className="row between"><span className="row" style={{ gap: 8 }}><Ico e={r.c.icon} size={16} className="faint" />{r.c.name}<ChevronRight size={15} className="faint" /></span>
                <span className="small">{r.over ? <span className="pill red">Te pasaste {money(-r.left)}</span> : r.fast ? <span className="pill gold">Vas rápido</span> : null} <span className="bud-amt"><b className="num">{money(r.spent)}</b> <span className="faint">/ {money(r.limit)}</span></span></span></div>
              <Bar pct={r.pct} color={barColor(r)} />
              {!r.over && <div className="faint xs" style={{ marginTop: 4 }}>Quedan {money(r.left)}</div>}
            </div>
          ))}
        </div>
        {B.unbudgeted > 0 && <p className="faint small" style={{ margin: '10px 0 0' }}>{money(B.unbudgeted)} gastados en categorías sin límite.</p>}
        <div className="row wrap mt">
          <button className="btn btn-sm btn-primary" onClick={addBudget}><Plus />Añadir presupuesto</button>
          <button className="btn btn-sm" onClick={() => openSheet(() => <BudgetEdit />)}><Pencil />Editar todos</button>
        </div>
        <p className="faint small" style={{ margin: '10px 0 0' }}>Toca una categoría para cambiar o quitar su límite.</p>
      </> : <Empty e="🎯">Pon un tope mensual a tus categorías y mira cuánto te queda en cada una.
        <div className="row wrap mt" style={{ justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={addBudget}><Plus />Añadir presupuesto</button>
          <button className="btn" onClick={() => openSheet(() => <BudgetEdit />)}>Poner varios a la vez</button>
        </div></Empty>}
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
      <div className="row wrap mt">
        <button className="btn btn-sm" onClick={() => openSheet(() => <FixedNew />)}><Plus />Gasto fijo</button>
        <button className="btn btn-sm" onClick={() => openSheet(() => <DebtForm />)}><Plus />Deuda o cobro</button>
      </div>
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

/* anillo que se llena al entrar (con «reducir movimiento» aparece ya lleno) */
function GoalRing({ pct, color }) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? pct : 0);
  useEffect(() => { const t = setTimeout(() => setV(pct), 60); return () => clearTimeout(t); }, [pct]);
  return <Ring pct={v} color={color} className="goal-ring" />;
}

function goalState(a, g) {
  if (g.done) return ['green', 'Meta cumplida'];
  if (a.goalDate) return g.late ? ['red', 'La fecha ya pasó'] : g.onTrack ? ['green', 'Vas bien'] : ['gold', 'Vas atrasado'];
  return g.pace > 0 ? ['', 'Avanzando'] : ['', 'Sin aportes recientes'];
}
/** «marzo de 2031», para usarlo a mitad de frase */
const inMonth = ym => monthLabel(ym).toLowerCase().replace(' ', ' de ');

function GoalCard({ a, bal }) {
  const g = goalPlan(a); const intr = monthlyInterest(a);
  const pct = g.done ? 100 : Math.max(0, Math.floor(bal / a.goal * 100));
  const [tone, text] = goalState(a, g);
  const needed = !g.done && !g.late ? g.needed : null;
  const top = Math.max(g.pace, needed || 0, 0.01);
  const line = (label, v, color) => <><span className="muted">{label}</span><Bar pct={v / top * 100} color={color} /><b className="num">{money(v)}</b></>;
  return (
    <div className="goal-card" {...tap(() => openSheet(() => <AccountForm id={a.id} />))}>
      <div className="goal-top">
        <GoalRing pct={pct} color={a.color} />
        <div className="grow">
          <div className="goal-name"><Ico e={a.icon} size={15} className="faint" /><span>{a.name}</span></div>
          <div className="num goal-v">{money(bal)}</div>
          <div className="faint xs">de {money(a.goal)}{g.done ? '' : ` · faltan ${money(g.left)}`}</div>
        </div>
      </div>
      <div className="row wrap" style={{ gap: 6 }}><span className={'pill ' + tone}>{tone === 'green' ? <Check /> : tone ? <TriangleAlert /> : null}{text}</span>{a.goalDate && !g.done && <span className="pill">Para el {fmtDate(a.goalDate)}</span>}</div>
      {!g.done && (needed !== null
        ? <div className="goal-pace" aria-label="Ritmo mensual">{line('Aportas', g.pace, g.onTrack ? 'var(--pos)' : 'var(--gold)')}{line('Necesitas', needed, 'var(--text-3)')}<small className="faint">Promedio al mes</small></div>
        : <div className="faint xs">{g.pace > 0 ? <>Aportas <b className="num">{money(g.pace)}</b> al mes{g.eta ? `: llegarías en ${inMonth(g.eta.slice(0, 7))}` : ''}</> : 'Sin aportes en los últimos 3 meses'}</div>)}
      {intr > 0 && <div className="faint xs">Gana ≈ {money(intr)} al mes</div>}
    </div>
  );
}

function Metas() {
  const metas = S.accounts.filter(a => a.kind === 'meta' && a.goal > 0);
  const noGoal = S.accounts.filter(a => a.kind === 'meta' && !(a.goal > 0));
  const b = balances();
  const target = r2(metas.reduce((x, a) => x + a.goal, 0));
  const saved = r2(metas.reduce((x, a) => x + Math.min(a.goal, Math.max(0, b[a.id])), 0));
  const newMeta = () => openSheet(() => <AccountForm />);
  return (
    <BlurFade delay={0.15}><div className="card">
      <h2>Metas con plan {metas.length > 0 && <button className="btn btn-sm end" onClick={newMeta}><Plus />Meta</button>}</h2>
      {metas.length ? <>
        <div className="row between small" style={{ marginBottom: 8 }}><span>Llevas <b className="num">{money(saved)}</b> de <b className="num">{money(target)}</b></span><span className="num muted">{Math.floor(saved / target * 100)}%</span></div>
        <Bar pct={saved / target * 100} height={10} color="var(--pos)" />
        <div className="goal-grid">{metas.map(a => <GoalCard key={a.id} a={a} bal={b[a.id]} />)}</div>
      </> : <Empty e="🎯">Ponle un monto objetivo y una fecha a una meta y aquí verás cuánto aportar cada mes.
        <div className="row wrap mt" style={{ justifyContent: 'center' }}><button className="btn btn-primary" onClick={newMeta}><Plus />Nueva meta</button><button className="btn" onClick={() => go('cuentas')}>Ir a Cuentas</button></div></Empty>}
      {noGoal.length > 0 && <><div className="group-label">Sin monto objetivo: toca una para ponérselo</div>
        <div className="chips">{noGoal.map(a => <button key={a.id} className="chip" onClick={() => openSheet(() => <AccountForm id={a.id} />)}><Ico e={a.icon} />{a.name} <small className="num">{money(b[a.id])}</small></button>)}</div></>}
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
