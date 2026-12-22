/* Buscador y comandos (cmdk). También entiende «gasté 5 en comida». */
import { useState } from 'react';
import { Command } from 'cmdk';
import { Search } from 'lucide-react';
import { S, money, norm, parseSay, momAccount, momState, clientPending, projectStats, balances, debtStats, sortTx, fmtDay, cat, src, client, project } from '@/core/core.js';
import { syncNow, SY } from '@/core/sync.js';
import { openSheet, closeSheet, go } from '@/lib/app-state.js';
import { Ico } from '@/lib/icons.jsx';
import { startWizard } from '@/sheets/wizard.jsx';
import { JobForm, FixedIncome, DistPlan, ProjectForm, ClientForm, DebtForm, AccountForm, ClientDetail, DebtDetail, TxDetail, SayConfirm } from '@/sheets/forms.jsx';

export const NAV = [
  { v: 'inicio', ico: '🏠', name: 'Inicio' },
  { v: 'cuentas', ico: '🏦', name: 'Cuentas' },
  { v: 'clientes', ico: '👥', name: 'Clientes', also: 'proyecto' },
  { v: 'deudas', ico: '🤝', name: 'Deudas' },
  { v: 'plan', ico: '🎯', name: 'Plan' },
  { v: 'informes', ico: '📊', name: 'Informes' },
  { v: 'movimientos', ico: '🧾', name: 'Historial' },
  { v: 'ajustes', ico: '⚙️', name: 'Ajustes' },
];

export const openPalette = () => openSheet(() => <Palette />);
export const sayConfirm = text => { const r = parseSay(text); if (r) openSheet(() => <SayConfirm r={r} text={text} />); return !!r; };

const COMMANDS = () => [
  { ico: '💸', t: 'Registrar ingreso', k: 'ingreso entrada cobrar', run: () => startWizard('income') },
  { ico: '🛒', t: 'Registrar gasto', k: 'gasto pagar compra', run: () => startWizard('expense') },
  { ico: '💵', t: 'Registrar retiro', k: 'retiro cajero efectivo sacar comision', run: () => startWizard('retiro') },
  ...(momAccount() ? [{ ico: '👩', t: 'Me transfirió mi madre', k: 'mama mami madre transferencia', run: () => startWizard('mom') }] : []),
  { ico: '⇄', t: 'Transferir dinero entre cuentas', k: 'transferir meta mover', run: () => startWizard('transfer') },
  { ico: '📌', t: 'Ingresos fijos de hoy', k: 'fijos tania yomaira paola', run: () => openSheet(() => <FixedIncome />) },
  { ico: '🎯', t: 'Asignar ingresos a metas', k: 'repartir efectivo pagate primero distribuir', run: () => openSheet(() => <DistPlan />) },
  { ico: '🧩', t: 'Nuevo trabajo único', k: 'trabajo unico cliente encargo', run: () => openSheet(() => <JobForm />) },
  { ico: '📁', t: 'Nuevo proyecto', k: 'curso proyecto crear', run: () => openSheet(() => <ProjectForm />) },
  { ico: '👤', t: 'Nuevo cliente', k: 'cliente crear', run: () => openSheet(() => <ClientForm />) },
  { ico: '🤝', t: 'Nueva deuda o préstamo', k: 'deuda prestamo debo', run: () => openSheet(() => <DebtForm />) },
  { ico: '🎯', t: 'Nueva meta', k: 'meta subcuenta ahorro', run: () => openSheet(() => <AccountForm />) },
  ...(SY ? [{ ico: '☁️', t: 'Sincronizar ahora', k: 'nube sync sincronizar', run: () => { closeSheet(); syncNow(true); } }] : []),
  ...NAV.map(n => ({ ico: n.ico, t: `Ir a ${n.name}`, k: 'ir abrir ver ' + n.v, run: () => go(n.v) })),
];

/** resultados agrupados para un texto: lo usan la paleta y la barra de búsqueda de Inicio */
export function searchGroups(q, { commands = true } = {}) {
  const n = norm(q).trim();
  const hit = txt => !n || norm(txt).includes(n);
  const groups = [];
  if (/\d/.test(n) && /[a-z]{3}/.test(n)) {
    const r = parseSay(q);
    const [ico, what] = !r ? [] : { transfer: ['⇄', 'Sacar de una meta'], income: ['💸', 'Ingreso'], expense: ['🛒', 'Gasto'], withdraw: ['💵', r.forMom ? 'Retiro para mi madre' : 'Retiro para mí'], fromMom: ['👩', 'Transferencia de mi madre'] }[r.kind];
    if (r) groups.push(['Registrar', [{ id: 'say', ico, t: `${what} de ${money(r.amount)}`, sub: 'Revisa y guarda', run: () => openSheet(() => <SayConfirm r={r} text={q} />) }]]);
  }
  if (commands) groups.push(['Comandos', COMMANDS().filter(c => hit(c.t + ' ' + c.k)).slice(0, n ? 6 : 14).map((c, i) => ({ id: 'c' + i, ...c }))]);
  if (n) {
    const b = balances();
    groups.push(['Clientes', S.clients.filter(c => hit(c.name + ' ' + (c.phone || ''))).slice(0, 6).map(c => { const pe = clientPending(c.id).pending; return { id: 'cl' + c.id, ico: '👤', t: c.name, sub: pe ? `Debe ${money(pe)}` : 'Al día', run: () => openSheet(() => <ClientDetail id={c.id} />) }; })]);
    groups.push(['Proyectos', S.projects.filter(p => hit(p.name)).slice(0, 5).map(p => ({ id: 'p' + p.id, ico: '📁', t: p.name, sub: `${p.members.length} clientes · falta ${money(projectStats(p).pending)}`, run: () => go('proyecto', p.id) }))]);
    groups.push(['Cuentas', S.accounts.filter(a => hit(a.name)).slice(0, 4).map(a => ({ id: 'a' + a.id, ico: a.icon, t: a.name, sub: a.id === momAccount()?.id ? momState(b).text : money(b[a.id]), run: () => openSheet(() => <AccountForm id={a.id} />) }))]);
    groups.push(['Deudas y trabajos', S.debts.filter(d => hit(d.person + ' ' + d.concept + ' ' + (d.category || ''))).slice(0, 4).map(d => ({ id: 'd' + d.id, ico: d.job ? '🧩' : '🤝', t: d.person, sub: `${d.dir === 'debo' ? 'Le debes' : 'Te debe'} ${money(debtStats(d).left)}${d.concept ? ' · ' + d.concept : ''}`, run: () => openSheet(() => <DebtDetail id={d.id} />) }))]);
    const txt = t => [t.note, t.merchant, (t.tags || []).join(' '), cat(t.categoryId)?.name, src(t.sourceId)?.name, client(t.clientId)?.name, project(t.projectId)?.name, String(t.amount)].join(' ');
    groups.push(['Movimientos', sortTx(S.tx.filter(t => hit(txt(t)))).slice(0, 6).map(t => ({ id: 't' + t.id, ico: t.type === 'income' ? '💸' : t.type === 'expense' ? '🛒' : '⇄', t: `${cat(t.categoryId)?.name || src(t.sourceId)?.name || client(t.clientId)?.name || t.note || 'Movimiento'} · ${money(t.amount)}`, sub: fmtDay(t.date), run: () => openSheet(() => <TxDetail id={t.id} />) }))]);
  }
  return groups.filter(([, items]) => items.length);
}

function Palette() {
  const [q, setQ] = useState('');
  const groups = searchGroups(q);
  return (
    <Command className="pal" shouldFilter={false} loop>
      <div className="pal-input"><Search /><Command.Input autoFocus value={q} onValueChange={setQ} placeholder="Busca clientes, proyectos, movimientos o un comando" /></div>
      <Command.List>
        <Command.Empty>Sin resultados</Command.Empty>
        {groups.map(([g, items]) => (
          <Command.Group key={g} heading={g}>
            {items.map(it => (
              <Command.Item key={it.id} value={it.id} onSelect={() => { it.run(); }}>
                <span className="ico"><Ico e={it.ico} /></span>
                <span><span>{it.t}</span>{it.sub && <small>{it.sub}</small>}</span>
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
      <p className="faint small" style={{ margin: '12px 4px 0' }}>Escribe, por ejemplo, «Ana me pagó 25» o «gasté 4 en pelo» para registrarlo. Atajo: Ctrl K.</p>
    </Command>
  );
}
