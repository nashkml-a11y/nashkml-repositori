import type { CardId } from './cards';

export type Player = number; // 0..n-1; el siguiente "a la izquierda" es (p + 1) % n

/** Pasos pendientes de resolver (pila serializable: sirve para guardar partidas y para jugar en línea). */
export type Step =
  | { k: 'effect'; card: CardId; by: Player; loro: boolean; origin: Player }
  | { k: 'target'; card: CardId; by: Player; loro: boolean }
  | { k: 'guard'; card: CardId; by: Player; target: Player; then: Step[]; onBlocked?: Step[] }
  | { k: 'draw'; p: Player; n: number }
  | { k: 'cagada'; by: Player; target: Player }
  | { k: 'cable'; target: Player }
  | { k: 'skip'; p: Player }
  | { k: 'perro'; target: Player }
  | { k: 'bandada'; by: Player; target: Player }
  | { k: 'mensajera'; by: Player; target: Player }
  | { k: 'peek'; by: Player; target: Player }
  | { k: 'lluvia'; ask: Player[]; picks: [Player, number][] }
  | { k: 'lluviaAsk'; ps: Player[] }
  | { k: 'mark'; p: Player }
  | { k: 'charco'; p: Player }
  | { k: 'mesa' }
  | { k: 'devolver'; ps: Player[] };

/** Decisión que la partida espera de alguien. */
export type Pending =
  | { type: 'turn'; player: Player; playable: number[]; mustDraw: boolean }
  | { type: 'target'; player: Player; card: CardId; options: Player[] }
  | { type: 'escondite'; player: Player; card: CardId; by: Player }
  | { type: 'discard'; player: Player; reason: 'lluvia' | 'charco' }
  | { type: 'mesa'; players: Player[] }
  | { type: 'devolver'; player: Player };

export type Action =
  | { type: 'play'; player: Player; index: number }
  | { type: 'target'; player: Player; target: Player }
  | { type: 'escondite'; player: Player; use: boolean }
  | { type: 'discard'; player: Player; index: number }
  | { type: 'mesa'; order: Player[] }
  | { type: 'draw'; player: Player }
  | { type: 'devolver'; player: Player; indices: number[] };  // las cartas que devuelve al mazo (1)

export type Place = 'reserve' | 'center' | { p: Player };

/** Lo que ha pasado, en orden, para que la interfaz lo anime. */
export type GameEvent =
  | { t: 'deal'; round: number; starter: Player }
  | { t: 'turn'; p: Player }
  | { t: 'play'; p: Player; card: CardId }
  | { t: 'copy'; p: Player; card: CardId | null }
  | { t: 'draw'; p: Player; cards: CardId[] }
  | { t: 'deckOut' }
  | { t: 'migas'; from: Place; to: Place; n: number }
  | { t: 'botin'; p: Player; n: number }
  | { t: 'devolver'; p: Player; cards: CardId[] }   // secreto: los demás solo ven cuántas
  | { t: 'barajar' }
  | { t: 'protect'; p: Player }
  | { t: 'estatua'; p: Player }
  | { t: 'cable'; p: Player }
  | { t: 'skip'; p: Player }      // perderá su próximo turno (Contenedor)
  | { t: 'skipped'; p: Player }   // ha perdido este turno
  | { t: 'expire'; p: Player; card: CardId }
  | { t: 'escondite'; p: Player; card: CardId; by: Player }
  | { t: 'immune'; p: Player; card: CardId }
  | { t: 'discard'; p: Player; card: CardId; reason: 'lluvia' | 'perro' | 'charco' }
  | { t: 'swapCards'; a: Player; b: Player; aGave: CardId; bGave: CardId }
  | { t: 'swapHands'; a: Player; b: Player }
  | { t: 'peek'; p: Player; target: Player; cards: CardId[] }
  | { t: 'mesa'; order: Player[]; got: Player[] }
  | { t: 'noEffect'; p: Player; card: CardId }
  | { t: 'closer'; p: Player }
  | { t: 'roundEnd'; round: number; closer: Player | null; nests: number[] }
  | { t: 'gameOver'; winners: Player[]; nests: number[] };

export interface GameState {
  n: number;
  round: number;                 // 1..5
  starter: Player;               // quién empezó la ronda actual
  turn: Player;
  deck: CardId[];                // la última posición es la carta de arriba
  discard: CardId[];
  hands: CardId[][];
  front: number[];               // migas delante de cada jugador (robables)
  nest: number[];                // migas en el nido (intocables)
  center: number;
  table: CardId[][];             // Paloma blanca / Estatua que siguen delante de su dueño
  blanca: boolean[];             // protegido por Paloma blanca hasta su próximo turno
  estatua: Player[];             // dueños de Estatuas activas
  cableNext: boolean[];          // le afectará el Cable en su próximo turno
  skipNext: boolean[];           // perderá su próximo turno (Contenedor)
  cableNow: boolean;             // el jugador en turno está bajo el Cable
  lastTurnCard: (CardId | null | undefined)[]; // carta jugada en su último turno de esta ronda (null: robó)
  stack: Step[];
  pending: Pending | null;
  playing: { card: CardId; by: Player } | null;   // carta que se está resolviendo
  deckOut: boolean;
  rng: number;
  over: boolean;
  winners: Player[];
}
