/* Elegir un nombre ya registrado con un clic (cmdk, como la paleta de comandos; sin ventana flotante para que
   funcione igual dentro de las hojas). «Añadir nuevo» solo aparece si lo que escribes no existe. */
import { useState } from 'react';
import { Ellipsis, Plus, Search } from 'lucide-react';
import { Command } from 'cmdk';
import { norm, colorFor, initials } from '@/core/core.js';
import { Ico } from '@/lib/icons.jsx';

const Mark = ({ x }) => x.ico
  ? <span className="np-ico"><Ico e={x.ico} size={15} /></span>
  : <span className="avatar np-av" style={{ background: colorFor(x.name) }}>{initials(x.name)}</span>;

/** items: [{ id, name, sub?, ico? }] · value: nombre elegido (vacío = muestra la lista) */
export function NamePicker({ items, value, onPick, onCreate, onClear, placeholder = 'Busca o escribe un nombre nuevo', autoFocus }) {
  const [q, setQ] = useState('');
  const [changing, setChanging] = useState(false);
  const [all, setAll] = useState(false);
  if (value && !changing) {
    const known = items.find(x => norm(x.name) === norm(value));
    return (
      <div className="np-picked">
        <Mark x={known || { name: value }} />
        <span className="grow"><b>{value}</b>{!known && <small>Nuevo</small>}</span>
        {onClear && <button type="button" className="btn btn-sm btn-ghost" onClick={onClear}>Quitar</button>}
        <button type="button" className="btn btn-sm" onClick={() => setChanging(true)}>Cambiar</button>
      </div>
    );
  }
  const nq = norm(q).trim();
  const list = items.filter(x => !nq || norm(x.name).includes(nq));
  const exact = items.some(x => norm(x.name).trim() === nq);
  // sin desplazamiento propio (atrapaba el dedo dentro de la hoja): pocos nombres y «Ver todos»
  const short = !nq && !all && list.length > 6;
  const shown = short ? list.slice(0, 5) : list;
  const done = fn => { setQ(''); setChanging(false); fn(); };
  return (
    // Enter elige dentro de la lista: no debe avanzar además el formulario que la contiene
    <div className="np" onKeyDown={e => { if (e.key === 'Enter') e.stopPropagation(); }}>
      <Command shouldFilter={false} label={placeholder}>
        <div className="np-in"><Search size={15} /><Command.Input autoFocus={autoFocus} value={q} onValueChange={setQ} placeholder={placeholder} /></div>
        <Command.List className="np-list">
          {!list.length && !nq && <p className="np-empty">Aún no hay nombres registrados. Escribe uno para añadirlo.</p>}
          {shown.map(x => (
            <Command.Item key={x.id} value={x.id} onSelect={() => done(() => onPick(x))}>
              <Mark x={x} /><span className="grow">{x.name}</span>{x.sub && <small>{x.sub}</small>}
            </Command.Item>
          ))}
          {short && (
            <Command.Item value="__all" onSelect={() => setAll(true)}>
              <span className="np-ico"><Ellipsis size={15} /></span><span className="grow">Ver todos ({list.length})</span>
            </Command.Item>
          )}
          {nq && !exact && (
            <Command.Item value="__new" onSelect={() => done(() => onCreate(q.trim()))}>
              <span className="np-ico"><Plus size={15} /></span><span className="grow">Añadir nuevo: «{q.trim()}»</span>
            </Command.Item>
          )}
        </Command.List>
      </Command>
    </div>
  );
}
