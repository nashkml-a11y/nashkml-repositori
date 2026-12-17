// Rivales automáticos. Fácil: al azar. Normal: con criterio.
// Solo usan lo que su jugador puede ver (viewFor): no hacen trampas con las manos ajenas.
import { C, COBRAR, RETURN_COUNT, BOTIN_MIN, BOTIN_EXTRA, legalActions, viewFor, next, orderFrom, type Action, type GameState, type Player, type CardId } from './game';

export type Level = 'facil' | 'normal';
type Rand = () => number;

const pick = <T>(a: T[], r: Rand) => a[Math.floor(r() * a.length)];

/** Tiempo de reacción en la Mesa de restaurante (ms). */
export function reactionTime(level: Level, r: Rand = Math.random) {
  return level === 'facil' ? 600 + r() * 700 : 330 + r() * 520;
}

/** Elige la acción de un rival. Para la Mesa devuelve null: la resuelve la interfaz con el minijuego. */
export function chooseAction(state: GameState, level: Level, r: Rand = Math.random): Action | null {
  const pd = state.pending; if (!pd || pd.type === 'mesa') return null;
  const me = pd.player; const s = viewFor(state, me);
  // Estas dos decisiones siguen el mismo criterio en los dos niveles (el fácil, con más azar)
  if (pd.type === 'devolver') return { type: 'devolver', player: me, indices: cardsToReturn(s, me, level, r) };
  if (pd.type === 'turn') {
    const h = s.hands[me];
    const vals = pd.playable.map(i => ({ i, v: cardValue(s, me, h[i], h) }));
    // Cambia (descarta sin efecto y roba 1) cuando ninguna jugada le beneficia o no puede jugar ninguna
    if (pd.canChange && (pd.mustChange || vals.every(x => x.v <= 0))) {
      let worst = 0;
      if (level === 'facil') worst = Math.floor(r() * h.length);
      else h.forEach((c, i) => { if (keepValue(s, me, c) < keepValue(s, me, h[worst])) worst = i; });
      return { type: 'cambiar', player: me, index: worst };
    }
    if (level === 'facil') return { type: 'play', player: me, index: pick(pd.playable, r) };
    let best = vals[0].i, bestV = -Infinity;
    for (const { i, v } of vals) { const w = v + r() * 0.05; if (w > bestV) { bestV = w; best = i; } }
    return { type: 'play', player: me, index: best };
  }
  const acts = legalActions(state);
  if (level === 'facil' || acts.length === 1) return pick(acts, r);
  switch (pd.type) {
    case 'target': return { type: 'target', player: me, target: bestTarget(s, me, pd.card, pd.options) };
    case 'escondite': return { type: 'escondite', player: me, use: worthHiding(s, me, pd.card) };
    case 'discard': {
      const h = s.hands[me]; let worst = 0;
      h.forEach((c, i) => { if (keepValue(s, me, c) < keepValue(s, me, h[worst])) worst = i; });
      return { type: 'discard', player: me, index: worst };
    }
  }
  return acts[0];
}

/** Elige qué 2 cartas devolver al mazo: conserva antes las de cobrar; luego, las que más valen. */
export function cardsToReturn(s: GameState, me: Player, level: Level = 'normal', r: Rand = Math.random): number[] {
  const h = s.hands[me];
  const score = (c: CardId) => (COBRAR.has(c) ? 100 : 0) + (level === 'facil' ? r() * 10 : keepValue(s, me, c) + r() * 0.01);
  return h.map((c, i) => ({ i, v: score(c) })).sort((a, b) => a.v - b.v).slice(0, RETURN_COUNT).map(x => x.i);
}

const COLLECTORS = new Set<CardId>([C.ABUELO, C.ORO, C.GAVIOTA]);
const rivals = (s: GameState, me: Player) => orderFrom(s, me).filter(p => p !== me);

/** Cuánto vale jugar esta carta ahora (en "migas" aproximadas). */
function cardValue(s: GameState, me: Player, c: CardId, hand: CardId[]): number {
  const center = s.center, mine = s.front[me];
  const holdsCollector = hand.some(x => x !== c && COLLECTORS.has(x));
  const last = hand.length === 1; // jugarla cierra la ronda: +1 miga (salvo que haga robar)
  const closeBonus = last ? 1.2 : 0;
  const minRival = Math.min(...rivals(s, me).filter(p => !s.blanca[p]).map(p => s.hands[p].length), 99);
  const feedCenter = (k: number) => (holdsCollector ? 0.35 : -0.45) * k;
  switch (c) {
    case C.ABUELO: {
      // Con 3 o más migas hay botín gordo (+2). Con menos, mejor esperar si hay otra carta que jugar.
      if (center >= BOTIN_MIN) return center + BOTIN_EXTRA + closeBonus;
      return (hand.length > 1 ? center * 0.3 : center) + closeBonus;
    }
    case C.ORO: return center + 2 + closeBonus;
    case C.GAVIOTA: return center - mine - (center <= mine ? 1 : 0) + closeBonus;
    case C.GRIS: return 1 + closeBonus;
    case C.BLANCA: return Math.min(1, center) + 0.6 + closeBonus;
    case C.CAGADA: return (Math.max(...rivals(s, me).map(p => (s.blanca[p] ? 0 : s.front[p]))) > 0 ? 1.4 : center > 0 ? 1 : 0) + closeBonus;
    case C.MESA: return Math.min(center, s.n) / s.n * 1.3 + closeBonus;
    case C.CON_MIGA: return feedCenter(1) + 0.1 + closeBonus;
    case C.CORTEJO: return feedCenter(2) + 0.1 + closeBonus;
    case C.CONTENEDOR: return feedCenter(3) + 0.6 + closeBonus;
    case C.PANADERO: return feedCenter(1) - 0.3; // robas: no cierras
    case C.NINOS: return -0.2;                       // todos roban, tú también
    case C.CACA: return (holdsCollector ? -0.4 : 0.35) * Math.min(2, center) + closeBonus;
    case C.CHARCO: return (hand.length >= 2 ? 0.7 : 0) + closeBonus;
    case C.LLUVIA: return 0.3 + closeBonus;
    case C.PERRO: case C.COJA: return (minRival <= 2 ? 0.9 : 0.4) + closeBonus;
    case C.CABLE: return 0.3 + closeBonus;
    case C.ESTATUA: return 0.35 + closeBonus;
    case C.BANDADA: return 0.1 + closeBonus;
    case C.MENSAJERA: return (hand.length - 1 - minRival) * 0.6 + (last ? 1.2 : 0);
    case C.VUELTAS: return 0.1 + closeBonus;
    case C.ESCONDITE: return (last ? 1.2 : -1.2);    // mejor guardarlo para defenderse
    case C.LORO: {
      const copied = s.lastTurnCard[(me - 1 + s.n) % s.n];
      if (copied == null || copied === C.LORO || copied === C.GRIS || copied === C.ESCONDITE) return -0.3 + closeBonus;
      return cardValue(s, me, copied, hand);
    }
  }
  return 0;
}

/** Cuánto interesa conservar una carta (para descartar la peor). */
function keepValue(s: GameState, me: Player, c: CardId): number {
  const order: Partial<Record<CardId, number>> = {
    [C.ORO]: 10, [C.ABUELO]: 9, [C.ESCONDITE]: 8, [C.GAVIOTA]: 7, [C.CAGADA]: 6, [C.BLANCA]: 6, [C.MESA]: 5,
    [C.PERRO]: 5, [C.COJA]: 4, [C.CHARCO]: 4, [C.MENSAJERA]: 4, [C.LORO]: 3, [C.ESTATUA]: 3, [C.CABLE]: 3,
    [C.LLUVIA]: 3, [C.CACA]: 2, [C.CONTENEDOR]: 2, [C.BANDADA]: 2, [C.VUELTAS]: 1, [C.CORTEJO]: 1,
    [C.CON_MIGA]: 1, [C.NINOS]: 0, [C.PANADERO]: 0, [C.GRIS]: s.center >= 2 ? 1 : -1,
  };
  return order[c] ?? 0;
}

function bestTarget(s: GameState, me: Player, card: CardId, options: Player[]): Player {
  const by = (f: (p: Player) => number) => options.reduce((a, b) => (f(b) > f(a) ? b : a));
  switch (card) {
    case C.CAGADA: return by(p => s.front[p] + s.nest[p] * 0.01);
    case C.PERRO: case C.COJA: case C.MENSAJERA: return by(p => -s.hands[p].length + (s.front[p] + s.nest[p]) * 0.01);
    case C.CABLE: return options.includes(next(s, me)) ? next(s, me) : options[0];
    case C.BANDADA: return by(p => s.front[p] + s.nest[p]);
    default: return by(p => s.front[p] + s.nest[p]);
  }
}

function worthHiding(s: GameState, me: Player, card: CardId): boolean {
  const n = s.hands[me].length;
  switch (card) {
    case C.CAGADA: return s.front[me] > 0;
    case C.PERRO: return n <= 3;
    case C.COJA: case C.CONTENEDOR: case C.NINOS: return n <= 3;
    case C.MENSAJERA: return n <= 3;
    case C.LLUVIA: return false; // esconderse cuesta una carta igual que descartar: mejor guardar el Escondite
    case C.CABLE: return s.hands[me].filter(c => c === C.GRIS || c === C.CON_MIGA).length >= n - 1;
    default: return false;
  }
}
