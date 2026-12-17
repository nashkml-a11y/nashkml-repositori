// Dibuja la cara de una carta: ilustración sin deformar + nombre, frase y efecto encima.
import { TIPO_COLOR, type CardDef } from '../data/cards';

export const CW = 768, CH = 1152; // 2:3, igual que las ilustraciones

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = []; let line = '';
  for (const w of text.split(/\s+/)) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
}

export function drawFace(def: CardDef, art: HTMLImageElement, icons?: Map<string, HTMLImageElement>): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = CW; c.height = CH;
  const g = c.getContext('2d')!;
  const R = 56, B = def.id === 24 ? 30 : 16;
  // Marco blanco con contorno
  const gold = def.id === 24;
  const goldFill = () => { const gr = g.createLinearGradient(0, 0, CW, CH); gr.addColorStop(0, '#fff3a8'); gr.addColorStop(.35, '#f2b01e'); gr.addColorStop(.6, '#ffe27a'); gr.addColorStop(1, '#b97a0c'); return gr; };
  rr(g, 4, 4, CW - 8, CH - 8, R); g.fillStyle = gold ? goldFill() : '#fff'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#1b2a3a'; g.stroke();
  // Ilustración: encaja sin deformar; si la proporción no coincide, rellena con una versión desenfocada
  g.save(); rr(g, B, B, CW - 2 * B, CH - 2 * B, R - 12); g.clip();
  const aw = CW - 2 * B, ah = CH - 2 * B, ia = art.width / art.height, ca = aw / ah;
  if (Math.abs(ia - ca) > 0.01) {
    const s = Math.max(aw / art.width, ah / art.height) * 1.1;
    g.filter = 'blur(18px) brightness(0.95) saturate(1.1)';
    g.drawImage(art, B + (aw - art.width * s) / 2, B + (ah - art.height * s) / 2, art.width * s, art.height * s);
    g.filter = 'none';
    const s2 = Math.min(aw / art.width, ah / art.height);
    // Ilustraciones cuadradas: se sitúan arriba para que el texto inferior no las tape
    const dw = art.width * s2, dh = art.height * s2;
    g.drawImage(art, B + (aw - dw) / 2, B + Math.min((ah - dh) / 2, 150), dw, dh);
  } else g.drawImage(art, B, B, aw, ah);
  g.restore();

  // Cinta con el nombre
  const nameSize = def.nombre.length > 18 ? 56 : 64;
  g.font = `${nameSize}px "Lilita One"`;
  const nw = Math.min(CW - 70, g.measureText(def.nombre).width + 64), nh = nameSize + 30;
  const nx = (CW - nw) / 2, ny = 34;
  rr(g, nx, ny, nw, nh, nh / 2);
  g.fillStyle = gold ? goldFill() : TIPO_COLOR[def.tipo]; g.fill();
  g.lineWidth = 7; g.strokeStyle = '#1b2a3a'; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#1b2a3a';
  g.strokeText(def.nombre, CW / 2, ny + nh / 2 + 3, nw - 40);
  g.fillStyle = '#fff'; g.fillText(def.nombre, CW / 2, ny + nh / 2 + 3, nw - 40);

  // Panel inferior: frase + efecto (el tamaño se ajusta para que quepa)
  const px = 40, pw = CW - 2 * px, pad = 28, maxH = CH * 0.44;
  let fs = 44, ps = 34, fl: string[] = [], el: string[] = [], h = 0;
  for (; fs >= 26; fs -= 2, ps = Math.round(fs * 0.78)) {
    g.font = `italic 700 ${ps}px Nunito`; fl = wrap(g, `«${def.frase}»`, pw - 2 * pad);
    g.font = `800 ${fs}px Nunito`; el = wrap(g, def.efecto, pw - 2 * pad);
    h = pad * 2 + fl.length * ps * 1.2 + 26 + el.length * fs * 1.18;
    if (h <= maxH) break;
  }
  const py = CH - 40 - h;
  rr(g, px, py, pw, h, 34); g.fillStyle = 'rgba(255,249,234,0.94)'; g.fill();
  g.lineWidth = 6; g.strokeStyle = '#1b2a3a'; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'top';
  let y = py + pad;
  g.font = `italic 700 ${ps}px Nunito`; g.fillStyle = '#5b6573';
  for (const l of fl) { g.fillText(l, CW / 2, y); y += ps * 1.2; }
  y += 8; g.strokeStyle = '#1b2a3a33'; g.lineWidth = 3; g.setLineDash([10, 10]);
  g.beginPath(); g.moveTo(px + pad, y + 2); g.lineTo(px + pw - pad, y + 2); g.stroke(); g.setLineDash([]);
  y += 18;
  g.font = `800 ${fs}px Nunito`; g.fillStyle = '#1b2a3a';
  for (const l of el) { g.fillText(l, CW / 2, y); y += fs * 1.18; }
  // Iconos de acción: esquina inferior derecha de la ilustración, justo encima del panel
  const ims = def.iconos.map(n => icons?.get(n)).filter((i): i is HTMLImageElement => !!i);
  const S = 150, gap = 8;
  ims.forEach((im, i) => {
    const s = S / Math.max(im.width, im.height), w = im.width * s, h2 = im.height * s;
    const x = CW - px - 4 - (ims.length - i) * (S + gap) + gap + (S - w) / 2, yy = py - S + 18 + (S - h2) / 2;
    g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 5;
    g.drawImage(im, x, yy, w, h2); g.restore();
  });
  return c;
}

export function drawBack(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 512; c.height = 768;
  const g = c.getContext('2d')!;
  // El reverso original es algo más ancho: se encaja centrado sin deformar dentro de una carta 2:3
  rr(g, 4, 4, 504, 760, 38); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#1b2a3a'; g.stroke();
  const s = Math.min(492 / img.width, 748 / img.height);
  g.drawImage(img, (512 - img.width * s) / 2, (768 - img.height * s) / 2, img.width * s, img.height * s);
  return c;
}

export function downscale(src: HTMLCanvasElement, w: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = w; c.height = Math.round(src.height * w / src.width);
  c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height); return c;
}
