/* Piezas pequeñas compartidas por todas las pantallas. */
import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'motion/react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { S, money, txInfo, monthLabel, periodRange, shiftMonth, save } from '@/core/core.js';
import { Ico } from '@/lib/icons.jsx';
import { closeSheet, openSheet } from '@/lib/app-state.js';
import { TxDetail } from '@/sheets/forms.jsx';

/* Número de dinero animado: adaptado de NumberTicker (Magic UI).
   Arranca desde el último valor que mostró, así un cambio de saldo se ve como un conteo corto. */
const lastShown = {};
export function MoneyTicker({ value, id, className }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const start = id && id in lastShown ? lastShown[id] : (reduce ? value : 0);
  const mv = useMotionValue(start);
  const spring = useSpring(mv, { damping: 40, stiffness: 140, mass: 0.9 });
  useEffect(() => { mv.set(value); if (id) lastShown[id] = value; }, [value, id, mv]);
  useEffect(() => spring.on('change', v => { if (ref.current) ref.current.textContent = money(Math.round(v * 100) / 100); }), [spring]);
  return <span ref={ref} className={'num ' + (className || '')}>{money(start)}</span>;
}

export function TxRow({ t }) {
  const i = txInfo(t);
  return (
    <div className="tx" role="button" tabIndex={0} onClick={() => openSheet(() => <TxDetail id={t.id} />)} onKeyDown={e => e.key === 'Enter' && openSheet(() => <TxDetail id={t.id} />)}>
      <div className={'tx-ico ' + i.tone}><Ico e={i.ico} /></div>
      <div className="tx-main"><div className="tx-title">{i.title}</div><div className="tx-sub">{i.sub}</div></div>
      <div className={'tx-amt num ' + i.tone}>{i.amt}</div>
    </div>
  );
}

export function Empty({ e, children }) {
  return <div className="empty"><span className="big"><Ico e={e} /></span>{children}</div>;
}

export function MonthNav() {
  const step = d => { S.month = shiftMonth(S.month, d); save(); };
  return (
    <span className="month-nav" title={periodRange(S.month)}>
      <button onClick={() => step(-1)} aria-label="Mes anterior"><ChevronLeft /></button>
      <span>{monthLabel(S.month)}</span>
      <button onClick={() => step(1)} aria-label="Mes siguiente"><ChevronRight /></button>
    </span>
  );
}

/** control segmentado con fondo que se desliza (layoutId de Motion) */
export function Seg({ id, value, options, onChange }) {
  return (
    <div className="seg" role="tablist">
      {options.map(([k, label]) => (
        <button key={k} role="tab" aria-selected={value === k} className={value === k ? 'active' : ''} onClick={() => onChange(k)}>
          {value === k && <motion.span layoutId={'seg-' + id} className="seg-bg" transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }} />}
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

export function SheetHead({ children }) {
  return (
    <div className="sheet-head">
      <h3 className="sheet-title" id="sheet-title">{children}</h3>
      <button className="icon-btn" onClick={closeSheet} aria-label="Cerrar"><X /></button>
    </div>
  );
}

export function Bar({ pct, color, height }) {
  const reduce = useReducedMotion();
  return (
    <div className="bar" style={height ? { height } : undefined}>
      <motion.span initial={reduce ? false : { width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, pct || 0))}%` }} transition={{ type: 'spring', bounce: 0, duration: 0.9 }} style={color ? { background: color } : undefined} />
    </div>
  );
}

/** entrada escalonada de las tarjetas de una vista (BlurFade de Magic UI, con resorte) */
export { BlurFade } from '@/components/ui/blur-fade.jsx';
