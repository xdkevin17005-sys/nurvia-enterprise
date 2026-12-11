import { useRef, useState } from 'react';
import { Plus, X, ArrowUp, RefreshCw, Download, Upload } from 'lucide-react';
import { S, GROUPS, SRC_TYPES, uid, num, save, todayISO, ymOf, defaults, replaceState } from '@/core/core.js';
import { SY, syncState, syncNow, connectSync, disconnectSync } from '@/core/sync.js';
import { useData, toast } from '@/lib/app-state.js';
import { Ico } from '@/lib/icons.jsx';
import { BlurFade } from '@/components/kit.jsx';

/* Campo que guarda al salir (igual que antes: on change) */
function F({ value, onCommit, ...rest }) {
  return <input key={String(value)} defaultValue={value} onBlur={e => { if (e.target.value !== String(value ?? '')) onCommit(e.target.value); }} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} {...rest} />;
}

export default function Ajustes() {
  useData();
  const fileRef = useRef(null);
  const [repo, setRepo] = useState('xdkevin17005-sys/nurvia-data');
  const [token, setToken] = useState('');
  const totalPct = S.rules.filter(r => r.on).reduce((a, r) => a + Number(r.pct || 0), 0);
  const AccSel = ({ value, onChange }) => <select value={value} onChange={e => onChange(e.target.value)} aria-label="Cuenta">{S.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select>;
  const set = (item, k, v) => {
    if (k === 'pct' || k === 'amount') item[k] = Math.max(0, num(v));
    else if (k === 'day') item[k] = Math.min(31, Math.max(1, parseInt(v) || 1));
    else item[k] = v;
    save();
  };
  const del = (k, id) => { S[k] = S[k].filter(x => x.id !== id); save(); };
  const up = id => { const i = S.rules.findIndex(r => r.id === id); if (i > 0) { [S.rules[i - 1], S.rules[i]] = [S.rules[i], S.rules[i - 1]]; save(); } };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `nurvia-copia-${todayISO()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Copia descargada');
  };
  const importData = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data || !Array.isArray(data.tx) || !Array.isArray(data.accounts)) throw new Error('formato');
      if (!confirm('Esto reemplaza los datos de este dispositivo con la copia. ¿Continuar?')) return;
      replaceState({ ...defaults(), ...data }); save(); toast('Copia importada');
    } catch { toast('Ese archivo no es una copia válida'); }
    e.target.value = '';
  };
  const reset = () => { if (confirm('¿Eliminar todos los datos de este dispositivo? Te recomendamos hacer una copia antes.') && confirm('¿Confirmas? Esta acción no se puede deshacer.')) { const d = defaults(); d.month = ymOf(todayISO()); replaceState(d); save(); toast('Datos borrados'); } };

  return (
    <div className="page">
      <div className="page-head"><div><h1>Ajustes</h1><p>Reglas, fuentes y categorías</p></div></div>
      <div className="grid grid-2">
        <div className="grid" style={{ alignContent: 'start' }}>
          <BlurFade><div className="card">
            <h2>Págate primero <span className={'pill end ' + (totalPct > 100 ? 'red' : 'green')}>{totalPct}% del ingreso</span></h2>
            <p className="muted small" style={{ marginTop: -6 }}>Cada vez que recibes dinero, la app sugiere enviar estos porcentajes a tus metas. El porcentaje restante se reparte entre tus metas personales según la prioridad del mes.</p>
            {S.rules.map((r, i) => (
              <div className="set-row" key={r.id}>
                <F value={r.name} onCommit={v => set(r, 'name', v)} aria-label="Nombre" />
                <F value={r.pct} onCommit={v => set(r, 'pct', v)} type="number" inputMode="decimal" min="0" max="100" aria-label="Porcentaje" />
                <AccSel value={r.accountId} onChange={v => set(r, 'accountId', v)} />
                <span className="row" style={{ gap: 2 }}>
                  {i > 0 && <button className="del-btn" onClick={() => up(r.id)} aria-label="Subir prioridad"><ArrowUp /></button>}
                  <button className="del-btn" onClick={() => del('rules', r.id)} aria-label="Eliminar"><X /></button>
                </span>
              </div>
            ))}
            <button className="btn btn-sm" onClick={() => { S.rules.push({ id: uid(), name: 'Nueva regla', pct: 5, accountId: 'principal', on: true }); save(); }}><Plus />Regla</button>
          </div></BlurFade>
          <BlurFade delay={0.05}><div className="card">
            <h2>Fuentes de ingreso</h2>
            <p className="muted small" style={{ marginTop: -6 }}>Las fuentes fijas con monto aparecen en «Ingresos fijos» para registrarlas rápidamente.</p>
            {S.sources.map(s => (
              <div className="set-row src" key={s.id}>
                <F value={s.name} onCommit={v => set(s, 'name', v)} aria-label="Nombre" />
                <select value={s.type} onChange={e => set(s, 'type', e.target.value)} aria-label="Tipo">{Object.entries(SRC_TYPES).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select>
                <F value={s.amount || ''} onCommit={v => set(s, 'amount', v)} type="number" inputMode="decimal" placeholder="$" aria-label="Monto" />
                <button className="del-btn" onClick={() => del('sources', s.id)} aria-label="Eliminar"><X /></button>
              </div>
            ))}
            <button className="btn btn-sm" onClick={() => { S.sources.push({ id: uid(), name: 'Nueva fuente', type: 'variable', amount: 0 }); save(); }}><Plus />Fuente</button>
          </div></BlurFade>
        </div>
        <div className="grid" style={{ alignContent: 'start' }}>
          <BlurFade delay={0.08}><div className="card">
            <h2>Categorías de gasto</h2>
            {S.categories.map(c => (
              <div className="set-row cat" key={c.id} style={{ gridTemplateColumns: '38px 1fr 140px auto' }}>
                <span className="tx-ico" style={{ width: 38, height: 38 }}><Ico e={c.icon} /></span>
                <F value={c.name} onCommit={v => set(c, 'name', v.trim() || c.name)} aria-label="Nombre" />
                <select value={c.group} onChange={e => set(c, 'group', e.target.value)} aria-label="Grupo">{Object.entries(GROUPS).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select>
                <button className="del-btn" onClick={() => del('categories', c.id)} aria-label="Eliminar"><X /></button>
              </div>
            ))}
            <button className="btn btn-sm" onClick={() => { S.categories.push({ id: uid(), name: 'Nueva', group: 'necesario', icon: '🏷️' }); save(); }}><Plus />Categoría</button>
          </div></BlurFade>
          <BlurFade delay={0.1}><div className="card">
            <h2>Gastos fijos</h2>
            <p className="muted small" style={{ marginTop: -6 }}>Aparecen cada mes en Inicio para registrar su pago rápidamente.</p>
            {S.fixedExp.map(f => (
              <div className="set-row" key={f.id} style={{ gridTemplateColumns: '1fr 84px 64px auto' }}>
                <F value={f.name} onCommit={v => set(f, 'name', v)} aria-label="Nombre" />
                <F value={f.amount} onCommit={v => set(f, 'amount', v)} type="number" inputMode="decimal" aria-label="Monto" />
                <F value={f.day} onCommit={v => set(f, 'day', v)} type="number" min="1" max="31" aria-label="Día" />
                <button className="del-btn" onClick={() => del('fixedExp', f.id)} aria-label="Eliminar"><X /></button>
              </div>
            ))}
            <button className="btn btn-sm" onClick={() => { S.fixedExp.push({ id: uid(), name: 'Nuevo gasto fijo', amount: 0, categoryId: 'c-servicios', day: S.cutDay }); save(); }}><Plus />Gasto fijo</button>
          </div></BlurFade>
          <BlurFade delay={0.12}><div className="card">
            <h2>Inicio de mes</h2>
            <p className="muted small" style={{ marginTop: -6 }}>El periodo mensual inicia el día <b>{S.cutDay}</b>: por ejemplo, del {S.cutDay} de diciembre al {S.cutDay - 1} de enero corresponde a diciembre. Ese día Inicio comienza desde cero y el mes anterior queda disponible en Informes.</p>
            <label className="field" style={{ maxWidth: 140 }}><span>Día de inicio</span>
              <F value={S.cutDay} type="number" min="1" max="28" onCommit={v => { S.cutDay = Math.min(28, Math.max(1, parseInt(v) || 5)); S.month = ymOf(todayISO()); save(); }} /></label>
          </div></BlurFade>
          <BlurFade delay={0.14}><div className="card">
            <h2>Sincronización {SY ? <span className={'pill end ' + (syncState === 'err' ? 'red' : 'green')}>{syncState === 'err' ? 'Con error' : 'Activa'}</span> : <span className="pill end">Apagada</span>}</h2>
            {SY ? <>
              <p className="muted small" style={{ marginTop: -6 }}>Guardando en <b>{SY.repo}</b> (privado). Última vez: {SY.last ? new Date(SY.last).toLocaleString('es-EC') : 'nunca'}. Cada cambio se sube solo y al abrir la app se baja lo nuevo de tus otros dispositivos.</p>
              <div className="row wrap"><button className="btn btn-sm btn-primary" onClick={() => syncNow(true)}><RefreshCw />Sincronizar ahora</button><button className="btn btn-sm" onClick={() => { if (confirm('¿Desconectar la sincronización en este dispositivo? Tus datos se quedan aquí.')) disconnectSync(); }}>Desconectar</button></div>
            </> : <>
              <p className="muted small" style={{ marginTop: -6 }}>Sincroniza tu teléfono, tu computadora y Claude con los mismos datos. Se guardan en un repositorio privado de tu GitHub.</p>
              <ol className="muted small" style={{ paddingLeft: 18, margin: '6px 0 14px' }}>
                <li>Abre <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">crear token de GitHub</a>.</li>
                <li>Nombre NURVIA, vencimiento 1 año, Only select repositories, nurvia-data.</li>
                <li>Permissions, Repository, Contents: Read and write. Generate token.</li>
                <li>Copia el token y pégalo aquí (una vez en cada dispositivo).</li>
              </ol>
              <label className="field"><span>Repositorio</span><input value={repo} onChange={e => setRepo(e.target.value)} /></label>
              <label className="field"><span>Token</span><input type="password" autoComplete="off" placeholder="github_pat_…" value={token} onChange={e => setToken(e.target.value)} /></label>
              <button className="btn btn-sm btn-primary" onClick={() => { if (!repo.trim() || !token.trim()) return toast('Ingresa el repositorio y el token'); connectSync(repo.trim(), token.trim()); setToken(''); }}>Conectar</button>
            </>}
          </div></BlurFade>
          <BlurFade delay={0.16}><div className="card">
            <h2>Tus datos</h2>
            <p className="muted small" style={{ marginTop: -6 }}>Los datos se guardan en este dispositivo. Haz una copia de seguridad periódicamente o úsala para transferir tus datos a otro equipo.</p>
            <div className="row wrap">
              <button className="btn btn-sm btn-primary" onClick={exportData}><Download />Exportar copia</button>
              <button className="btn btn-sm" onClick={() => fileRef.current?.click()}><Upload />Importar copia</button>
              <button className="btn btn-sm btn-danger" onClick={reset}>Borrar todo</button>
              <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importData} />
            </div>
          </div></BlurFade>
        </div>
      </div>
    </div>
  );
}
