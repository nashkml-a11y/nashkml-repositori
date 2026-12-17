import { newGame, apply, _refreshTurn, C, type GameState, type Action, type GameEvent, type Player } from '../src/engine/game';

export interface Setup {
  n?: number; hands: number[][]; deck?: number[]; center?: number; front?: number[]; nest?: number[];
  turn?: Player; round?: number; starter?: Player;
}
/** Prepara una situación concreta de partida. El mazo por defecto tiene 30 Palomas con miga. */
export function scenario(o: Setup): GameState {
  const n = o.n ?? o.hands.length;
  const { state: s } = newGame({ players: n, seed: 7, starter: o.turn ?? 0 });
  s.hands = o.hands.map(h => [...h]);
  s.deck = o.deck ? [...o.deck] : Array(30).fill(C.CON_MIGA);
  s.discard = []; s.center = o.center ?? 0;
  s.front = o.front ? [...o.front] : Array(n).fill(0);
  s.nest = o.nest ? [...o.nest] : Array(n).fill(0);
  s.turn = o.turn ?? 0; s.starter = o.starter ?? s.turn; s.round = o.round ?? 1;
  s.stack = []; _refreshTurn(s);
  return s;
}

export class Game {
  events: GameEvent[] = [];
  constructor(public s: GameState) {}
  act(a: Action) { const r = apply(this.s, a); this.s = r.state; this.events.push(...r.events); return r.events; }
  play(p: Player, card: number) {
    const i = this.s.hands[p].indexOf(card);
    if (i < 0) throw new Error(`El jugador ${p} no tiene la carta ${card}`);
    return this.act({ type: 'play', player: p, index: i });
  }
  /** Cambia una carta: la descarta sin efecto y roba 1. */
  cambiar(p: Player, index = 0) { return this.act({ type: 'cambiar', player: p, index }); }
  target(p: Player, t: Player) { return this.act({ type: 'target', player: p, target: t }); }
  escondite(p: Player, use: boolean) { return this.act({ type: 'escondite', player: p, use }); }
  discard(p: Player, card: number) { return this.act({ type: 'discard', player: p, index: this.s.hands[p].indexOf(card) }); }
  mesa(order: Player[]) { return this.act({ type: 'mesa', order }); }
  has(t: GameEvent['t']) { return this.events.some(e => e.t === t); }
}
export { C };
