import { describe, expect, it } from 'vitest';
import { keepOrder, realIndex } from '../src/view/handOrder';

describe('orden de la mano en pantalla', () => {
  it('encuentra cada carta en la mano del motor, también las repetidas', () => {
    const shown = [3, 1, 2, 1], hand = [1, 1, 2, 3];
    expect(shown.map((_, i) => realIndex(shown, i, hand))).toEqual([3, 0, 2, 1]);
  });
  it('devuelve -1 si la carta no está', () => {
    expect(realIndex([5], 0, [1, 2])).toBe(-1);
    expect(realIndex([1, 1], 1, [1])).toBe(-1);
    expect(realIndex([1], -1, [1])).toBe(-1);
  });
  it('conserva el orden al perder y ganar cartas', () => {
    expect(keepOrder([3, 1, 2], [1, 2, 3])).toEqual([3, 1, 2]);
    expect(keepOrder([3, 1, 2, 1], [1, 2, 3, 7])).toEqual([3, 1, 2, 7]);
    expect(keepOrder([], [4, 5])).toEqual([4, 5]);
  });
});
