import type { Action, GameEvent, GameState } from '../engine/game';

// En cada móvil, su jugador es siempre el 0 (abajo). El anfitrión gira los índices antes de enviar
// el estado y los eventos, y deshace el giro de las acciones que recibe. Girar conserva el orden
// "hacia la izquierda", así que las reglas no cambian.

const ONE = new Set(['p', 'a', 'b', 'by', 'target', 'turn', 'starter', 'closer', 'player', 'origin']);
const LIST = new Set(['winners', 'got', 'order', 'options', 'players', 'estatua', 'ps', 'ask']);
const BY_SEAT = new Set(['hands', 'front', 'nest', 'blanca', 'cableNext', 'skipNext', 'lastTurnCard', 'nests', 'table']);

/** Gira un objeto del motor para que el jugador `k` pase a ser el 0. */
export function rotate<T>(x: T, k: number, n: number): T {
  const m = (p: number) => ((p - k) % n + n) % n;
  const walk = (v: unknown, key?: string): unknown => {
    if (v === null || typeof v !== 'object') {
      return typeof v === 'number' && key && ONE.has(key) && v >= 0 ? m(v) : v;
    }
    if (Array.isArray(v)) {
      if (key && LIST.has(key)) return v.map(p => (typeof p === 'number' ? m(p) : p));
      if (key && BY_SEAT.has(key) && v.length === n) return v.map((_, i) => walk(v[(i + k) % n]));
      if (key === 'picks') return (v as [number, number][]).map(([p, c]) => [m(p), c]);
      return v.map(e => walk(e));
    }
    const o: Record<string, unknown> = {};
    for (const [kk, vv] of Object.entries(v as Record<string, unknown>)) o[kk] = walk(vv, kk);
    return o;
  };
  return walk(x) as T;
}

export const rotateState = (s: GameState, k: number) => rotate(s, k, s.n);
export const rotateEvents = (ev: GameEvent[], k: number, n: number) => rotate(ev, k, n);
/** Una acción del móvil `k` (en sus índices) a índices del anfitrión. */
export const unrotateAction = (a: Action, k: number, n: number) => rotate(a, (n - k) % n, n);
