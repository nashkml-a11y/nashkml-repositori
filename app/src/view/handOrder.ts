// El jugador ordena su mano como quiere, solo en pantalla: el motor conserva su propio orden.
// Las cartas iguales son intercambiables, así que basta con emparejarlas por su número de aparición.

/** Posición en la mano del motor de la carta que está en la posición `i` de la pantalla (-1 si no está). */
export function realIndex(shown: number[], i: number, hand: number[]): number {
  if (i < 0 || i >= shown.length) return -1;
  const id = shown[i]; let k = shown.slice(0, i).filter(c => c === id).length;
  return hand.findIndex(c => c === id && k-- === 0);
}
/** La mano real respetando el orden que había en pantalla; las cartas nuevas van al final. */
export function keepOrder(shown: number[], hand: number[]): number[] {
  const rest = [...hand], out: number[] = [];
  for (const id of shown) { const i = rest.indexOf(id); if (i >= 0) { rest.splice(i, 1); out.push(id); } }
  return [...out, ...rest];
}
