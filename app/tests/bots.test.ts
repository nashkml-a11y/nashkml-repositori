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

  it('al elegir mano conservan antes las cartas de cobrar (los dos niveles)', async () => {
    const { cardsToReturn } = await import('../src/engine/bots');
    const s = scenario({ hands: [[C.GRIS, C.ESCONDITE, C.ABUELO, C.NINOS, C.MESA, C.GRIS, C.PERRO], [], []] });
    for (const lv of ['normal', 'facil'] as Level[]) for (let k = 0; k < 20; k++) {
      const back = cardsToReturn(s, 0, lv, rng(k)).map(i => s.hands[0][i]);
      expect(back).toHaveLength(1);
      expect(back.every(c => c !== C.GRIS && c !== C.ABUELO && c !== C.MESA)).toBe(true);
    }
    // normal: de las que no cobran, devuelve la que menos vale (Niños antes que el Perro o el Escondite)
    expect(cardsToReturn(s, 0, 'normal').map(i => s.hands[0][i])).toEqual([C.NINOS]);
  });
  it('si todas son de cobrar, devuelve la que menos vale', async () => {
    const { cardsToReturn } = await import('../src/engine/bots');
    const s = scenario({ hands: [[C.GRIS, C.ORO, C.ABUELO, C.GAVIOTA, C.MESA, C.BLANCA], [], []] });
    expect(cardsToReturn(s, 0, 'normal').map(i => s.hands[0][i])).toEqual([C.GRIS]); // sin migas en el centro, la Paloma gris es la que menos sirve
  });
  it('al elegir mano conservan la Paloma con miga, que ahora les da 1 miga', async () => {
    const { cardsToReturn } = await import('../src/engine/bots');
    const s = scenario({ hands: [[C.CON_MIGA, C.CON_MIGA, C.CORTEJO, C.GRIS, C.ABUELO, C.ORO], [], []] });
    expect(cardsToReturn(s, 0, 'normal').map(i => s.hands[0][i])).toEqual([C.CORTEJO]);
  });
  it('lanzan el Perro a quien más migas tiene delante', () => {
    for (const [front, t] of [[[0, 0, 3], 2], [[0, 3, 0], 1]] as const) {
      let s = scenario({ hands: [[C.PERRO, C.CON_MIGA], [C.CON_MIGA], [C.CON_MIGA]], front: [...front] });
      s = apply(s, { type: 'play', player: 0, index: 0 }).state;
      expect(chooseAction(s, 'normal', rng(1))).toEqual({ type: 'target', player: 0, target: t });
    }
  });
  it('si nadie tiene migas delante, lanzan el Perro a quien menos cartas tiene', () => {
    let s = scenario({ hands: [[C.PERRO, C.CON_MIGA], [C.CON_MIGA], [C.CON_MIGA, C.CON_MIGA]] });
    s = apply(s, { type: 'play', player: 0, index: 0 }).state;
    expect(chooseAction(s, 'normal', rng(1))).toEqual({ type: 'target', player: 0, target: 1 });
  });
  it('si pueden jugar, juegan; si no, roban', () => {
    const s = scenario({ hands: [[C.GRIS, C.GRIS], [C.CON_MIGA], [C.CON_MIGA]], deck: [C.CON_MIGA] });
    for (const lv of ['normal', 'facil'] as Level[]) expect(chooseAction(s, lv, rng(1))?.type).toBe('draw');
    const t = scenario({ hands: [[C.PANADERO, C.NINOS], [C.CON_MIGA], [C.CON_MIGA]], deck: [C.CON_MIGA] });
    for (const lv of ['normal', 'facil'] as Level[]) expect(chooseAction(t, lv, rng(1))?.type).toBe('play');
  });
});
