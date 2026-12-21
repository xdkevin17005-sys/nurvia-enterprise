import { useEffect, useState } from 'react';
import { AnimatePresence, motion, LayoutGroup } from 'motion/react';
import { Toaster } from 'sonner';
import { Search, Plus, Cloud, Target, ChartColumn, List, Settings, ArrowDownLeft, ShoppingBag, CircleCheck, RefreshCw, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { S, project, money, balances, totalOwn, pendingCash, r2 } from '@/core/core.js';
import { SY, syncState, syncNow, startSync, setSyncNotifier } from '@/core/sync.js';
import { useUI, useData, go, openSheet, toast, useIsland, useMedia } from '@/lib/app-state.js';
import { Ico } from '@/lib/icons.jsx';
import SheetHost from '@/components/Sheet.jsx';
import { NAV, openPalette } from '@/sheets/palette.jsx';
import { startWizard } from '@/sheets/wizard.jsx';
import { QuickMenu, DistPlan } from '@/sheets/forms.jsx';
import Inicio from '@/views/Inicio.jsx';
import Ajustes from '@/views/Ajustes.jsx';
import { Cuentas, Clientes, Proyecto, Deudas, Informes, Movimientos } from '@/views/Views.jsx';
import Plan from '@/views/Plan.jsx';

const VIEWS = { inicio: Inicio, cuentas: Cuentas, clientes: Clientes, proyecto: Proyecto, deudas: Deudas, plan: Plan, informes: Informes, movimientos: Movimientos, ajustes: Ajustes };
const SPRING = { type: 'spring', bounce: 0, duration: 0.45 };

function Brand() {
  return <div className="brand"><img className="brand-mark" src="icon.svg" alt="" /><span className="brand-name">NURVIA<small>Enterprise</small></span></div>;
}

function Sidebar({ view, mini, onToggle }) {
  return (
    <aside className="sidebar">
      <Brand />
      <button className="side-search" onClick={openPalette} title="Buscar (Ctrl K)"><Search size={15} /><span>Buscar o comando</span> <kbd>Ctrl K</kbd></button>
      <LayoutGroup id="side">
        {NAV.map(n => {
          const active = view === n.v || view === n.also;
          return (
            <button key={n.v} className={'nav-item ' + (active ? 'active' : '')} onClick={() => go(n.v)} aria-current={active ? 'page' : undefined} title={mini ? n.name : undefined}>
              {active && <motion.span layoutId="side-pill" className="pill-bg" transition={{ type: 'spring', bounce: 0.12, duration: 0.42 }} />}
              <Ico e={n.ico} size={17} /><span>{n.name}</span>
            </button>
          );
        })}
      </LayoutGroup>
      <div className="side-foot">
        <button className="side-toggle" onClick={onToggle} title={mini ? 'Mostrar barra lateral' : 'Ocultar barra lateral'} aria-label={mini ? 'Mostrar barra lateral' : 'Ocultar barra lateral'}>{mini ? <PanelLeftOpen /> : <PanelLeftClose />}<span>Ocultar menú</span></button>
        <button className="btn btn-primary btn-block" onClick={() => openSheet(() => <QuickMenu />)} title="Registrar"><Plus /><span className="lbl">Registrar</span></button>
      </div>
    </aside>
  );
}

function TabBar({ view }) {
  const mob = NAV.slice(0, 4);
  const item = n => {
    const active = view === n.v || view === n.also;
    return (
      <button key={n.v} className={'tab-item ' + (active ? 'active' : '')} onClick={() => go(n.v)} aria-current={active ? 'page' : undefined}>
        {active && <motion.span layoutId="tab-pill" className="pill-bg" transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }} />}
        <Ico e={n.ico} /><span>{n.name}</span>
      </button>
    );
  };
  return (
    <nav className="tabbar" aria-label="Navegación">
      {item(mob[0])}{item(mob[1])}
      <motion.button className="tab-fab" whileTap={{ scale: 0.9 }} onClick={() => openSheet(() => <QuickMenu />)} aria-label="Registrar"><Plus /></motion.button>
      {item(mob[2])}{item(mob[3])}
    </nav>
  );
}

function TopBar() {
  return (
    <header className="topbar">
      <Brand />
      <div className="topbar-actions">
        <button className="icon-btn" onClick={openPalette} aria-label="Buscar"><Search /><span className="ib-lbl">Buscar</span></button>
        <SyncButton />
        <button className="icon-btn" onClick={() => go('plan')} aria-label="Plan"><Target /><span className="ib-lbl">Plan</span></button>
        <button className="icon-btn" onClick={() => go('informes')} aria-label="Informes"><ChartColumn /><span className="ib-lbl">Informes</span></button>
        <button className="icon-btn" onClick={() => go('movimientos')} aria-label="Historial"><List /><span className="ib-lbl">Historial</span></button>
        <button className="icon-btn" onClick={() => go('ajustes')} aria-label="Ajustes"><Settings /><span className="ib-lbl">Ajustes</span></button>
      </div>
    </header>
  );
}
function SyncButton() {
  useData();
  const color = { ok: 'var(--pos)', busy: 'var(--warn)', err: 'var(--neg)' }[syncState];
  return (
    <button className="icon-btn" onClick={() => (SY ? syncNow(true) : go('ajustes'))} aria-label="Sincronización" style={color ? { color } : undefined}>
      {syncState === 'busy' ? <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }} style={{ display: 'grid' }}><RefreshCw /></motion.span> : <Cloud />}<span className="ib-lbl">Nube</span>
    </button>
  );
}

/* Isla flotante en PC: compacta, se expande al pasar el ratón y muestra los avisos. */
if (localStorage.getItem('nurvia-big') === '1') document.documentElement.classList.add('big');
const SYNC_TXT = { off: 'Guardado en este dispositivo', idle: 'Sincronizado', ok: 'Sincronizado', busy: 'Sincronizando', err: 'Error al sincronizar' };
function Island() {
  useData();
  const { msg, n } = useIsland();
  const [open, setOpen] = useState(false);
  const b = balances();
  const total = totalOwn(b);
  const pend = r2(pendingCash().reduce((a, t) => a + t.amount, 0));
  const metas = r2(S.accounts.filter(a => a.kind === 'meta').reduce((a, m) => a + b[m.id], 0));
  const mode = msg ? 'msg' : open ? 'open' : 'compact';
  return (
    <div className="island-wrap" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)} onFocus={() => setOpen(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <motion.div layout className="island" style={{ borderRadius: mode === 'open' ? 22 : 99 }} transition={{ type: 'spring', bounce: 0.22, duration: 0.5 }} role="status" aria-live="polite" tabIndex={0}>
        <AnimatePresence mode="popLayout" initial={false}>
          {mode === 'msg' && (
            <motion.div key={'m' + n} className="isl-msg" initial={{ opacity: 0, filter: 'blur(6px)', scale: 0.9 }} animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }} exit={{ opacity: 0, filter: 'blur(6px)', scale: 0.95 }} transition={SPRING}>
              <CircleCheck />{msg}
            </motion.div>
          )}
          {mode === 'compact' && (
            <motion.div key="c" className="isl-compact" initial={{ opacity: 0, filter: 'blur(6px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, filter: 'blur(6px)' }} transition={SPRING}>
              <span className={'isl-dot ' + (syncState === 'idle' ? 'ok' : syncState)} />
              <span className="num" style={{ fontWeight: 500 }}>{money(total)}</span>
              {pend > 0 ? <span className="pill gold" style={{ height: 20 }}>{money(pend)} por asignar</span> : <span className="faint">{SYNC_TXT[syncState]}</span>}
            </motion.div>
          )}
          {mode === 'open' && (
            <motion.div key="o" className="isl-expanded" initial={{ opacity: 0, filter: 'blur(8px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, filter: 'blur(8px)' }} transition={SPRING}>
              <div className="row between small"><span className="faint">Patrimonio neto</span><span className="row" style={{ gap: 6 }}><span className={'isl-dot ' + (syncState === 'idle' ? 'ok' : syncState)} /><span className="faint">{SYNC_TXT[syncState]}</span></span></div>
              <div className="isl-grid">
                <div><b className="num">{money(total)}</b><span>Total</span></div>
                <div><b className="num">{money(b.principal ?? 0)}</b><span>Banco</span></div>
                <div><b className="num">{money(metas)}</b><span>En metas</span></div>
              </div>
              <div className="isl-acts">
                <button onClick={() => startWizard('income')}><ArrowDownLeft />Ingreso</button>
                <button onClick={() => startWizard('expense')}><ShoppingBag />Gasto</button>
                {pend > 0 ? <button onClick={() => openSheet(() => <DistPlan />)}><Ico e="🎯" />Asignar</button> : <button onClick={openPalette}><Search />Buscar</button>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export default function App() {
  const { view, projectId } = useUI();
  const desk = useMedia('(min-width: 900px)');
  const [mini, setMini] = useState(() => localStorage.getItem('nurvia-side') === 'min');
  const toggleSide = () => setMini(v => { localStorage.setItem('nurvia-side', v ? 'full' : 'min'); return !v; });
  const V = VIEWS[view] || Inicio;

  useEffect(() => {
    setSyncNotifier(m => toast(m));
    startSync();
    const onKey = e => {
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) { e.preventDefault(); openPalette(); }
    };
    document.addEventListener('keydown', onKey);
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const name = view === 'proyecto' ? (project(projectId)?.name || 'Proyecto') : NAV.find(n => n.v === view)?.name || '';
    document.title = `NURVIA · ${name}`;
  }, [view, projectId]);

  return (
    <div className={'shell ' + (mini ? 'side-min' : '')}>
      <Sidebar view={view} mini={mini} onToggle={toggleSide} />
      <main className="main">
        <TopBar />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view + ':' + (view === 'proyecto' ? projectId : '')}
            initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -6, filter: 'blur(4px)', transition: { duration: 0.14 } }}
            transition={SPRING}
          >
            <V />
          </motion.div>
        </AnimatePresence>
      </main>
      <TabBar view={view} />
      <Island />
      <SheetHost />
      <Toaster theme="dark" position={desk ? 'bottom-right' : 'top-center'} offset={desk ? 20 : 64} toastOptions={{ style: { background: 'rgba(44,44,46,.92)', color: '#fff', border: 0, borderRadius: 14, backdropFilter: 'blur(20px)', fontFamily: 'var(--font)' } }} />
    </div>
  );
}
