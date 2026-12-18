// Identificadores y número de copias de cada carta (igual que cartas.csv; una prueba lo comprueba).
export const C = {
  GRIS: 1, CON_MIGA: 2, CORTEJO: 3, CONTENEDOR: 4, PANADERO: 5, ABUELO: 6, GAVIOTA: 7, CAGADA: 8,
  MESA: 9, CACA: 10, ESCONDITE: 11, BLANCA: 12, CABLE: 13, ESTATUA: 14, COJA: 15, NINOS: 16,
  LLUVIA: 17, PERRO: 18, BANDADA: 19, MENSAJERA: 20, VUELTAS: 21, CHARCO: 22, LORO: 23, ORO: 24,
} as const;
export type CardId = number;

export const COPIES: Record<CardId, number> = {
  1: 22, 2: 21, 3: 2, 4: 2, 5: 2, 6: 4, 7: 2, 8: 2,
  9: 1, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 1, 16: 1, 17: 1, 18: 1, 19: 1, 20: 1, 21: 1, 22: 1, 23: 1, 24: 1,
};
export const TOTAL_CARDS = Object.values(COPIES).reduce((a, b) => a + b, 0); // 73

/** Especiales: todas menos Paloma gris y Paloma con miga. */
export const isSpecial = (c: CardId) => c !== C.GRIS && c !== C.CON_MIGA;

/** Cartas de un rival que "te afectan" (Escondite y Paloma blanca protegen de ellas). */
export const AFFECTS = new Set<CardId>([
  C.CONTENEDOR, C.CAGADA, C.CABLE, C.COJA, C.NINOS, C.LLUVIA, C.PERRO, C.BANDADA, C.MENSAJERA, C.VUELTAS,
]);

/** Cartas que obligan a elegir otro jugador. */
export const TARGETED = new Set<CardId>([C.CAGADA, C.CABLE, C.COJA, C.PERRO, C.BANDADA, C.MENSAJERA, C.VUELTAS]);

/** El Loro no hace nada si la carta anterior es una de estas. */
export const LORO_IGNORES = new Set<CardId>([C.LORO, C.GRIS, C.ESCONDITE]);

/** Migas mínimas en el centro para jugar la Paloma gris. */
export const GRIS_MIN = 2;
/** Botín gordo del Abuelo del banco: si coge al menos BOTIN_MIN migas, gana BOTIN_EXTRA más de la reserva. */
export const BOTIN_MIN = 3, BOTIN_EXTRA = 1;
/** Abuelo de oro: migas extra de la reserva (además de todas las del centro). */
export const ORO_EXTRA = 1;
/** Migas que se ponen en el centro al empezar cada ronda. */
export const CENTRO_INICIAL = 2;
/** Si no puedes jugar: robas 1 carta y pones estas migas de la reserva en el centro. */
export const MIGA_AL_ROBAR = 1;
/** Cartas de cobrar: las que te dan migas (los rivales las conservan antes al elegir mano). */
export const COBRAR = new Set<CardId>([C.GRIS, C.CON_MIGA, C.ABUELO, C.ORO, C.GAVIOTA, C.CAGADA, C.BLANCA, C.MESA]);

export const ROUNDS = 5;
export const HAND_SIZE = 5;
/** Al repartir cada uno recibe DEAL_SIZE cartas, se queda HAND_SIZE y devuelve el resto en secreto al mazo. */
export const DEAL_SIZE = 6;
export const RETURN_COUNT = DEAL_SIZE - HAND_SIZE;
