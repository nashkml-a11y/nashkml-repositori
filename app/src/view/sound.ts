// Efectos sintetizados en el momento (sin archivos ni licencias). Botón de silencio guardado en el navegador.
let ctx: AudioContext | null = null;
let muted = false;
try { muted = localStorage.getItem('amigas.mute') === '1'; } catch { /* sin almacenamiento */ }
export const isMuted = () => muted;
export function setMuted(m: boolean) { muted = m; try { localStorage.setItem('amigas.mute', m ? '1' : '0'); } catch { /* */ } }
export function unlockAudio() { try { ctx ??= new AudioContext(); ctx.resume(); } catch { ctx = null; } }

function env(g: GainNode, t: number, a: number, peak: number, d: number) {
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.001, t + a + d);
}
function noise(dur: number) {
  const b = ctx!.createBuffer(1, Math.ceil(ctx!.sampleRate * dur), ctx!.sampleRate); const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b;
}
export const sfx = {
  whoosh(vol = .25) {
    if (muted || !ctx) return; const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = noise(.35);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2400, t + .25);
    const g = ctx.createGain(); env(g, t, .06, vol, .28); s.connect(f).connect(g).connect(ctx.destination); s.start(t);
  },
  flip() {
    if (muted || !ctx) return; const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = noise(.08);
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800;
    const g = ctx.createGain(); env(g, t, .005, .35, .06); s.connect(f).connect(g).connect(ctx.destination); s.start(t);
  },
  plink(i = 0) {
    if (muted || !ctx) return; const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(660 * Math.pow(2, i / 12), t);
    o.frequency.exponentialRampToValueAtTime(990 * Math.pow(2, i / 12), t + .08);
    const g = ctx.createGain(); env(g, t, .005, .22, .25); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .35);
  },
  pop() {
    if (muted || !ctx) return; const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(120, t + .12);
    const g = ctx.createGain(); env(g, t, .005, .35, .12); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .2);
  },
  coo() { // arrullo de paloma
    if (muted || !ctx) return; const t = ctx.currentTime;
    for (let k = 0; k < 2; k++) {
      const o = ctx.createOscillator(); o.type = 'sine'; const t0 = t + k * .28;
      o.frequency.setValueAtTime(380, t0); o.frequency.linearRampToValueAtTime(300, t0 + .22);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 28; const lg = ctx.createGain(); lg.gain.value = 18; lfo.connect(lg).connect(o.frequency);
      const g = ctx.createGain(); env(g, t0, .04, .18, .2); o.connect(g).connect(ctx.destination); o.start(t0); lfo.start(t0); o.stop(t0 + .3); lfo.stop(t0 + .3);
    }
  },
  fanfare() {
    if (muted || !ctx) return; const t = ctx.currentTime;
    [0, 4, 7, 12].forEach((n, i) => {
      const o = ctx!.createOscillator(); o.type = 'square'; o.frequency.value = 523 * Math.pow(2, n / 12);
      const f = ctx!.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200;
      const g = ctx!.createGain(); env(g, t + i * .09, .01, .08, .3); o.connect(f).connect(g).connect(ctx!.destination); o.start(t + i * .09); o.stop(t + i * .09 + .4);
    });
  },
};
