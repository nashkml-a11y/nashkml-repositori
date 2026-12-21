import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-700-italic.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/nunito/latin-900.css';
import './style.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { CARDS, card, TIPO_COLOR, ALL_ICONS } from './data/cards';
import { drawFace, drawBack, downscale, loadImage } from './view/cardFace';
import { Stage } from './view/scene';
import { CrumbPile } from './view/crumbs';
import { Card3D, Deck, fly, flatQ, camQ, CARD_H } from './view/cards3d';
import { sfx, unlockAudio, isMuted, setMuted } from './view/sound';
import { makeFlyer, makeDog, dropPoop, splatSprite, splatDecal, splatCanvas, droplets, startRain, travel } from './view/fx';
import { newGame, apply, canPlay, C, DEAL_SIZE, RETURN_COUNT, BOTIN_EXTRA, type GameState, type GameEvent, type Action, type Place, type Player } from './engine/game';
import { chooseAction, reactionTime, type Level } from './engine/bots';
import { Host, Client, roomId, withCode, errorText, type ToClient, type ToHost } from './net/net';
import { rotateState, rotateEvents, unrotateAction } from './net/rotate';
import { viewFor, eventsFor } from './engine/game';
import { keepOrder, realIndex } from './view/handOrder';

// ======================================================================
//  Partida completa: el motor decide, la interfaz anima los eventos.
// ======================================================================
declare const __VERSION__: string; // fecha de compilación (vite.config.ts)
const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const wait = (s: number) => new Promise<void>(r => setTimeout(r, s * 1000));
/** Espera mientras se enseña la carta de un rival; si el jugador toca la pantalla, se queda quieta hasta que vuelva a tocar. */
function holdableWait(s: number) {
  return new Promise<void>(done => {
    let held = false;
    const timer = setTimeout(finish, s * 1000);
    // Tu mano y la carta ampliada siguen respondiendo (para preparar una carta fuera de turno)
    const mine = (e: Event) => e.target instanceof Element && !!e.target.closest('#hand, #preview');
    // fuera de ahí, el toque no debe hacer nada más que dejar quieta la carta
    const noClick = (e: Event) => { if (mine(e)) return; e.preventDefault(); e.stopPropagation(); };
    addEventListener('click', noClick, true);
    function finish() {
      removeEventListener('pointerdown', onDown, true); $('#hold').hidden = true;
      setTimeout(() => removeEventListener('click', noClick, true), 400); done();
    }
    function onDown(e: PointerEvent) {
      if (mine(e)) return;
      e.preventDefault(); e.stopPropagation();
      if (!held) { held = true; clearTimeout(timer); $('#hold').hidden = false; }
      else finish();
    }
    addEventListener('pointerdown', onDown, true);
  });
}
const ALL_NAMES = ['Tú', 'Rulo', 'Chispa', 'Pepa', 'Lola', 'Paco'];
const esc = (t: string) => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const nm = (id: number) => card(id).nombre;
const pl = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

interface Face { small: HTMLCanvasElement; url: string }
const faces = new Map<number, Face>();
let backC: HTMLCanvasElement, migaImg: HTMLImageElement, migaTex: THREE.Texture;

async function load() {
  const bar = $('#bar i'), txt = $('#loadtxt');
  const files = [...new Set(CARDS.map(c => c.archivo))];
  const total = files.length + 2 + CARDS.length; let done = 0;
  const step = () => { done++; const p = Math.round(done / total * 100); bar.style.width = p + '%'; txt.textContent = `Cargando… ${p}%`; };
  const [imgs] = await Promise.all([
    Promise.all([...files.map(f => `img/cartas/${f}`), 'img/reverso.webp', 'img/miga.webp'].map(src => loadImage(src).then(i => { step(); return i; }))),
    Promise.all(['40px "Lilita One"', '700 20px Nunito', 'italic 700 20px Nunito', '800 20px Nunito', '900 20px Nunito'].map(f => document.fonts.load(f))),
  ]);
  const art = new Map(files.map((f, i) => [f, imgs[i]]));
  const icons = new Map(await Promise.all(ALL_ICONS.map(async n => [n, await loadImage(`img/iconos/${n}.webp`)] as const)));
  for (const c of CARDS) {
    const big = drawFace(c, art.get(c.archivo)!, icons);
    faces.set(c.id, { small: downscale(big, 320), url: big.toDataURL('image/webp', .88) });
    big.width = big.height = 0; // libera memoria
    step(); await new Promise(r => setTimeout(r, 0));
  }
  backC = drawBack(imgs[files.length]); migaImg = imgs[files.length + 1];
  migaTex = new THREE.Texture(migaImg); migaTex.colorSpace = THREE.SRGBColorSpace; migaTex.needsUpdate = true;
}

// ---------- Mesa ----------
let stage: Stage, deck: Deck;
const DECK_POS = new THREE.Vector3(.72, 0, .12), DISCARD_POS = new THREE.Vector3(-.72, 0, .12), CENTER = new THREE.Vector3(0, 0, .12);
let fans: Card3D[][] = [];
let tableCards: Card3D[][] = [];
let discardPile: Card3D[] = [];
let shields: (THREE.Mesh | null)[] = [];
let pile: CrumbPile | undefined, deckGlow: THREE.Mesh;

// Lo que se ve (va por detrás del estado real mientras se anima)
const disp = { round: 1, center: 0, front: [] as number[], nest: [] as number[], cards: [] as number[], deck: 0, turn: -1, blanca: [] as boolean[], estatua: [] as number[], cable: [] as boolean[] };

let G: GameState; let N = 4; let NAMES: string[] = []; let LEVEL: Level = 'normal';
const who = (p: Player) => NAMES[p];

// ---------- Etiquetas sobre la mesa ----------
const labels: HTMLElement[] = [], nameEls: HTMLElement[] = []; let centerLabel: HTMLElement;
function buildLabels() {
  const box = $('#labels'); box.innerHTML = ''; labels.length = 0;
  stage.seats.forEach((s, i) => {
    const d = document.createElement('div'); d.className = i === 0 ? 'seat me' : 'seat rival'; d.style.setProperty('--c', s.color);
    const nameHTML = `<div class="name" style="background:${s.color}">${esc(s.name)}</div>`;
    d.innerHTML = `${i === 0 ? nameHTML : ''}<div class="chip"></div><div class="tags"></div>`;
    box.append(d); labels[i] = d;
    // Rivales: el nombre va aparte, encima de la cabeza de su paloma
    if (i > 0) { const n = document.createElement('div'); n.className = 'seat nm'; n.style.setProperty('--c', s.color); n.innerHTML = nameHTML; box.append(n); nameEls[i] = n; }
  });
  centerLabel = document.createElement('div'); centerLabel.className = 'seat';
  centerLabel.innerHTML = `<div class="chip center-chip"></div>`; box.append(centerLabel);
}
function chipHTML(n: number, nest?: number, cards?: number) {
  return `<img src="img/miga.webp" alt="migas">×${n}${nest !== undefined ? `<small>nido ${nest}</small>` : ''}${cards !== undefined ? `<span class="cnt" title="cartas en la mano">${cards}</span>` : ''}`;
}
function refresh(bumpSeat = -1, bumpCenter = false) {
  for (let i = 0; i < N; i++) {
    const c = labels[i].querySelector('.chip') as HTMLElement;
    c.innerHTML = chipHTML(disp.front[i], disp.nest[i], i === 0 ? undefined : disp.cards[i]);
    if (i === bumpSeat) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
    (nameEls[i] ?? labels[i]).classList.toggle('active', disp.turn === i);
    const tags = [disp.blanca[i] && '<span class="tag bl">Protegida</span>', disp.estatua.includes(i) && '<span class="tag es">Estatua</span>', disp.cable[i] && '<span class="tag ca">Cable</span>'].filter(Boolean);
    (labels[i].querySelector('.tags') as HTMLElement).innerHTML = tags.join('');
  }
  const cc = centerLabel.querySelector('.chip') as HTMLElement; cc.innerHTML = chipHTML(disp.center);
  if (bumpCenter) { cc.classList.remove('bump'); void cc.offsetWidth; cc.classList.add('bump'); }
  pile?.set(disp.center, bumpCenter);
  deck.set(disp.deck);
  $('#round b').textContent = String(disp.round);
  $('#turn').textContent = G?.pending?.type === 'devolver' ? 'Elegid 5 cartas' : disp.turn < 0 ? '' : disp.turn === 0 ? 'Tu turno' : `Turno de ${who(disp.turn)}`;
}
function placeLabels() {
  if (!labels.length) return;
  const handTop = innerHeight - $('#hand').offsetHeight;
  type Box = { el: HTMLElement; x: number; y: number; w: number; h: number };
  const chips: Box[] = [], names: Box[] = [];
  const box = (el: HTMLElement, x: number, y: number): Box => { const w = el.offsetWidth, h = el.offsetHeight; return { el, x: THREE.MathUtils.clamp(x, w / 2 + 4, innerWidth - w / 2 - 4), y, w, h }; };
  stage.seats.forEach((s, i) => {
    if (i === 0) { // mi etiqueta: dentro de mi nido, sin tapar la mano
      const c = stage.worldToScreen(s.nest.position.clone().setY(.3)), b = box(labels[0], c.x, 0);
      b.y = Math.min(c.y, handTop - b.h / 2 - 6); chips.push(b); return;
    }
    // Rivales: migas/nido/cartas en el borde delantero del nido, justo debajo de la paloma…
    const f = stage.worldToScreen(s.nest.position.clone().add(new THREE.Vector3(0, .3, .5))), b = box(labels[i], f.x, 0);
    b.y = f.y; chips.push(b);
    // …y el nombre encima de su cabeza
    const top = s.pigeon ? s.pigeon.localToWorld(new THREE.Vector3(0, .9, .3)) : s.nest.position.clone().setY(1.3);
    const hd = stage.worldToScreen(top), n = box(nameEls[i], hd.x, 0);
    n.y = hd.y - n.h / 2 - 6; names.push(n);
  });
  const overlap = (A: Box, B: Box) => Math.abs(A.x - B.x) < (A.w + B.w) / 2 + 3 && Math.abs(A.y - B.y) < (A.h + B.h) / 2 + 3;
  for (let it = 0; it < 4; it++) {
    for (const A of chips) for (const B of chips) if (A !== B && A.y <= B.y && overlap(A, B)) B.y = A.y + (A.h + B.h) / 2 + 3; // la de abajo baja
    for (const A of names) for (const B of names) if (A !== B && A.y <= B.y && overlap(A, B)) A.y = B.y - (A.h + B.h) / 2 - 3; // la de arriba sube
  }
  // Un nombre que tapa las migas de otra paloma (la de detrás) baja hasta quedar entre esas migas y su propia cabeza
  for (const N of names) for (const C of chips) if (overlap(N, C)) N.y = C.y + (C.h + N.h) / 2 + 3;
  for (const q of [...chips, ...names]) { q.el.style.left = `${q.x}px`; q.el.style.top = `${q.y}px`; }
  const c = stage.worldToScreen(CENTER.clone().add(new THREE.Vector3(0, 0, .58)));
  centerLabel.style.left = `${c.x}px`; centerLabel.style.top = `${c.y}px`;
}

// ---------- Mi mano (DOM) ----------
const handEls = () => [...document.querySelectorAll<HTMLElement>('#hand .hc')];
const shownIds = () => handEls().map(e => +e.dataset.id!);
/** Posición de una carta en la mano del motor (en pantalla puede estar en otro sitio: el jugador la ordena a su gusto). */
const handIndex = (el: HTMLElement) => realIndex(shownIds(), handEls().indexOf(el), G.hands[0]);
/** Cartas concretas que el jugador acaba de elegir (para que, entre iguales, salga la que ha tocado). */
let leaving: HTMLElement[] = [];
function handMetrics(n: number) {
  const el = document.createElement('div'); el.className = 'hc'; $('#hand').append(el);
  const w = el.offsetWidth; el.remove();
  const gap = Math.min(w * .8, (innerWidth - w - 44) / Math.max(1, n - 1));
  return { w, h: w * 1.5, gap };
}
function slotRect(i: number, n: number) {
  const { w, h, gap } = handMetrics(n);
  const off = i - (n - 1) / 2;
  const cx = innerWidth / 2 + off * gap, bottom = innerHeight - 10 - (parseFloat(getComputedStyle(document.body).getPropertyValue('--safe-b')) || 0);
  return { cx, cy: bottom - h / 2 + Math.abs(off) * 5, w, h, rot: off * Math.min(4, 12 / Math.max(1, n - 1)) };
}
function layoutHand(animate = true) {
  const els = handEls();
  els.forEach((el, i) => {
    if (el === drag?.el) return; // la lleva el dedo
    const r = slotRect(i, els.length);
    gsap.to(el, { x: r.cx - innerWidth / 2 - r.w / 2, y: 0, rotation: r.rot, scale: 1, duration: animate ? .35 : 0, ease: 'back.out(1.6)' });
    el.style.zIndex = String(i);
  });
  markHand();
}

/** Sin el menú del navegador («Copiar imagen»…) al mantener pulsada una carta. */
function setupHandMenu() {
  $('#hand').addEventListener('contextmenu', e => e.preventDefault());
  $('#preview').addEventListener('contextmenu', e => e.preventDefault());
}
// Mantener pulsada una carta de la mano la levanta; al moverla, las demás le hacen hueco.
const LIFT_MS = 220;
let drag: { el: HTMLElement; x0: number } | null = null;
let skipClick = false, holding = false;
function setupHandSorting() {
  $('#hand').addEventListener('pointerdown', e => {
    const el = (e.target as Element).closest<HTMLElement>('.hc');
    // No se exige que sea el primer dedo: en una tablet es fácil tener otro apoyado en la pantalla al sujetarla
    if (!el || holding || e.button !== 0) return;
    holding = true; skipClick = false;
    const px = e.clientX, py = e.clientY; let cx = px, cy = py;
    const follow = () => {
      if (!drag) return;
      if (!el.isConnected) { end(); return; } // se ha jugado o cambiado mientras la movías
      if (Math.hypot(cx - px, cy - py) > 8) skipClick = true;
      const x = drag.x0 + cx - px;
      gsap.set(el, { x, y: Math.min(0, cy - py) - 18 });
      const els = handEls(), n = els.length, { w, gap } = handMetrics(n);
      const from = els.indexOf(el), to = Math.max(0, Math.min(n - 1, Math.round((x + w / 2) / gap + (n - 1) / 2)));
      if (to === from) return;
      // Se mueven las vecinas y no la carta: sacarla del DOM cortaría el gesto
      if (to > from) el.before(...els.slice(from + 1, to + 1)); else el.after(...els.slice(to, from));
      layoutHand();
    };
    const move = (m: PointerEvent) => { if (m.pointerId === e.pointerId) { cx = m.clientX; cy = m.clientY; follow(); } };
    const up = (u: PointerEvent) => { if (u.pointerId === e.pointerId) end(); };
    const end = () => {
      holding = false; clearTimeout(timer);
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (drag?.el !== el) return;
      drag = null; el.classList.remove('drag'); gsap.killTweensOf(el); layoutHand();
    };
    const timer = setTimeout(() => {
      if (!el.isConnected) { end(); return; }
      el.setPointerCapture(e.pointerId);
      gsap.killTweensOf(el);
      drag = { el, x0: +gsap.getProperty(el, 'x') };
      el.classList.add('drag'); el.style.zIndex = '99'; sfx.flip();
      gsap.to(el, { rotation: 0, scale: 1.1, duration: .15 });
      follow();
    }, LIFT_MS);
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
}
function addHandCard(id: number, at?: number) {
  const el = document.createElement('div'); el.className = 'hc'; el.dataset.id = String(id);
  el.innerHTML = `<img src="${faces.get(id)!.url}" alt="${esc(nm(id))}" draggable="false">`;
  el.onclick = () => { if (!skipClick) openPreview(el); };
  const box = $('#hand'); const ref = at !== undefined ? handEls()[at] : undefined;
  if (ref) box.insertBefore(el, ref); else box.append(el);
  return el;
}
/** Ajusta la mano en pantalla al estado real (por si alguna animación se ha saltado). */
function syncHand() {
  const shown = shownIds(); const want = keepOrder(shown, G.hands[0]);
  const same = shown.length === want.length && shown.every((id, i) => id === want[i]);
  if (same) { markHand(); return; }
  $('#hand').innerHTML = ''; want.forEach(id => addHandCard(id)); layoutHand(false);
}
function markHand() {
  const pd = G?.pending; const els = handEls();
  els.forEach(el => {
    let off = false;
    if (pd?.type === 'turn' && pd.player === 0) off = !pd.playable.includes(handIndex(el));
    el.classList.toggle('off', off);
    el.classList.toggle('sel', pd?.type === 'devolver' && returning.has(el));
    el.classList.toggle('queued', el === queued);
  });
}
/** Carta preparada fuera de turno: se juega sola al empezar tu turno, si entonces se puede. */
let queued: HTMLElement | null = null;
/** La vista ampliada está ofreciendo preparar la carta (en vez de jugarla ya). */
let pvQueue = false;

// ---------- Vista ampliada ----------
let previewEl: HTMLElement | null = null;
function whyNot(id: number): string {
  if (id === C.GRIS || id === C.CON_MIGA) {
    if (G.estatua.length) return 'La Estatua no deja jugar Palomas grises ni con miga.';
    if (G.cableNow && G.turn === 0) return 'El Cable de luz no te deja jugar Palomas grises ni con miga este turno.';
    if (id === C.GRIS) return 'Solo se puede jugar si hay 2 o más migas en el centro.';
  }
  return '';
}
function openPreview(el: HTMLElement) {
  const id = +el.dataset.id!; previewEl = el; const i = handIndex(el);
  const pv = $('#preview'); (pv.querySelector('img') as HTMLImageElement).src = faces.get(id)!.url;
  const pd = G.pending; let why = ''; let label = 'Jugar'; let can = false; pvQueue = false;
  if (waitingHuman && pd?.type === 'turn' && pd.player === 0) {
    if (pd.mustDraw) why = 'No puedes jugar ninguna carta: toca el mazo para robar 1 y poner 1 miga en el centro.';
    else if (!pd.playable.includes(i)) why = whyNot(id) || 'Ahora no puedes jugar esta carta.';
    else can = true;
  } else if (waitingHuman && pd?.type === 'discard' && pd.player === 0) { can = true; label = 'Descartar'; }
  else if (waitingHuman && pd?.type === 'devolver' && pd.player === 0) {
    can = true; label = returning.has(el) ? 'Me la quedo' : 'Devolver al mazo';
    why = RETURN_COUNT === 1 ? 'Elige la carta que devuelves al mazo. Nadie verá cuál.' : `Elige ${RETURN_COUNT} cartas para devolver al mazo (${returning.size}/${RETURN_COUNT}). Nadie verá cuáles.`;
  }
  else if (G && !G.over && pd?.type !== 'devolver') {
    can = true; pvQueue = true;
    if (queued === el) { label = 'Ya no'; why = 'La tienes preparada: se jugará sola cuando te toque.'; }
    else { label = 'Jugar en mi turno'; why = 'Aún no es tu turno: puedes dejarla preparada y se jugará sola cuando te toque.'; }
  }
  else why = 'Espera a tu turno.';
  $('.pv-why').textContent = why; $('.pv-play').textContent = label; $('.pv-play').hidden = !can;
  pv.hidden = false; sfx.flip();
  gsap.fromTo('.pv-card', { scale: .6, y: 120, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: .3, ease: 'back.out(1.7)' });
}
$('.pv-back').onclick = () => { $('#preview').hidden = true; previewEl = null; };
$('.pv-play').onclick = () => {
  const el = previewEl; if (!el) return;
  if (pvQueue) { // preparar (o dejar de preparar) la carta para tu turno
    queued = queued === el ? null : el; sfx.flip(); markHand();
    $('#preview').hidden = true; previewEl = null; return;
  }
  if (!waitingHuman) return;
  const i = handIndex(el); const pd = G.pending!;
  leaving = [el];
  if (pd.type === 'turn') humanAct({ type: 'play', player: 0, index: i });
  else if (pd.type === 'discard') humanAct({ type: 'discard', player: 0, index: i });
  else if (pd.type === 'devolver') { toggleReturn(el); $('#preview').hidden = true; previewEl = null; }
};

// Si no puedes jugar ninguna carta, tocas el mazo para robar
function setupDeckPicking(canvas: HTMLCanvasElement) {
  const ray = new THREE.Raycaster(); const v = new THREE.Vector2();
  canvas.addEventListener('pointerup', e => {
    if (canvas.dataset.dragged) { delete canvas.dataset.dragged; return; }
    const pd = G?.pending;
    if (!waitingHuman || pd?.type !== 'turn' || !pd.mustDraw) return;
    v.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(v, stage.camera);
    if (ray.intersectObjects([deck.group, deckGlow], true).length) humanAct({ type: 'draw', player: 0 });
  });
}

// ---------- Elegir mano: devolver 2 de las 7 ----------
const returning = new Set<HTMLElement>();
function toggleReturn(el: HTMLElement) {
  if (returning.has(el)) returning.delete(el);
  else { if (returning.size >= RETURN_COUNT) returning.delete([...returning][0]); returning.add(el); }
  sfx.flip(); markHand(); returnSheet();
}
function returnSheet() {
  const sh = $('#sheet'); const k = returning.size;
  (sh.querySelector('p') as HTMLElement).innerHTML = (RETURN_COUNT === 1 ? `Te quedas 5: <b>elige 1 carta para devolver al mazo</b>${k ? ' y confírmalo' : ''}. Toca una carta para verla.` : `Te quedas 5: <b>elige ${RETURN_COUNT} cartas para devolver al mazo</b> (${k}/${RETURN_COUNT}). Toca una carta para verla.`);
  const o = sh.querySelector('.opts') as HTMLElement; o.innerHTML = '';
  const b = document.createElement('button'); b.textContent = '↩ Devolver al mazo'; b.style.background = 'var(--sun)'; b.style.color = 'var(--ink)';
  b.disabled = k !== RETURN_COUNT; b.style.opacity = b.disabled ? '.45' : '1';
  b.onclick = () => { const ix = [...returning].map(handIndex).filter(i => i >= 0); if (ix.length !== RETURN_COUNT) return; leaving = [...returning]; humanAct({ type: 'devolver', player: 0, indices: ix }); };
  o.append(b); sh.hidden = false;
}

// ---------- Avisos ----------
function hint(t: string) { $('#hint').innerHTML = t ? `<span>${esc(t)}</span>` : ''; if (t) gsap.fromTo('#hint span', { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: .3 }); }
async function say(t: string, hold = 1.1) {
  const s = $('#say'); s.textContent = t; gsap.killTweensOf(s);
  await gsap.fromTo(s, { scale: 0, rotation: -8 }, { scale: 1, rotation: 0, duration: .35, ease: 'back.out(2)' });
  await wait(hold * speed); await gsap.to(s, { scale: 0, duration: .2, ease: 'back.in(2)' });
}
let modalClose: ((i: number) => void) | null = null;
/** Cierra el aviso abierto como si se hubiera pulsado el botón i. */
function closeModal(i = 0) { modalClose?.(i); }
function modal(html: string, buttons: { label: string; pri?: boolean }[]): Promise<number> {
  return new Promise(res => {
    modalClose = i => { $('#modal').hidden = true; modalClose = null; res(i); };
    const m = $('#modal'); (m.querySelector('.mtxt') as HTMLElement).innerHTML = html;
    const b = m.querySelector('.mbtns') as HTMLElement; b.innerHTML = '';
    buttons.forEach((x, i) => { const bt = document.createElement('button'); bt.textContent = x.label; if (x.pri) bt.className = 'pri'; bt.onclick = () => modalClose?.(i); b.append(bt); });
    m.hidden = false; gsap.fromTo(m.querySelector('.box'), { scale: .7, opacity: 0 }, { scale: 1, opacity: 1, duration: .3, ease: 'back.out(1.8)' });
  });
}

// ---------- Cartas en 3D ----------
const speed = 1; // multiplicador de pausas (por si se añade un ajuste de velocidad)
function deckTop() { return DECK_POS.clone().setY(deck.topY()); }
function fanSlot(seat: number, i: number, n: number) {
  const s = stage.seats[seat];
  const out = new THREE.Vector3(Math.cos(s.angle), 0, Math.sin(s.angle));
  const tan = new THREE.Vector3(-out.z, 0, out.x);
  const spread = Math.min(.16, .8 / Math.max(1, n - 1));
  const off = i - (n - 1) / 2;
  const p = s.handAnchor.clone().addScaledVector(tan, off * spread).addScaledVector(out, Math.abs(off) * .015);
  p.y = .45;
  const m = new THREE.Matrix4().lookAt(p, p.clone().add(out), new THREE.Vector3(0, 1, 0));
  const q = new THREE.Quaternion().setFromRotationMatrix(m)
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -.35))
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -off * Math.min(.12, .6 / Math.max(1, n))));
  return { p, q, s: .62 };
}
function layoutFan(seat: number, dur = .3) { const f = fans[seat]; f.forEach((c, i) => fly(c.group, fanSlot(seat, i, f.length), dur, 0, 'power2.out')); }
function newCard(face: number | null) {
  const c = new Card3D(face ? faces.get(face)!.small : null, backC); stage.scene.add(c.group); return c;
}
function takeFromDeck() {
  const c = newCard(null); c.group.position.copy(deckTop()); c.group.quaternion.copy(flatQ(false, .08));
  disp.deck = Math.max(0, disp.deck - 1); deck.set(disp.deck); return c;
}
async function toHand(c: Card3D, id: number, dur = .5) {
  const el = addHandCard(id); el.style.visibility = 'hidden'; layoutHand(true);
  const els = handEls(); const r = slotRect(els.indexOf(el), els.length);
  const { p, pxWorld } = stage.screenToWorld(r.cx, r.cy, 3.2);
  c.setFace(faces.get(id)!.small); sfx.whoosh(.15);
  const tw = fly(c.group, { p, q: camQ(stage, true), s: (r.h * pxWorld) / CARD_H }, dur, .6, 'power2.inOut');
  gsap.delayedCall(dur * .45, () => sfx.flip());
  await tw; el.style.visibility = ''; c.dispose();
}
async function toFan(seat: number, c: Card3D, dur = .45) {
  fans[seat].push(c); sfx.whoosh(.1);
  const n = fans[seat].length; fans[seat].slice(0, -1).forEach((cc, i) => fly(cc.group, fanSlot(seat, i, n), .3, 0));
  await fly(c.group, fanSlot(seat, n - 1, n), dur, .6);
}
/** Saca una carta de la mano de un jugador (3D). Si es la mía, la crea donde está su carta en pantalla. */
function fromHand(p: Player, id: number): Card3D {
  if (p !== 0) {
    const c = fans[p].pop() ?? newCard(null); layoutFan(p);
    if (!c.group.parent) { c.group.position.copy(stage.seats[p].handAnchor); stage.scene.add(c.group); }
    if (faces.has(id)) c.setFace(faces.get(id)!.small); return c;
  }
  const els = handEls(); const el = (previewEl && +previewEl.dataset.id! === id && !$('#preview').hidden ? previewEl : null) ?? leaving.find(e => e.isConnected && +e.dataset.id! === id) ?? els.find(e => +e.dataset.id! === id) ?? null;
  const fromPreview = !$('#preview').hidden;
  const rect = fromPreview ? $('.pv-card img').getBoundingClientRect() : el?.getBoundingClientRect();
  const c = newCard(id);
  if (rect) {
    const { p: pos, pxWorld } = stage.screenToWorld(rect.left + rect.width / 2, rect.top + rect.height / 2, 3);
    c.group.position.copy(pos); c.group.quaternion.copy(camQ(stage, true)); c.group.scale.setScalar((rect.height * pxWorld) / CARD_H);
  } else c.group.position.copy(stage.seats[0].handAnchor);
  $('#preview').hidden = true; previewEl = null;
  el?.remove(); layoutHand();
  return c;
}
function showcase() {
  const h = Math.min(innerHeight * .5, innerWidth * .62 * 1.5);
  const { p, pxWorld } = stage.screenToWorld(innerWidth / 2, innerHeight * .42, 3);
  return { p, q: camQ(stage, true), s: (h * pxWorld) / CARD_H };
}
async function toDiscard(c: Card3D) {
  const n = discardPile.length; discardPile.push(c);
  sfx.whoosh(.18);
  await fly(c.group, { p: DISCARD_POS.clone().setY(.006 + Math.min(n, 60) * .003).add(new THREE.Vector3((Math.random() - .5) * .08, 0, (Math.random() - .5) * .08)), q: flatQ(true, (Math.random() - .5) * .5), s: 1 }, .5, .5);
  sfx.flip();
}
function tableSpot(p: Player, k: number) {
  const s = stage.seats[p]; const toC = s.nest.position.clone().multiplyScalar(-1).setY(0).normalize();
  const side = new THREE.Vector3(-toC.z, 0, toC.x);
  return s.nest.position.clone().addScaledVector(toC, .85).addScaledVector(side, (k - .5) * .5).setY(.01);
}
async function hop(p: Player) {
  const pg = stage.seats[p].pigeon; if (!pg) return;
  await gsap.to(pg.position, { y: '+=.35', duration: .14, yoyo: true, repeat: 1, ease: 'power1.out' });
}

// ---------- Migas ----------
function migaSprite(size = .42) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: migaTex }));
  s.scale.set(size, size * migaImg.height / migaImg.width, 1); stage.scene.add(s); return s;
}
function placePos(pl: Place): THREE.Vector3 {
  if (pl === 'center') return CENTER.clone().add(new THREE.Vector3(0, .25, -.22));
  if (pl === 'reserve') return new THREE.Vector3(0, 5.5, -1.5);
  return stage.seats[pl.p].frontAnchor.clone().setY(.35);
}
function bumpPlace(pl: Place, d: number) {
  if (pl === 'center') { disp.center += d; refresh(-1, true); }
  else if (pl !== 'reserve') { disp.front[pl.p] += d; refresh(pl.p); }
}
async function moveMigas(from: Place, to: Place, n: number, gap = .16) {
  const a = placePos(from), b = placePos(to); const tw: Promise<unknown>[] = [];
  for (let k = 0; k < n; k++) {
    const s = migaSprite(.45); s.position.copy(a).add(new THREE.Vector3((Math.random() - .5) * .3, 0, (Math.random() - .5) * .3));
    bumpPlace(from, -1);
    const p0 = s.position.clone(), o = { t: 0 }; const arc = from === 'reserve' ? 0 : 1.3;
    tw.push(gsap.to(o, { t: 1, duration: from === 'reserve' ? .5 : .65, ease: from === 'reserve' ? 'bounce.out' : 'power1.inOut', onUpdate: () => {
      s.position.lerpVectors(p0, b, o.t); s.position.y += Math.sin(Math.PI * o.t) * arc; s.material.rotation = o.t * 5; },
      onComplete: () => { s.removeFromParent(); bumpPlace(to, 1); if (to === 'reserve') sfx.pop(); else sfx.plink(Math.min(k, 8) * 2); } }).then());
    await wait(gap);
  }
  await Promise.all(tw);
}
function crumbBurst(at: THREE.Vector3, n = 70, color = '#ffc94a') {
  const g = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); const vel: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) { pos.set([at.x, at.y + .1, at.z], i * 3); vel.push(new THREE.Vector3((Math.random() - .5) * 3, 2 + Math.random() * 3, (Math.random() - .5) * 3)); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size: .07, transparent: true }));
  stage.scene.add(pts); let life = 1.4;
  const f = (dt: number) => {
    life -= dt; const a = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) { vel[i].y -= 9 * dt; a.setXYZ(i, a.getX(i) + vel[i].x * dt, Math.max(.01, a.getY(i) + vel[i].y * dt), a.getZ(i) + vel[i].z * dt); if (a.getY(i) <= .01) vel[i].multiplyScalar(.6); }
    a.needsUpdate = true; (pts.material as THREE.PointsMaterial).opacity = Math.min(1, life * 2);
    if (life <= 0) { pts.removeFromParent(); g.dispose(); stage.onFrame.splice(stage.onFrame.indexOf(f), 1); }
  };
  stage.onFrame.push(f);
}
function shield(p: Player, on: boolean) {
  if (on && !shields[p]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.75, 24, 16), new THREE.MeshBasicMaterial({ color: '#bfe3ff', transparent: true, opacity: .28, depthWrite: false }));
    m.position.copy(stage.seats[p].nest.position).setY(.35); m.scale.setScalar(.01); stage.scene.add(m); shields[p] = m;
    gsap.to(m.scale, { x: 1, y: 1, z: 1, duration: .5, ease: 'back.out(2)' });
    gsap.to(m.material, { opacity: .18, duration: 1, yoyo: true, repeat: -1 });
  } else if (!on && shields[p]) {
    const m = shields[p]!; shields[p] = null;
    gsap.to(m.scale, { x: .01, y: .01, z: .01, duration: .3, onComplete: () => m.removeFromParent() });
  }
}

// ---------- Animación de cada evento ----------
let lastCard = 0; // carta que se está resolviendo (para efectos propios)
let lastTarget: Player = -1; // último jugador elegido como objetivo
let gullBusy = false; let stopRain: (() => void) | null = null;
function endRain() { stopRain?.(); stopRain = null; }
const seatPos = (p: Player) => stage.seats[p].nest.position.clone();

// ---------- Efectos de cartas ----------
/** Gaviota: baja en picado al centro, cambia las migas y se larga. */
async function gullArrive(p: Player) {
  gullBusy = true;
  const g = makeFlyer('gaviota'); g.scale.setScalar(.95);
  const side = seatPos(p).x >= 0 ? -1 : 1;
  g.position.set(side * 7, 5, -4); stage.scene.add(g);
  stage.focusOn(CENTER, 2.4, .72);
  sfx.squawk(); say('«Lo tuyo es mío…»', 1);
  await travel(g, [new THREE.Vector3(side * 2, 2.2, -1), CENTER.clone().setY(1.1)], 9);
  g.lookAt(seatPos(p).setY(1.1));
  gsap.to(g.position, { y: '+=.15', duration: .3, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  crumbBurst(CENTER, 30, '#ffffff');
  gsap.delayedCall(2.2, async () => {
    gsap.killTweensOf(g.position); sfx.squawk();
    await travel(g, [new THREE.Vector3(-side * 2.5, 2.5, -2), new THREE.Vector3(-side * 9, 6, -8)], 10);
    g.userData.stop(); g.removeFromParent(); gullBusy = false;
  });
}

/** Cagada en el hombro: una paloma pasa por encima del objetivo y… */
async function poopOn(t: Player) {
  const at = seatPos(t); const human = t === 0;
  stage.focusOn(human ? at.clone().setZ(at.z - .3) : at, 1.4, .7);
  const b = makeFlyer('paloma'); b.position.set(at.x - 6, 3.6, at.z - 2); stage.scene.add(b);
  const over = at.clone().setY(3.4);
  const pass = travel(b, [over, new THREE.Vector3(at.x + 7, 4.5, at.z - 3)], 7.5);
  await wait(over.distanceTo(b.position) / 7.5);
  const pg = stage.seats[t].pigeon;
  const hit = pg ? pg.position.clone().setY(pg.position.y + 1.1) : at.clone().setY(.25);
  await dropPoop(stage, over, hit);
  sfx.splat(); droplets(stage, hit);
  if (pg) { splatSprite(stage, hit, .75); gsap.fromTo(pg.scale, { y: pg.scale.y * .7 }, { y: pg.scale.y, duration: .5, ease: 'elastic.out(1,.4)' }); }
  else splatDecal(stage, hit.setY(.02), .9);
  if (human) screenSplat();
  say(human ? '¡Plof! En tu hombro' : `¡Plof! En el hombro de ${who(t)}`, .7);
  pass.then(() => { b.userData.stop(); b.removeFromParent(); });
}
let splatURL = '';
function screenSplat() {
  splatURL ||= splatCanvas(320).toDataURL();
  const img = document.createElement('img'); img.src = splatURL; img.className = 'screen-splat';
  img.style.left = `${innerWidth * (.2 + Math.random() * .4)}px`; img.style.top = `${innerHeight * (.45 + Math.random() * .2)}px`;
  document.body.append(img);
  gsap.fromTo(img, { scale: .2, rotation: Math.random() * 90 }, { scale: 1, duration: .3, ease: 'back.out(2)' });
  gsap.to(img, { y: 60, opacity: 0, duration: 1, delay: 1.6, ease: 'power1.in', onComplete: () => img.remove() });
}

/** Caca en el parabrisas: cae en el centro y salpica las migas. */
async function poopCenter() {
  stage.focusOn(CENTER, 1, .68);
  const b = makeFlyer('paloma'); b.position.set(-7, 4, -3); stage.scene.add(b);
  const over = CENTER.clone().setY(3.6);
  const pass = travel(b, [over, new THREE.Vector3(7, 5, -4)], 8);
  await wait(over.distanceTo(b.position) / 8);
  const hit = CENTER.clone().setY(.03);
  await dropPoop(stage, over, hit);
  sfx.splat(); droplets(stage, hit.clone().setY(.1)); splatDecal(stage, hit, 1.25);
  say('«Coche recién lavado…»', .8);
  pass.then(() => { b.userData.stop(); b.removeFromParent(); });
}

/** Perro al ataque: sube a la mesa, coge la carta de la mano del objetivo y la deja en el descarte. */
/** El perro llega corriendo hasta el sitio de t y ladra. */
async function dogArrive(t: Player) {
  const at = seatPos(t); const side = at.x > .1 ? 1 : -1;
  const spot = at.clone().multiplyScalar(.72).setY(0);
  const dog = makeDog(); dog.scale.setScalar(.95); dog.position.set(side * 6.5, -1.6, at.z * .6); stage.scene.add(dog);
  stage.focusOn(spot, 2.2, .72);
  dog.userData.run(true);
  await travel(dog, [new THREE.Vector3(side * 2.9, -1.6, spot.z)], 8);
  await travel(dog, [spot], 5, { arc: 1.4 });
  dog.userData.run(false); dog.lookAt(at.x, 0, at.z);
  sfx.bark(); say('«¡Toby, no!»', .7);
  await gsap.to(dog.userData.head.rotation, { x: -.35, duration: .12, yoyo: true, repeat: 3 });
  return { dog, side };
}
/** El perro se lleva una miga de delante de t (mientras está allí, se mueve la miga). */
async function dogCrumb(t: Player, move: () => Promise<unknown>) {
  const { dog, side } = await dogArrive(t);
  say(t === 0 ? '¡El perro se lleva una de tus migas!' : `¡El perro se lleva una miga de ${who(t)}!`, .9);
  await move();
  await gsap.to(dog.userData.head.rotation, { y: .4, duration: .1, yoyo: true, repeat: 3, ease: 'sine.inOut' });
  sfx.bark(); dog.userData.run(true);
  travel(dog, [new THREE.Vector3(-side * 2.9, -1.6, 1.2)], 5, { arc: .9 }).then(() => travel(dog, [new THREE.Vector3(-side * 8, -1.6, -2)], 8)).then(() => { dog.userData.stop(); dog.removeFromParent(); });
}
async function dogSteal(t: Player, card: number) {
  const { dog, side } = await dogArrive(t);
  const c = fromHand(t, card); refresh();
  dog.attach(c.group);
  await fly(c.group, { p: dog.userData.mouth.clone(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-.2, 0, Math.PI / 2)), s: .55 }, .35, .3);
  await gsap.to(dog.userData.head.rotation, { y: .4, duration: .1, yoyo: true, repeat: 5, ease: 'sine.inOut' }); // la sacude
  dog.userData.run(true);
  await travel(dog, [DISCARD_POS.clone().setY(0).add(new THREE.Vector3(0, 0, .5))], 2.6);
  dog.userData.run(false);
  stage.scene.attach(c.group); await toDiscard(c);
  sfx.bark(); dog.userData.run(true);
  const off = new THREE.Vector3(-side * 2.9, -1.6, 1.2);
  travel(dog, [off], 5, { arc: .9 }).then(() => travel(dog, [new THREE.Vector3(-side * 8, -1.6, -2)], 8)).then(() => { dog.userData.stop(); dog.removeFromParent(); });
}
async function animate(ev: GameEvent[], after: GameState) {
  for (const e of ev) { await animateOne(e, after); await tutorAfter(e); }
  // Por seguridad, lo visible acaba igual que el estado real
  disp.center = after.center; disp.front = [...after.front]; disp.nest = [...after.nest];
  disp.cards = after.hands.map(h => h.length); disp.deck = after.deck.length;
  disp.blanca = [...after.blanca]; disp.estatua = [...after.estatua]; disp.cable = [...after.cableNext];
  if (!after.over) disp.turn = after.turn;
  refresh(); syncHand();
}

async function animateOne(e: GameEvent, after: GameState) {
  switch (e.t) {
    case 'deal': endRain(); return dealRound(e.round, e.starter, after);
    case 'turn':
      endRain(); disp.turn = e.p; lastCard = 0; refresh();
      if (e.p === 0) { sfx.coo(); }
      return;
    case 'play': {
      lastCard = e.card; lastTarget = -1; disp.cards[e.p]--;
      if (e.p !== 0) await hop(e.p), sfx.coo();
      const c = fromHand(e.p, e.card); refresh();
      gsap.to('#labels', { opacity: 0, duration: .2 });
      sfx.whoosh(); gsap.delayedCall(.2, () => sfx.flip());
      await fly(c.group, showcase(), .5, .4);
      if (e.p === 0) await wait(.55 * speed); else await holdableWait(1.1 * speed);
      gsap.to('#labels', { opacity: 1, duration: .3, delay: .2 });
      if (e.card === C.BLANCA || e.card === C.ESTATUA) {
        tableCards[e.p].push(c);
        await fly(c.group, { p: tableSpot(e.p, tableCards[e.p].length - 1), q: flatQ(true, 0), s: .8 }, .5, .5);
      } else await toDiscard(c);
      if (e.card === C.LLUVIA) await rainStart();
      return;
    }
    case 'copy':
      lastCard = e.card ?? 0;
      await say(e.card ? `¡Lorito repite! ${nm(e.card)}` : 'El Loro no tiene nada que copiar', .9);
      if (e.card === C.LLUVIA) await rainStart();
      return;
    case 'draw': {
      if (!e.cards.length) return say('¡No quedan cartas en el mazo!', .8);
      for (const id of e.cards) {
        disp.cards[e.p]++;
        const c = takeFromDeck(); refresh();
        if (e.p === 0) await toHand(c, id, .5); else await toFan(e.p, c, .4);
      }
      return;
    }
    case 'deckOut': return say('¡Se acabó el mazo!', 1);
    case 'migas': {
      // Abuelo y Abuelo de oro: la cámara se acerca y las migas vuelan con fiesta
      const big = (lastCard === C.ABUELO || lastCard === C.ORO) && e.from === 'center' && typeof e.to === 'object';
      if (big) {
        const z = stage.focusOn(CENTER, 1 + e.n * .2, .55);
        say(lastCard === C.ORO ? '«¡Hoy he cobrado la pensión!»' : '«Tiiitas, tiiitas…»', 1);
        sfx.fanfare(); crumbBurst(CENTER);
        await wait(.4); await moveMigas(e.from, e.to, e.n, .2); await z; return;
      }
      if (lastCard === C.GAVIOTA) {
        const p = typeof e.from === 'object' ? e.from.p : typeof e.to === 'object' ? e.to.p : 0;
        if (!gullBusy) await gullArrive(p);
        return moveMigas(e.from, e.to, e.n, e.n > 4 ? .08 : .14);
      }
      if (lastCard === C.CAGADA && typeof e.to === 'object') {
        await poopOn(typeof e.from === 'object' ? e.from.p : lastTarget >= 0 ? lastTarget : e.to.p);
        await wait(.3);
      }
      if (lastCard === C.CACA && e.from === 'center' && e.to === 'reserve') { await poopCenter(); await wait(.25); }
      if (lastCard === C.PERRO && typeof e.from === 'object' && e.to === 'reserve') return dogCrumb(e.from.p, () => moveMigas(e.from, e.to, e.n, .16));
      return moveMigas(e.from, e.to, e.n, e.n > 4 ? .08 : .16);
    }
    case 'botin': return botinGordo(e.p);
    case 'devolver': return returnCards(e.p, e.cards);
    case 'barajar': return shuffleDeck();
    case 'protect': disp.blanca[e.p] = true; shield(e.p, true); refresh(); return say(e.p === 0 ? '¡Estás protegida hasta tu turno!' : `${who(e.p)} está protegida`, .8);
    case 'estatua': disp.estatua.push(e.p); refresh(); stage.focusOn(seatPos(e.p).setY(.3), .9, .75); return say('¡Nadie puede jugar Palomas grises ni con miga!', 1.2);
    case 'cable': disp.cable[e.p] = true; refresh(); return say(e.p === 0 ? 'En tu próximo turno no podrás jugar Palomas' : `${who(e.p)} no podrá jugar Palomas en su turno`, 1);
    case 'skip': return say(e.p === 0 ? 'Pierdes tu próximo turno' : `${who(e.p)} perderá su próximo turno`, 1);
    case 'skipped': disp.turn = e.p; refresh(); return say(e.p === 0 ? 'El Contenedor te hace perder este turno' : `${who(e.p)} pierde el turno por el Contenedor`, e.p === 0 ? 1.8 : 1.1);
    case 'expire': {
      if (e.card === C.BLANCA) { disp.blanca[e.p] = false; shield(e.p, false); }
      else disp.estatua.splice(disp.estatua.indexOf(e.p), 1);
      const c = tableCards[e.p].shift(); refresh();
      if (c) await toDiscard(c);
      if (e.card === C.ESTATUA && !disp.estatua.length) await say(`Se acaba ${e.p === 0 ? 'tu Estatua' : `la Estatua de ${who(e.p)}`}: ya se pueden jugar palomas`, 1.4);
      return;
    }
    case 'escondite': {
      disp.cards[e.p]--;
      const pg = stage.seats[e.p].pigeon;
      const c = fromHand(e.p, C.ESCONDITE); refresh();
      say(e.p === 0 ? '¡Te escondes!' : `${who(e.p)}: «¿Paloma? ¿Qué paloma?»`, 1);
      if (pg) gsap.to(pg.scale, { y: .25, duration: .25, yoyo: true, repeat: 1, repeatDelay: .7 });
      await fly(c.group, showcase(), .45, .3); await wait(.6);
      return toDiscard(c);
    }
    case 'immune': return say(e.p === 0 ? 'La Paloma blanca te protege' : `La Paloma blanca protege a ${who(e.p)}`, .8);
    case 'discard': {
      disp.cards[e.p]--;
      if (e.reason === 'perro') return dogSteal(e.p, e.card);
      const c = fromHand(e.p, e.card); refresh();
      await fly(c.group, { p: c.group.position.clone().setY(1.2), q: camQ(stage, true), s: .9 }, .3, 0);
      return toDiscard(c);
    }
    case 'swapCards': return swapCards(e.a, e.b, e.aGave, e.bGave);
    case 'swapHands': return swapHands(e.a, e.b, after);
    case 'peek':
      if (e.p === 0) {
        await modal(`<h2>Mano de ${esc(who(e.target))}</h2><div class="cards-row">${e.cards.map(id => `<img src="${faces.get(id)!.url}" alt="${esc(nm(id))}">`).join('')}</div>`, [{ label: 'Vale', pri: true }]);
        return;
      }
      return say(e.target === 0 ? `${who(e.p)} mira tu mano` : `${who(e.p)} mira la mano de ${who(e.target)}`, 1);
    case 'mesa': return say(e.got.length ? `Cogen miga: ${e.got.map(p => p === 0 ? 'tú' : who(p)).join(', ')}` : 'No había migas', 1.1);
    case 'noEffect':
      if (lastCard === C.CACA) { await poopCenter(); return; }
      return say('No hace nada', .6);
    case 'closer': {
      stage.focusOn(seatPos(e.p).setY(.3), 1.2, .7); sfx.fanfare();
      return say(e.p === 0 ? '¡Te has quedado sin cartas! +1 miga' : `¡${who(e.p)} se queda sin cartas! +1 miga`, 1.1);
    }
    case 'roundEnd': endRain(); return roundEnd(e.round, e.closer);
    case 'gameOver': return gameOver(e.winners);
  }
}

async function swapCards(a: Player, b: Player, aGave: number, bGave: number) {
  const ca = fromHand(a, aGave), cb = fromHand(b, bGave);
  if (a !== 0 && faces.has(aGave)) ca.setFace(faces.get(aGave)!.small); if (b !== 0 && faces.has(bGave)) cb.setFace(faces.get(bGave)!.small);
  // Solo ves las cartas si participas
  const hideA = a !== 0 && b !== 0;
  if (hideA) { ca.group.quaternion.copy(flatQ(false)); cb.group.quaternion.copy(flatQ(false)); }
  const mid = (p: Player) => stage.seats[p].handAnchor.clone().setY(1);
  await Promise.all([fly(ca.group, { p: mid(b), q: flatQ(false), s: .7 }, .6, .8), fly(cb.group, { p: mid(a), q: flatQ(false), s: .7 }, .6, .8)]);
  for (const [p, c, id] of [[b, ca, aGave], [a, cb, bGave]] as [Player, Card3D, number][]) {
    if (p === 0) await toHand(c, id, .4); else { c.setFace(backC); await toFan(p, c, .3); }
  }
}
async function swapHands(a: Player, b: Player, after: GameState) {
  // Todas las cartas cruzan la mesa
  const take = (p: Player) => p === 0 ? handEls().map(el => { const c = fromHand(0, +el.dataset.id!); return c; }) : fans[p].splice(0);
  const A = take(a), B = take(b);
  const go = (cs: Card3D[], to: Player) => Promise.all(cs.map((c, i) => fly(c.group, { p: stage.seats[to].handAnchor.clone().setY(.8 + i * .02), q: flatQ(false), s: .6 }, .7, 1)));
  sfx.whoosh(.3); await Promise.all([go(A, b), go(B, a)]);
  for (const [p, cs] of [[b, A], [a, B]] as [Player, Card3D[]][]) {
    if (p === 0) { cs.forEach(c => c.dispose()); after.hands[0].forEach(id => addHandCard(id)); layoutHand(); }
    else { cs.forEach(c => c.setFace(backC)); fans[p] = cs; layoutFan(p, .4); }
  }
  disp.cards[a] = after.hands[a].length; disp.cards[b] = after.hands[b].length; refresh();
}

async function dealRound(round: number, starter: Player, after: GameState) {
  disp.round = round;
  // Limpia la mesa
  for (const c of [...discardPile, ...fans.flat(), ...tableCards.flat()]) c.dispose();
  discardPile = []; fans = Array.from({ length: N }, () => []); tableCards = Array.from({ length: N }, () => []);
  for (let p = 0; p < N; p++) shield(p, false);
  $('#hand').innerHTML = '';
  disp.deck = 73; disp.center = 0; disp.cards = Array(N).fill(0); disp.blanca = Array(N).fill(false); disp.estatua = []; disp.cable = Array(N).fill(false);
  disp.turn = -1; refresh();
  await say(`Ronda ${round}`, .7);
  const mine = [...after.hands[0]]; let k = 0;
  for (let r = 0; r < DEAL_SIZE; r++) for (let i = 0; i < N; i++) {
    const p = (starter + i) % N; const c = takeFromDeck(); disp.cards[p]++; refresh();
    if (p === 0) toHand(c, mine[k++], .45); else toFan(p, c, .4);
    await wait(.07);
  }
  await wait(.6);
  await say(RETURN_COUNT === 1 ? 'Cada uno se queda 5 y devuelve 1 al mazo' : `Cada uno se queda 5 y devuelve ${RETURN_COUNT} al mazo`, 1);
}
/** Alguien devuelve cartas al mazo (las de los rivales, boca abajo). */
async function returnCards(p: Player, cards: number[]) {
  if (p !== 0) await hop(p);
  const cs = cards.map(id => { disp.cards[p]--; return fromHand(p, id); }); refresh();
  if (p === 0) { returning.clear(); $('#sheet').hidden = true; }
  await Promise.all(cs.map((c, i) => fly(c.group, { p: deckTop(), q: flatQ(false, .08), s: 1 }, .4, .5).delay(i * .06).then()));
  cs.forEach(c => c.dispose()); disp.deck += cs.length; deck.set(disp.deck); refresh(); sfx.whoosh(.25);
}
async function shuffleDeck() {
  say('Se baraja el mazo', .8); sfx.whoosh(.3);
  await gsap.to(deck.group.rotation, { y: .35, duration: .09, yoyo: true, repeat: 5, ease: 'sine.inOut' });
  deck.group.rotation.y = 0;
  await say(G.starter === 0 ? '¡Empiezas tú!' : `Empieza ${who(G.starter)}`, .7);
}

async function roundEnd(round: number, closer: Player | null) {
  disp.turn = -1; refresh(); hint('');
  // Las migas de delante vuelan a cada nido; las del centro vuelven a la reserva
  const jobs: Promise<unknown>[] = [];
  for (let p = 0; p < N; p++) {
    const n = disp.front[p]; if (!n) continue;
    jobs.push((async () => {
      for (let k = 0; k < n; k++) {
        const s = migaSprite(.4); s.position.copy(placePos({ p })); disp.front[p]--; disp.nest[p]++; refresh(p);
        const to = stage.seats[p].nest.position.clone().setY(.15);
        gsap.to(s.position, { x: to.x, y: to.y, z: to.z, duration: .45, ease: 'power2.in', onComplete: () => { s.removeFromParent(); sfx.plink(k); } });
        await wait(.08);
      }
    })());
  }
  if (disp.center) jobs.push(moveMigas('center', 'reserve', disp.center, .05));
  await Promise.all(jobs); await wait(.6);
  await coach('fin', closer !== null
    ? 'La ronda acaba cuando alguien <b>se queda sin cartas</b> (gana 1 miga extra) o <b>se acaba el mazo</b>. Entonces <b>añades tus migas al nido</b>: ahí ya nadie puede quitarlas.'
    : 'La ronda acaba cuando <b>se acaba el mazo</b> o alguien <b>se queda sin cartas</b> (gana 1 miga extra). Entonces <b>añades tus migas al nido</b>: ahí ya nadie puede quitarlas.');
  if (tutorial) {
    await coach('listo', '¡Ya sabes jugar! Un consejo: quedarte pronto sin cartas te da la miga extra y pone a salvo tus migas. Quedan 4 rondas. ¡Suerte!');
    tutorial = false; try { localStorage.setItem('amigas.tutorial', '1'); } catch { /* */ }
  }
  const rows = Array.from({ length: N }, (_, p) => p).sort((a, b) => G.nest[b] - G.nest[a]);
  const final = round >= 5;
  if (!final) await modal(`<h2>Fin de la ronda ${round}</h2>${closer !== null ? `<p>${closer === 0 ? 'Te has quedado' : esc(who(closer)) + ' se ha quedado'} sin cartas: +1 miga.</p>` : '<p>Se acabó el mazo: nadie gana la miga extra.</p>'}
    <table class="score">${rows.map(p => `<tr><td><span class="dot" style="background:${stage.seats[p].color}"></span>${esc(who(p))}</td><td>${pl(G.nest[p], 'miga')}</td></tr>`).join('')}</table>`,
    [{ label: `Ronda ${round + 1}`, pri: true }]);
}

async function gameOver(winners: Player[]) {
  const rows = Array.from({ length: N }, (_, p) => p).sort((a, b) => G.nest[b] - G.nest[a] || G.hands[a].length - G.hands[b].length);
  const iWon = winners.includes(0);
  if (iWon) { sfx.fanfare(); crumbBurst(stage.seats[0].nest.position, 120); }
  const title = winners.length > 1 ? `Empate: ${winners.map(p => p === 0 ? 'tú' : who(p)).join(' y ')}` : iWon ? '¡Has ganado!' : `Gana ${who(winners[0])}`;
  const table = `<h2>${esc(title)}</h2><table class="score">${rows.map(p => `<tr class="${winners.includes(p) ? 'win' : ''}"><td><span class="dot" style="background:${stage.seats[p].color}"></span>${esc(who(p))}</td><td>${pl(G.nest[p], 'miga')} · ${pl(G.hands[p].length, 'carta')}</td></tr>`).join('')}</table>`;
  if (net.client) { // el invitado no bloquea: espera a que el anfitrión empiece otra
    modal(`${table}<p class="small">Esperando a que ${esc(net.hostName)} empiece otra partida…</p>`, [{ label: 'Salir' }]).then(i => { if (i === 0) { leaveNet(); showMenu(); } });
    return;
  }
  const i = await modal(table, [{ label: 'Otra partida', pri: true }, { label: 'Menú' }]);
  if (i === 0) { if (net.host) startHostGame(); else startGame(); } else { leaveNet(); showMenu(); }
}

// ---------- Bucle de partida ----------
let waitingHuman = false; let resolveHuman: ((a: Action) => void) | null = null; let cancelAsk: (() => void) | null = null;
function humanAct(a: Action) { if (!waitingHuman || !resolveHuman) return; waitingHuman = false; $('#preview').hidden = true; $('#sheet').hidden = true; hint(''); deckGlow.visible = false; const r = resolveHuman; resolveHuman = null; r(a); }

async function askHuman(): Promise<Action> {
  const pd = G.pending!;
  await tutorAsk(pd);
  return new Promise<Action>(res => {
    resolveHuman = res; waitingHuman = true; markHand();
    cancelAsk = () => { waitingHuman = false; resolveHuman = null; cancelAsk = null; $('#preview').hidden = true; $('#sheet').hidden = true; hint(''); deckGlow.visible = false; res(null as unknown as Action); };
    switch (pd.type) {
      case 'turn': {
        // Carta preparada de antemano: se juega sola si sigue en la mano y se puede jugar
        const q = queued; queued = null; markHand();
        const qi = q ? handIndex(q) : -1;
        if (qi >= 0 && !pd.mustDraw && pd.playable.includes(qi)) {
          hint('Juegas la carta que tenías preparada');
          setTimeout(() => { const i = handIndex(q!); if (waitingHuman && G.pending === pd && pd.playable.includes(i)) { leaving = [q!]; humanAct({ type: 'play', player: 0, index: i }); } }, 450);
          break;
        }
        if (qi >= 0) say('Ya no puedes jugar la carta que tenías preparada', 1.1);
      }
        if (pd.mustDraw) { hint('No puedes jugar ninguna carta: toca el mazo para robar 1 y poner 1 miga en el centro'); deckGlow.visible = true; }
        else hint('Tu turno: toca una carta para verla y jugarla');
        break;
      case 'target': {
        const sh = $('#sheet'); (sh.querySelector('p') as HTMLElement).textContent = `${nm(pd.card)}: elige a otro jugador`;
        const o = sh.querySelector('.opts') as HTMLElement; o.innerHTML = '';
        // Con sus migas a la vista: delante (aún se pueden quitar) y en el nido (ya a salvo)
        for (const t of pd.options) { const b = document.createElement('button'); b.innerHTML = `${esc(who(t))}<small><img src="img/miga.webp" alt="">${G.front[t]} delante · nido ${G.nest[t]} · ${pl(G.hands[t].length, 'carta')}</small>`; b.style.background = stage.seats[t].color; b.onclick = () => humanAct({ type: 'target', player: 0, target: t }); o.append(b); }
        sh.hidden = false; gsap.fromTo(sh, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .3 });
        break;
      }
      case 'escondite':
        modal(`<p><b>${esc(who(pd.by))}</b> juega <b>${esc(nm(pd.card))}</b> y te afecta.</p><img class="mini-card" src="${faces.get(pd.card)!.url}" alt=""><p>¿Usas el Escondite?</p>`,
          [{ label: 'Sí, me escondo', pri: true }, { label: 'No' }]).then(i => humanAct({ type: 'escondite', player: 0, use: i === 0 }));
        break;
      case 'devolver': returning.clear(); markHand(); returnSheet(); gsap.fromTo('#sheet', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .3 }); break;
      case 'discard':
        hint(pd.reason === 'lluvia' ? 'Lluvia: toca la carta que quieres descartar' : 'Charco: toca la carta que quieres descartar');
        break;
      case 'mesa': break;
    }
  });
}

/** Minijuego: gana quien toque antes cuando aparece «¡MIGA!». Devuelve mi tiempo en ms. */
async function mesaTap(): Promise<number> {
  await coach('mesa', '¡<b>Mesa de restaurante</b>! Cuando el botón diga <b>«¡MIGA!»</b>, tócalo lo más rápido que puedas. Los más rápidos cogen miga del centro.');
  const ov = $('#mesa'); const btn = $('#mesabtn') as HTMLButtonElement;
  btn.disabled = true; btn.textContent = 'Preparados…'; ov.hidden = false;
  (ov.querySelector('p') as HTMLElement).textContent = '¡Tres, dos, uno…';
  await wait(1 + Math.random() * 1.2);
  btn.disabled = false; btn.textContent = '¡MIGA!'; sfx.pop();
  const t0 = performance.now();
  const mine = await new Promise<number>(res => { btn.onclick = () => res(performance.now() - t0); setTimeout(() => res(99999), 2500); });
  btn.disabled = true;
  (ov.querySelector('p') as HTMLElement).textContent = mine < 99999 ? `¡${Math.round(mine)} ms!` : '¡Demasiado tarde!';
  await wait(.8); ov.hidden = true;
  return mine;
}
async function mesaGame(): Promise<Action> {
  const times = new Map<Player, number>();
  const remote: Promise<void>[] = [];
  for (let p = 1; p < N; p++) {
    if (net.host && isRemote(p)) remote.push(remoteMesaTime(p).then(ms => { times.set(p, ms); }));
    else times.set(p, reactionTime(LEVEL));
  }
  if (net.host) net.host.broadcast({ t: 'mesa' });
  times.set(0, await mesaTap());
  await Promise.all(remote);
  return { type: 'mesa', order: [...times.entries()].sort((a, b) => a[1] - b[1]).map(([p]) => p) };
}

let gameId = 0;
async function runGame(id: number) {
  while (id === gameId && G && !G.over) {
    const pd = G.pending!;
    let a: Action;
    if (pd.type === 'mesa') a = await mesaGame();
    else if (pd.player === 0) a = await askHuman();
    else if (net.host && isRemote(pd.player)) a = await remoteAction(pd.player);
    else { await wait(.55 * speed); a = chooseAction(G, LEVEL)!; }
    if (id !== gameId) return;
    let r;
    if (a.type === 'target') lastTarget = a.target;
    try { r = apply(G, a); } catch (err) { console.error(err); if (!net.host || pd.type === 'mesa' || pd.player === 0) hint((err as Error).message); continue; }
    G = r.state;
    sendToGuests(r.events);
    await animate(r.events, G);
  }
}

function resetTable() {
  gameId++; endRain(); closeModal(-1); $('#coach').hidden = true; waitingHuman = false; resolveHuman = null;
  $('#preview').hidden = true; $('#sheet').hidden = true; $('#mesa').hidden = true; hint(''); deckGlow.visible = false;
  $('#hand').innerHTML = '';
  stage.setupSeats(NAMES);
  for (const c of [...discardPile, ...fans.flat(), ...tableCards.flat()]) c.dispose();
  shields.forEach(m => m?.removeFromParent());
  fans = Array.from({ length: N }, () => []); tableCards = Array.from({ length: N }, () => []); discardPile = []; shields = Array(N).fill(null);
  disp.front = Array(N).fill(0); disp.nest = Array(N).fill(0); disp.cards = Array(N).fill(0); disp.center = 0; disp.deck = 73;
  disp.blanca = Array(N).fill(false); disp.estatua = []; disp.cable = Array(N).fill(false); disp.turn = -1;
  $('#menu').hidden = true; $('#hud').style.visibility = '';
}
function introCamera() {
  stage.base.pitch = 70; stage.rig.zoom = 1.4;
  gsap.to(stage.base, { pitch: 38, duration: 1.4, ease: 'power2.out' });
  return gsap.to(stage.rig, { zoom: 1, duration: 1.4, ease: 'power2.out' });
}
function startGame() {
  NAMES = ALL_NAMES.slice(0, N);
  resetTable();
  tutorial = tutoWanted; seen.clear();
  const r = newGame({ players: N, starter: tutorial ? 0 : undefined });
  G = r.state; buildLabels(); refresh();
  const id = gameId;
  (async () => {
    await introCamera();
    await coach('hola', '¡Hola! Eres la <b>paloma amarilla</b>, la del nido de abajo. Gana quien tenga <b>más migas en su nido</b> al acabar <b>5 rondas</b>.');
    await animate(r.events, G);
    runGame(id);
  })();
}

/** Hay una versión nueva descargada, pendiente de recargar. */
let updateReady = false;
let started = false, checking = false, swReg: ServiceWorkerRegistration | null = null;
/**
 * Busca versión nueva con el juego en el menú. Mientras, la mesa deja de dibujarse: en equipos justos
 * el 3D no deja hueco al navegador y la búsqueda se queda colgada.
 */
async function checkUpdate() {
  if (!swReg || checking || !started || $('#menu').hidden || net.host || net.client) return;
  checking = true; stage.pause(true);
  try {
    await Promise.race([swReg.update(), wait(4)]);
    if (swReg.installing) { // se está descargando: al terminar, «controllerchange» recarga
      $('#ver').textContent = 'Actualizando…';
      for (let i = 0; i < 40 && swReg.installing && !$('#menu').hidden; i++) await wait(.5);
    }
  } catch { /* sin conexión */ }
  $('#ver').textContent = `Versión ${__VERSION__}`;
  checking = false; stage.pause(false);
}
function showMenu(view = 'home') {
  if (updateReady && view === 'home') { location.reload(); return; }
  gameId++; waitingHuman = false; resolveHuman = null; tutorial = false; $('#coach').hidden = true; endRain();
  menuView(view);
  $('#menu').hidden = false; $('#hud').style.visibility = 'hidden'; $('#hand').innerHTML = ''; hint('');
  void checkUpdate();
  gsap.fromTo('#menu', { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: .35, ease: 'back.out(1.6)' });
}


// ---------- Arranque ----------
async function boot() {
  $('#ver').textContent = `Versión ${__VERSION__}`;
  const mute = $('#mute');
  const icon = () => { mute.innerHTML = isMuted()
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="#1b2a3a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#1b2a3a"/><path d="M17 9l5 6M22 9l-5 6"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="#1b2a3a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#1b2a3a"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13"/></svg>';
    mute.setAttribute('aria-label', isMuted() ? 'Activar sonido' : 'Silenciar'); };
  icon(); mute.onclick = () => { setMuted(!isMuted()); icon(); };
  try { if (localStorage.getItem('amigas.tutorial') === '1') { $('#tuto [data-v="1"]').classList.remove('on'); $('#tuto [data-v="0"]').classList.add('on'); } } catch { /* */ }
  for (const id of ['#nriv', '#lvl', '#tuto', '#ntot', '#lvl2']) $(id).querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  }));

  await load();
  const canvas = $('#gl') as HTMLCanvasElement;
  stage = new Stage(canvas); stage.pause(true); // tapada por la portada: no se dibuja hasta empezar
  deck = new Deck(backC, DECK_POS); stage.scene.add(deck.group);
  deckGlow = new THREE.Mesh(new THREE.RingGeometry(.55, .68, 40), new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: .8 }));
  deckGlow.rotation.x = -Math.PI / 2; deckGlow.position.copy(DECK_POS).setY(.01); stage.scene.add(deckGlow); deckGlow.visible = false;
  gsap.to(deckGlow.scale, { x: 1.25, y: 1.25, duration: .7, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  pile = new CrumbPile(stage.scene, CENTER.clone().add(new THREE.Vector3(0, .01, -.22)));
  stage.setupSeats(ALL_NAMES.slice(0, 4)); deck.set(73);
  stage.onFrame.push(() => placeLabels());
  setupDeckPicking(canvas); setupHandMenu(); setupHandSorting();
  addEventListener('resize', () => layoutHand(false));
  (window as unknown as { __amigas: unknown }).__amigas = { state: () => G, deckXY: () => stage.worldToScreen(DECK_POS.clone().setY(.1)), waiting: () => waitingHuman, auto: () => { const a = chooseAction(G, 'normal'); if (a) humanAct(a); },
    fx: { pile: (n: number) => { disp.center = n; refresh(); }, botin: botinGordo, gull: gullArrive, poop: poopOn, caca: poopCenter, dog: (t: Player) => dogSteal(t, G.hands[t][0]), rain: rainStart, endRain } };

  $('#hud').style.visibility = 'hidden';
  $('#start').hidden = false; $('#bar').style.display = 'none'; $('#loadtxt').style.display = 'none';
  $('#start').onclick = async () => {
    unlockAudio(); sfx.pop(); started = true; stage.pause(false);
    await gsap.to('#splash', { opacity: 0, duration: .5 }); $('#splash').style.display = 'none';
    const sala = new URLSearchParams(location.hash.slice(1)).get('sala');
    if (sala) { ($('#room') as HTMLInputElement).value = sala; showMenu('net'); } else showMenu();
  };
  setupNetMenu();
  // Salir de la app: solo instalada (una pestaña del navegador no se deja cerrar desde la página)
  const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || document.referrer.startsWith('android-app://');
  ($('#exit') as HTMLElement).hidden = !installed;
  $('#exit').onclick = () => {
    window.close();
    setTimeout(() => { $('#ver').textContent = 'Para cerrar el juego, usa el botón de inicio o de atrás del móvil.'; }, 400);
  };
  $('#quit').onclick = async () => {
    const i = await modal(`<h2>¿Salir de la partida?</h2>${net.host ? '<p>Eres quien ha creado la partida: si sales, se acaba para todos.</p>' : ''}`, [{ label: 'Salir', pri: true }, { label: 'Seguir jugando' }]);
    if (i === 0) { leaveNet(); showMenu(); }
  };
  $('#play').onclick = () => {
    unlockAudio();
    N = +($('#nriv .on') as HTMLElement).dataset.v! + 1; LEVEL = ($('#lvl .on') as HTMLElement).dataset.v as Level;
    tutoWanted = ($('#tuto .on') as HTMLElement).dataset.v === '1';
    startGame();
  };
}
boot();
void canPlay;

// App instalable: guarda el juego para jugar sin conexión (solo en un alojamiento real, no dentro de otra página)
if ('serviceWorker' in navigator && import.meta.env.PROD && window.top === window && window.isSecureContext) {
  // Nada más abrir, antes de que empiece el 3D
  navigator.serviceWorker.register('./sw.js').then(reg => { swReg = reg; return reg.update(); }).catch(() => { /* sin instalación o sin conexión */ });
  // La app instalada suele volver de segundo plano sin recargarse: busca versión nueva también entonces
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void checkUpdate(); });
  // Ha llegado una versión nueva: recarga para usarla ya, salvo en mitad de una partida o una sala
  let hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) { hadController = true; return; } // primera instalación: ya es la última versión
    updateReady = true; // si estás jugando, se recarga al volver al menú
    if (!net.host && !net.client && (!G || G.over || !$('#menu').hidden)) location.reload();
  });
}

async function rainStart() {
  if (stopRain) return;
  sfx.thunder(); const stopSound = sfx.rain(); const stopFx = startRain(stage);
  stopRain = () => { stopSound(); stopFx(); };
  await say('«Y yo sin paraguas…»', .9);
}

// ---------- Tutorial: la primera ronda, explicada paso a paso ----------
let tutorial = false, tutoWanted = true; const seen = new Set<string>();
/** Muestra un consejo (una sola vez por partida) y espera a «Vale». */
function coach(key: string, html: string): Promise<void> {
  if (!tutorial || seen.has(key)) return Promise.resolve();
  seen.add(key);
  return new Promise(res => {
    const c = $('#coach'); (c.querySelector('.ctxt') as HTMLElement).innerHTML = html;
    c.hidden = false; sfx.coo();
    gsap.fromTo(c, { y: -30, opacity: 0, xPercent: -50, x: 0 }, { y: 0, opacity: 1, duration: .35, ease: 'back.out(1.8)' });
    (c.querySelector('button') as HTMLButtonElement).onclick = () => { c.hidden = true; res(); };
  });
}
const chips = `<div class="chips"><span style="background:${TIPO_COLOR.verde}">te beneficia</span><span style="background:${TIPO_COLOR.rojo}">fastidia a un rival</span><span style="background:${TIPO_COLOR.azul}">neutra</span><span style="background:${TIPO_COLOR.morado}">te protege</span></div>`;
async function tutorAsk(pd: NonNullable<GameState['pending']>) {
  if (!tutorial) return;
  switch (pd.type) {
    case 'turn':
      await coach('mano', `Abajo están <b>tus cartas</b>. Toca una para verla en grande y jugarla, o <b>mantenla pulsada y arrástrala</b> para ordenar tu mano. El color del nombre te dice para qué sirve:${chips}`);
      await coach('reglas', 'En tu turno <b>tienes que jugar una carta</b> si puedes. Las que salen apagadas no se pueden jugar ahora: tócalas y te digo por qué. Arrastra el dedo para girar la mesa; doble toque para volver.');
      if (pd.mustDraw) await coach('robar', 'Ahora no puedes jugar ninguna carta: <b>toca el mazo</b> para robar una. Además pones <b>1 miga</b> en el centro, y pasa el turno.');
      return;
    case 'target': return coach('objetivo', 'Esta carta te pide <b>elegir a otro jugador</b>. Toca su nombre abajo.');
    case 'escondite': return coach('escondite', 'Un rival ha jugado una carta que te afecta y tienes el <b>Escondite</b>: si lo usas, no te afecta.');
    case 'devolver': return coach('devolver', `Te han repartido <b>${DEAL_SIZE} cartas</b> y te quedas con 5: toca la que no quieras, pulsa «Devolver al mazo» y confirma abajo. Nadie verá cuál devuelves. Consejo: guarda las que te dan migas.`);
    case 'discard': return coach('descartar', 'Elige qué carta <b>descartas</b>: tócala y pulsa «Descartar».');
  }
}
async function tutorAfter(e: GameEvent) {
  if (!tutorial) return;
  if (e.t === 'play' && e.p !== 0) await coach('rival', 'Cuando juega un rival, su carta se ve en grande un momento para que sepas qué ha hecho. El número azul junto a su nombre son las cartas que le quedan.');
  if (e.t === 'migas' && e.to === 'center') await coach('centro', 'Cada ronda empieza con <b>2 migas</b> en el <b>centro</b> de la mesa. Cartas como la <b>Paloma gris</b> o el <b>Abuelo</b> sirven para cogerlas.');
  if (e.t === 'migas' && typeof e.to === 'object') await coach('delante', 'Las migas que se ganan se quedan <b>delante</b> de cada uno. Aún te las pueden quitar: solo están a salvo cuando acaba la ronda y las <b>añades al nido</b>.');
}

// ======================================================================
//  Partidas con amigos (sin servidor propio)
// ======================================================================
const BOT_NAMES = ['Rulo', 'Chispa', 'Pepa', 'Lola', 'Paco', 'Nico'];
const net: { host: Host | null; client: Client | null; hostName: string; seatNames: string[] } = { host: null, client: null, hostName: '', seatNames: [] };

function menuView(v: string) {
  document.querySelectorAll<HTMLElement>('#menu [data-view]').forEach(d => { d.hidden = d.dataset.view !== v; });
}
function leaveNet() {
  const guest = !!net.client;
  net.host?.close(); net.client?.close(); net.host = null; net.client = null;
  pendingRemote.forEach(r => r.cancel()); pendingRemote.clear(); earlyAct.clear();
  if (guest) { inbox = []; cancelAsk?.(); } // si no, la siguiente partida se quedaría esperando esta jugada
  void keepAwake();
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}

/** En red, la pantalla no se apaga sola: con el móvil bloqueado el navegador corta la conexión. */
let awake: WakeLockSentinel | null = null;
async function keepAwake() {
  const want = !!(net.host || net.client);
  if (!want) { void awake?.release().catch(() => { /* */ }); awake = null; return; }
  if (document.hidden || (awake && !awake.released)) return;
  try { const w = await navigator.wakeLock?.request('screen'); if (net.host || net.client) awake = w ?? null; else void w?.release(); } catch { /* sin permiso o con poca batería */ }
}
document.addEventListener('visibilitychange', () => { void keepAwake(); });

// ---------- Anfitrión ----------
const isRemote = (p: Player) => !!net.host && p > 0 && p < net.host.seats.length;
type Waiter = { want: 'act' | 'mesaTime'; resolve: (m: ToHost) => void; cancel: () => void };
const pendingRemote = new Map<number, Waiter>();
/** Jugadas que llegan mientras este móvil aún está animando: se guardan hasta que le toque esperarlas. */
const earlyAct = new Map<number, ToHost>();
function fromGuest(seat: number, m: ToHost) {
  if (m.t === 'act' && m.seq !== hostSeq) return; // jugada vieja, de antes de un corte
  const w = pendingRemote.get(seat);
  if (w && w.want === m.t) w.resolve(m); else if (m.t === 'act') earlyAct.set(seat, m);
}
/** Espera un mensaje de un invitado (null si se acaba el tiempo o cambia su conexión). */
function waitGuest(seat: number, want: Waiter['want'], ms: number): Promise<ToHost | null> {
  return new Promise(res => {
    const t = setTimeout(() => done(null), ms);
    const done = (m: ToHost | null) => { clearTimeout(t); pendingRemote.delete(seat); res(m); };
    pendingRemote.set(seat, { want, resolve: m => done(m), cancel: () => done(null) });
  });
}
let hostSeq = 0;
const GRACE_MS = 25000;
async function remoteAction(seat: number): Promise<Action> {
  const until = Date.now() + 90000; let m = earlyAct.get(seat) ?? null; earlyAct.delete(seat);
  while (!m && net.host) {
    // Si se ha cortado, se le da un rato para volver antes de que juegue un bot (solo una vez por corte)
    const on = net.host.online(seat), left = Math.min(until - Date.now(), on ? Infinity : net.host.grace(seat, GRACE_MS));
    if (left <= 0) break;
    hint(on ? `Esperando a ${who(seat)}…` : `${who(seat)} se ha cortado: esperando a que vuelva…`);
    m = await waitGuest(seat, 'act', left);
  }
  hint('');
  if (m?.t === 'act' && m.seq === hostSeq) return unrotateAction(m.action, seat, N);
  return chooseAction(G, LEVEL)!; // desconectado o sin responder: juega un bot por él
}
async function remoteMesaTime(seat: number): Promise<number> {
  if (!net.host?.online(seat)) return reactionTime(LEVEL);
  const m = await waitGuest(seat, 'mesaTime', 12000); // margen por si va más lento animando
  return m?.t === 'mesaTime' ? m.ms : reactionTime(LEVEL);
}
function guestView(seat: number) { return rotateState(viewFor(G, seat), seat); }
function sendToGuests(events: GameEvent[]) {
  const h = net.host; if (!h) return;
  hostSeq++; earlyAct.clear();
  for (let s = 1; s < h.seats.length; s++) h.send(s, { t: 'ev', events: rotateEvents(eventsFor(events, s), s, N), state: guestView(s), seq: hostSeq });
}
/** Nombres vistos desde el asiento k (él es «Tú», en el 0). */
function namesFor(k: number) { return net.seatNames.map((_, i) => net.seatNames[(i + k) % N]).map((x, i) => (i === 0 ? 'Tú' : x)); }

/** Deja la sala en la dirección (para recargar o compartir) sin añadir una entrada al historial. */
function setRoomHash(room: string) { history.replaceState(null, '', `${location.pathname}${location.search}#sala=${encodeURIComponent(room)}`); }
async function createRoom(name: string, room: string) {
  const h = new Host(room, name);
  await h.open();
  net.host = h; net.hostName = name; void keepAwake();
  h.onChange = () => renderLobby();
  h.onMessage = fromGuest;
  h.onLeave = seat => { pendingRemote.get(seat)?.cancel(); if (G && !G.over) say(h.seats[seat].lostAt ? `${h.seats[seat].name} se ha cortado: intentando recuperar la conexión` : `${h.seats[seat].name} ha salido: juega un bot por su paloma`, 1.4); };
  h.onRejoin = seat => { h.send(seat, { t: 'sync', names: namesFor(seat), state: guestView(seat), seq: hostSeq }); pendingRemote.get(seat)?.cancel(); say(`${h.seats[seat].name} ha vuelto`, 1); };
  setRoomHash(room);
  showLobby();
}
function startHostGame() {
  const h = net.host!; h.started = true;
  N = Math.max(3, h.seats.length, +($('#ntot .on') as HTMLElement).dataset.v!);
  LEVEL = ($('#lvl2 .on') as HTMLElement).dataset.v as Level;
  const bots = BOT_NAMES.filter(b => !h.seats.some(s => s.name === b));
  net.seatNames = Array.from({ length: N }, (_, i) => h.seats[i]?.name ?? bots[i - h.seats.length] ?? `Bot ${i}`);
  NAMES = namesFor(0);
  resetTable(); tutorial = false;
  const r = newGame({ players: N });
  G = r.state; buildLabels(); refresh();
  for (let s = 1; s < h.seats.length; s++) h.send(s, { t: 'start', names: namesFor(s), n: N });
  sendToGuests(r.events);
  const id = gameId;
  (async () => { await introCamera(); await animate(r.events, G); runGame(id); })();
}

// ---------- Invitado ----------
let inbox: ToClient[] = []; let inboxBusy = false; let guestSeq = 0;
async function joinRoom(name: string, room: string) {
  const c = new Client(room, name);
  c.onMessage = m => {
    // Una partida nueva o un estado completo dejan sin valor lo que quedara por animar
    if (m.t === 'start' || m.t === 'sync' || m.t === 'bye') inbox = [];
    // Si la partida ha avanzado, deja de esperar la jugada anterior (p. ej., ha jugado un bot por ti)
    if (stale(m) && waitingHuman) cancelAsk?.();
    inbox.push(m); pump();
  };
  c.onLost = () => hint('Se ha cortado la conexión. Reconectando…');
  c.onBack = () => hint('');
  await c.open();
  net.client = c; inbox = []; void keepAwake();
  setRoomHash(room);
  showLobby();
}
const stale = (m: ToClient) => m.t === 'start' || m.t === 'sync' || m.t === 'bye' || m.t === 'ev';
async function pump() {
  if (inboxBusy) return; inboxBusy = true;
  try {
    while (inbox.length) {
      const m = inbox.shift()!;
      await handleGuest(m);
    }
  } catch (e) { console.error(e); }
  inboxBusy = false;
}
async function handleGuest(m: ToClient) {
  switch (m.t) {
    case 'lobby': net.hostName = m.lobby.host; lobbyData = m.lobby; renderLobby(); return;
    case 'full': leaveNet(); showMenu('net'); $('#neterr').textContent = m.why; return;
    case 'bye':
      if (!net.client) return;
      leaveNet(); resetTable();
      await modal('<h2>Partida terminada</h2><p>Quien la creó ha salido o se ha perdido la conexión.</p>', [{ label: 'Menú', pri: true }]);
      showMenu(); return;
    case 'start':
      N = m.n; NAMES = m.names; resetTable(); tutorial = false;
      G = null as unknown as GameState; buildLabelsSafe();
      await introCamera(); return;
    case 'sync': guestSeq = m.seq; N = m.state.n; NAMES = m.names; redraw(m.state); await guestTurn(); return;
    case 'mesa': net.client?.send({ t: 'mesaTime', ms: await mesaTap() }); return;
    case 'ev':
      G = m.state; guestSeq = m.seq;
      if (!labels.length || labels.length !== N) buildLabels();
      await animate(m.events, G);
      await guestTurn(); return;
  }
}
function buildLabelsSafe() {
  // Etiquetas antes de recibir el estado: un estado vacío para pintarlas
  G = { n: N, round: 1, hands: Array.from({ length: N }, () => []), front: Array(N).fill(0), nest: Array(N).fill(0), center: 0 } as unknown as GameState;
  buildLabels(); refresh();
}
async function guestTurn() {
  const pd = G.pending;
  if (!net.client || G.over || !pd || pd.type === 'mesa' || pd.player !== 0 || inbox.some(stale)) return;
  const seq = guestSeq; const a = await askHuman();
  if (a) net.client?.send({ t: 'act', action: a, seq });
}
/** Vuelve a montar la mesa a partir de un estado (al reconectar a mitad de partida). */
function redraw(s: GameState) {
  const shown = shownIds(); // al reconectar, la mano sigue como la tenías ordenada
  resetTable(); tutorial = false; G = s;
  disp.round = s.round; disp.center = s.center; disp.front = [...s.front]; disp.nest = [...s.nest];
  disp.cards = s.hands.map(h => h.length); disp.deck = s.deck.length; disp.turn = s.turn;
  disp.blanca = [...s.blanca]; disp.estatua = [...s.estatua]; disp.cable = [...s.cableNext];
  for (let p = 1; p < N; p++) { for (let k = 0; k < s.hands[p].length; k++) { const c = newCard(null); c.group.position.copy(stage.seats[p].handAnchor); fans[p].push(c); } layoutFan(p, 0); }
  keepOrder(shown, s.hands[0]).forEach(id => addHandCard(id)); layoutHand(false);
  s.table.forEach((cards, p) => cards.forEach((id, k) => { const c = newCard(id); tableCards[p].push(c); fly(c.group, { p: tableSpot(p, k), q: flatQ(true, 0), s: .8 }, 0, 0); }));
  s.blanca.forEach((b, p) => b && shield(p, true));
  const top = s.discard.slice(-3);
  top.forEach(id => { const c = newCard(id); c.group.position.copy(DISCARD_POS); discardPile.push(c); fly(c.group, { p: DISCARD_POS.clone().setY(.01 + discardPile.length * .003), q: flatQ(true, (Math.random() - .5) * .5), s: 1 }, 0, 0); });
  buildLabels(); refresh();
}

// ---------- Menú de red y sala de espera ----------
let lobbyData: { players: { name: string; online: boolean }[]; total: number; level: string; host: string } | null = null;
function showLobby() { menuView('lobby'); renderLobby(); }
function renderLobby() {
  const h = net.host;
  const players = h ? h.seats.map((s, i) => ({ name: s.name, online: i === 0 || !!s.conn })) : lobbyData?.players ?? [];
  const room = (h ?? net.client)?.room ?? '';
  $('#lobbyTitle').textContent = `Partida «${room}»`;
  const total = h ? Math.max(players.length, +($('#ntot .on') as HTMLElement).dataset.v!) : Math.max(players.length, lobbyData?.total ?? players.length);
  const rows = players.map((p, i) => `<li><span class="dot" style="background:${['#ffc21a', '#ff5a5f', '#3fa7ff', '#3ccf7a', '#b46cff', '#ff8a1f'][i]}"></span>${esc(p.name)}${i === 0 ? ' 👑' : ''}<span class="st">${p.online ? 'conectado' : 'sin conexión'}</span></li>`);
  for (let i = players.length; i < total; i++) rows.push('<li class="bot">🤖 Bot<span class="st">hueco libre</span></li>');
  $('#lobbyList').innerHTML = rows.join('');
  ($('#hostOpts') as HTMLElement).hidden = !h; ($('#begin') as HTMLElement).hidden = !h;
  if (h) {
    $('#ntot').querySelectorAll<HTMLButtonElement>('button').forEach(b => { b.disabled = +b.dataset.v! < players.length; });
    const on = $('#ntot .on') as HTMLButtonElement;
    if (on.disabled) { on.classList.remove('on'); $(`#ntot [data-v="${Math.max(3, players.length)}"]`).classList.add('on'); }
    h.total = Math.max(players.length, +($('#ntot .on') as HTMLElement).dataset.v!); h.level = ($('#lvl2 .on') as HTMLElement).dataset.v!;
    $('#lobbyWait').textContent = players.length > 1 ? 'Cuando estéis todos, pulsa «Empezar».' : 'Invita a tus amigos: pulsa «Invitar» o díctales el nombre completo, con el código del final.';
  } else $('#lobbyWait').textContent = `Esperando a que ${net.hostName || 'el anfitrión'} empiece la partida…`;
}
function setupNetMenu() {
  document.querySelectorAll<HTMLElement>('#menu [data-go]').forEach(b => b.addEventListener('click', () => { menuView(b.dataset.go!); $('#neterr').textContent = ''; }));
  const nameIn = $('#myname') as HTMLInputElement, roomIn = $('#room') as HTMLInputElement;
  try { nameIn.value = localStorage.getItem('amigas.nombre') ?? ''; } catch { /* */ }
  const go = async (create: boolean) => {
    unlockAudio();
    const name = nameIn.value.trim().slice(0, 12), room = roomId(roomIn.value);
    if (!name) { $('#neterr').textContent = 'Escribe tu nombre.'; nameIn.focus(); return; }
    if (!room) { $('#neterr').textContent = 'El nombre de la partida debe tener al menos 3 letras o números.'; roomIn.focus(); return; }
    try { localStorage.setItem('amigas.nombre', name); } catch { /* */ }
    const btns = [$('#create'), $('#join')] as HTMLButtonElement[]; btns.forEach(b => (b.disabled = true));
    $('#neterr').textContent = create ? 'Creando la partida…' : 'Buscando la partida…';
    try { if (create) await createRoom(name, withCode(room)); else await joinRoom(name, room); $('#neterr').textContent = ''; }
    catch (e) { console.warn(e); leaveNet(); $('#neterr').textContent = errorText(e); }
    btns.forEach(b => (b.disabled = false));
  };
  $('#create').onclick = () => go(true);
  $('#join').onclick = () => go(false);
  for (const id of ['#ntot', '#lvl2']) $(id).querySelectorAll('button').forEach(b => b.addEventListener('click', () => { renderLobby(); net.host?.sendLobby(); }));
  $('#begin').onclick = () => { if (net.host) { unlockAudio(); startHostGame(); } };
  $('#leave').onclick = () => { leaveNet(); showMenu('net'); };
  $('#invite').onclick = async () => {
    const room = (net.host ?? net.client)?.room ?? '';
    const url = `${location.origin}${location.pathname}#sala=${encodeURIComponent(room)}`;
    const text = `¡Únete a mi partida de ¿Jugamos a-migas? Se llama «${room}».`;
    try { if (navigator.share) { await navigator.share({ title: '¿Jugamos a-migas?', text, url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(`${text} ${url}`); $('#lobbyWait').textContent = 'Enlace copiado: pégalo en WhatsApp.'; }
    catch { $('#lobbyWait').textContent = url; }
  };
}

/** Botín gordo: cartel dorado, confeti de migas y la cámara sobre el afortunado. */
async function botinGordo(p: Player) {
  const at = seatPos(p).setY(.3);
  stage.focusOn(at, 1.6, .7);
  const b = document.createElement('div'); b.className = 'botin';
  b.innerHTML = `<span>¡BOTÍN GORDO!</span><small>+${BOTIN_EXTRA} ${BOTIN_EXTRA === 1 ? 'miga' : 'migas'} para ${p === 0 ? 'ti' : esc(who(p))}</small>`;
  document.body.append(b);
  sfx.fanfare(); setTimeout(() => sfx.fanfare(), 260);
  crumbBurst(at, 110, '#ffd84a'); setTimeout(() => crumbBurst(at, 70, '#fff2b0'), 250);
  const pg = stage.seats[p].pigeon;
  if (pg) gsap.to(pg.position, { y: '+=.45', duration: .18, yoyo: true, repeat: 3, ease: 'power1.out' });
  await gsap.fromTo(b, { scale: 0, rotation: -14 }, { scale: 1, rotation: -4, duration: .5, ease: 'back.out(2.4)' });
  gsap.to(b, { scale: 1.06, duration: .25, yoyo: true, repeat: 3 });
  await wait(1.1);
  gsap.to(b, { scale: 0, opacity: 0, duration: .3, ease: 'back.in(2)', onComplete: () => b.remove() });
}

