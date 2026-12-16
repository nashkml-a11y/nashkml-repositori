import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-700-italic.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/nunito/latin-900.css';
import './style.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { card } from './data/cards';
import { drawFace, drawBack, downscale, loadImage } from './view/cardFace';
import { Stage } from './view/scene';
import { Card3D, Deck, fly, flatQ, camQ, CARD_H } from './view/cards3d';
import { sfx, unlockAudio, isMuted, setMuted } from './view/sound';

// ---------- Prototipo de una jugada: robar, jugar un Abuelo y recoger migas ----------
const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const wait = (s: number) => new Promise<void>(r => setTimeout(r, s * 1000));
const NAMES = ['Tú', 'Rulo', 'Chispa', 'Pepa'];
const USED = [1, 2, 3, 6];

interface Face { big: HTMLCanvasElement; small: HTMLCanvasElement; url: string }
const faces = new Map<number, Face>();
let backC: HTMLCanvasElement, migaImg: HTMLImageElement, migaTex: THREE.Texture;

async function load() {
  const bar = $('#bar i'), txt = $('#loadtxt');
  const jobs = [
    ...USED.map(id => `img/cartas/${card(id).archivo}`), 'img/reverso.webp', 'img/miga.webp',
  ];
  let done = 0;
  const step = () => { done++; const p = Math.round(done / (jobs.length + 1) * 100); bar.style.width = p + '%'; txt.textContent = `Cargando… ${p}%`; };
  const imgs = await Promise.all(jobs.map(src => loadImage(src).then(i => { step(); return i; })));
  await Promise.all(['40px "Lilita One"', '700 20px Nunito', 'italic 700 20px Nunito', '800 20px Nunito', '900 20px Nunito'].map(f => document.fonts.load(f)));
  step();
  USED.forEach((id, i) => {
    const big = drawFace(card(id), imgs[i]);
    faces.set(id, { big, small: downscale(big, 384), url: big.toDataURL('image/webp', .9) });
  });
  backC = drawBack(imgs[USED.length]); migaImg = imgs[USED.length + 1];
  migaTex = new THREE.Texture(migaImg); migaTex.colorSpace = THREE.SRGBColorSpace; migaTex.needsUpdate = true;
  txt.textContent = '¡Listo!';
}

// ---------- Estado mínimo del prototipo ----------
const st = { center: 0, front: [0, 0, 0, 0], nest: [0, 0, 0, 0], hand: [] as number[], rivals: [0, 0, 0, 0], deck: 73, turn: 0 };

let stage: Stage, deck: Deck;
// Mazo en el centro de la mesa, dentro del círculo; las migas del centro, delante del mazo; descartes fuera del círculo
const DECK_POS = new THREE.Vector3(0, 0, -.2), DISCARD_POS = new THREE.Vector3(-1.2, 0, 1.0), CENTER = new THREE.Vector3(0, 0, .68);
const fans: Card3D[][] = [[], [], [], []];
const discard: Card3D[] = [];
let centerSprite: THREE.Sprite, deckGlow: THREE.Mesh;

// ---------- Etiquetas DOM sobre la mesa ----------
const labels: HTMLElement[] = [];
let centerLabel: HTMLElement;
function chip(n: number, nest?: number, cards?: number) {
  return `<img src="img/miga.webp" alt="migas">×${n}${nest !== undefined ? `<small>nido ${nest}</small>` : ''}${cards !== undefined ? `<span class="cnt" title="cartas en la mano">${cards}</span>` : ''}`;
}
function buildLabels() {
  const box = $('#labels'); box.innerHTML = '';
  stage.seats.forEach((s, i) => {
    const d = document.createElement('div'); d.className = 'seat';
    d.innerHTML = `<div class="name" style="background:${s.color}">${s.name}</div><div class="chip"></div>`;
    box.append(d); labels[i] = d;
  });
  centerLabel = document.createElement('div'); centerLabel.className = 'seat';
  centerLabel.innerHTML = `<div class="chip center-chip"></div>`; box.append(centerLabel);
  refresh();
}
function refresh(bumpSeat = -1, bumpCenter = false) {
  stage.seats.forEach((_, i) => {
    const c = labels[i].querySelector('.chip') as HTMLElement; c.innerHTML = chip(st.front[i], st.nest[i], i === 0 ? undefined : st.rivals[i]);
    if (i === bumpSeat) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
    labels[i].classList.toggle('active', st.turn === i);
  });
  const cc = centerLabel.querySelector('.chip') as HTMLElement; cc.innerHTML = chip(st.center);
  if (bumpCenter) { cc.classList.remove('bump'); void cc.offsetWidth; cc.classList.add('bump'); }
  centerSprite.visible = st.center > 0;
  $('#turn').textContent = st.turn < 0 ? '' : st.turn === 0 ? 'Tu turno' : `Turno de ${NAMES[st.turn]}`;
}
function placeLabels() {
  const handTop = innerHeight - $('#hand').offsetHeight;
  stage.seats.forEach((s, i) => {
    const p = stage.worldToScreen(i === 0 ? s.nest.position.clone().setY(.5) : s.nest.position.clone().setY(1.75));
    // Mi etiqueta: siempre visible, encima de mi mano a la izquierda
    const x = i === 0 ? 70 : THREE.MathUtils.clamp(p.x, 54, innerWidth - 54), y = i === 0 ? handTop - 26 : p.y;
    labels[i].style.left = `${x}px`; labels[i].style.top = `${y}px`;
  });
  const c = stage.worldToScreen(CENTER.clone().add(new THREE.Vector3(0, 0, .5)));
  centerLabel.style.left = `${c.x}px`; centerLabel.style.top = `${c.y}px`;
}

// ---------- Mano (DOM, siempre de frente) ----------
function handMetrics(n: number) {
  const el = document.createElement('div'); el.className = 'hc'; $('#hand').append(el);
  const w = el.offsetWidth; el.remove();
  const gap = Math.min(w * .8, (innerWidth - w - 44) / Math.max(1, n - 1));
  return { w, h: w * 1.5, gap };
}
function slotRect(i: number, n: number) {
  const { w, h, gap } = handMetrics(n);
  const off = (i - (n - 1) / 2);
  const cx = innerWidth / 2 + off * gap, bottom = innerHeight - 10 - (parseFloat(getComputedStyle(document.body).getPropertyValue('--safe-b')) || 0);
  return { cx, cy: bottom - h / 2 + Math.abs(off) * 5, w, h, rot: off * Math.min(4, 12 / Math.max(1, n - 1)) };
}
function playable(id: number) {
  if (id === 1) return st.center > 0 ? '' : 'La Paloma gris solo se puede jugar si hay migas en el centro.';
  return '';
}
function layoutHand(animate = true) {
  const els = [...document.querySelectorAll<HTMLElement>('#hand .hc')];
  els.forEach((el, i) => {
    const r = slotRect(i, els.length);
    el.classList.toggle('off', st.turn === 0 ? !!playable(+el.dataset.id!) : false);
    gsap.to(el, { x: r.cx - innerWidth / 2 - r.w / 2, y: -(Math.abs(i - (els.length - 1) / 2) * -5), rotation: r.rot, duration: animate ? .35 : 0, ease: 'back.out(1.6)' });
    el.style.zIndex = String(i);
  });
}
function addHandCard(id: number) {
  const el = document.createElement('div'); el.className = 'hc'; el.dataset.id = String(id);
  el.innerHTML = `<img src="${faces.get(id)!.url}" alt="${card(id).nombre}">`;
  el.onclick = () => openPreview(el);
  $('#hand').append(el); return el;
}

// ---------- Vista ampliada ----------
let previewEl: HTMLElement | null = null; let onPlay: ((el: HTMLElement) => void) | null = null;
function openPreview(el: HTMLElement) {
  const id = +el.dataset.id!; previewEl = el;
  const pv = $('#preview'); (pv.querySelector('img') as HTMLImageElement).src = faces.get(id)!.url;
  const why = st.turn !== 0 ? 'Espera a tu turno.' : playable(id) || (onPlay ? '' : 'Ahora no puedes jugar ninguna carta: toca el mazo para robar.');
  ($('.pv-why')).textContent = why;
  $('.pv-play').hidden = !!why || !onPlay;
  pv.hidden = false; sfx.flip();
  gsap.fromTo('.pv-card', { scale: .6, y: 120, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: .35, ease: 'back.out(1.7)' });
}
$('.pv-back').onclick = () => { $('#preview').hidden = true; };
$('.pv-play').onclick = () => { const el = previewEl!; const f = onPlay; onPlay = null; if (f) f(el); };

// ---------- Avisos ----------
function hint(t: string) { $('#hint').innerHTML = t ? `<span>${t}</span>` : ''; if (t) gsap.fromTo('#hint span', { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: .3 }); }
async function say(t: string, hold = 1.3) {
  const s = $('#say'); s.textContent = t;
  await gsap.fromTo(s, { scale: 0, rotation: -8 }, { scale: 1, rotation: 0, duration: .45, ease: 'back.out(2)' });
  await wait(hold); await gsap.to(s, { scale: 0, duration: .25, ease: 'back.in(2)' });
}

// ---------- Movimientos de cartas ----------
function deckTop() { return DECK_POS.clone().setY(deck.topY()); }
function fanSlot(seat: number, i: number, n: number) {
  const s = stage.seats[seat];
  const out = new THREE.Vector3(Math.cos(s.angle), 0, Math.sin(s.angle));
  const tan = new THREE.Vector3(-out.z, 0, out.x);
  const off = i - (n - 1) / 2;
  const p = s.handAnchor.clone().addScaledVector(tan, off * .16).addScaledVector(out, Math.abs(off) * .02);
  p.y = .45 + Math.abs(off) * -.02;
  const m = new THREE.Matrix4().lookAt(p, p.clone().add(out), new THREE.Vector3(0, 1, 0));
  // lookAt de Matrix4 apunta -Z: así el reverso queda hacia el centro de la mesa
  const q = new THREE.Quaternion().setFromRotationMatrix(m)
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -.35))
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -off * .12));
  return { p, q, s: .62 };
}
function layoutFan(seat: number, dur = .35) {
  const f = fans[seat]; f.forEach((c, i) => fly(c.group, fanSlot(seat, i, f.length), dur, 0, 'power2.out'));
}
function takeFromDeck() {
  const c = new Card3D(null, backC); c.group.position.copy(deckTop()); c.group.quaternion.copy(flatQ(false, .08));
  stage.scene.add(c.group); st.deck--; deck.set(st.deck); return c;
}
/** Lleva una carta 3D hasta el hueco de mi mano (coincidiendo en pantalla) y la sustituye por la carta DOM. */
async function toHand(c: Card3D, id: number, dur = .55) {
  st.hand.push(id);
  const el = addHandCard(id); el.style.visibility = 'hidden'; layoutHand(true);
  const r = slotRect(st.hand.length - 1, st.hand.length);
  const depth = 3.2; const { p, pxWorld } = stage.screenToWorld(r.cx, r.cy, depth);
  c.setFace(faces.get(id)!.small); sfx.whoosh(.18);
  const tw = fly(c.group, { p, q: camQ(stage, true), s: (r.h * pxWorld) / CARD_H }, dur, .6, 'power2.inOut');
  gsap.delayedCall(dur * .45, () => sfx.flip());
  await tw; el.style.visibility = ''; c.dispose();
}
async function toFan(seat: number, c: Card3D, dur = .5) {
  fans[seat].push(c); st.rivals[seat]++; sfx.whoosh(.12); refresh();
  const n = fans[seat].length; fans[seat].slice(0, -1).forEach((cc, i) => fly(cc.group, fanSlot(seat, i, n), .3, 0));
  await fly(c.group, fanSlot(seat, n - 1, n), dur, .7);
}
function showcase() {
  const h = Math.min(innerHeight * .5, innerWidth * .62 * 1.5);
  const depth = 3; const { p, pxWorld } = stage.screenToWorld(innerWidth / 2, innerHeight * .42, depth);
  return { p, q: camQ(stage, true), s: (h * pxWorld) / CARD_H };
}
async function toDiscard(c: Card3D) {
  const n = discard.length; discard.push(c);
  sfx.whoosh(.2);
  await fly(c.group, { p: DISCARD_POS.clone().setY(.006 + n * .004).add(new THREE.Vector3((Math.random() - .5) * .08, 0, (Math.random() - .5) * .08)), q: flatQ(true, (Math.random() - .5) * .5), s: 1 }, .55, .5);
  sfx.flip();
}
async function rivalPlay(seat: number, id: number) {
  st.turn = seat; refresh();
  const s = stage.seats[seat];
  await gsap.to(s.pigeon!.position, { y: '+=.35', duration: .15, yoyo: true, repeat: 1, ease: 'power1.out' });
  sfx.coo();
  const c = fans[seat].pop()!; st.rivals[seat]--; layoutFan(seat); refresh();
  c.setFace(faces.get(id)!.small);
  const sc = showcase(); sfx.whoosh(); gsap.to('#labels', { opacity: 0, duration: .25 });
  gsap.delayedCall(.25, () => sfx.flip());
  await fly(c.group, sc, .6, .4);
  await wait(1.1);
  gsap.to('#labels', { opacity: 1, duration: .3, delay: .25 });
  await toDiscard(c);
}

// ---------- Migas ----------
function migaSprite(size = .42) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: migaTex, depthTest: true }));
  s.scale.set(size, size * migaImg.height / migaImg.width, 1); stage.scene.add(s); return s;
}
async function dropToCenter(n: number) {
  for (let k = 0; k < n; k++) {
    const s = migaSprite(); const tx = CENTER.x + (Math.random() - .5) * .3, tz = CENTER.z + (Math.random() - .5) * .3;
    s.position.set(tx, 4, tz);
    gsap.to(s.material, { rotation: Math.random() * 2 - 1, duration: .6 });
    await gsap.to(s.position, { y: .2, duration: .5, ease: 'bounce.out' });
    sfx.pop(); st.center++; refresh(-1, true);
    gsap.to(s.scale, { x: 0, y: 0, duration: .2, onComplete: () => s.removeFromParent() });
    if (k < n - 1) await wait(.08);
  }
}
function crumbBurst(at: THREE.Vector3, n = 70) {
  const g = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); const vel: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) { pos.set([at.x, at.y + .1, at.z], i * 3); vel.push(new THREE.Vector3((Math.random() - .5) * 3, 2 + Math.random() * 3, (Math.random() - .5) * 3)); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffc94a', size: .07, transparent: true }));
  stage.scene.add(pts); let life = 1.4;
  const f = (dt: number) => {
    life -= dt; const a = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) { vel[i].y -= 9 * dt; a.setXYZ(i, a.getX(i) + vel[i].x * dt, Math.max(.01, a.getY(i) + vel[i].y * dt), a.getZ(i) + vel[i].z * dt); if (a.getY(i) <= .01) vel[i].multiplyScalar(.6); }
    a.needsUpdate = true; (pts.material as THREE.PointsMaterial).opacity = Math.min(1, life * 2);
    if (life <= 0) { pts.removeFromParent(); g.dispose(); stage.onFrame.splice(stage.onFrame.indexOf(f), 1); }
  };
  stage.onFrame.push(f);
}
async function abuelo(seat: number) {
  const target = stage.seats[seat].frontAnchor;
  const zoom = stage.focusOn(CENTER, 1.6 + st.center * .18, .55);
  await wait(.5);
  say('«Tiiitas, tiiitas…»', 1.1);
  sfx.fanfare(); crumbBurst(CENTER);
  const n = st.center;
  for (let k = 0; k < n; k++) {
    const s = migaSprite(.5); s.position.set(CENTER.x + (Math.random() - .5) * .3, .25, CENTER.z + (Math.random() - .5) * .3);
    st.center--; refresh(-1, true);
    const p0 = s.position.clone(), st0 = { t: 0 };
    gsap.to(st0, { t: 1, duration: .75, ease: 'power1.inOut', onUpdate: () => {
      s.position.lerpVectors(p0, target, st0.t); s.position.y += Math.sin(Math.PI * st0.t) * 1.6;
      s.material.rotation = st0.t * 6; },
      onComplete: () => { s.removeFromParent(); st.front[seat]++; refresh(seat); sfx.plink(k * 2); } });
    await wait(.22);
  }
  await wait(.8);
  await zoom;
}

// ---------- Guion del prototipo ----------
async function play() {
  st.turn = -1; refresh();
  // Barrido de cámara de entrada
  stage.base.pitch = 80; stage.rig.zoom = 1.6;
  gsap.to(stage.base, { pitch: 38, duration: 1.8, ease: 'power2.out' });
  await gsap.to(stage.rig, { zoom: 1, duration: 1.8, ease: 'power2.out' });
  hint('Repartiendo 5 cartas a cada uno…');
  // Reparto: 5 rondas, empezando por mí y siguiendo a la izquierda. Mi mano: 5 Palomas grises.
  for (let r = 0; r < 5; r++) for (let s = 0; s < 4; s++) {
    const c = takeFromDeck();
    if (s === 0) toHand(c, 1, .5); else toFan(s, c, .45);
    await wait(.09);
  }
  await wait(.7); hint('');
  st.turn = 0; refresh(); layoutHand();
  await say('¡Empiezas tú!', .9);
  hint('No puedes jugar: toca el mazo para robar');
  // Robar
  await new Promise<void>(res => { deckClick = res; });
  deckClick = null; deckGlow.visible = false; hint('');
  const c = takeFromDeck(); await fly(c.group, { p: deckTop().add(new THREE.Vector3(0, .6, .3)), q: flatQ(false, .2), s: 1.1 }, .3, 0);
  await toHand(c, 6, .7);
  hint('Has robado el Abuelo. Ahora pasa el turno.');
  await wait(2.2); hint('');
  // Turnos de los rivales
  await rivalPlay(1, 2); await dropToCenter(1);
  await rivalPlay(2, 3); await dropToCenter(2);
  await rivalPlay(3, 2); await dropToCenter(1);
  st.turn = 0; refresh(); layoutHand();
  await say('¡Tu turno!', .7);
  hint('Toca una carta para verla y jugarla');
  const el = await new Promise<HTMLElement>(res => { onPlay = res; });
  hint('');
  await humanPlay(el);
  st.turn = -1; refresh(); $('#turn').textContent = '';
  await wait(.4);
  $('#endpanel').hidden = false; gsap.from('#endpanel', { scale: .7, opacity: 0, duration: .4, ease: 'back.out(1.8)' });
}

async function humanPlay(el: HTMLElement) {
  const id = +el.dataset.id!;
  const img = $('.pv-card img').getBoundingClientRect();
  const depth = 3; const { p, pxWorld } = stage.screenToWorld(img.left + img.width / 2, img.top + img.height / 2, depth);
  const c = new Card3D(faces.get(id)!.small, backC);
  c.group.position.copy(p); c.group.quaternion.copy(camQ(stage, true)); c.group.scale.setScalar((img.height * pxWorld) / CARD_H);
  stage.scene.add(c.group);
  $('#preview').hidden = true;
  st.hand.splice(st.hand.indexOf(id), 1); el.remove(); layoutHand();
  await wait(.15);
  await toDiscard(c);
  if (id === 6) await abuelo(0);
  else await say('Yo solo pasaba por aquí.', 1);
}

let deckClick: (() => void) | null = null;
function setupDeckPicking(canvas: HTMLCanvasElement) {
  const ray = new THREE.Raycaster(); const v = new THREE.Vector2();
  canvas.addEventListener('pointerup', e => {
    if (canvas.dataset.dragged) { delete canvas.dataset.dragged; return; }
    if (!deckClick) return;
    v.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(v, stage.camera);
    const hit = ray.intersectObjects([deck.group, deckGlow], true);
    if (hit.length) deckClick();
  });
}

// ---------- Arranque ----------
async function boot() {
  const mute = $('#mute');
  const icon = () => { mute.innerHTML = isMuted()
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="#1b2a3a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#1b2a3a"/><path d="M17 9l5 6M22 9l-5 6"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="#1b2a3a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#1b2a3a"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13"/></svg>';
    mute.setAttribute('aria-label', isMuted() ? 'Activar sonido' : 'Silenciar'); };
  icon(); mute.onclick = () => { setMuted(!isMuted()); icon(); };

  await load();
  const canvas = $('#gl') as HTMLCanvasElement;
  stage = new Stage(canvas);
  stage.setupSeats(NAMES);
  deck = new Deck(backC, DECK_POS); stage.scene.add(deck.group); deck.set(st.deck);
  deckGlow = new THREE.Mesh(new THREE.RingGeometry(.55, .68, 40), new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: .8 }));
  deckGlow.rotation.x = -Math.PI / 2; deckGlow.position.copy(DECK_POS).setY(.01); stage.scene.add(deckGlow); deckGlow.visible = false;
  gsap.to(deckGlow.scale, { x: 1.25, y: 1.25, duration: .7, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  centerSprite = migaSprite(.55); centerSprite.position.copy(CENTER).setY(.22);
  gsap.to(centerSprite.position, { y: .3, duration: 1.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  buildLabels(); stage.onFrame.push(() => placeLabels());
  setupDeckPicking(canvas);
  (window as unknown as { __proto: unknown }).__proto = { deckXY: () => stage.worldToScreen(DECK_POS.clone().setY(.1)) };
  addEventListener('resize', () => layoutHand(false));

  $('#start').hidden = false; $('#bar').style.display = 'none'; $('#loadtxt').style.display = 'none';
  $('#start').onclick = async () => {
    unlockAudio(); sfx.pop();
    await gsap.to('#splash', { opacity: 0, duration: .5 }); $('#splash').style.display = 'none';
    deckWatch();
    play();
  };
  $('#again').onclick = () => location.reload();
}
function deckWatch() {
  // Enciende el aro del mazo cuando toca robar
  const id = setInterval(() => { if (deckClick) { deckGlow.visible = true; clearInterval(id); } }, 100);
}
boot();
