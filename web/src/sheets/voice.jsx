/* Hoja de dictado: «gasté 5 en comida» → confirmación con monto, categoría y cuenta. */
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Mic, MicOff, RotateCcw } from 'lucide-react';
import { parseSay } from '@/core/core.js';
import { openSheet, closeSheet } from '@/lib/app-state.js';
import { SheetHead } from '@/components/kit.jsx';
import { listen, voiceSupported } from '@/lib/voice.js';
import { SayConfirm } from '@/sheets/forms.jsx';

const ERR = {
  'not-allowed': 'No diste permiso al micrófono. Actívalo en los ajustes del navegador para esta página.',
  'service-not-allowed': 'Este navegador no permite dictado aquí. Usa el micrófono del teclado y escribe en la barra de búsqueda.',
  'no-speech': 'No escuché nada. Toca el micrófono e intenta otra vez.',
  'audio-capture': 'No se encontró un micrófono.',
  network: 'El dictado necesita internet.',
  unsupported: 'Tu navegador no tiene dictado. Usa el micrófono del teclado en la barra de búsqueda.',
};

export const openVoice = () => openSheet(() => <VoiceSheet />);

export function VoiceSheet() {
  const [text, setText] = useState('');
  const [on, setOn] = useState(false);
  const [err, setErr] = useState('');
  const stop = useRef(() => {});
  const start = () => {
    setErr(''); setText(''); setOn(true);
    stop.current = listen({
      onPartial: setText,
      onFinal: t => {
        const r = parseSay(t);
        if (r) openSheet(() => <SayConfirm r={r} text={t} />);
        else setErr(`Escuché «${t}», pero no encontré un monto. Di por ejemplo «gasté 5 en comida».`);
      },
      onError: e => { setErr(ERR[e] || 'No pude escuchar. Intenta otra vez.'); setOn(false); },
      onEnd: () => setOn(false),
    });
  };
  useEffect(() => { if (voiceSupported) start(); else setErr(ERR.unsupported); return () => stop.current(); }, []);
  return <>
    <SheetHead>Dictar movimiento</SheetHead>
    <div className="voice">
      <motion.button className={'voice-btn ' + (on ? 'on' : '')} onClick={() => (on ? stop.current() : start())} aria-label={on ? 'Detener' : 'Hablar'}
        animate={on ? { scale: [1, 1.08, 1] } : { scale: 1 }} transition={on ? { repeat: Infinity, duration: 1.2 } : {}}>
        {voiceSupported ? <Mic size={34} /> : <MicOff size={34} />}
      </motion.button>
      <p className="voice-state" aria-live="polite">{on ? 'Escuchando…' : err ? '' : 'Toca para hablar'}</p>
      <p className="voice-text">{text || (on ? '' : '')}</p>
      {err && <p className="voice-err" role="alert">{err}</p>}
      <div className="voice-ex">
        <span>Ejemplos</span>
        <p>«Gasté 5 dólares en comida»</p><p>«Pagué 12 con 50 de transporte en efectivo»</p><p>«Me pagaron 40 de Paola»</p>
        <p>«Retiré 20 con comisión de 0,45»</p><p>«Mi mamá me transfirió 30»</p>
      </div>
      {err && voiceSupported && <button className="btn" onClick={start}><RotateCcw />Intentar otra vez</button>}
    </div>
    <div className="sheet-foot"><button className="btn" onClick={closeSheet}>Cancelar</button></div>
  </>;
}
