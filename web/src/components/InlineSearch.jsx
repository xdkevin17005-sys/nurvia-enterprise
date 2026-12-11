/* Barra de búsqueda fija de Inicio: completa arriba, se reduce a un ícono al bajar.
   Busca solo cuando dejas de escribir (pausa de 300 ms) y muestra los resultados debajo. */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Search, X, Mic } from 'lucide-react';
import { openVoice } from '@/sheets/voice.jsx';
import { Ico } from '@/lib/icons.jsx';
import { searchGroups } from '@/sheets/palette.jsx';

export default function InlineSearch({ compact }) {
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const box = useRef(null), input = useRef(null);
  // espera a que dejes de escribir antes de buscar
  useEffect(() => { const t = setTimeout(() => setDq(q), 300); return () => clearTimeout(t); }, [q]);
  useEffect(() => {
    const off = e => { if (box.current && !box.current.contains(e.target)) { setOpen(false); if (!q) setExpanded(false); } };
    document.addEventListener('pointerdown', off); return () => document.removeEventListener('pointerdown', off);
  }, [q]);
  useEffect(() => { if (!compact) setExpanded(false); }, [compact]);
  const groups = dq.trim() ? searchGroups(dq, { commands: true }) : [];
  const flat = groups.flatMap(([, items]) => items);
  const pending = q.trim() && q !== dq;
  const run = it => { it.run(); setQ(''); setDq(''); setOpen(false); setExpanded(false); };
  const showBar = !compact || expanded;
  return (
    <div className={'isearch ' + (showBar ? 'is-open' : 'is-icon')} ref={box}>
      <AnimatePresence initial={false} mode="popLayout">
        {showBar ? (
          <motion.label key="bar" className="isearch-bar" initial={{ opacity: 0, width: 44 }} animate={{ opacity: 1, width: '100%' }} exit={{ opacity: 0, width: 44 }} transition={{ type: 'spring', bounce: 0, duration: 0.35 }}>
            <Search size={17} />
            <input ref={input} value={q} autoFocus={expanded} onChange={e => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
              onKeyDown={e => { if (e.key === 'Escape') { setQ(''); setOpen(false); e.currentTarget.blur(); } if (e.key === 'Enter' && flat[0]) run(flat[0]); }}
              placeholder="Buscar o registrar: «gasté 5 en comida»" aria-label="Buscar" />
            {!q && <button className="isearch-mic" onClick={e => { e.preventDefault(); openVoice(); }} aria-label="Dictar un movimiento"><Mic size={18} /></button>}
            {q && <button className="isearch-x" onClick={() => { setQ(''); setDq(''); input.current?.focus(); }} aria-label="Borrar"><X size={15} /></button>}
          </motion.label>
        ) : (
          <motion.button key="ico" className="icon-btn isearch-ico" onClick={() => setExpanded(true)} aria-label="Buscar" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}><Search /></motion.button>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && q.trim() && showBar && (
          <motion.div className="isearch-pop" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }}>
            {pending ? <p className="faint small isearch-empty">Buscando…</p> : groups.length ? groups.map(([g, items]) => (
              <div key={g}>
                <div className="isearch-g">{g}</div>
                {items.map(it => (
                  <button key={it.id} className="isearch-item" onClick={() => run(it)}>
                    <span className="ico"><Ico e={it.ico} /></span>
                    <span className="grow"><span>{it.t}</span>{it.sub && <small>{it.sub}</small>}</span>
                  </button>
                ))}
              </div>
            )) : <p className="faint small isearch-empty">Sin resultados para «{dq}»</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
