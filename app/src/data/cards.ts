import csv from './cartas.csv?raw';

export interface CardDef {
  id: number; nombre: string; copias: number; frase: string; efecto: string; archivo: string;
  especial: boolean;
  /** Color de la cinta: a quién le sirve la carta. */
  tipo: Tipo;
  /** Iconos de acción que se pintan en la carta (img/iconos/*.webp). */
  iconos: string[];
}

/** verde: te beneficia · rojo: perjudica a un rival · azul: neutra o afecta a todos · morado: te protege · oro: Abuelo de oro */
export type Tipo = 'verde' | 'rojo' | 'azul' | 'morado' | 'oro';
const TIPOS: Record<Tipo, number[]> = {
  verde: [1, 6, 7, 21, 22],
  rojo: [4, 8, 13, 14, 15, 18],
  azul: [2, 3, 5, 9, 10, 16, 17, 19, 20, 23],
  morado: [11, 12],
  oro: [24],
};
export const TIPO_COLOR: Record<Tipo, string> = { verde: '#2fb65a', rojo: '#e5413b', azul: '#1d8ff0', morado: '#8e55d6', oro: '#e0a91a' };
/** Qué hace cada carta, en iconos: + migas, − migas, robar, perder carta, cambiar, mirar, protección… */
export const ICONOS: Record<number, string[]> = {
  1: ['migas_mas'], 5: ['robar'], 6: ['migas_mas'], 7: ['migas_mas'],
  8: ['migas_menos', 'migas_mas'], 9: ['migas_mas'], 10: ['migas_reserva'], 11: ['escudo'], 12: ['migas_mas', 'escudo'],
  14: ['escudo_menos'], 15: ['robar'], 16: ['robar_varias'], 17: ['perder'], 18: ['migas_menos', 'robar'], 19: ['cambiar'], 20: ['cambiar'],
  21: ['mirar'], 22: ['perder'], 24: ['migas_mas'],
};
export const ALL_ICONS = [...new Set(Object.values(ICONOS).flat())];
const tipoDe = (id: number) => (Object.keys(TIPOS) as Tipo[]).find(t => TIPOS[t].includes(id)) ?? 'azul';

function parseCSV(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let f = ''; let q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(f); f = ''; if (row.some(x => x !== '')) rows.push(row); row = [];
    } else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows;
}

const [head, ...body] = parseCSV(csv);
const col = (n: string) => head.indexOf(n);
export const CARDS: CardDef[] = body.map(r => {
  const id = +r[col('numero')];
  return {
    id, nombre: r[col('nombre')], copias: +r[col('copias')], frase: r[col('frase')],
    efecto: r[col('efecto')], archivo: r[col('archivo')], especial: id > 2, tipo: tipoDe(id), iconos: ICONOS[id] ?? [],
  };
});
export const card = (id: number) => CARDS.find(c => c.id === id)!;
