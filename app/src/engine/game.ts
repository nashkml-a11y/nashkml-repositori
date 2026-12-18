// Motor de reglas de ¿Jugamos a-migas?  Sin dependencias de la interfaz: se puede usar en un servidor.
import { C, COPIES, AFFECTS, TARGETED, LORO_IGNORES, ROUNDS, GRIS_MIN, BOTIN_MIN, BOTIN_EXTRA, ORO_EXTRA, CENTRO_INICIAL, MIGA_AL_ROBAR, DEAL_SIZE, RETURN_COUNT, type CardId } from './cards';
import type { Action, GameEvent, GameState, Pending, Player, Place, Step } from './types';

export * from './types';
export * from './cards';

// ---------- Azar reproducible (la misma semilla da la misma partida) ----------
function rand(s: GameState): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const randInt = (s: GameState, n: number) => Math.floor(rand(s) * n);
function shuffle<T>(s: GameState, a: T[]) {
  for (let i = a.length - 1; i > 0; i--) { const j = randInt(s, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const next = (s: GameState, p: Player) => (p + 1) % s.n;
const prev = (s: GameState, p: Player) => (p - 1 + s.n) % s.n;
/** Jugadores en orden hacia la izquierda empezando por p (incluido). */
export const orderFrom = (s: GameState, p: Player) => Array.from({ length: s.n }, (_, i) => (p + i) % s.n);

// ---------- Contexto de una acción ----------
interface Ctx { s: GameState; ev: GameEvent[] }

function moveMigas(c: Ctx, from: Place, to: Place, n: number) {
  if (n <= 0) return;
  const { s } = c;
  if (from === 'center') s.center -= n; else if (from !== 'reserve') s.front[from.p] -= n;
  if (to === 'center') s.center += n; else if (to !== 'reserve') s.front[to.p] += n;
  c.ev.push({ t: 'migas', from, to, n });
}

function drawCards(c: Ctx, p: Player, n: number) {
  const { s } = c; const got: CardId[] = [];
  for (let i = 0; i < n && s.deck.length > 0; i++) {
    got.push(s.deck.pop()!);
    if (s.deck.length === 0) s.deckOut = true;
  }
  s.hands[p].push(...got);
  c.ev.push({ t: 'draw', p, cards: got });
  if (got.length && s.deck.length === 0) c.ev.push({ t: 'deckOut' });
}

export function canPlay(s: GameState, p: Player, card: CardId): boolean {
  if (card === C.GRIS || card === C.CON_MIGA) {
    if (s.estatua.length > 0) return false;
    if (s.turn === p && s.cableNow) return false;
    if (card === C.GRIS && s.center < GRIS_MIN) return false;
  }
  return true;
}

function turnPending(s: GameState): Pending {
  const p = s.turn;
  const playable = s.hands[p].map((c, i) => (canPlay(s, p, c) ? i : -1)).filter(i => i >= 0);
  // Si puede jugar una carta, debe jugarla; solo si no puede, roba 1
  return { type: 'turn', player: p, playable, mustDraw: playable.length === 0 };
}

// ---------- Rondas y turnos ----------
function startRound(c: Ctx, starter: Player) {
  const { s } = c;
  const deck: CardId[] = [];
  for (const [id, k] of Object.entries(COPIES)) for (let i = 0; i < k; i++) deck.push(+id);
  s.deck = shuffle(s, deck); s.discard = []; s.hands = s.hands.map(() => []); s.table = s.hands.map(() => []);
  s.center = 0; s.blanca.fill(false); s.estatua = []; s.cableNext.fill(false); s.cableNow = false; s.skipNext = s.hands.map(() => false);
  s.lastTurnCard = s.hands.map(() => undefined); s.deckOut = false; s.stack = []; s.playing = null;
  s.starter = starter;
  for (let r = 0; r < DEAL_SIZE; r++) for (const p of orderFrom(s, starter)) s.hands[p].push(s.deck.pop()!);
  c.ev.push({ t: 'deal', round: s.round, starter });
  // El centro empieza cada ronda con unas migas de la reserva
  moveMigas(c, 'reserve', 'center', CENTRO_INICIAL);
  // Cada uno se queda 5 y devuelve el resto (1) en secreto al mazo (se decide por orden desde quien abre; nadie ve lo de los demás)
  s.turn = starter;
  const ps = orderFrom(s, starter);
  s.stack = [{ k: 'devolver', ps }]; s.pending = { type: 'devolver', player: ps[0] };
}

function beginTurn(c: Ctx, p: Player) {
  const { s } = c;
  s.turn = p;
  // Paloma blanca y Estatua duran hasta que empieza el próximo turno de su dueño
  if (s.blanca[p]) { s.blanca[p] = false; expireTable(c, p, C.BLANCA); }
  while (s.estatua.includes(p)) { s.estatua.splice(s.estatua.indexOf(p), 1); expireTable(c, p, C.ESTATUA); }
  s.cableNow = s.cableNext[p]; s.cableNext[p] = false;
  // Contenedor: pierde este turno (no juega ni roba) y le toca al siguiente
  if (s.skipNext?.[p]) { s.skipNext[p] = false; s.lastTurnCard[p] = null; c.ev.push({ t: 'skipped', p }); return beginTurn(c, next(s, p)); }
  c.ev.push({ t: 'turn', p });
  s.pending = turnPending(s);
}
function expireTable(c: Ctx, p: Player, card: CardId) {
  const i = c.s.table[p].indexOf(card);
  if (i >= 0) { c.s.table[p].splice(i, 1); c.s.discard.push(card); }
  c.ev.push({ t: 'expire', p, card });
}

function endRound(c: Ctx, closer: Player | null) {
  const { s } = c;
  for (let p = 0; p < s.n; p++) { s.nest[p] += s.front[p]; s.front[p] = 0; }
  s.center = 0; s.pending = null; s.stack = []; s.playing = null;
  c.ev.push({ t: 'roundEnd', round: s.round, closer, nests: [...s.nest] });
  if (s.round >= ROUNDS) {
    const max = Math.max(...s.nest);
    let w = orderFrom(s, 0).filter(p => s.nest[p] === max);
    const fewest = Math.min(...w.map(p => s.hands[p].length));
    w = w.filter(p => s.hands[p].length === fewest);
    s.over = true; s.winners = w;
    c.ev.push({ t: 'gameOver', winners: w, nests: [...s.nest] });
    return;
  }
  s.round++;
  // Empieza quien tenga menos migas; empate: hacia la izquierda desde el de la izquierda del anterior (que va el último)
  const min = Math.min(...s.nest);
  const starter = orderFrom(s, next(s, s.starter)).find(p => s.nest[p] === min)!;
  startRound(c, starter);
}

/** La carta terminó de resolverse: ¿alguien se quedó sin cartas?, ¿se acabó el mazo? */
function finishCard(c: Ctx) {
  const { s } = c; const { card, by } = s.playing!;
  s.lastTurnCard[by] = card; s.playing = null;
  const empty = orderFrom(s, by).filter(p => s.hands[p].length === 0);
  if (empty.length) {
    const closer = empty[0];
    c.ev.push({ t: 'closer', p: closer });
    moveMigas(c, 'reserve', { p: closer }, 1);
    endRound(c, closer);
  } else if (s.deckOut) endRound(c, null);
  else beginTurn(c, next(s, by));
}

// ---------- Resolución de efectos ----------
function push(s: GameState, ...steps: Step[]) { for (let i = steps.length - 1; i >= 0; i--) s.stack.push(steps[i]); }

function run(c: Ctx) {
  const { s } = c;
  while (!s.pending && s.stack.length) exec(c, s.stack.pop()!);
  if (!s.pending && s.playing && !s.over) finishCard(c);
}

function exec(c: Ctx, st: Step) {
  const { s } = c;
  switch (st.k) {
    case 'effect': return effect(c, st.card, st.by);
    case 'target': {
      const options = orderFrom(s, st.by).filter(q => q !== st.by && !s.blanca[q]);
      if (!options.length) { c.ev.push({ t: 'noEffect', p: st.by, card: st.card }); return; }
      s.pending = { type: 'target', player: st.by, card: st.card, options };
      s.stack.push(st); // se retoma al elegir
      return;
    }
    case 'guard': {
      const t = st.target;
      if (s.blanca[t]) { c.ev.push({ t: 'immune', p: t, card: st.card }); return; }
      if (s.hands[t].includes(C.ESCONDITE)) { s.pending = { type: 'escondite', player: t, card: st.card, by: st.by }; s.stack.push(st); return; }
      push(s, ...st.then); return;
    }
    case 'draw': return drawCards(c, st.p, st.n);
    case 'cagada': {
      if (s.front[st.target] > 0) moveMigas(c, { p: st.target }, { p: st.by }, 1);
      else if (s.center > 0) moveMigas(c, 'center', { p: st.by }, 1);
      else c.ev.push({ t: 'noEffect', p: st.by, card: C.CAGADA });
      return;
    }
    case 'cable': s.cableNext[st.target] = true; c.ev.push({ t: 'cable', p: st.target }); return;
    case 'skip': (s.skipNext ??= s.hands.map(() => false))[st.p] = true; c.ev.push({ t: 'skip', p: st.p }); return;
    case 'perro': {
      const h = s.hands[st.target];
      // Si tiene migas delante, el perro se lleva 1 a la reserva; si no, le hace descartar 1 carta al azar
      if (s.front[st.target] > 0) { moveMigas(c, { p: st.target }, 'reserve', 1); return; }
      if (!h.length) { c.ev.push({ t: 'noEffect', p: st.target, card: C.PERRO }); return; }
      const [card] = h.splice(randInt(s, h.length), 1); s.discard.push(card);
      c.ev.push({ t: 'discard', p: st.target, card, reason: 'perro' }); return;
    }
    case 'bandada': {
      const a = s.hands[st.by], b = s.hands[st.target];
      if (!a.length || !b.length) { c.ev.push({ t: 'noEffect', p: st.by, card: C.BANDADA }); return; }
      const i = randInt(s, a.length), j = randInt(s, b.length);
      const aGave = a[i], bGave = b[j];
      a.splice(i, 1); b.splice(j, 1); a.push(bGave); b.push(aGave);
      c.ev.push({ t: 'swapCards', a: st.by, b: st.target, aGave, bGave }); return;
    }
    case 'mensajera': {
      [s.hands[st.by], s.hands[st.target]] = [s.hands[st.target], s.hands[st.by]];
      c.ev.push({ t: 'swapHands', a: st.by, b: st.target }); return;
    }
    case 'peek': c.ev.push({ t: 'peek', p: st.by, target: st.target, cards: [...s.hands[st.target]] }); return;
    case 'lluviaAsk': {
      const ask = st.ps.filter(p => s.hands[p].length > 0);
      if (!ask.length) return;
      s.stack.push({ k: 'lluvia', ask, picks: [] });
      s.pending = { type: 'discard', player: ask[0], reason: 'lluvia' };
      return;
    }
    case 'lluvia': {
      // Todos han elegido: se descartan a la vez
      for (const [p, i] of st.picks) {
        const [card] = s.hands[p].splice(i, 1); s.discard.push(card);
        c.ev.push({ t: 'discard', p, card, reason: 'lluvia' });
      }
      return;
    }
    case 'mark': {
      for (let i = s.stack.length - 1; i >= 0; i--) { const x = s.stack[i]; if (x.k === 'lluviaAsk') { x.ps.push(st.p); break; } }
      return;
    }
    case 'charco':
      if (!s.hands[st.p].length) { c.ev.push({ t: 'noEffect', p: st.p, card: C.CHARCO }); return; }
      s.pending = { type: 'discard', player: st.p, reason: 'charco' }; return;
    case 'mesa': s.pending = { type: 'mesa', players: orderFrom(s, s.playing?.by ?? s.turn) }; return;
  }
}

function effect(c: Ctx, card: CardId, by: Player) {
  const { s } = c;
  const noEffect = () => c.ev.push({ t: 'noEffect', p: by, card });
  switch (card) {
    case C.GRIS: if (s.center >= GRIS_MIN) moveMigas(c, 'center', { p: by }, 1); else noEffect(); return;
    case C.ESCONDITE: return noEffect();
    case C.CON_MIGA: moveMigas(c, 'reserve', 'center', 1); return moveMigas(c, 'reserve', { p: by }, 1);
    case C.CORTEJO: return moveMigas(c, 'reserve', 'center', 2);
    case C.CONTENEDOR: {
      moveMigas(c, 'reserve', 'center', 3);
      const q = next(s, by);
      return push(s, { k: 'guard', card, by, target: q, then: [{ k: 'skip', p: q }] });
    }
    case C.PANADERO: moveMigas(c, 'reserve', 'center', 1); return push(s, { k: 'draw', p: by, n: 1 });
    case C.ABUELO: {
      const k = s.center;
      if (!k) return noEffect();
      moveMigas(c, 'center', { p: by }, k);
      // Botín gordo: con BOTIN_MIN o más migas en el centro, BOTIN_EXTRA más de la reserva
      if (k >= BOTIN_MIN) { c.ev.push({ t: 'botin', p: by, n: k }); moveMigas(c, 'reserve', { p: by }, BOTIN_EXTRA); }
      return;
    }
    case C.ORO: if (s.center > 0) moveMigas(c, 'center', { p: by }, s.center); moveMigas(c, 'reserve', { p: by }, ORO_EXTRA); return;
    case C.GAVIOTA: {
      const mine = s.front[by], mid = s.center;
      if (!mine && !mid) return noEffect();
      // Intercambio simultáneo
      s.front[by] = mid; s.center = mine;
      if (mine) c.ev.push({ t: 'migas', from: { p: by }, to: 'center', n: mine });
      if (mid) c.ev.push({ t: 'migas', from: 'center', to: { p: by }, n: mid });
      return;
    }
    case C.MESA: return push(s, { k: 'mesa' });
    case C.CACA: { const k = Math.min(2, s.center); if (k) moveMigas(c, 'center', 'reserve', k); else noEffect(); return; }
    case C.BLANCA:
      if (s.center > 0) moveMigas(c, 'center', { p: by }, 1);
      s.blanca[by] = true; c.ev.push({ t: 'protect', p: by }); return;
    case C.ESTATUA: s.estatua.push(by); c.ev.push({ t: 'estatua', p: by }); return;
    case C.NINOS:
      return push(s, ...orderFrom(s, by).map((q): Step => q === by
        ? { k: 'draw', p: q, n: 1 }
        : { k: 'guard', card, by, target: q, then: [{ k: 'draw', p: q, n: 1 }] }));
    case C.LLUVIA: {
      // Primero cada rival decide si se protege; después todos los afectados eligen y descartan a la vez
      s.stack.push({ k: 'lluviaAsk', ps: [by] });
      return push(s, ...orderFrom(s, by).filter(q => q !== by)
        .map((q): Step => ({ k: 'guard', card, by, target: q, then: [{ k: 'mark', p: q }] })));
    }
    case C.CHARCO: return push(s, { k: 'charco', p: by });
    case C.BANDADA: case C.MENSAJERA:
      if (!s.hands[by].length) return noEffect();
      return push(s, { k: 'target', card, by, loro: false });
    case C.CAGADA: case C.CABLE: case C.COJA: case C.PERRO: case C.VUELTAS:
      return push(s, { k: 'target', card, by, loro: false });
    case C.LORO: {
      const copied = s.lastTurnCard[prev(s, by)];
      if (copied == null || LORO_IGNORES.has(copied)) { c.ev.push({ t: 'copy', p: by, card: null }); return noEffect(); }
      c.ev.push({ t: 'copy', p: by, card: copied });
      return effect(c, copied, by);
    }
  }
}

function afterTarget(card: CardId, by: Player, t: Player): Step[] {
  switch (card) {
    case C.CAGADA: return [{ k: 'cagada', by, target: t }];
    case C.CABLE: return [{ k: 'cable', target: t }];
    case C.COJA: return [{ k: 'draw', p: t, n: 1 }];
    case C.PERRO: return [{ k: 'perro', target: t }];
    case C.BANDADA: return [{ k: 'bandada', by, target: t }];
    case C.MENSAJERA: return [{ k: 'mensajera', by, target: t }];
    case C.VUELTAS: return [{ k: 'peek', by, target: t }];
  }
  return [];
}

// ---------- API pública ----------
export interface NewGameOptions { players: number; seed?: number; starter?: Player }

export function newGame(o: NewGameOptions): { state: GameState; events: GameEvent[] } {
  if (o.players < 3 || o.players > 6) throw new Error('De 3 a 6 jugadores');
  const n = o.players;
  const s: GameState = {
    n, round: 1, starter: 0, turn: 0, deck: [], discard: [], hands: Array.from({ length: n }, () => []),
    front: Array(n).fill(0), nest: Array(n).fill(0), center: 0, table: Array.from({ length: n }, () => []),
    blanca: Array(n).fill(false), estatua: [], cableNext: Array(n).fill(false), skipNext: Array(n).fill(false), cableNow: false,
    lastTurnCard: Array(n).fill(undefined), stack: [], pending: null, playing: null, deckOut: false,
    rng: (o.seed ?? (Math.random() * 2 ** 32)) | 0, over: false, winners: [],
  };
  const c: Ctx = { s, ev: [] };
  const starter = o.starter ?? randInt(s, n);
  startRound(c, starter);
  return { state: s, events: c.ev };
}

export const clone = (s: GameState): GameState => structuredClone(s);

/** Aplica una acción. No modifica el estado recibido. Lanza un error si la acción no es válida. */
export function apply(prevState: GameState, a: Action): { state: GameState; events: GameEvent[] } {
  const s = clone(prevState); const c: Ctx = { s, ev: [] }; const pd = s.pending;
  if (!pd || s.over) throw new Error('No se espera ninguna acción');
  const who = 'player' in a ? a.player : undefined;
  if (pd.type !== 'mesa' && who !== pd.player) throw new Error(`Le toca decidir al jugador ${pd.player}`);

  switch (a.type) {
    case 'play': {
      if (pd.type !== 'turn' || !pd.playable.includes(a.index)) throw new Error('No puedes jugar esa carta');
      const [card] = s.hands[a.player].splice(a.index, 1);
      if (card === C.BLANCA || card === C.ESTATUA) s.table[a.player].push(card); else s.discard.push(card);
      s.pending = null; s.playing = { card, by: a.player };
      c.ev.push({ t: 'play', p: a.player, card });
      s.stack.push({ k: 'effect', card, by: a.player, loro: false, origin: a.player });
      run(c); break;
    }
    case 'draw': {
      if (pd.type !== 'turn' || !pd.mustDraw) throw new Error('Si puedes jugar una carta, tienes que jugarla');
      s.pending = null;
      drawCards(c, a.player, 1);
      moveMigas(c, 'reserve', 'center', MIGA_AL_ROBAR); // quien no puede jugar alimenta el centro
      s.lastTurnCard[a.player] = null;
      if (s.deckOut) endRound(c, null); else beginTurn(c, next(s, a.player));
      break;
    }
    case 'target': {
      if (pd.type !== 'target' || !pd.options.includes(a.target)) throw new Error('No puedes elegir a ese jugador');
      const st = s.stack.pop()!; if (st.k !== 'target') throw new Error('Estado inconsistente');
      s.pending = null;
      push(s, { k: 'guard', card: st.card, by: st.by, target: a.target, then: afterTarget(st.card, st.by, a.target) });
      run(c); break;
    }
    case 'escondite': {
      if (pd.type !== 'escondite') throw new Error('No se espera el Escondite');
      const st = s.stack.pop()!; if (st.k !== 'guard') throw new Error('Estado inconsistente');
      s.pending = null;
      if (a.use) {
        const h = s.hands[a.player]; h.splice(h.indexOf(C.ESCONDITE), 1); s.discard.push(C.ESCONDITE);
        c.ev.push({ t: 'escondite', p: a.player, card: st.card, by: st.by });
      } else push(s, ...st.then);
      run(c); break;
    }
    case 'discard': {
      if (pd.type !== 'discard') throw new Error('No se espera un descarte');
      if (a.index < 0 || a.index >= s.hands[a.player].length) throw new Error('Carta inexistente');
      s.pending = null;
      if (pd.reason === 'charco') {
        const [card] = s.hands[a.player].splice(a.index, 1); s.discard.push(card);
        c.ev.push({ t: 'discard', p: a.player, card, reason: 'charco' });
      } else {
        const st = s.stack[s.stack.length - 1]; if (st.k !== 'lluvia') throw new Error('Estado inconsistente');
        st.picks.push([a.player, a.index]); st.ask.shift();
        if (st.ask.length) s.pending = { type: 'discard', player: st.ask[0], reason: 'lluvia' };
      }
      run(c); break;
    }
    case 'devolver': {
      if (pd.type !== 'devolver') throw new Error('Ahora no toca devolver cartas');
      const h = s.hands[a.player], ix = [...new Set(a.indices)];
      if (ix.length !== RETURN_COUNT || a.indices.length !== RETURN_COUNT || ix.some(i => !Number.isInteger(i) || i < 0 || i >= h.length))
        throw new Error(RETURN_COUNT === 1 ? 'Tienes que devolver 1 carta' : `Tienes que devolver ${RETURN_COUNT} cartas distintas`);
      const st = s.stack[s.stack.length - 1]; if (st?.k !== 'devolver') throw new Error('Estado inconsistente');
      s.pending = null;
      const back = ix.sort((x, y) => y - x).map(i => h.splice(i, 1)[0]);
      s.deck.push(...back);
      c.ev.push({ t: 'devolver', p: a.player, cards: back });
      st.ps.shift();
      if (st.ps.length) s.pending = { type: 'devolver', player: st.ps[0] };
      else { s.stack.pop(); shuffle(s, s.deck); c.ev.push({ t: 'barajar' }); beginTurn(c, s.starter); }
      break;
    }
    case 'mesa': {
      if (pd.type !== 'mesa') throw new Error('No se espera la Mesa');
      const ok = a.order.length === s.n && new Set(a.order).size === s.n && a.order.every(p => p >= 0 && p < s.n);
      if (!ok) throw new Error('El orden de la Mesa debe incluir a todos los jugadores una vez');
      s.pending = null;
      const got = a.order.slice(0, Math.min(s.center, s.n));
      for (const p of got) moveMigas(c, 'center', { p }, 1);
      c.ev.push({ t: 'mesa', order: [...a.order], got });
      run(c); break;
    }
    default: throw new Error(`Acción desconocida: ${(a as { type: string }).type}`);
  }
  return { state: s, events: c.ev };
}

/** Solo para pruebas: recalcula la decisión de turno tras preparar un escenario a mano. */
export function _refreshTurn(s: GameState) { s.pending = turnPending(s); }

/** Acciones válidas ahora mismo (para los rivales automáticos y las pruebas). */
export function legalActions(s: GameState): Action[] {
  const pd = s.pending; if (!pd || s.over) return [];
  switch (pd.type) {
    case 'turn': return pd.mustDraw ? [{ type: 'draw', player: pd.player }] : pd.playable.map(index => ({ type: 'play', player: pd.player, index }));
    case 'target': return pd.options.map(target => ({ type: 'target', player: pd.player, target }));
    case 'escondite': return [{ type: 'escondite', player: pd.player, use: true }, { type: 'escondite', player: pd.player, use: false }];
    case 'discard': return s.hands[pd.player].map((_, index) => ({ type: 'discard', player: pd.player, index }));
    case 'mesa': return [{ type: 'mesa', order: [...pd.players] }];
    case 'devolver': {
      // Todas las combinaciones de RETURN_COUNT cartas de la mano
      const n = s.hands[pd.player].length, acts: Action[] = [];
      const go = (from: number, pick: number[]) => {
        if (pick.length === RETURN_COUNT) { acts.push({ type: 'devolver', player: pd.player, indices: pick }); return; }
        for (let i = from; i < n; i++) go(i + 1, [...pick, i]);
      };
      go(0, []); return acts;
    }
  }
}

/** Quién debe decidir ahora (para la Mesa, nadie en concreto: -1). */
export const decider = (s: GameState): Player => (s.pending && s.pending.type !== 'mesa' ? s.pending.player : -1);

/** Lo que puede ver un jugador (para el juego en línea): oculta manos ajenas, mazo y azar. */
export function viewFor(s: GameState, p: Player): GameState {
  const v = clone(s);
  v.hands = v.hands.map((h, i) => (i === p ? h : h.map(() => 0)));
  v.deck = v.deck.map(() => 0); v.rng = 0; v.stack = [];
  return v;
}
export function eventsFor(ev: GameEvent[], p: Player): GameEvent[] {
  return ev.map(e => {
    if (e.t === 'draw' && e.p !== p) return { ...e, cards: e.cards.map(() => 0) };
    if (e.t === 'peek' && e.p !== p) return { ...e, cards: [] };
    if (e.t === 'devolver' && e.p !== p) return { ...e, cards: e.cards.map(() => 0) }; // se devuelven en secreto
    if (e.t === 'swapCards' && e.a !== p && e.b !== p) return { ...e, aGave: 0, bGave: 0 };
    return e;
  });
}

export const totalCards = (s: GameState) =>
  s.deck.length + s.discard.length + s.hands.reduce((a, h) => a + h.length, 0) + s.table.reduce((a, t) => a + t.length, 0);

export { AFFECTS, TARGETED };
