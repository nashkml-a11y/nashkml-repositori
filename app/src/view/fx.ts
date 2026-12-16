import * as THREE from 'three';
import gsap from 'gsap';
import type { Stage } from './scene';

// Efectos especiales de cartas: gaviota, perro, cacas y lluvia. Geometría sencilla para ir fluido en móvil.
const lam = (color: string) => new THREE.MeshLambertMaterial({ color, flatShading: true });
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Pájaro en vuelo (gaviota o paloma) con alas que baten. */
export function makeFlyer(kind: 'gaviota' | 'paloma') {
  const gull = kind === 'gaviota';
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(.3, 10, 8), lam(gull ? '#f4f6f8' : '#9aa3b2'));
  body.scale.set(.85, .75, 1.6); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), lam(gull ? '#ffffff' : '#8d96a6'));
  head.position.set(0, .14, .48); g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(.06, gull ? .3 : .16, 6), lam(gull ? '#ffcc1a' : '#ffb020'));
  beak.rotation.x = Math.PI / 2; beak.position.set(0, .1, gull ? .78 : .7); g.add(beak);
  if (gull) { const dot = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 4), lam('#e33')); dot.position.set(0, .07, .84); g.add(dot); }
  const eyeM = new THREE.MeshBasicMaterial({ color: '#111' });
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 4), eyeM); e.position.set(sx * .13, .2, .6); g.add(e);
    if (gull) { // ceja de malo
      const b = new THREE.Mesh(new THREE.BoxGeometry(.12, .025, .02), eyeM); b.position.set(sx * .12, .27, .62); b.rotation.z = sx * -.45; g.add(b);
    }
  }
  const wingM = lam(gull ? '#b9c2cc' : '#7d8696'), tipM = lam(gull ? '#2a2f36' : '#5d6676');
  const wings: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(sx * .2, .08, 0);
    const a = new THREE.Mesh(new THREE.BoxGeometry(.75, .04, .42), wingM); a.position.x = sx * .38; w.add(a);
    const t = new THREE.Mesh(new THREE.BoxGeometry(.3, .035, .3), tipM); t.position.x = sx * .88; w.add(t);
    g.add(w); wings.push(w);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.16, .4, 4), wingM); tail.rotation.x = -Math.PI / 2; tail.position.z = -.6; g.add(tail);
  const flap = gsap.to({ a: 0 }, { a: 1, duration: .16, yoyo: true, repeat: -1, ease: 'sine.inOut', onUpdate() { const v = (this.targets()[0] as { a: number }).a; wings[0].rotation.z = .7 - v * 1.3; wings[1].rotation.z = -.7 + v * 1.3; } });
  g.userData.stop = () => flap.kill();
  return g;
}

/** Perro de bloques con patas que corren y cola que se mueve. */
export function makeDog() {
  const g = new THREE.Group();
  const fur = lam('#b9773d'), dark = lam('#6b3f1c'), light = lam('#f0d2a8');
  const body = new THREE.Mesh(new THREE.BoxGeometry(.46, .36, .82), fur); body.position.y = .5; body.castShadow = true; g.add(body);
  const belly = new THREE.Mesh(new THREE.BoxGeometry(.4, .1, .6), light); belly.position.y = .34; g.add(belly);
  const head = new THREE.Group(); head.position.set(0, .78, .46); g.add(head);
  head.add(new THREE.Mesh(new THREE.BoxGeometry(.38, .34, .36), fur));
  const snout = new THREE.Mesh(new THREE.BoxGeometry(.22, .16, .22), light); snout.position.set(0, -.06, .26); head.add(snout);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(.08, .06, .05), lam('#1b1b1b')); nose.position.set(0, 0, .38); head.add(nose);
  const eyeW = new THREE.MeshBasicMaterial({ color: '#fff' }), eyeB = new THREE.MeshBasicMaterial({ color: '#111' });
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 4), eyeW); e.position.set(sx * .1, .06, .18); head.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(.028, 6, 4), eyeB); p.position.set(sx * .1, .06, .22); head.add(p);
    const ear = new THREE.Mesh(new THREE.BoxGeometry(.08, .24, .14), dark); ear.position.set(sx * .22, -.02, -.02); ear.rotation.z = sx * .25; head.add(ear);
  }
  const collar = new THREE.Mesh(new THREE.BoxGeometry(.42, .07, .1), lam('#e0322f')); collar.position.set(0, .64, .36); g.add(collar);
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[-.15, .3], [.15, .3], [-.15, -.3], [.15, -.3]]) {
    const l = new THREE.Group(); l.position.set(x, .36, z);
    const m = new THREE.Mesh(new THREE.BoxGeometry(.1, .34, .1), fur); m.position.y = -.17; l.add(m); g.add(l); legs.push(l);
  }
  const tail = new THREE.Group(); tail.position.set(0, .62, -.4); g.add(tail);
  const tm = new THREE.Mesh(new THREE.BoxGeometry(.06, .3, .06), fur); tm.position.y = .15; tail.add(tm); tail.rotation.x = -.6;
  gsap.to(tail.rotation, { z: .5, duration: .12, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  let run: gsap.core.Tween | null = null;
  g.userData.run = (on: boolean) => {
    run?.kill(); run = null; legs.forEach(l => (l.rotation.x = 0));
    if (on) run = gsap.to({ a: 0 }, { a: 1, duration: .11, yoyo: true, repeat: -1, onUpdate() { const v = ((this.targets()[0] as { a: number }).a - .5) * 1.4; legs[0].rotation.x = legs[3].rotation.x = v; legs[1].rotation.x = legs[2].rotation.x = -v; } });
  };
  g.userData.head = head;
  g.userData.mouth = new THREE.Vector3(0, .7, .82); // donde lleva la carta (coordenadas del perro)
  g.userData.stop = () => { run?.kill(); gsap.killTweensOf(tail.rotation); };
  return g;
}

// ---------- Cacas ----------
let splatTex: THREE.Texture | null = null;
export function splatCanvas(size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d')!;
  const r = size * .26, cx = size / 2, cy = size / 2;
  const blob = (x: number, y: number, rr: number) => { g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill(); };
  g.fillStyle = '#5a3a1a';
  blob(cx, cy, r);
  for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + rnd(-.2, .2), d = r * rnd(.9, 1.6); blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * rnd(.12, .32)); }
  g.fillStyle = '#efe6d2'; // la parte blanca, como las de verdad
  blob(cx - r * .2, cy - r * .15, r * .45);
  for (let i = 0; i < 5; i++) blob(cx + rnd(-r * .5, r * .5), cy + rnd(-r * .5, r * .5), r * rnd(.1, .22));
  g.fillStyle = 'rgba(255,255,255,.55)'; blob(cx - r * .35, cy - r * .35, r * .12);
  return c;
}
function getSplatTex() {
  if (!splatTex) { splatTex = new THREE.CanvasTexture(splatCanvas()); splatTex.colorSpace = THREE.SRGBColorSpace; }
  return splatTex;
}
/** Una gota cae del cielo hasta `to`. */
export async function dropPoop(stage: Stage, from: THREE.Vector3, to: THREE.Vector3) {
  const d = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), lam('#e9e0cc'));
  d.scale.set(1, 1.4, 1); d.position.copy(from); stage.scene.add(d);
  await gsap.to(d.position, { x: to.x, y: to.y, z: to.z, duration: .45, ease: 'power2.in' });
  d.removeFromParent(); d.geometry.dispose();
}
/** Mancha que mira a la cámara (sobre una paloma). */
export function splatSprite(stage: Stage, at: THREE.Vector3, size = .7, life = 3) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: getSplatTex(), depthTest: false }));
  s.position.copy(at); s.scale.setScalar(.01); s.renderOrder = 5; stage.scene.add(s);
  gsap.to(s.scale, { x: size, y: size, duration: .35, ease: 'elastic.out(1,.5)' });
  gsap.to(s.material, { opacity: 0, duration: .6, delay: life, onComplete: () => { s.removeFromParent(); s.material.dispose(); } });
  return s;
}
/** Mancha plana sobre la mesa. */
export function splatDecal(stage: Stage, at: THREE.Vector3, size = 1.1, life = 3.5) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: getSplatTex(), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = rnd(0, 6.28); m.position.copy(at); m.scale.setScalar(.01); stage.scene.add(m);
  gsap.to(m.scale, { x: size, y: size, z: size, duration: .35, ease: 'elastic.out(1,.5)' });
  gsap.to(m.material, { opacity: 0, duration: .6, delay: life, onComplete: () => { m.removeFromParent(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
  return m;
}
/** Salpicadura de gotitas. */
export function droplets(stage: Stage, at: THREE.Vector3, color = '#6b4420', n = 26) {
  const g = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); const vel: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) { pos.set([at.x, at.y, at.z], i * 3); vel.push(new THREE.Vector3(rnd(-2, 2), rnd(1, 3), rnd(-2, 2))); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size: .06, transparent: true }));
  stage.scene.add(pts); let life = .8;
  const f = (dt: number) => {
    life -= dt; const a = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) { vel[i].y -= 9 * dt; a.setXYZ(i, a.getX(i) + vel[i].x * dt, a.getY(i) + vel[i].y * dt, a.getZ(i) + vel[i].z * dt); }
    a.needsUpdate = true; (pts.material as THREE.PointsMaterial).opacity = Math.max(0, life / .8);
    if (life <= 0) { pts.removeFromParent(); g.dispose(); stage.onFrame.splice(stage.onFrame.indexOf(f), 1); }
  };
  stage.onFrame.push(f);
}

// ---------- Lluvia ----------
/** Empieza a llover sobre la plaza: oscurece, relámpago y gotas. Devuelve la función que la para. */
export function startRain(stage: Stage): () => void {
  const N = 420, len = .32;
  const pos = new Float32Array(N * 6); const speed = new Float32Array(N);
  const reset = (i: number, top: boolean) => {
    const x = rnd(-5, 5), z = rnd(-6, 6), y = top ? rnd(6, 8) : rnd(-1.6, 8);
    pos.set([x, y, z, x + .04, y + len, z], i * 6); speed[i] = rnd(10, 14);
  };
  for (let i = 0; i < N; i++) reset(i, false);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0 });
  const lines = new THREE.LineSegments(geo, mat); lines.frustumCulled = false; stage.scene.add(lines);
  const r = stage.renderer; const exp0 = r.toneMappingExposure;
  gsap.to(mat, { opacity: .7, duration: .6 });
  // Relámpago y se oscurece
  gsap.timeline()
    .to(r, { toneMappingExposure: 2.2, duration: .06 })
    .to(r, { toneMappingExposure: .9, duration: .1 })
    .to(r, { toneMappingExposure: 1.8, duration: .05 })
    .to(r, { toneMappingExposure: .42, duration: .9, ease: 'power2.out' });
  // Charquitos: anillos que se abren en la mesa
  const rings: THREE.Mesh[] = [];
  const ringM = new THREE.MeshBasicMaterial({ color: '#dff0ff', transparent: true, opacity: .6, depthWrite: false });
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(.05, .08, 16), ringM.clone()); m.rotation.x = -Math.PI / 2; m.visible = false; stage.scene.add(m); rings.push(m);
  }
  let ri = 0, acc = 0;
  const f = (dt: number) => {
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < N; i++) {
      const d = speed[i] * dt; pos[i * 6 + 1] -= d; pos[i * 6 + 4] -= d;
      if (pos[i * 6 + 1] < (Math.abs(pos[i * 6]) < 2.3 && Math.abs(pos[i * 6 + 2]) < 3 ? 0 : -1.6)) reset(i, true);
    }
    a.needsUpdate = true;
    acc += dt;
    if (acc > .07) {
      acc = 0; const m = rings[ri++ % rings.length]; const ang = rnd(0, 6.28), rr = Math.sqrt(Math.random());
      m.position.set(Math.cos(ang) * 2.1 * rr, .02, Math.sin(ang) * 2.8 * rr); m.visible = true; m.scale.setScalar(1);
      const mm = m.material as THREE.MeshBasicMaterial; mm.opacity = .6;
      gsap.to(m.scale, { x: 4, y: 4, z: 4, duration: .6 }); gsap.to(mm, { opacity: 0, duration: .6 });
    }
  };
  stage.onFrame.push(f);
  let stopped = false;
  return () => {
    if (stopped) return; stopped = true;
    gsap.to(r, { toneMappingExposure: exp0, duration: 1 });
    gsap.to(mat, { opacity: 0, duration: .8, onComplete: () => {
      stage.onFrame.splice(stage.onFrame.indexOf(f), 1); lines.removeFromParent(); geo.dispose(); mat.dispose();
      rings.forEach(m => { m.removeFromParent(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); });
    } });
  };
}

/** Recorre una trayectoria por puntos a velocidad constante, mirando hacia donde va. */
export function travel(obj: THREE.Object3D, pts: THREE.Vector3[], speed: number, opts: { arc?: number; look?: boolean } = {}) {
  const tl = gsap.timeline();
  let prev = obj.position.clone();
  for (const p of pts) {
    const from = prev.clone(), to = p.clone(); const d = from.distanceTo(to); const o = { t: 0 };
    tl.call(() => { if (opts.look !== false) obj.lookAt(to.x, obj.position.y + (to.y - from.y) * .3, to.z); });
    tl.to(o, { t: 1, duration: Math.max(.15, d / speed), ease: 'none', onUpdate: () => {
      obj.position.lerpVectors(from, to, o.t); if (opts.arc) obj.position.y += Math.sin(Math.PI * o.t) * opts.arc;
    } });
    prev = to;
  }
  return tl;
}
