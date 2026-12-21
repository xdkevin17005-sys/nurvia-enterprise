/* Importar los movimientos de tu banco desde un archivo CSV. */
import { useMemo, useState } from 'react';
import { Check, Upload } from 'lucide-react';
import { S, parseCSV, parseDateLoose, parseMoney, importCSVRows, balances, money } from '@/core/core.js';
import { closeSheet, toast } from '@/lib/app-state.js';
import { SheetHead } from '@/components/kit.jsx';

/** adivina qué columna es cada cosa mirando los nombres del encabezado */
function guess(head) {
  const find = re => head.findIndex(h => re.test(String(h).toLowerCase()));
  return { date: find(/fecha|date|d[ií]a/), amount: find(/monto|importe|valor|amount|d[eé]bito|cr[eé]dito/), desc: find(/descrip|concepto|detalle|referencia|memo|comercio|narr/), type: find(/^tipo$|type|movimiento/) };
}

export function CsvImport({ file: text, name }) {
  const rows = useMemo(() => parseCSV(text), [text]);
  const looksHeader = rows[0] && !parseDateLoose(rows[0][0]) && rows[0].every(c => isNaN(parseMoney(c)) || c === '');
  const [hasHead, setHasHead] = useState(looksHeader);
  const head = hasHead ? rows[0] : rows[0].map((_, i) => `Columna ${i + 1}`);
  const body = hasHead ? rows.slice(1) : rows;
  const g = hasHead ? guess(head) : { date: 0, amount: 1, desc: 2, type: -1 };
  const [map, setMap] = useState({ date: Math.max(0, g.date), amount: Math.max(0, g.amount), desc: Math.max(0, g.desc), type: g.type });
  const [accId, setAccId] = useState('principal');
  const [flip, setFlip] = useState(false);
  const [done, setDone] = useState(null);
  const preview = useMemo(() => importCSVRows(body, { map, accId, flip, dryRun: true }), [body, map, accId, flip]);
  const set = k => e => setMap(m => ({ ...m, [k]: Number(e.target.value) }));
  const col = (k, label, opt) => <label key={k} className="field"><span>{label}</span><select value={map[k]} onChange={set(k)}>{opt && <option value={-1}>No tiene</option>}{head.map((h, i) => <option key={i} value={i}>{String(h).slice(0, 28) || `Columna ${i + 1}`}</option>)}</select></label>;
  const run = () => {
    if (!preview.added) return toast('No hay movimientos nuevos para importar');
    const r = importCSVRows(body, { map, accId, flip });
    setDone(r); toast(`${r.added} movimientos importados`, true);
  };
  if (done) return <>
    <SheetHead>Importación lista</SheetHead>
    <div className="summary-box">
      <div className="flow-line"><span className="lbl muted">Importados</span><b>{done.added}</b></div>
      <div className="flow-line"><span className="lbl muted">Ingresos / gastos</span><b>{done.income} / {done.expense}</b></div>
      <div className="flow-line"><span className="lbl muted">Clasificados por tus reglas</span><b>{done.auto}</b></div>
      <div className="flow-line"><span className="lbl muted">En «Sin clasificar»</span><b>{done.loose}</b></div>
      {done.skipped > 0 && <div className="flow-line"><span className="lbl muted">Repetidos que omití</span><b>{done.skipped}</b></div>}
    </div>
    {done.loose > 0 && <p className="muted small">Crea reglas automáticas en Ajustes para que la próxima vez se clasifiquen solos.</p>}
    <div className="sheet-foot"><button className="btn btn-primary" onClick={closeSheet}>Listo</button></div>
  </>;
  return <>
    <SheetHead><Upload size={18} />Importar movimientos</SheetHead>
    <p className="muted small" style={{ marginTop: -6 }}>{name} · {body.length} filas. Revisa qué columna es cada dato.</p>
    <label className="toggle-row"><input type="checkbox" checked={hasHead} onChange={e => setHasHead(e.target.checked)} /><div className="grow"><b style={{ fontWeight: 500 }}>La primera fila son los títulos</b></div></label>
    <div className="field-row mt">{col('date', 'Fecha')}{col('amount', 'Monto')}</div>
    <div className="field-row">{col('desc', 'Descripción')}{col('type', 'Tipo (opcional)', true)}</div>
    <label className="field"><span>Cuenta de este banco</span><select value={accId} onChange={e => setAccId(e.target.value)}>{S.accounts.map(a => <option key={a.id} value={a.id}>{a.name} · {money(balances()[a.id])}</option>)}</select></label>
    {map.type < 0 && <label className="toggle-row"><input type="checkbox" checked={flip} onChange={e => setFlip(e.target.checked)} /><div className="grow"><b style={{ fontWeight: 500 }}>Mi banco muestra los gastos con número positivo</b><div className="muted small">Normalmente un monto negativo es un gasto</div></div></label>}
    <div className="summary-box mt">
      <div className="flow-line"><span className="lbl muted">Se importarían</span><b>{preview.added} · {preview.income} ingresos y {preview.expense} gastos</b></div>
      {preview.skipped > 0 && <div className="flow-line"><span className="lbl muted">Ya existen (se omiten)</span><b>{preview.skipped}</b></div>}
      {preview.bad > 0 && <div className="flow-line"><span className="lbl muted">Filas que no entendí</span><b className="neg">{preview.bad}</b></div>}
      <div className="flow-line"><span className="lbl muted">Con regla automática</span><b>{preview.auto} de {preview.expense} gastos</b></div>
    </div>
    <p className="faint small">Los ingresos importados quedan registrados, pero no pasan por «Págate primero» porque ya ocurrieron.</p>
    <div className="sheet-foot"><button className="btn btn-primary" disabled={!preview.added} onClick={run}><Check />Importar {preview.added || ''}</button></div>
  </>;
}
