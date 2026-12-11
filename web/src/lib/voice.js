/* Dictado con la Web Speech API del navegador (la misma base que usa el SpeechInput de AI Elements).
   Funciona en Chrome/Edge (Android, Windows, Mac) y Safari 14.5+. El audio lo procesa el sistema del teléfono. */
const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
export const voiceSupported = !!SR;

export function listen({ onPartial, onFinal, onError, onEnd }) {
  if (!SR) { onError?.('unsupported'); return () => {}; }
  const r = new SR();
  r.lang = 'es-EC'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  let final = '';
  r.onresult = e => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const txt = e.results[i][0].transcript;
      if (e.results[i].isFinal) final += txt; else interim += txt;
    }
    onPartial?.((final + ' ' + interim).trim());
  };
  r.onerror = e => onError?.(e.error);
  r.onend = () => { if (final.trim()) onFinal?.(final.trim()); onEnd?.(); };
  try { r.start(); } catch { onError?.('busy'); }
  return () => { try { r.stop(); } catch { /* ya terminó */ } };
}
