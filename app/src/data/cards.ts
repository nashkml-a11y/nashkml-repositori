import csv from './cartas.csv?raw';

export interface CardDef {
  id: number; nombre: string; copias: number; frase: string; efecto: string; archivo: string;
  especial: boolean;
}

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
    efecto: r[col('efecto')], archivo: r[col('archivo')], especial: id > 2,
  };
});
export const card = (id: number) => CARDS.find(c => c.id === id)!;
