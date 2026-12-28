import { getSave } from './store';
/** Reads text aloud: the host page's voice when there is one, otherwise the browser's. */
interface Tts { speak(t: string, o?: object): Promise<void>; stop(): void }
let host: Tts | null = null;
(window as any).claude?.use?.('tts').then((t: Tts | null) => { host = t; }).catch(() => {});
export const canSpeak = () => !!host || 'speechSynthesis' in window || !!(window as any).claude?.use;
export function hush() { try { host?.stop(); window.speechSynthesis?.cancel(); } catch { /* fine */ } }
export function speak(text: string, force = false) {
  if (!text || (!force && !getSave().voice)) return;
  hush();
  const local = () => { try { const u = new SpeechSynthesisUtterance(text); u.lang = 'en'; u.rate = 0.92; u.pitch = 1.15; window.speechSynthesis?.speak(u); } catch { /* no voice here */ } };
  if (host) host.speak(text, { rate: 0.95, language: 'en' }).catch((e) => { if (e?.code === 'not_granted') { host = null; local(); } });
  else local();
}
