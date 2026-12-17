// Mesa de pruebas en texto: usa el motor real y los rivales automáticos, sin 3D.
import { newGame, apply, canPlay, C, type GameState, type GameEvent, type Action, type Place } from './engine/game';
import { card } from './data/cards';
import { chooseAction, reactionTime, type Level } from './engine/bots';

const NAMES = ['Tú', 'Rulo', 'Chispa', 'Pepa', 'Lola', 'Paco'];
const $ = (s: string) => document.querySelector(s) as HTMLElement;
const esc = (t: string) => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const nm = (id: number) => card(id).nombre;
const who = (p: number) => NAMES[p];
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

let shownCenter = 0;
let s: GameState; let busy = false; let paused = false; let level: Level = 'normal';

document.head.insertAdjacentHTML('beforeend', `<style>
:root{color-scheme:light dark;--bg:light-dark(#f4f8fc,#0f1720);--ink:light-dark(#1b2a3a,#e6edf5);--card:light-dark(#fff,#1a2633);--line:light-dark(#d5dee8,#2c3b4c);--acc:#ffc21a;--blue:#1d8ff0}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 system-ui,sans-serif;padding:12px 12px 40px;max-width:680px;margin-inline:auto}
h1{font-size:24px;margin:4px 0}h2{font-size:17px;margin:18px 0 6px}header p{margin:0 0 10px;opacity:.75}
button,select{font:inherit;min-height:44px;padding:8px 14px;border-radius:12px;border:2px solid var(--ink);background:var(--card);color:var(--ink)}
button.pri{background:var(--acc);color:#1b2a3a}button:disabled{opacity:.4}
#status{font-weight:800;margin:6px 0}
#board{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.pl{background:var(--card);border:2px solid var(--line);border-radius:12px;padding:8px}.pl.on{border-color:var(--blue);box-shadow:0 0 0 2px var(--blue)}
.pl b{display:block}.tag{display:inline-block;font-size:12px;border-radius:8px;padding:0 6px;margin:2px 2px 0 0;background:var(--blue);color:#fff}
#ask{margin:12px 0;min-height:10px}#ask .box{background:var(--card);border:3px solid var(--acc);border-radius:14px;padding:10px}
#ask .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
#hand{display:flex;flex-wrap:wrap;gap:8px}
.hc{flex:1 1 150px;text-align:left;display:flex;flex-direction:column;gap:2px;padding:8px 10px}.hc small{opacity:.8;font-size:13px}
.hc.ok{border-color:var(--blue)}.hc.sel{background:#ffd6e4;border-color:#e0457b;text-decoration:line-through}
#log{list-style:none;padding:0;font-size:15px}#log>li{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:6px 10px;margin:0 0 6px}#log>li:first-child{border:2px solid var(--blue)}#log ul{margin:0;padding-left:18px}#log li li{margin:2px 0}#log li.me{font-weight:700}#log li.r{font-weight:800;color:var(--blue)}
.big{font-size:28px;padding:16px 40px}
</style>`);

// ---------- Textos de lo que pasa ----------
const fromTxt = (pl: Place) => pl === 'reserve' ? 'de la reserva' : pl === 'center' ? 'del centro' : pl.p === 0 ? 'tuya' : `de ${who(pl.p)}`;
const toTxt = (pl: Place) => pl === 'reserve' ? 'a la reserva' : pl === 'center' ? 'al centro' : pl.p === 0 ? 'para ti' : `para ${who(pl.p)}`;
let picked: number[] = [], swapMode = false;
function describe(e: GameEvent): string | null {
  switch (e.t) {
    case 'deal': shownCenter = 0; return `— Ronda ${e.round}. Empieza ${who(e.starter)}. —`;
    case 'turn': return null;
    case 'play': return e.p === 0 ? `Juegas ${nm(e.card)}.` : `${who(e.p)} juega ${nm(e.card)}.`;
    case 'copy': return e.card ? `El Loro copia ${nm(e.card)}.` : 'El Loro no tiene nada que copiar.';
    case 'draw': return e.cards.length === 0 ? `${e.p === 0 ? 'No puedes' : who(e.p) + ' no puede'} robar: el mazo está vacío.` :
      e.p === 0 ? `Robas: ${e.cards.map(nm).join(', ')}.` : `${who(e.p)} roba ${e.cards.length}.`;
    case 'deckOut': return 'Se ha acabado el mazo.';
    case 'devolver': return e.p === 0 ? `Devuelves al mazo: ${e.cards.map(nm).join(', ')}.` : `${who(e.p)} devuelve ${e.cards.length} cartas al mazo.`;
    case 'barajar': return 'Se baraja el mazo.';
    case 'cambiar': return e.p === 0 ? `Cambias ${nm(e.card)}: la descartas sin efecto.` : `${who(e.p)} cambia ${nm(e.card)}: la descarta sin efecto.`;
    case 'botin': return e.p === 0 ? `¡Botín gordo! Había ${e.n} migas: coges 2 más de la reserva.` : `¡Botín gordo! Había ${e.n} migas: ${who(e.p)} coge 2 más de la reserva.`;
    case 'migas': {
      if (e.from === 'center') shownCenter -= e.n; if (e.to === 'center') shownCenter += e.n;
      return `${e.n} miga${e.n > 1 ? 's' : ''} ${fromTxt(e.from)} ${toTxt(e.to)}. (Centro: ${shownCenter})`;
    }
    case 'protect': return e.p === 0 ? 'Quedas protegido hasta tu próximo turno.' : `${who(e.p)} queda protegido hasta su próximo turno.`;
    case 'estatua': return 'Nadie puede jugar Palomas grises ni con miga hasta el próximo turno de ' + who(e.p) + '.';
    case 'cable': return `${who(e.p)} no podrá jugar Palomas grises ni con miga en su próximo turno.`;
    case 'expire': return `Se acaba el efecto de ${nm(e.card)} de ${who(e.p)}.`;
    case 'escondite': return e.p === 0 ? `Usas el Escondite: ${nm(e.card)} no te afecta.` : `${who(e.p)} usa el Escondite: ${nm(e.card)} no le afecta.`;
    case 'immune': return e.p === 0 ? 'Te protege la Paloma blanca.' : `${who(e.p)} está protegido por la Paloma blanca.`;
    case 'discard': return `${e.p === 0 ? 'Descartas' : who(e.p) + ' descarta'} ${nm(e.card)}${e.reason === 'perro' ? ' (Perro)' : ''}.`;
    case 'swapCards': return e.a === 0 || e.b === 0
      ? `Intercambio: das ${nm(e.a === 0 ? e.aGave : e.bGave)} y recibes ${nm(e.a === 0 ? e.bGave : e.aGave)}.`
      : `${who(e.a)} y ${who(e.b)} intercambian una carta al azar.`;
    case 'swapHands': return `${who(e.a)} y ${who(e.b)} cambian sus manos.`;
    case 'peek': return e.p === 0 ? `Mano de ${who(e.target)}: ${e.cards.map(nm).join(', ')}.` : `${who(e.p)} mira la mano de ${who(e.target)}.`;
    case 'mesa': return `¡Tres, dos, uno, miga! Orden: ${e.order.map(who).join(', ')}. Cogen miga: ${e.got.map(who).join(', ') || 'nadie'}.`;
    case 'noEffect': return `${nm(e.card)} no hace nada.`;
    case 'closer': return e.p === 0 ? 'Te has quedado sin cartas: ganas 1 miga extra.' : `${who(e.p)} se ha quedado sin cartas y gana 1 miga extra.`;
    case 'roundEnd': shownCenter = 0; return `Fin de la ronda ${e.round}. Nidos: ${e.nests.map((n, p) => `${who(p)} ${n}`).join(', ')}.`;
    case 'gameOver': return `FIN DE LA PARTIDA. Gana${e.winners.length > 1 ? 'n' : ''}: ${e.winners.map(who).join(' y ')}.`;
  }
}
/** Un bloque por turno; los bloques más recientes arriba y, dentro de cada uno, en orden de lectura. */
let block: HTMLUListElement | null = null; let newBlock = true;
function log(ev: GameEvent[]) {
  for (const e of ev) {
    if (e.t === 'turn' || e.t === 'deal' || e.t === 'roundEnd') newBlock = true;
    const t = describe(e); if (!t) continue;
    if (newBlock || !block) {
      const box = document.createElement('li'); block = document.createElement('ul'); box.append(block);
      $('#log').prepend(box); newBlock = false;
    }
    const li = document.createElement('li'); li.textContent = t;
    if (e.t === 'deal' || e.t === 'roundEnd' || e.t === 'gameOver') li.className = 'r';
    else if ('p' in e && e.p === 0) li.className = 'me';
    block.append(li);
    if (e.t === 'deal' || e.t === 'roundEnd') newBlock = true;
  }
}

// ---------- Dibujo ----------
function render() {
  const pd = s.pending;
  $('#status').textContent = s.over ? 'Partida terminada' :
    `Ronda ${s.round}/5 · Centro: ${s.center} miga${s.center === 1 ? '' : 's'} · Mazo: ${s.deck.length} · Turno de ${who(s.turn)}`;
  $('#board').innerHTML = Array.from({ length: s.n }, (_, p) => {
    const tags = [s.blanca[p] && 'Paloma blanca', s.estatua.includes(p) && 'Estatua', s.cableNext[p] && 'Cable'].filter(Boolean);
    return `<div class="pl ${s.turn === p && !s.over ? 'on' : ''}"><b>${who(p)}</b>${s.hands[p].length} cartas · delante ${s.front[p]} · nido ${s.nest[p]}
      <div>${tags.map(t => `<span class="tag">${t}</span>`).join('')}</div></div>`;
  }).join('');
  const myTurn = pd?.type === 'turn' && pd.player === 0;
  const discarding = pd?.type === 'discard' && pd.player === 0;
  const returningNow = pd?.type === 'devolver' && pd.player === 0;
  const swapping = myTurn && (swapMode || pd.mustChange) && pd.canChange;
  $('#hand').innerHTML = s.hands[0].map((c, i) => {
    const ok = (myTurn && (pd.playable.includes(i) || swapping)) || discarding || returningNow;
    const why = myTurn && !ok ? (c === C.GRIS && s.center < 2 && !s.estatua.length && !s.cableNow ? ' · necesita 2 migas en el centro' : !canPlay(s, 0, c) ? ' · bloqueada' : '') : '';
    return `<button class="hc ${ok ? 'ok' : ''} ${returningNow && picked.includes(i) ? 'sel' : ''}" data-i="${i}" ${ok && !busy ? '' : 'disabled'}><b>${esc(nm(c))}</b><small>${esc(card(c).efecto)}${why}</small></button>`;
  }).join('');
  document.querySelectorAll<HTMLButtonElement>('#hand .hc').forEach(b => b.onclick = () => {
    const i = +b.dataset.i!;
    if (returningNow) { picked = picked.includes(i) ? picked.filter(x => x !== i) : [...picked, i].slice(-2); render(); return; }
    if (swapping) { swapMode = false; act({ type: 'cambiar', player: 0, index: i }); return; }
    act(discarding ? { type: 'discard', player: 0, index: i } : { type: 'play', player: 0, index: i });
  });
  renderAsk();
}

function renderAsk() {
  const pd = s.pending; const a = $('#ask');
  if (s.over) { a.innerHTML = `<div class="box"><b>${esc(describe({ t: 'gameOver', winners: s.winners, nests: s.nest })!)}</b><div class="row"><button class="pri" id="again">Otra partida</button></div></div>`; $('#again').onclick = () => location.reload(); return; }
  if (paused) { a.innerHTML = `<div class="box"><b>Fin de la ronda.</b> Las migas de delante pasan al nido.<div class="row"><button class="pri" id="cont">Siguiente ronda</button></div></div>`; $('#cont').onclick = () => { paused = false; render(); loop(); }; return; }
  if (!pd || busy) { a.innerHTML = ''; return; }
  if (pd.type === 'turn' && pd.player === 0) {
    a.innerHTML = `<div class="box">${pd.mustChange ? 'No puedes jugar ninguna: tienes que cambiar una. ' : ''}${swapMode || pd.mustChange ? 'Toca la carta que quieres <b>cambiar</b> (se descarta sin efecto y robas 1).' : 'Tu turno: toca una carta para jugarla.'}${pd.canChange && !pd.mustChange ? `<div class="row"><button id="swp">${swapMode ? 'No, mejor juego' : '🔄 Cambiar una carta'}</button></div>` : ''}</div>`;
    if (pd.canChange && !pd.mustChange) $('#swp').onclick = () => { swapMode = !swapMode; render(); };
  } else if (pd.type === 'target' && pd.player === 0) {
    a.innerHTML = `<div class="box">${esc(nm(pd.card))}: elige a otro jugador.<div class="row">${pd.options.map(o => `<button class="pri" data-t="${o}">${who(o)}</button>`).join('')}</div></div>`;
    a.querySelectorAll<HTMLButtonElement>('[data-t]').forEach(b => b.onclick = () => act({ type: 'target', player: 0, target: +b.dataset.t! }));
  } else if (pd.type === 'escondite' && pd.player === 0) {
    a.innerHTML = `<div class="box">${who(pd.by)} juega ${esc(nm(pd.card))} y te afecta. ¿Usas el Escondite?<div class="row"><button class="pri" id="si">Sí, me escondo</button><button id="no">No</button></div></div>`;
    $('#si').onclick = () => act({ type: 'escondite', player: 0, use: true }); $('#no').onclick = () => act({ type: 'escondite', player: 0, use: false });
  } else if (pd.type === 'devolver' && pd.player === 0) {
    a.innerHTML = `<div class="box">Te quedas 5: toca las <b>2 cartas que devuelves al mazo</b> (${picked.length}/2). Nadie verá cuáles.<div class="row"><button class="pri" id="dev" ${picked.length === 2 ? '' : 'disabled'}>Devolver al mazo</button></div></div>`;
    $('#dev').onclick = () => { const ix = picked; picked = []; act({ type: 'devolver', player: 0, indices: ix }); };
  } else if (pd.type === 'discard' && pd.player === 0) {
    a.innerHTML = `<div class="box">${pd.reason === 'lluvia' ? 'Lluvia: elige una carta para descartar.' : 'Charco: elige una carta para descartar sin hacer su efecto.'}</div>`;
  } else a.innerHTML = '';
}

// ---------- Acciones ----------
function act(x: Action) {
  try { const r = apply(s, x); s = r.state; log(r.events); if (r.events.some(e => e.t === 'roundEnd') && !s.over) paused = true; }
  catch (e) { alertBox((e as Error).message); return; }
  render(); loop();
}
function alertBox(t: string) { $('#ask').insertAdjacentHTML('afterbegin', `<div class="box">${esc(t)}</div>`); }

async function mesa() {
  // Minijuego: gana quien toque antes. Los rivales reaccionan entre 0,35 y 1,1 s.
  busy = true; render();
  const a = $('#ask'); a.innerHTML = `<div class="box"><b>Mesa de restaurante</b><div class="row"><button class="pri big" id="miga" disabled>Preparados…</button></div></div>`;
  await wait(700 + Math.random() * 900);
  const btn = $('#miga') as HTMLButtonElement; btn.disabled = false; btn.textContent = '¡MIGA!';
  const t0 = performance.now(); const times = new Map<number, number>();
  for (let p = 1; p < s.n; p++) times.set(p, reactionTime(level));
  const mine = await new Promise<number>(res => { btn.onclick = () => res(performance.now() - t0); setTimeout(() => res(99999), 2500); });
  times.set(0, mine);
  busy = false;
  act({ type: 'mesa', order: [...times.entries()].sort((x, y) => x[1] - y[1]).map(([p]) => p) });
}

async function loop() {
  while (!s.over && !paused && s.pending) {
    const pd = s.pending;
    if (pd.type === 'mesa') return mesa();
    if (pd.player === 0) return;
    busy = true; render(); await wait(450);
    const x = chooseAction(s, level)!;
    const r = apply(s, x); s = r.state; log(r.events);
    if (r.events.some(e => e.t === 'roundEnd') && !s.over) paused = true;
    busy = false; render();
  }
}

$('#go').onclick = () => {
  const n = +(($('#nriv') as HTMLSelectElement).value) + 1;
  level = ($('#lvl') as HTMLSelectElement).value as Level;
  const r = newGame({ players: n }); s = r.state; log(r.events);
  $('#setup').hidden = true; $('#game').hidden = false; render(); loop();
};
