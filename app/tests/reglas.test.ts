import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { newGame, apply, legalActions, COPIES, TOTAL_CARDS, totalCards, orderFrom, eventsFor, COBRAR, type GameState, type GameEvent } from '../src/engine/game';
import { scenario, Game, C } from './helpers';

const { GRIS, CON_MIGA, CORTEJO, CONTENEDOR, PANADERO, ABUELO, GAVIOTA, CAGADA, MESA, CACA, ESCONDITE, BLANCA,
  CABLE, ESTATUA, COJA, NINOS, LLUVIA, PERRO, BANDADA, MENSAJERA, VUELTAS, CHARCO, LORO } = C;
const X = CON_MIGA; // carta de relleno

describe('Material', () => {
  it('hay 73 cartas y las copias coinciden con cartas.csv', () => {
    expect(TOTAL_CARDS).toBe(73);
    const csv = readFileSync(new URL('../../a-migas/cartas.csv', import.meta.url), 'utf8').replace(/^﻿/, '');
    const rows = csv.trim().split('\n').slice(1);
    expect(rows.length).toBe(24);
    for (const r of rows) { const [id, , copias] = r.split(','); expect(COPIES[+id]).toBe(+copias); }
  });
  it('cada carta de cartas.csv se lee entera y su ilustración existe', async () => {
    // Una coma sin comillas en un texto parte la fila: la imagen no carga y la app se queda en «Cargando…»
    const { CARDS } = await import('../src/data/cards');
    const { existsSync } = await import('node:fs');
    expect(CARDS.length).toBe(24);
    for (const c of CARDS) {
      expect(c.archivo, c.nombre).toMatch(/^\d{2}_[a-z_]+\.webp$/);
      expect(existsSync(new URL(`../public/img/cartas/${c.archivo}`, import.meta.url)), c.archivo).toBe(true);
    }
  });
  it('reparte 6 cartas a cada uno y empieza eligiendo quien abre', () => {
    for (let n = 3; n <= 6; n++) {
      const { state: s } = newGame({ players: n, seed: n, starter: 1 });
      expect(s.hands.every(h => h.length === 6)).toBe(true);
      expect(s.deck.length).toBe(73 - 6 * n);
      expect(s.pending).toEqual({ type: 'devolver', player: 1 }); expect(s.center).toBe(2); // el centro empieza con 2 migas
    }
  });
  it('de 3 a 6 jugadores', () => {
    expect(() => newGame({ players: 2 })).toThrow(); expect(() => newGame({ players: 7 })).toThrow();
  });
  it('la misma semilla da la misma partida', () => {
    const a = newGame({ players: 4, seed: 42 }).state, b = newGame({ players: 4, seed: 42 }).state;
    expect(a.hands).toEqual(b.hands); expect(a.deck).toEqual(b.deck);
  });
});

describe('Turno', () => {
  it('si puedes jugar, es obligatorio: no se puede robar', () => {
    const g = new Game(scenario({ hands: [[X, GRIS], [X], [X]] }));
    expect(() => g.draw(0)).toThrow();
  });
  it('si no puedes jugar, robas 1, pones 1 miga de la reserva en el centro y pasa el turno', () => {
    const g = new Game(scenario({ hands: [[GRIS, GRIS], [X], [X]] }));
    expect(g.s.pending).toMatchObject({ type: 'turn', mustDraw: true });
    g.draw(0);
    expect(g.s.hands[0].length).toBe(3); expect(g.s.turn).toBe(1);
    expect(g.s.center).toBe(1); expect(g.events).toContainEqual({ t: 'migas', from: 'reserve', to: 'center', n: 1 });
  });
  it('la Paloma gris solo se juega con 2 o más migas en el centro, y coge 1', () => {
    for (const center of [0, 1]) {
      const g = new Game(scenario({ hands: [[GRIS, X], [X], [X]], center }));
      expect(() => g.play(0, GRIS)).toThrow();
    }
    const g = new Game(scenario({ hands: [[GRIS, X], [X], [X]], center: 2 }));
    g.play(0, GRIS); expect(g.s.front[0]).toBe(1); expect(g.s.center).toBe(1);
    const h = new Game(scenario({ hands: [[GRIS, X], [X], [X]], center: 5 }));
    h.play(0, GRIS); expect(h.s.front[0]).toBe(1); expect(h.s.center).toBe(4);
  });
  it('la Paloma gris puede ser la última carta si hay 2 o más migas en el centro', () => {
    const g = new Game(scenario({ hands: [[GRIS], [X], [X]], center: 2 }));
    g.play(0, GRIS);
    expect(g.events).toContainEqual({ t: 'closer', p: 0 });
    expect(g.s.nest[0]).toBe(2); // 1 de la Paloma gris + 1 extra por cerrar
  });
  it('las especiales se juegan aunque no consigan nada (Abuelo con el centro vacío)', () => {
    const g = new Game(scenario({ hands: [[ABUELO, X], [X], [X]] }));
    g.play(0, ABUELO); expect(g.has('noEffect')).toBe(true); expect(g.s.turn).toBe(1);
  });
  it('el Escondite se puede jugar en tu turno, sin efecto', () => {
    const g = new Game(scenario({ hands: [[ESCONDITE, GRIS], [X], [X]] }));
    expect(g.s.pending).toMatchObject({ mustDraw: false });
    g.play(0, ESCONDITE); expect(g.has('noEffect')).toBe(true); expect(g.s.turn).toBe(1);
  });
});

describe('Fin de ronda', () => {
  it('se comprueba al terminar la carta: Niños corriendo como última carta no cierra', () => {
    const g = new Game(scenario({ hands: [[NINOS], [X], [X]] }));
    g.play(0, NINOS);
    expect(g.s.hands[0].length).toBe(1); expect(g.has('roundEnd')).toBe(false);
  });
  it('Panadero como última carta: robas y no cierras', () => {
    const g = new Game(scenario({ hands: [[PANADERO], [X], [X]] }));
    g.play(0, PANADERO);
    expect(g.s.hands[0].length).toBe(1); expect(g.s.center).toBe(1); expect(g.has('roundEnd')).toBe(false);
  });
  it('si el mazo se acaba durante una carta, se resuelve entera y luego acaba la ronda (sin miga extra si nadie cierra)', () => {
    const g = new Game(scenario({ hands: [[NINOS, X], [X], [X]], deck: [X] }));
    g.play(0, NINOS); // roba primero el 0 (se lleva la última); los demás ya no reciben nada
    expect(g.events.find(e => e.t === 'draw')).toMatchObject({ p: 0, cards: [X] });
    expect(g.events.filter(e => e.t === 'draw')).toHaveLength(3);
    expect(g.events).toContainEqual({ t: 'roundEnd', round: 1, closer: null, nests: [0, 0, 0] });
  });
  it('mazo agotado y alguien sin cartas a la vez: manda el cierre, hay miga extra', () => {
    const g = new Game(scenario({ hands: [[COJA], [X], [X]], deck: [X] }));
    g.play(0, COJA); g.target(0, 1); // el 1 roba la última carta y el 0 se ha quedado sin cartas
    expect(g.events).toContainEqual({ t: 'closer', p: 0 });
    expect(g.events.find(e => e.t === 'roundEnd')).toMatchObject({ closer: 0 });
  });
  it('robar la última carta en lugar de jugar acaba la ronda en ese momento y sin miga extra', () => {
    const g = new Game(scenario({ hands: [[GRIS], [X], [X]], deck: [X] }));
    g.draw(0);
    expect(g.events.find(e => e.t === 'roundEnd')).toMatchObject({ closer: null });
    expect(g.s.round).toBe(2);
  });
  it('varios sin cartas a la vez: la miga extra es del primero contando desde quien jugó la carta, él incluido', () => {
    // Jugador 1 juega su penúltima carta (Lluvia); 0, 1 y 2 se quedan a 0 a la vez
    const g = new Game(scenario({ hands: [[X], [LLUVIA, X], [X], [X, X]], turn: 1 }));
    g.play(1, LLUVIA);
    for (const p of [1, 2, 3, 0]) g.discard(p, X);
    expect(g.events).toContainEqual({ t: 'closer', p: 1 });
    // Y si quien jugó no se queda a 0, el siguiente a su izquierda
    const h = new Game(scenario({ hands: [[X], [LLUVIA, X, X], [X], [X, X]], turn: 1 }));
    h.play(1, LLUVIA); for (const p of [1, 2, 3, 0]) h.discard(p, X);
    expect(h.events).toContainEqual({ t: 'closer', p: 2 });
  });
  it('gana la miga extra aunque se quede sin cartas por la carta de otro (Lluvia)', () => {
    const g = new Game(scenario({ hands: [[LLUVIA, X, X], [X], [X, X]] }));
    g.play(0, LLUVIA); for (const p of [0, 1, 2]) g.discard(p, X);
    expect(g.events).toContainEqual({ t: 'closer', p: 1 });
  });
  it('al acabar: migas al nido, el centro a la reserva y se cancelan los efectos', () => {
    const g = new Game(scenario({ hands: [[ABUELO], [X, X], [X, X]], center: 3, front: [0, 2, 0] }));
    g.s.blanca[1] = true; g.s.estatua = [2]; g.s.cableNext[1] = true;
    g.play(0, ABUELO);
    expect(g.s.nest).toEqual([5, 2, 0]); // 3 del Abuelo + 1 de botín gordo + 1 por cerrar
    expect(g.s.front).toEqual([0, 0, 0]); expect(g.s.center).toBe(2); // vuelven a la reserva y la ronda 2 empieza con 2
    expect(g.s.blanca).toEqual([false, false, false]); expect(g.s.estatua).toEqual([]);
    expect(g.s.cableNext).toEqual([false, false, false]);
    expect(totalCards(g.s)).toBe(73);
  });
  it('abre la ronda quien tiene menos migas; empate: desde la izquierda del anterior, que va el último', () => {
    // Empezó el 1. Empatan a 0 el 0 y el 1 → se cuenta 2, 3, 0, 1 → abre el 0
    const g = new Game(scenario({ n: 4, hands: [[X, X], [ABUELO], [X, X], [X, X]], turn: 1, starter: 1, nest: [0, 0, 5, 5], center: 2 }));
    g.play(1, ABUELO); // el 1 gana 2 + 1 migas, así que solo queda el 0 con menos
    expect(g.s.starter).toBe(0);
    const h = new Game(scenario({ n: 4, hands: [[X, X], [GRIS], [X, X], [X, X]], turn: 1, starter: 1, nest: [3, 0, 0, 3], center: 2 }));
    h.play(1, GRIS); // el 1 cierra (1 + 1 migas); el 2 sigue a 0 → abre el 2
    expect(h.s.starter).toBe(2);
    const k = new Game(scenario({ n: 4, hands: [[X, X], [X], [X, X], [X, X]], turn: 1, starter: 2, nest: [0, 0, 0, 0] }));
    k.s.deck = [X]; k.s.hands[1] = [GRIS]; k.s.pending = { type: 'turn', player: 1, playable: [], mustDraw: true };
    k.draw(1); // ronda acaba sin migas: todos a 0; anterior abrió el 2 → se cuenta 3, 0, 1, 2 → abre el 3
    expect(k.s.starter).toBe(3);
  });
  it('tras la quinta ronda gana el nido con más migas; empate: menos cartas; si sigue, comparten', () => {
    const g = new Game(scenario({ hands: [[ABUELO], [X, X], [X, X]], center: 1, nest: [5, 7, 7], round: 5 }));
    g.play(0, ABUELO);
    expect(g.s.over).toBe(true); expect(g.s.nest).toEqual([7, 7, 7]);
    expect(g.s.winners).toEqual([0]); // 0 cartas frente a 2
    const h = new Game(scenario({ hands: [[ABUELO], [X], [X, X]], center: 1, nest: [5, 7, 7], round: 5 }));
    h.s.hands[1] = []; h.s.hands[0] = [ABUELO, X]; h.s.pending = { type: 'turn', player: 0, playable: [0, 1], mustDraw: false };
    h.play(0, ABUELO); // el 1 ya estaba a 0 → cierra el 1 (8 migas)... comprobamos ganador único
    expect(h.s.winners).toEqual([1]);
    const k = new Game(scenario({ hands: [[GRIS], [X], [X]], deck: [X], nest: [3, 3, 1], round: 5 }));
    k.draw(0); // sin cierre: 0 y 1 empatan a 3 con 2 y 1 cartas → gana el 1
    expect(k.s.winners).toEqual([1]);
    const m = new Game(scenario({ hands: [[GRIS], [X, X], [X]], deck: [X], nest: [3, 3, 1], round: 5 }));
    m.draw(0); // 0 y 1 empatan a 3 con 2 cartas cada uno → comparten
    expect(m.s.winners).toEqual([0, 1]);
  });
});

describe('Cartas de migas', () => {
  it('Paloma con miga, Cortejo, Contenedor y Panadero ponen 1, 2, 3 y 1', () => {
    for (const [card, n] of [[CON_MIGA, 1], [CORTEJO, 2], [CONTENEDOR, 3], [PANADERO, 1]]) {
      const g = new Game(scenario({ hands: [[card, X], [X, X], [X, X]] }));
      g.play(0, card); expect(g.s.center).toBe(n);
    }
  });
  it('Paloma con miga: además te quedas 1 miga delante (las demás que alimentan el centro, no)', () => {
    for (const [card, n] of [[CON_MIGA, 1], [CORTEJO, 0], [CONTENEDOR, 0], [PANADERO, 0]]) {
      const g = new Game(scenario({ hands: [[card, X], [X, X], [X, X]] }));
      g.play(0, card); expect(g.s.front[0]).toBe(n);
    }
  });
  it('el Loro que copia una Paloma con miga también se queda la miga', () => {
    const g = new Game(scenario({ hands: [[CON_MIGA, X], [LORO, X], [X, X]] }));
    g.play(0, CON_MIGA); g.play(1, LORO);
    expect(g.s.front).toEqual([1, 1, 0]); expect(g.s.center).toBe(2);
  });
  it('cada ronda empieza con 2 migas en el centro, también tras la primera', () => {
    const g = new Game(scenario({ hands: [[ABUELO], [X, X], [X, X]], center: 5 }));
    g.play(0, ABUELO);
    expect(g.s.round).toBe(2); expect(g.s.center).toBe(2);
    expect(g.events).toContainEqual({ t: 'migas', from: 'reserve', to: 'center', n: 2 });
  });
  it('Contenedor: el siguiente pierde su próximo turno (no juega ni roba)', () => {
    const g = new Game(scenario({ hands: [[CONTENEDOR, X, X], [X], [X, X]] }));
    g.play(0, CONTENEDOR);
    expect(g.s.center).toBe(3); expect(g.s.hands[1].length).toBe(1);
    expect(g.s.turn).toBe(2); expect(g.events).toContainEqual({ t: 'skipped', p: 1 });
    g.play(2, X); expect(g.s.turn).toBe(0); // solo pierde uno
    g.play(0, X); expect(g.s.turn).toBe(1);
  });
  it('Contenedor: quien pierde el turno cuenta como que no jugó para el Loro', () => {
    const g = new Game(scenario({ hands: [[CONTENEDOR, X], [X, X], [LORO, X]] }));
    g.play(0, CONTENEDOR); g.play(2, LORO);
    expect(g.events).toContainEqual({ t: 'copy', p: 2, card: null });
  });
  it('Contenedor: perder el turno se cancela al acabar la ronda', () => {
    const g = new Game(scenario({ hands: [[CONTENEDOR], [X, X], [X]] }));
    g.play(0, CONTENEDOR); // el 0 cierra la ronda antes de que el 1 pierda el turno
    expect(g.s.round).toBe(2); expect(g.s.skipNext).toEqual([false, false, false]);
  });
  it('Abuelo coge todas las migas del centro (con 1 o 2 no hay botín gordo)', () => {
    for (const k of [1, 2]) {
      const g = new Game(scenario({ hands: [[ABUELO, X], [X], [X]], center: k }));
      g.play(0, ABUELO); expect(g.s.front[0]).toBe(k); expect(g.s.center).toBe(0); expect(g.has('botin')).toBe(false);
    }
  });
  it('Botín gordo: con 3 o más en el centro, el Abuelo coge además 1 de la reserva', () => {
    for (const k of [3, 4, 7]) {
      const g = new Game(scenario({ hands: [[ABUELO, X], [X], [X]], center: k }));
      g.play(0, ABUELO);
      expect(g.s.front[0]).toBe(k + 1); expect(g.s.center).toBe(0);
      expect(g.events).toContainEqual({ t: 'botin', p: 0, n: k });
      expect(g.events).toContainEqual({ t: 'migas', from: 'reserve', to: { p: 0 }, n: 1 });
    }
  });
  it('el Abuelo de oro no tiene botín gordo: siempre centro + 1', () => {
    const g = new Game(scenario({ hands: [[C.ORO, X], [X], [X]], center: 5 }));
    g.play(0, C.ORO); expect(g.s.front[0]).toBe(6); expect(g.has('botin')).toBe(false);
  });
  it('el Loro que copia al Abuelo justo después encuentra el centro vacío: sin botín gordo', () => {
    const g = new Game(scenario({ hands: [[ABUELO, X], [LORO, X], [X, X]], center: 4 }));
    g.play(0, ABUELO); expect(g.s.front[0]).toBe(5);
    g.play(1, LORO); expect(g.s.front[1]).toBe(0); expect(g.events).not.toContainEqual(expect.objectContaining({ t: 'botin', p: 1 }));
  });
  it('Abuelo de oro: todas las del centro y 1 más de la reserva (aunque el centro esté vacío)', () => {
    let g = new Game(scenario({ hands: [[C.ORO, X], [X], [X]], center: 3 }));
    g.play(0, C.ORO); expect(g.s.front[0]).toBe(4); expect(g.s.center).toBe(0);
    g = new Game(scenario({ hands: [[C.ORO, X], [X], [X]] }));
    g.play(0, C.ORO); expect(g.s.front[0]).toBe(1);
  });
  it('hay 4 Abuelos del banco y 1 Abuelo de oro', () => {
    expect(COPIES[ABUELO]).toBe(4); expect(COPIES[C.ORO]).toBe(1);
  });
  it('Gaviota intercambia mis migas con las del centro', () => {
    const g = new Game(scenario({ hands: [[GAVIOTA, X], [X], [X]], center: 5, front: [2, 0, 0] }));
    g.play(0, GAVIOTA); expect(g.s.front[0]).toBe(5); expect(g.s.center).toBe(2);
  });
  it('Caca en el parabrisas devuelve 2 (o las que haya)', () => {
    let g = new Game(scenario({ hands: [[CACA, X], [X], [X]], center: 5 })); g.play(0, CACA); expect(g.s.center).toBe(3);
    g = new Game(scenario({ hands: [[CACA, X], [X], [X]], center: 1 })); g.play(0, CACA); expect(g.s.center).toBe(0);
  });
  it('Cagada: quita 1 miga a otro; si no tiene, del centro', () => {
    let g = new Game(scenario({ hands: [[CAGADA, X], [X], [X]], center: 3, front: [0, 2, 0] }));
    g.play(0, CAGADA); g.target(0, 1); expect(g.s.front).toEqual([1, 1, 0]); expect(g.s.center).toBe(3);
    g = new Game(scenario({ hands: [[CAGADA, X], [X], [X]], center: 3 }));
    g.play(0, CAGADA); g.target(0, 2); expect(g.s.front[0]).toBe(1); expect(g.s.center).toBe(2);
  });
  it('Cagada bloqueada con Escondite: no ganas nada (ni del centro)', () => {
    const g = new Game(scenario({ hands: [[CAGADA, X], [ESCONDITE, X], [X]], center: 3 }));
    g.play(0, CAGADA); g.target(0, 1); g.escondite(1, true);
    expect(g.s.front[0]).toBe(0); expect(g.s.center).toBe(3);
  });
  it('Mesa: cada uno coge 1 por orden de reacción; si faltan, se quedan sin ella los más lentos', () => {
    const g = new Game(scenario({ n: 4, hands: [[MESA, X], [X], [X], [X]], center: 2 }));
    g.play(0, MESA);
    expect(g.s.pending).toMatchObject({ type: 'mesa' });
    g.mesa([2, 0, 3, 1]);
    expect(g.s.front).toEqual([1, 0, 1, 0]); expect(g.s.center).toBe(0);
  });
  it('Mesa: la Paloma blanca no la excluye (la Mesa no "afecta")', () => {
    const g = new Game(scenario({ hands: [[MESA, X], [X], [X]], center: 5 }));
    g.s.blanca[1] = true;
    g.play(0, MESA); g.mesa([1, 2, 0]); expect(g.s.front).toEqual([1, 1, 1]);
  });
  it('Paloma blanca coge 1 miga del centro', () => {
    const g = new Game(scenario({ hands: [[BLANCA, X], [X], [X]], center: 2 }));
    g.play(0, BLANCA); expect(g.s.front[0]).toBe(1); expect(g.s.blanca[0]).toBe(true);
  });
});

describe('Bloqueos: Estatua y Cable', () => {
  it('Estatua: nadie juega Palomas grises ni con miga hasta que empieza el siguiente turno de su dueño', () => {
    const g = new Game(scenario({ hands: [[ESTATUA, X, X], [X, GRIS, ABUELO], [X, X], [X]], center: 2, n: 4 }));
    g.play(0, ESTATUA);
    expect(g.s.pending).toMatchObject({ player: 1, playable: [2] }); // solo el Abuelo
    g.play(1, ABUELO);
    expect(g.s.pending).toMatchObject({ player: 2, mustDraw: true }); g.draw(2);
    expect(g.s.pending).toMatchObject({ player: 3, mustDraw: true }); g.draw(3);
    expect(g.s.pending).toMatchObject({ player: 0, playable: [0, 1] }); // se acabó al empezar mi turno
  });
  it('ni Paloma blanca ni Escondite libran de la Estatua', () => {
    const g = new Game(scenario({ hands: [[ESTATUA, X], [X, ESCONDITE], [X]] }));
    g.s.blanca[1] = true;
    g.play(0, ESTATUA);
    expect(g.s.pending).toMatchObject({ player: 1, playable: [1] }); // solo el Escondite (sin efecto)
  });
  it('Cable: solo a otro; en su próximo turno no puede jugar Palomas grises ni con miga, y después sí', () => {
    const g = new Game(scenario({ hands: [[CABLE, X, X], [X, X, ABUELO], [X, X]], center: 1 }));
    g.play(0, CABLE);
    expect(g.s.pending).toMatchObject({ type: 'target', options: [1, 2] });
    g.target(0, 1);
    expect(g.s.pending).toMatchObject({ player: 1, playable: [2] });
    g.play(1, ABUELO); g.play(2, X); g.play(0, X);
    expect(g.s.pending).toMatchObject({ player: 1, playable: [0, 1] });
  });
});

describe('Escondite y Paloma blanca', () => {
  const affecting = [CONTENEDOR, CAGADA, CABLE, COJA, PERRO, BANDADA, MENSAJERA, VUELTAS];
  it.each(affecting)('el Escondite anula la carta %i contra quien lo usa', card => {
    const g = new Game(scenario({ hands: [[card, X, X], [ESCONDITE, X], [X, X]], center: 1, front: [0, 1, 0] }));
    g.play(0, card);
    if (g.s.pending?.type === 'target') g.target(0, 1);
    expect(g.s.pending).toMatchObject({ type: 'escondite', player: 1, card });
    const before = structuredClone(g.s.hands[1]);
    g.escondite(1, true);
    expect(g.s.hands[1]).toEqual(before.filter(c => c !== ESCONDITE));
    expect(g.s.front[1]).toBe(1); expect(g.has('escondite')).toBe(true);
  });
  it('si decide no usarlo, la carta le afecta', () => {
    const g = new Game(scenario({ hands: [[COJA, X], [ESCONDITE, X], [X]] }));
    g.play(0, COJA); g.target(0, 1); g.escondite(1, false);
    expect(g.s.hands[1].length).toBe(3);
  });
  it('no se pregunta por el Escondite en cartas que no afectan (Abuelo, Gaviota, Caca, Mesa)', () => {
    for (const card of [ABUELO, GAVIOTA, CACA]) {
      const g = new Game(scenario({ hands: [[card, X], [ESCONDITE, X], [X]], center: 3 }));
      g.play(0, card); expect(g.s.pending).toMatchObject({ type: 'turn', player: 1 });
    }
  });
  it('Niños corriendo: el Escondite libra solo a quien lo usa', () => {
    const g = new Game(scenario({ hands: [[NINOS, X], [ESCONDITE, X], [X]] }));
    g.play(0, NINOS); g.escondite(1, true);
    expect(g.s.hands.map(h => h.length)).toEqual([2, 1, 2]);
  });
  it('de la Lluvia nadie se libra: ni con el Escondite ni con la Paloma blanca', () => {
    const g = new Game(scenario({ hands: [[LLUVIA, X, X], [ESCONDITE, X], [X, X]] }));
    g.s.blanca[2] = true;
    g.play(0, LLUVIA);
    expect(g.s.pending).toMatchObject({ type: 'discard', player: 0 });
    g.discard(0, X); g.discard(1, X); g.discard(2, X);
    expect(g.has('escondite')).toBe(false); expect(g.has('immune')).toBe(false);
    expect(g.s.hands.map(x => x.length)).toEqual([1, 1, 1]);
  });
  it('Escondite como última carta: te quedas sin cartas y cierras', () => {
    const g = new Game(scenario({ hands: [[PERRO, X], [ESCONDITE], [X]] }));
    g.play(0, PERRO); g.target(0, 1); g.escondite(1, true);
    expect(g.events).toContainEqual({ t: 'closer', p: 1 });
  });
  it('a quien tiene la Paloma blanca no se le puede elegir; si no hay nadie, la carta no hace nada', () => {
    const g = new Game(scenario({ hands: [[PERRO, X, X], [X], [X]] }));
    g.s.blanca[1] = true;
    g.play(0, PERRO); expect(g.s.pending).toMatchObject({ type: 'target', options: [2] });
    const h = new Game(scenario({ hands: [[PERRO, X], [X], [X]] }));
    h.s.blanca[1] = true; h.s.blanca[2] = true;
    h.play(0, PERRO); expect(h.has('noEffect')).toBe(true); expect(h.s.turn).toBe(1);
  });
  it('Perro: si el elegido tiene migas delante, devuelve 1 a la reserva y no le hace robar', () => {
    const g = new Game(scenario({ hands: [[PERRO, X], [X, X], [X]], front: [0, 2, 0] }));
    g.play(0, PERRO); g.target(0, 1);
    expect(g.s.front).toEqual([0, 1, 0]); expect(g.s.hands[1].length).toBe(2); expect(g.has('draw')).toBe(false);
  });
  it('Perro: si el elegido no tiene migas delante, roba 1 carta', () => {
    const g = new Game(scenario({ hands: [[PERRO, X], [X, X], [X]] }));
    g.play(0, PERRO); g.target(0, 1);
    expect(g.s.hands[1].length).toBe(3); expect(g.events).toContainEqual(expect.objectContaining({ t: 'draw', p: 1 }));
    expect(g.has('discard')).toBe(false);
  });
  it('Perro: a quien le queda 1 carta y no tiene migas no le hace cerrar, le hace robar', () => {
    const g = new Game(scenario({ hands: [[PERRO, X, X], [X], [X]] }));
    g.play(0, PERRO); g.target(0, 1);
    expect(g.s.hands[1].length).toBe(2); expect(g.has('closer')).toBe(false); expect(g.s.turn).toBe(1);
  });
  it('la Paloma blanca protege de las cartas "para todos" y del Contenedor', () => {
    const g = new Game(scenario({ hands: [[NINOS, X], [X], [X]] }));
    g.s.blanca[1] = true; g.play(0, NINOS);
    expect(g.s.hands.map(h => h.length)).toEqual([2, 1, 2]);
    const h = new Game(scenario({ hands: [[CONTENEDOR, X], [X], [X]] }));
    h.s.blanca[1] = true; h.play(0, CONTENEDOR); expect(h.s.center).toBe(3); expect(h.s.turn).toBe(1); // no pierde el turno
  });
  it('la Paloma blanca dura hasta que empieza mi próximo turno', () => {
    const g = new Game(scenario({ hands: [[BLANCA, X], [COJA, X], [X, X]] }));
    g.play(0, BLANCA);
    g.play(1, COJA); expect(g.s.pending).toMatchObject({ type: 'target', options: [2] }); g.target(1, 2);
    g.play(2, X);
    expect(g.s.blanca[0]).toBe(false); expect(g.events).toContainEqual({ t: 'expire', p: 0, card: BLANCA });
  });
});

describe('Cartas de manos', () => {
  it('Paloma coja: el elegido roba 1', () => {
    const g = new Game(scenario({ hands: [[COJA, X], [X], [X]] }));
    g.play(0, COJA); g.target(0, 2); expect(g.s.hands[2].length).toBe(2);
  });
  it('Bandada: 1 carta al azar de cada mano, intercambiadas', () => {
    const g = new Game(scenario({ hands: [[BANDADA, ABUELO], [GAVIOTA, CACA], [X]] }));
    g.play(0, BANDADA); g.target(0, 1);
    expect(g.s.hands[0].length).toBe(1); expect(g.s.hands[1].length).toBe(2);
    expect(g.s.hands[1]).toContain(ABUELO); expect([GAVIOTA, CACA]).toContain(g.s.hands[0][0]);
  });
  it('Bandada y Mensajera como última carta: no hay cambio', () => {
    for (const card of [BANDADA, MENSAJERA]) {
      const g = new Game(scenario({ hands: [[card], [X, X], [X]] }));
      g.play(0, card);
      expect(g.has('swapCards') || g.has('swapHands')).toBe(false); expect(g.events).toContainEqual({ t: 'closer', p: 0 });
    }
  });
  it('Mensajera: cambia toda la mano', () => {
    const g = new Game(scenario({ hands: [[MENSAJERA, ABUELO], [GRIS, GRIS, CACA], [X]] }));
    g.play(0, MENSAJERA); g.target(0, 1);
    expect(g.s.hands[0]).toEqual([GRIS, GRIS, CACA]); expect(g.s.hands[1]).toEqual([ABUELO]);
  });
  it('Palomas dando vueltas: ves la mano del elegido', () => {
    const g = new Game(scenario({ hands: [[VUELTAS, X], [ABUELO, GRIS], [X]] }));
    g.play(0, VUELTAS); g.target(0, 1);
    expect(g.events).toContainEqual({ t: 'peek', p: 0, target: 1, cards: [ABUELO, GRIS] });
  });
  it('Lluvia: todos, tú incluido, descartan a la vez 1 carta a su elección', () => {
    const g = new Game(scenario({ hands: [[LLUVIA, ABUELO, X], [GRIS, CACA], [PERRO, X]] }));
    g.play(0, LLUVIA);
    g.discard(0, X); g.discard(1, CACA);
    expect(g.s.hands[1]).toEqual([GRIS, CACA]); // aún no se ha aplicado: es simultáneo
    g.discard(2, PERRO);
    expect(g.s.hands).toEqual([[ABUELO], [GRIS], [X]]);
  });
  it('Charco: descartas 1 carta elegida sin hacer su efecto', () => {
    const g = new Game(scenario({ hands: [[CHARCO, ABUELO, X], [X], [X]], center: 3 }));
    g.play(0, CHARCO); g.discard(0, ABUELO);
    expect(g.s.hands[0]).toEqual([X]); expect(g.s.center).toBe(3);
  });
});

describe('Loro', () => {
  const after = (prevCard: number, extra: Partial<Parameters<typeof scenario>[0]> = {}) => {
    const g = new Game(scenario({ hands: [[prevCard, X, X], [LORO, X, X], [X, X]], center: 2, ...extra }));
    g.play(0, prevCard); return g;
  };
  it('copia la carta que jugó el anterior en su turno', () => {
    const g = after(CORTEJO); g.play(1, LORO); expect(g.s.center).toBe(6); // 2 + 2 + 2
  });
  it.each([LORO, GRIS, ESCONDITE])('no hace nada si el anterior jugó %i', card => {
    const g = new Game(scenario({ hands: [[X, X], [LORO, X], [X]], center: 2, turn: 1 }));
    g.s.lastTurnCard[0] = card;
    g.play(1, LORO);
    expect(g.s.center).toBe(2); expect(g.events).toContainEqual({ t: 'copy', p: 1, card: null });
  });
  it('no hace nada si el anterior robó o aún no ha jugado', () => {
    const g = new Game(scenario({ hands: [[GRIS], [LORO, X], [X]] }));
    g.draw(0); g.play(1, LORO); expect(g.events).toContainEqual({ t: 'copy', p: 1, card: null });
    const h = new Game(scenario({ hands: [[LORO, X], [X], [X]] }));
    h.play(0, LORO); expect(h.events).toContainEqual({ t: 'copy', p: 0, card: null });
  });
  it('un Escondite usado como reacción no cuenta como "la carta anterior"', () => {
    // 2 juega Perro contra 0, que reacciona con Escondite; luego 0 juega Cortejo; 1 copia el Cortejo
    const g = new Game(scenario({ hands: [[ESCONDITE, CORTEJO, X], [LORO, X], [PERRO, X]], turn: 2 }));
    g.play(2, PERRO); g.target(2, 0); g.escondite(0, true);
    g.play(0, CORTEJO); g.play(1, LORO); expect(g.s.center).toBe(4);
  });
  it('con la Estatua en juego puede copiar una Paloma con miga', () => {
    const g = new Game(scenario({ hands: [[CON_MIGA, X], [LORO, X], [X, X]], center: 1 }));
    g.play(0, CON_MIGA);
    g.s.estatua = [2]; g.s.pending = { type: 'turn', player: 1, playable: [0], mustDraw: false };
    g.play(1, LORO); expect(g.s.center).toBe(3);
  });
  it('el Loro cuenta como la carta que copia: Escondite y Paloma blanca protegen', () => {
    const g = new Game(scenario({ hands: [[COJA, X], [LORO, X], [ESCONDITE, X]] }));
    g.play(0, COJA); g.target(0, 2); g.escondite(2, false);
    g.play(1, LORO); expect(g.s.pending).toMatchObject({ type: 'target', options: [2, 0] }); g.target(1, 2);
    expect(g.s.pending).toMatchObject({ type: 'escondite', player: 2, card: COJA });
    const h = new Game(scenario({ hands: [[COJA, X], [LORO, X], [X]] }));
    h.play(0, COJA); h.target(0, 2); h.s.blanca[2] = true;
    h.play(1, LORO); expect(h.s.pending).toMatchObject({ type: 'target', options: [0] });
  });
  it('si copia el Abuelo de oro, coge las del centro y también la de la reserva', () => {
    const g = new Game(scenario({ hands: [[C.ORO, X], [LORO, X], [X]], center: 3 }));
    g.play(0, C.ORO); g.play(1, LORO);
    expect(g.s.front).toEqual([4, 1, 0]);
  });
  it('si copia una Paloma gris no hace nada, aunque haya migas', () => {
    const g = new Game(scenario({ hands: [[GRIS, X], [LORO, X], [X]], center: 4 }));
    g.play(0, GRIS); g.play(1, LORO);
    expect(g.s.front).toEqual([1, 0, 0]); expect(g.s.center).toBe(3);
  });
  it('si copia un Contenedor (tras librarse con el Escondite), pierde el turno el siguiente al Loro', () => {
    const g = new Game(scenario({ hands: [[CONTENEDOR, X, X], [ESCONDITE, LORO, X], [X, X]], center: 2 }));
    g.play(0, CONTENEDOR); g.escondite(1, true); expect(g.s.turn).toBe(1);
    g.play(1, LORO); expect(g.s.center).toBe(8);
    expect(g.events).toContainEqual({ t: 'skipped', p: 2 }); expect(g.s.turn).toBe(0);
  });
});

describe('Partidas completas al azar', () => {
  const check = (s: GameState) => {
    expect(totalCards(s)).toBe(73);
    expect(s.center).toBeGreaterThanOrEqual(0);
    for (const f of s.front) expect(f).toBeGreaterThanOrEqual(0);
    if (!s.over) expect(s.pending).not.toBeNull();
  };
  it('3 a 6 jugadores, 300 partidas cada uno: siempre terminan y nunca rompen las reglas', () => {
    let seed = 1;
    for (let n = 3; n <= 6; n++) for (let k = 0; k < 300; k++) {
      let { state: s } = newGame({ players: n, seed: seed++ });
      let steps = 0; const rng = (() => { let x = seed * 9301; return () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); })();
      while (!s.over) {
        const acts = legalActions(s); expect(acts.length).toBeGreaterThan(0);
        let a = acts[Math.floor(rng() * acts.length)];
        if (a.type === 'mesa') a = { type: 'mesa', order: [...a.order].sort(() => rng() - .5) };
        s = apply(s, a).state; check(s);
        if (++steps > 5000) throw new Error('Partida sin fin');
      }
      expect(s.round).toBe(5); expect(s.winners.length).toBeGreaterThan(0);
    }
  }, 180_000);
});

/** Todos devuelven su primera carta. */
function allReturn(g: Game) { while (g.s.pending?.type === 'devolver') g.act({ type: 'devolver', player: g.s.pending.player, indices: [0] }); }

describe('Elegir mano (6 cartas, te quedas 5)', () => {
  it('cada uno devuelve 1, por orden desde quien abre; luego se baraja y empieza quien abre', () => {
    for (let n = 3; n <= 6; n++) {
      const g = new Game(newGame({ players: n, seed: 40 + n, starter: n - 1 }).state);
      const asked: number[] = [];
      while (g.s.pending?.type === 'devolver') { asked.push(g.s.pending.player); g.act({ type: 'devolver', player: g.s.pending.player, indices: [5] }); }
      expect(asked).toEqual(orderFrom(g.s, n - 1));
      expect(g.s.hands.every(h => h.length === 5)).toBe(true);
      expect(g.s.deck.length).toBe(73 - 5 * n);
      expect(totalCards(g.s)).toBe(73);
      expect(g.has('barajar')).toBe(true);
      expect(g.s.pending).toMatchObject({ type: 'turn', player: n - 1 });
    }
  });
  it('las cartas devueltas son las elegidas y vuelven al mazo', () => {
    const g = new Game(newGame({ players: 3, seed: 5, starter: 0 }).state);
    const h = [...g.s.hands[0]];
    g.act({ type: 'devolver', player: 0, indices: [4] });
    expect(g.s.hands[0]).toEqual(h.filter((_, i) => i !== 4));
    const e = g.events.find(x => x.t === 'devolver') as Extract<GameEvent, { t: 'devolver' }>;
    expect(e.cards).toEqual([h[4]]);
  });
  it('hay que devolver exactamente 1 carta', () => {
    const { state: s } = newGame({ players: 3, seed: 5, starter: 0 });
    expect(() => apply(s, { type: 'devolver', player: 0, indices: [] })).toThrow();
    expect(() => apply(s, { type: 'devolver', player: 0, indices: [1, 1] })).toThrow();
    expect(() => apply(s, { type: 'devolver', player: 0, indices: [1, 2] })).toThrow();
    expect(() => apply(s, { type: 'devolver', player: 0, indices: [9] })).toThrow();
    expect(() => apply(s, { type: 'devolver', player: 1, indices: [0] })).toThrow();
  });
  it('en secreto: los demás no ven qué cartas devuelve', () => {
    const g = new Game(newGame({ players: 3, seed: 5, starter: 0 }).state);
    const ev = g.act({ type: 'devolver', player: 0, indices: [0] });
    const mine = eventsFor(ev, 0).find(x => x.t === 'devolver') as Extract<GameEvent, { t: 'devolver' }>;
    const theirs = eventsFor(ev, 1).find(x => x.t === 'devolver') as Extract<GameEvent, { t: 'devolver' }>;
    expect(mine.cards.every(c => c > 0)).toBe(true);
    expect(theirs.cards).toEqual([0]);
  });
  it('se repite en cada ronda', () => {
    const g = new Game(newGame({ players: 3, seed: 9, starter: 0 }).state);
    allReturn(g);
    let guard = 0;
    while (g.s.round === 1 && guard++ < 400) {
      const pd = g.s.pending!;
      if (pd.type === 'devolver') { allReturn(g); continue; }
      g.act(legalActions(g.s)[0]);
    }
    expect(g.s.round).toBe(2);
    expect(g.s.pending?.type).toBe('devolver');
    expect(g.s.hands.every(h => h.length === 6)).toBe(true);
  });
});

describe('Cartas de cobrar', () => {
  it('son Paloma gris, Paloma con miga, Abuelo del banco, Abuelo de oro, Gaviota, Cagada, Paloma blanca y Mesa', () => {
    expect([...COBRAR].sort((a, b) => a - b)).toEqual([GRIS, CON_MIGA, ABUELO, GAVIOTA, CAGADA, MESA, BLANCA, C.ORO].sort((a, b) => a - b));
  });
});
