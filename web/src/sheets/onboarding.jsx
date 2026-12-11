/* Bienvenida guiada: 3 preguntas simples para dejar la app lista sin jerga. */
import { useState } from 'react';
import { Check, ChevronLeft, Lock } from 'lucide-react';
import { S, uid, num, r2, money, todayISO, ymOf, balances, save } from '@/core/core.js';
import { closeSheet, toast } from '@/lib/app-state.js';
import { SheetHead } from '@/components/kit.jsx';

export function Bienvenida() {
  const main = S.accounts.find(a => a.id === 'principal');
  const [step, setStep] = useState(0);
  const [bank, setBank] = useState(main?.name === 'Cuenta principal' ? '' : main?.name || '');
  const [bal, setBal] = useState('');
  const [cash, setCash] = useState('');
  const [day, setDay] = useState(1);

  const finish = () => {
    if (main && bank.trim()) main.name = bank.trim();
    const b = balances();
    const put = (id, v) => { if (v === '') return; const diff = r2(num(v) - (b[id] || 0)); if (Math.abs(diff) >= 0.01) S.tx.push({ id: uid(), type: 'adjust', amount: diff, to: id, date: todayISO(), note: 'Saldo inicial' }); };
    put('principal', bal);
    if (S.accounts.some(a => a.id === 'efectivo')) put('efectivo', cash);
    S.cutDay = day; S.month = ymOf(todayISO()); S.onboarded = true;
    save(); closeSheet(); toast('¡Listo! Ya puedes registrar tus gastos');
  };

  const steps = [
    <>
      <p className="lead">Hola. En 3 preguntas dejamos todo listo. Puedes cambiar cualquier cosa después.</p>
      <label className="field"><span>¿Cómo se llama tu banco o tu cuenta principal?</span>
        <input data-autofocus value={bank} onChange={e => setBank(e.target.value)} placeholder="Ej: Banco Pichincha" /></label>
      <p className="muted small">Si no usas banco, déjalo vacío.</p>
    </>,
    <>
      <p className="lead">¿Cuánto dinero tienes hoy?</p>
      <label className="field"><span>En {bank.trim() || 'tu cuenta'}</span>
        <input data-autofocus type="number" inputMode="decimal" value={bal} onChange={e => setBal(e.target.value)} placeholder="0,00" /></label>
      <label className="field"><span>En efectivo (billetes y monedas)</span>
        <input type="number" inputMode="decimal" value={cash} onChange={e => setCash(e.target.value)} placeholder="0,00" /></label>
      <p className="muted small">No tiene que ser exacto. Puedes corregirlo cuando quieras.</p>
    </>,
    <>
      <p className="lead">¿Qué día del mes te pagan o recibes más dinero?</p>
      <div className="chips">
        {[1, 5, 10, 15, 20, 25].map(d => <button key={d} className={'chip ' + (day === d ? 'sel' : '')} onClick={() => setDay(d)}>{d === 1 ? 'Día 1 (como el calendario)' : 'Día ' + d}</button>)}
      </div>
      <p className="muted small">Tu mes empezará ese día. Si no sabes, deja el día 1.</p>
    </>,
  ];

  return <>
    <SheetHead>Bienvenido a NURVIA</SheetHead>
    <div className="onb-steps" aria-label={`Paso ${step + 1} de 3`}>{[0, 1, 2].map(i => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
    {steps[step]}
    <p className="onb-privacy"><Lock size={14} />Tus datos se guardan solo en este dispositivo. Nadie más los ve.</p>
    <div className="sheet-foot">
      {step > 0 ? <button className="btn" onClick={() => setStep(step - 1)}><ChevronLeft />Atrás</button> : <button className="btn" onClick={() => { S.onboarded = true; save(); closeSheet(); }}>Saltar</button>}
      {step < 2 ? <button className="btn btn-primary" onClick={() => setStep(step + 1)}>Siguiente</button> : <button className="btn btn-primary" onClick={finish}><Check />Empezar</button>}
    </div>
    {bal !== '' && step === 2 && <p className="muted small" style={{ textAlign: 'center' }}>Empiezas con {money(r2(num(bal) + num(cash)))}</p>}
  </>;
}
