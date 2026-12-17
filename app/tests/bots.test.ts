import { describe, it, expect } from 'vitest';
import { newGame, apply, totalCards, C, type GameState } from '../src/engine/game';
import { scenario } from './helpers';
import { chooseAction, reactionTime, type Level } from '../src/engine/bots';

function rng(seed: number) { let x = seed >>> 0; return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296); }

/** Juega una partida entera solo con rivales automáticos. Devuelve los ganadores. */
export function simulate(levels: Level[], seed: number): { s: GameState; steps: number } {
  const r = rng(seed);
  let s = newGame({ players: levels.length, seed }).state; let steps = 0;
  while (!s.over) {
    const pd = s.pending!;
    const a = pd.type === 'mesa'
      ? { type: 'mesa' as const, order: [...pd.players].map(p => [p, reactionTime(levels[p], r)] as const).sort((x, y) => x[1] - y[1]).map(x => x[0]) }
      : chooseAction(s, levels[pd.player], r)!;
    s = apply(s, a).state;
    if (++steps > 5000) throw new Error('Partida sin fin');
  }
  return { s, steps };
}

describe('Rivales automáticos', () => {
  it('fácil y normal juegan siempre jugadas válidas hasta el final (3 a 6 jugadores)', () => {
    let seed = 100;
    for (let n = 3; n <= 6; n++) for (let k = 0; k < 150; k++) {
      const levels = Array.from({ length: n }, (_, i) => (i % 2 ? 'normal' : 'facil') as Level);
      const { s } = simulate(levels, seed++);
      expect(totalCards(s)).toBe(73); expect(s.winners.length).toBeGreaterThan(0);
    }
  }, 120_000);

  it('el nivel normal gana claramente más que el fácil', () => {
    for (const n of [3, 4, 6]) {
      let wins = 0; const games = 500;
      for (let k = 0; k < games; k++) {
        const seat = k % n;
        const levels = Array.from({ length: n }, (_, i) => (i === seat ? 'normal' : 'facil') as Level);
        const { s } = simulate(levels, 5000 + k * 7 + n);
        if (s.winners.includes(seat)) wins += 1 / s.winners.length;
      }
      const rate = wins / games;
      console.log(`${n} jugadores: el normal gana el ${(rate * 100).toFixed(1)} % (al azar sería ${(100 / n).toFixed(1)} %)`);
      expect(rate).toBeGreaterThan(1.4 / n);
    }
  }, 120_000);

  it('normal espera al botín gordo: con 2 migas guarda el Abuelo y con 3 lo juega', () => {
    const X = C.CORTEJO;
    for (const [center, expected] of [[2, false], [3, true], [5, true]] as const) {
      const s = scenario({ hands: [[C.ABUELO, X, X], [X, X], [X, X]], center });
      const a = chooseAction(s, 'normal', () => .5)!;
      expect(a.type === 'play' && s.hands[0][a.index] === C.ABUELO).toBe(expected);
    }
  });

  it('normal pide mano nueva con una mano floja y se la queda si es buena', async () => {
    const { wantsNewHand } = await import('../src/engine/bots');
    const weak = scenario({ hands: [[C.NINOS, C.PANADERO, C.CON_MIGA, C.CORTEJO, C.VUELTAS], [], []] });
    const ok = scenario({ hands: [[C.ESCONDITE, C.PERRO, C.COJA, C.CHARCO, C.MENSAJERA], [], []] });
    expect(wantsNewHand(weak, 0)).toBe(true); expect(wantsNewHand(ok, 0)).toBe(false);
  });
});
