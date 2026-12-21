import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, ChevronUp, RefreshCw, Download, Upload } from 'lucide-react';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/animate-ui/components/radix/accordion';
import { S, GROUPS, SRC_TYPES, uid, num, save, todayISO, ymOf, defaults, replaceState, splitWords, parseTagList, reapplyAutoRules, txToCSV } from '@/core/core.js';
import { SY, syncState, syncNow, connectSync, disconnectSync } from '@/core/sync.js';
import { useData, toast, openSheet } from '@/lib/app-state.js';
import { CsvImport } from '@/sheets/csv.jsx';
import { Ico } from '@/lib/icons.jsx';
import { BlurFade } from '@/components/kit.jsx';

/* Eliminar en dos pasos: primero el ícono, luego «Sí, eliminar». */
function ConfirmDel({ onYes, what }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => { if (!ask) return; const t = setTimeout(() => setAsk(false), 5000); return () => clearTimeout(t); }, [ask]);
  return ask
    ? <span className="confirm-del"><button className="btn btn-sm btn-del-yes" onClick={() => { setAsk(false); onYes(); }}>Sí, eliminar</button><button className="btn btn-sm btn-ghost" onClick={() => setAsk(false)}>No</button></span>
    : <button className="del-btn danger" onClick={() => setAsk(true)} aria-label={`Eliminar ${what || ''}`} title="Eliminar"><Trash2 /></button>;
}

/* Sección plegable (Accordion de Animate UI): solo una abierta a la vez. */
function Section({ id, ico, title, summary, children }) {
  return (
    <AccordionItem value={id} className="acc-item">
      <AccordionTrigger className="acc-head hover:no-underline items-center">
        <span className="acc-ico" style={{ display: 'grid', placeItems: 'center', flex: 'none' }}><Ico e={ico} /></span>
        <span className="grow"><b>{title}</b><small>{summary}</small></span>
      </AccordionTrigger>
      <AccordionContent className="acc-body">{children}</AccordionContent>
    </AccordionItem>
  );
}

/* Campo que guarda al salir (igual que antes: on change) */
function F({ value, onCommit, ...rest }) {
  return <input key={String(value)} defaultValue={value} onBlur={e => { if (e.target.value !== String(value ?? '')) onCommit(e.target.value); }} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} {...rest} />;
}

export default function Ajustes() {
  useData();
  const fileRef = useRef(null);
  const [repo, setRepo] = useState('xdkevin17005-sys/nurvia-data');
  const [token, setToken] = useState('');
  const [big, setBig] = useState(() => document.documentElement.classList.contains('big'));
  const toggleBig = () => { const v = !big; document.documentElement.classList.toggle('big', v); localStorage.setItem('nurvia-big', v ? '1' : '0'); setBig(v); };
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
  const csvRef = useRef(null);
  const exportCSV = () => {
    const blob = new Blob([txToCSV()], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `nurvia-movimientos-${todayISO()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('CSV descargado');
  };
  const pickCSV = async e => {
    const f = e.target.files[0]; if (!f) return;
    const text = await f.text(); e.target.value = '';
    if (!text.trim()) return toast('El archivo está vacío');
    openSheet(() => <CsvImport file={text} name={f.name} />);
  };
  const reset = () => { if (confirm('¿Eliminar todos los datos de este dispositivo? Te recomendamos hacer una copia antes.') && confirm('¿Confirmas? Esta acción no se puede deshacer.')) { const d = defaults(); d.month = ymOf(todayISO()); replaceState(d); save(); toast('Datos borrados'); } };

  const fixedOn = S.rules.filter(r => r.on && r.pct > 0);
  return (
    <div className="page">
      <div className="page-head"><div><h1>Ajustes</h1><p>Toca una sección para abrirla</p></div></div>
      <h2 className="sr-only">Secciones de ajustes</h2>
      <BlurFade><Accordion type="single" collapsible className="acc-list">
        <Section id="reglas" ico="🎯" title="Págate primero (ahorro programado)" summary={`${totalPct}% en reglas fijas · ${fixedOn.map(r => r.name).join(', ') || 'sin reglas'}`}>
          <p className="muted small" style={{ marginTop: 0 }}>Cada vez que recibes dinero, la app sugiere enviar estos porcentajes a tus metas. Lo que sobra hasta el 100% se reparte entre tus metas personales según la prioridad del mes. <span className={'pill ' + (totalPct > 100 ? 'red' : 'green')}>{totalPct}% del ingreso</span></p>
          {S.rules.map((r, i) => (
            <div className="set-row" key={r.id}>
              <F value={r.name} onCommit={v => set(r, 'name', v)} aria-label="Nombre" />
              <F value={r.pct} onCommit={v => set(r, 'pct', v)} type="number" inputMode="decimal" min="0" max="100" aria-label="Porcentaje" />
              <AccSel value={r.accountId} onChange={v => set(r, 'accountId', v)} />
              <span className="row" style={{ gap: 2 }}>
                <button className="del-btn move" onClick={() => up(r.id)} disabled={i === 0} style={i === 0 ? { visibility: 'hidden' } : undefined} aria-label="Subir de orden" title="Subir de orden"><ChevronUp /></button>
                <ConfirmDel what={r.name} onYes={() => del('rules', r.id)} />
              </span>
            </div>
          ))}
          <button className="btn btn-sm" onClick={() => { S.rules.push({ id: uid(), name: 'Nueva regla', pct: 5, accountId: 'principal', on: true }); save(); }}><Plus />Regla</button>
        </Section>

        <Section id="fuentes" ico="💸" title="Fuentes de ingreso" summary={`${S.sources.length} fuentes · las fijas con monto salen en «Ingresos fijos»`}>
          <p className="muted small" style={{ marginTop: 0 }}>Las fuentes fijas con monto aparecen en «Ingresos fijos» para registrarlas rápidamente.</p>
          {S.sources.map(s => (
            <div className="set-row src" key={s.id}>
              <F value={s.name} onCommit={v => set(s, 'name', v)} aria-label="Nombre" />
              <select value={s.type} onChange={e => set(s, 'type', e.target.value)} aria-label="Tipo">{Object.entries(SRC_TYPES).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select>
              <F value={s.amount || ''} onCommit={v => set(s, 'amount', v)} type="number" inputMode="decimal" placeholder="$" aria-label="Monto" />
              <ConfirmDel what={s.name} onYes={() => del('sources', s.id)} />
            </div>
          ))}
          <button className="btn btn-sm" onClick={() => { S.sources.push({ id: uid(), name: 'Nueva fuente', type: 'variable', amount: 0 }); save(); }}><Plus />Fuente</button>
        </Section>

        <Section id="categorias" ico="🏷️" title="Categorías de gasto" summary={`${S.categories.length} categorías en 3 grupos`}>
          {S.categories.map(c => (
            <div className="set-row cat" key={c.id} style={{ gridTemplateColumns: '38px 1fr 140px auto' }}>
              <span className="tx-ico" style={{ width: 38, height: 38 }}><Ico e={c.icon} /></span>
              <F value={c.name} onCommit={v => set(c, 'name', v.trim() || c.name)} aria-label="Nombre" />
              <select value={c.group} onChange={e => set(c, 'group', e.target.value)} aria-label="Grupo">{Object.entries(GROUPS).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select>
              <ConfirmDel what={c.name} onYes={() => del('categories', c.id)} />
            </div>
          ))}
          <button className="btn btn-sm" onClick={() => { S.categories.push({ id: uid(), name: 'Nueva', group: 'necesario', icon: '🏷️' }); save(); }}><Plus />Categoría</button>
        </Section>

        <Section id="auto" ico="✨" title="Reglas automáticas" summary={S.autoRules.length ? (n => `${n} ${n === 1 ? 'regla activa' : 'reglas activas'}`)(S.autoRules.filter(r => r.on !== false).length) : 'Clasifican tus gastos solas'}>
          <p className="muted small" style={{ marginTop: 0 }}>Si la nota de un gasto contiene alguna de estas palabras, se le pone la categoría, las etiquetas y el comercio. Funciona al dictar, al registrar y al importar un CSV. Gana la primera regla de la lista.</p>
          {S.autoRules.map(r => (
            <div className="auto-rule" key={r.id}>
              <label className="field"><span>Si dice… (separa con comas)</span><F value={(r.words || []).join(', ')} onCommit={v => { r.words = splitWords(v); save(); }} placeholder="uber, taxi, cabify" /></label>
              <div className="field-row">
                <label className="field"><span>Categoría</span><select value={r.categoryId || ''} onChange={e => { r.categoryId = e.target.value || null; save(); }}><option value="">Sin cambiar</option>{S.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
                <label className="field"><span>Etiquetas</span><F value={(r.tags || []).join(' ')} onCommit={v => { r.tags = parseTagList(v); save(); }} placeholder="trabajo viaje" /></label>
              </div>
              <div className="field-row">
                <label className="field"><span>Comercio</span><F value={r.merchant || ''} onCommit={v => { r.merchant = v.trim(); save(); }} placeholder="Ej: Uber" /></label>
                <div className="auto-rule-foot">
                  <label className="switch-row compact"><span><b>Activa</b></span><input type="checkbox" role="switch" checked={r.on !== false} onChange={e => { r.on = e.target.checked; save(); }} /></label>
                  <ConfirmDel what="esta regla" onYes={() => del('autoRules', r.id)} />
                </div>
              </div>
            </div>
          ))}
          <div className="row wrap">
            <button className="btn btn-sm" onClick={() => { S.autoRules.push({ id: uid(), words: [], categoryId: null, tags: [], merchant: '', on: true }); save(); }}><Plus />Regla</button>
            {S.autoRules.length > 0 && <button className="btn btn-sm" onClick={() => { const n = reapplyAutoRules(); toast(n ? `${n} gastos actualizados` : 'No había nada que cambiar'); }}>Aplicar a gastos ya registrados</button>}
          </div>
        </Section>

        <Section id="fijos" ico="📅" title="Gastos fijos" summary={S.fixedExp.length ? S.fixedExp.map(f => `${f.name} ${f.amount ? '$' + f.amount : ''}`).join(' · ') : 'Ninguno'}>
          <p className="muted small" style={{ marginTop: 0 }}>Aparecen cada mes en Inicio para registrar su pago rápidamente. Columnas: nombre, monto y día del mes.</p>
          {S.fixedExp.map(f => (
            <div className="set-row" key={f.id} style={{ gridTemplateColumns: '1fr 84px 64px auto' }}>
              <F value={f.name} onCommit={v => set(f, 'name', v)} aria-label="Nombre" />
              <F value={f.amount} onCommit={v => set(f, 'amount', v)} type="number" inputMode="decimal" aria-label="Monto" />
              <F value={f.day} onCommit={v => set(f, 'day', v)} type="number" min="1" max="31" aria-label="Día" />
              <ConfirmDel what={f.name} onYes={() => del('fixedExp', f.id)} />
            </div>
          ))}
          <button className="btn btn-sm" onClick={() => { S.fixedExp.push({ id: uid(), name: 'Nuevo gasto fijo', amount: 0, categoryId: 'c-servicios', day: S.cutDay }); save(); }}><Plus />Gasto fijo</button>
        </Section>

        <Section id="pantalla" ico="🔠" title="Pantalla" summary={big ? 'Letra grande' : 'Letra normal'}>
          <label className="switch-row"><span><b>Letra más grande</b><small>Agranda textos y botones en toda la app</small></span>
            <input type="checkbox" role="switch" checked={big} onChange={toggleBig} /></label>
        </Section>
        <Section id="modulos" ico="🧩" title="Funciones opcionales" summary={S.mods?.invest ? 'Inversiones activada' : 'Todas apagadas'}>
          <label className="switch-row"><span><b>Inversiones y multimoneda</b><small>Acciones, ETF, cripto, pólizas y activos en otras monedas. Se suman a tu patrimonio neto a valor de mercado.</small></span>
            <input type="checkbox" role="switch" checked={!!S.mods?.invest} onChange={e => { S.mods = { ...S.mods, invest: e.target.checked }; save(); toast(e.target.checked ? 'Inversiones activada: aparece en Cuentas' : 'Inversiones desactivada (tus datos se conservan)'); }} /></label>
        </Section>
        <Section id="mes" ico="🗓️" title="Inicio de mes" summary={`Tu mes empieza el día ${S.cutDay}`}>
          <p className="muted small" style={{ marginTop: 0 }}>{S.cutDay === 1 ? <>Tu mes va del 1 al último día del mes, como el calendario. Si te pagan otro día (por ejemplo el 15), pon ese número aquí.</> : <>El mes empieza el día <b>{S.cutDay}</b>: por ejemplo, del {S.cutDay} de diciembre al {S.cutDay - 1} de enero cuenta como diciembre.</>} Ese día Inicio comienza desde cero y el mes anterior queda disponible en Informes.</p>
          <label className="field" style={{ maxWidth: 140 }}><span>Día de inicio</span>
            <F value={S.cutDay} type="number" min="1" max="28" onCommit={v => { S.cutDay = Math.min(28, Math.max(1, parseInt(v) || 1)); S.month = ymOf(todayISO()); save(); }} /></label>
        </Section>

        <Section id="interes" ico="📈" title="Interés de tus metas" summary={S.metaRate > 0 ? `${S.metaRate}% anual en todas las metas` : 'Sin interés configurado'}>
          <p className="muted small" style={{ marginTop: 0 }}>Si tu banco paga lo mismo en todas las metas, ponlo aquí una sola vez. Sirve para estimar cuánto ganan al mes; el banco lo suma por su cuenta. Una meta puede tener su propio interés en su ficha.</p>
          <label className="field" style={{ maxWidth: 180 }}><span>Interés anual, %</span>
            <F value={S.metaRate || ''} type="number" min="0" max="100" step="0.1" onCommit={v => { S.metaRate = Math.max(0, Number(v) || 0); save(); }} /></label>
        </Section>

        <Section id="sync" ico="☁️" title="Sincronización" summary={SY ? `${syncState === 'err' ? 'Con error' : 'Activa'} · ${SY.repo}` : 'Apagada'}>
          {SY ? <>
            <p className="muted small" style={{ marginTop: 0 }}>Guardando en <b>{SY.repo}</b> (privado). Última vez: {SY.last ? new Date(SY.last).toLocaleString('es-EC') : 'nunca'}. Cada cambio se sube solo y al abrir la app se baja lo nuevo de tus otros dispositivos.</p>
            <div className="row wrap"><button className="btn btn-sm btn-primary" onClick={() => syncNow(true)}><RefreshCw />Sincronizar ahora</button><button className="btn btn-sm" onClick={() => { if (confirm('¿Desconectar la sincronización en este dispositivo? Tus datos se quedan aquí.')) disconnectSync(); }}>Desconectar</button></div>
          </> : <>
            <p className="muted small" style={{ marginTop: 0 }}><b>Opcional.</b> Sin esto la app funciona igual y todo queda guardado en este dispositivo. Actívalo solo si quieres ver los mismos datos en tu teléfono y tu computadora; requiere una cuenta de GitHub.</p>
            <ol className="muted small" style={{ paddingLeft: 18, margin: '6px 0 14px' }}>
              <li>Abre <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">crear token de GitHub</a>.</li>
              <li>Nombre NURVIA, vencimiento 1 año, Only select repositories, nurvia-data.</li>
              <li>Permissions, Repository, Contents: Read and write. Generate token.</li>
              <li>Copia el token y pégalo aquí (una vez en cada dispositivo).</li>
            </ol>
            <div className="field-row">
              <label className="field"><span>Repositorio</span><input value={repo} onChange={e => setRepo(e.target.value)} /></label>
              <label className="field"><span>Token</span><input type="password" autoComplete="off" placeholder="github_pat_…" value={token} onChange={e => setToken(e.target.value)} /></label>
            </div>
            <button className="btn btn-sm btn-primary" onClick={() => { if (!repo.trim() || !token.trim()) return toast('Ingresa el repositorio y el token'); connectSync(repo.trim(), token.trim()); setToken(''); }}>Conectar</button>
          </>}
        </Section>

        <Section id="datos" ico="💾" title="Tus datos" summary="Copia de seguridad, importar o borrar">
          <p className="muted small" style={{ marginTop: 0 }}>Los datos se guardan en este dispositivo. Haz una copia de seguridad periódicamente o úsala para transferir tus datos a otro equipo.</p>
          <div className="row wrap">
            <button className="btn btn-sm btn-primary" onClick={exportData}><Download />Exportar copia</button>
            <button className="btn btn-sm" onClick={() => fileRef.current?.click()}><Upload />Importar copia</button>
            <button className="btn btn-sm btn-danger" onClick={reset}>Borrar todo</button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importData} />
          </div>
          <div className="group-label">Hoja de cálculo (CSV)</div>
          <p className="muted small" style={{ marginTop: 0 }}>Descarga todos tus movimientos para abrirlos en Excel, o importa el archivo que te da tu banco: reconoce las columnas, omite los repetidos y clasifica con tus reglas.</p>
          <div className="row wrap">
            <button className="btn btn-sm" onClick={exportCSV}><Download />Exportar movimientos</button>
            <button className="btn btn-sm" onClick={() => csvRef.current?.click()}><Upload />Importar del banco</button>
            <input ref={csvRef} type="file" accept=".csv,text/csv,text/plain" hidden onChange={pickCSV} />
          </div>
        </Section>
      </Accordion></BlurFade>
    </div>
  );
}
