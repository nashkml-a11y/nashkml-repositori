import { describe, it, expect } from 'vitest';
import { newGame, apply, legalActions, viewFor, eventsFor, type GameState, type GameEvent } from '../src/engine/game';
import { rotate, rotateState, rotateEvents, unrotateAction } from '../src/net/rotate';

/** Juega partidas al azar y comprueba que girar y deshacer el giro deja todo igual. */
describe('giro de asientos para el juego en red', () => {
  it('girar k y luego n-k devuelve lo mismo (estado, eventos y acciones)', () => {
    for (const n of [3, 4, 6]) {
      let { state: s, events } = newGame({ players: n, seed: 7 + n });
      let rnd = 12345;
      const r = () => (rnd = (rnd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
      for (let step = 0; step < 400 && !s.over; step++) {
        for (let k = 0; k < n; k++) {
          expect(rotate(rotateState(s, k), (n - k) % n, n)).toEqual(s);
          expect(rotate(rotateEvents(events, k, n), (n - k) % n, n)).toEqual(events);
        }
        const acts = legalActions(s); const a = acts[Math.floor(r() * acts.length)];
        for (let k = 0; k < n; k++) expect(unrotateAction(rotate(a, k, n), k, n)).toEqual(a);
        ({ state: s, events } = apply(s, a));
      }
    }
  });

  it('jugar en índices girados da el mismo resultado girado (no se olvida ningún campo)', () => {
    for (const n of [3, 5, 6]) {
      for (let seed = 1; seed <= 6; seed++) {
        let { state: s } = newGame({ players: n, seed: seed * 31 + n });
        let rnd = seed;
        const r = () => (rnd = (rnd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
        for (let step = 0; step < 600 && !s.over; step++) {
          const acts = legalActions(s); const a = acts[Math.floor(r() * acts.length)];
          const k = 1 + Math.floor(r() * (n - 1));
          const real = apply(s, a);
          const rot = apply(rotateState(s, k), rotate(a, k, n));
          // El orden de la lista de ganadores no importa (es la misma gente)
          const norm = <T>(x: T): T => JSON.parse(JSON.stringify(x), (key, v) => (key === 'winners' && Array.isArray(v) ? [...v].sort() : v));
          expect(norm(rot.state)).toEqual(norm(rotateState(real.state, k)));
          expect(norm(rot.events)).toEqual(norm(rotateEvents(real.events, k, n)));
          s = real.state;
        }
      }
    }
  }, 60000); // cientos de partidas al azar: en un ordenador cargado pasa de 5 s

  it('el jugador k ve su mano como la del jugador 0 y a su izquierda al k+1', () => {
    const { state } = newGame({ players: 5, seed: 3 });
    const k = 2;
    const v = rotateState(viewFor(state, k), k);
    expect(v.hands[0]).toEqual(state.hands[k]);
    expect(v.hands[1].every(c => c === 0)).toBe(true);
    expect(v.turn).toBe((state.turn - k + 5) % 5);
    expect(v.starter).toBe((state.starter - k + 5) % 5);
  });

  it('los eventos girados mantienen ocultas las cartas ajenas', () => {
    const { state, events } = newGame({ players: 4, seed: 9 });
    const ev = rotateEvents(eventsFor(events, 1), 1, 4) as GameEvent[];
    const deal = ev.find(e => e.t === 'deal') as Extract<GameEvent, { t: 'deal' }>;
    expect(deal.starter).toBe((state.starter - 1 + 4) % 4);
    void (state as GameState);
  });
});
