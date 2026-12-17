import * as THREE from 'three';
import gsap from 'gsap';
import type { Stage } from './scene';

// Efectos especiales de cartas: gaviota, perro, cacas y lluvia. Geometría sencilla para ir fluido en móvil.
const lam = (color: string) => new THREE.MeshLambertMaterial({ color, flatShading: true });
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Ala con borde de plumas (forma plana con algo de grosor), apuntando hacia +x. */
function wingShape(len: number, wid: number, feathers: number) {
  const sh = new THREE.Shape();
  sh.moveTo(0, wid * .5); sh.lineTo(len * .55, wid * .55);
  // borde de ataque redondeado hasta la punta
  sh.quadraticCurveTo(len * .95, wid * .45, len, wid * .05);
  // borde de salida en dientes de sierra (plumas)
  for (let k = 1; k <= feathers; k++) {
    const t = k / feathers, x = len * (1 - t);
    sh.lineTo(x + len / feathers * .45, -wid * (.45 + .1 * Math.sin(t * Math.PI)) );
    sh.lineTo(x, -wid * .28);
  }
  sh.lineTo(0, -wid * .35);
  const g = new THREE.ExtrudeGeometry(sh, { depth: .035, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 1, curveSegments: 6 });
  g.rotateX(Math.PI / 2); g.translate(0, .02, 0);
  return g;
}

/** Pájaro en vuelo (gaviota o paloma) con alas articuladas que baten, mismo estilo que las palomas de la mesa. */
export function makeFlyer(kind: 'gaviota' | 'paloma') {
  const gull = kind === 'gaviota';
  const g = new THREE.Group();
  const inner = new THREE.Group(); g.add(inner);
  const white = lam(gull ? '#f7f8fa' : '#9aa3b2'), back = lam(gull ? '#aab4bf' : '#7d8696');
  // Cuerpo: blanco por debajo y gris por encima (gaviota) o gris (paloma)
  const body = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 9), white); body.scale.set(.9, .8, 1.55); body.castShadow = true; inner.add(body);
  const mantle = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 9, 0, Math.PI * 2, 0, Math.PI * .42), back);
  mantle.scale.set(.93, .82, 1.5); mantle.position.y = .015; inner.add(mantle);
  // Cola en abanico
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.2, .42, 5), white); tail.scale.set(1, .3, 1); tail.rotation.x = -Math.PI / 2; tail.position.set(0, .02, -.6); inner.add(tail);
  // Cabeza
  const head = new THREE.Group(); head.position.set(0, .2, .45); inner.add(head);
  const hm = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 9), gull ? white : lam('#8d96a6')); hm.scale.set(1, .95, 1.05); head.add(hm);
  if (!gull) { const neck = new THREE.Mesh(new THREE.SphereGeometry(.19, 10, 8), lam('#6aa58a')); neck.scale.set(1, .8, 1); neck.position.set(0, -.12, -.06); head.add(neck); }
  // Pico: gancho amarillo con mancha roja (gaviota) o corto (paloma)
  const beakM = lam(gull ? '#ffc61a' : '#ffb020');
  const upper = new THREE.Mesh(new THREE.ConeGeometry(.065, gull ? .34 : .18, 6), beakM); upper.rotation.x = Math.PI / 2; upper.position.set(0, -.01, gull ? .33 : .26); head.add(upper);
  if (gull) {
    const hook = new THREE.Mesh(new THREE.ConeGeometry(.035, .09, 5), beakM); hook.rotation.x = Math.PI * .85; hook.position.set(0, -.04, .49); head.add(hook);
    const lower = new THREE.Mesh(new THREE.ConeGeometry(.045, .24, 5), beakM); lower.rotation.x = Math.PI / 2 + .18; lower.position.set(0, -.06, .3); head.add(lower);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(.026, 6, 4), lam('#e2332b')); dot.position.set(0, -.075, .4); head.add(dot);
  }
  // Ojos grandes como los de las palomas; la gaviota, con antifaz de atracadora y cejas de mala
  const eyeW = new THREE.MeshBasicMaterial({ color: '#fff' }), eyeB = new THREE.MeshBasicMaterial({ color: '#111' });
  if (gull) { const mask = new THREE.Mesh(new THREE.TorusGeometry(.19, .05, 6, 18, Math.PI * 1.1), lam('#1d2026')); mask.rotation.set(0, 0, Math.PI * -.05); mask.scale.set(1, .55, 1.08); mask.position.set(0, .05, .02); mask.rotation.x = -.05; head.add(mask); }
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), eyeW); e.position.set(sx * .11, .06, .14); head.add(e);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(.032, 6, 4), eyeB); pu.position.set(sx * .12, .055, .2); head.add(pu);
    if (gull) {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(.13, .035, .04), lam('#1d2026'));
      brow.position.set(sx * .1, .15, .17); brow.rotation.z = sx * -.5; head.add(brow);
    }
  }
  // Patas recogidas
  const legM = lam(gull ? '#f2b23a' : '#ff8a3a');
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .22, 4), legM); leg.rotation.x = Math.PI / 2 - .3; leg.position.set(sx * .09, -.2, -.32); inner.add(leg);
    const foot = new THREE.Mesh(new THREE.ConeGeometry(.06, .1, 3), legM); foot.rotation.x = -Math.PI / 2; foot.scale.set(1, 1, .3); foot.position.set(sx * .09, -.24, -.45); inner.add(foot);
  }
  // Alas de dos tramos: brazo gris y punta negra con motas blancas (gaviota)
  const wingM = back, tipM = lam(gull ? '#22262c' : '#5d6676');
  const armG = wingShape(.62, .42, 4), tipG = wingShape(.55, .32, 5);
  const wings: { arm: THREE.Group; hand: THREE.Group }[] = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sx * .2, .1, .05); arm.scale.x = sx; inner.add(arm);
    const am = new THREE.Mesh(armG, wingM); am.castShadow = true; arm.add(am);
    const hand = new THREE.Group(); hand.position.x = .58; arm.add(hand);
    const tm = new THREE.Mesh(tipG, tipM); tm.castShadow = true; hand.add(tm);
    if (gull) for (const x of [.36, .47]) { const sp = new THREE.Mesh(new THREE.SphereGeometry(.03, 6, 4), lam('#ffffff')); sp.scale.set(1, .4, 1); sp.position.set(x, .045, .02); hand.add(sp); }
    wings.push({ arm, hand });
  }
  // Aleteo: el brazo sube y baja; la punta va con retraso (más natural). El cuerpo sube y baja un poco.
  const st = { t: 0 };
  const flap = gsap.to(st, { t: Math.PI * 2, duration: gull ? .42 : .3, repeat: -1, ease: 'none', onUpdate() {
    const a = Math.sin(st.t), b = Math.sin(st.t - .9);
    for (const w of wings) { w.arm.rotation.z = (.1 + a * .55) * w.arm.scale.x; w.hand.rotation.z = .05 + b * .35; }
    inner.position.y = -a * .05; head.rotation.x = a * .05;
  } });
  g.userData.stop = () => flap.kill();
  return g;
}

/** Perro «Toby»: redondeado como las palomas, con orejas que botan, lengua fuera y cola que no para. */
export function makeDog() {
  const g = new THREE.Group();
  const body3 = new THREE.Group(); g.add(body3); // lo que bota al correr
  const fur = lam('#c07a3a'), dark = lam('#6b3f1c'), light = lam('#f3dcb6');
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.22, .48, 6, 12), fur); body.rotation.x = Math.PI / 2; body.position.y = .52; body.castShadow = true; body3.add(body);
  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .36, 5, 10), light); belly.rotation.x = Math.PI / 2; belly.position.set(0, .44, .02); body3.add(belly);
  for (const [x, y, z, r] of [[.14, .66, -.08, .11], [-.12, .62, .14, .08]]) { const spot = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), dark); spot.scale.set(1, .5, 1.2); spot.position.set(x, y, z); body3.add(spot); }
  // Cabeza
  const head = new THREE.Group(); head.position.set(0, .82, .42); body3.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 9), fur); skull.scale.set(1, .95, 1); skull.castShadow = true; head.add(skull);
  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(.1, .12, 5, 10), light); snout.rotation.x = Math.PI / 2; snout.position.set(0, -.07, .22); head.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), lam('#1b1b1b')); nose.scale.set(1.2, .8, .9); nose.position.set(0, -.03, .36); head.add(nose);
  const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(.045, .09, 4, 8), lam('#ff6f8e')); tongue.scale.set(1, .4, 1); tongue.position.set(.03, -.17, .27); tongue.rotation.set(.9, 0, .2); head.add(tongue);
  const eyeW = new THREE.MeshBasicMaterial({ color: '#fff' }), eyeB = new THREE.MeshBasicMaterial({ color: '#111' });
  const ears: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), eyeW); e.position.set(sx * .1, .07, .16); head.add(e);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 4), eyeB); pu.position.set(sx * .1, .06, .22); head.add(pu);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(.1, .03, .03), dark); brow.position.set(sx * .1, .16, .17); brow.rotation.z = sx * -.35; head.add(brow);
    // Orejas caídas que botan
    const ear = new THREE.Group(); ear.position.set(sx * .17, .12, -.02); head.add(ear);
    const em = new THREE.Mesh(new THREE.CapsuleGeometry(.065, .16, 4, 8), dark); em.scale.set(.55, 1, 1); em.position.y = -.12; ear.add(em);
    ear.rotation.z = sx * .35; ears.push(ear);
  }
  // Collar rojo con chapa dorada
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.17, .035, 6, 16), lam('#e0322f')); collar.rotation.x = Math.PI / 2 - .5; collar.position.set(0, .7, .33); body3.add(collar);
  const tag = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .015, 10), new THREE.MeshLambertMaterial({ color: '#ffd23a', emissive: '#6a4a00' })); tag.rotation.x = Math.PI / 2; tag.position.set(0, .58, .47); body3.add(tag);
  // Patas con zarpas claras
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[-.13, .26], [.13, .26], [-.13, -.26], [.13, -.26]]) {
    const l = new THREE.Group(); l.position.set(x, .42, z);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(.055, .22, 4, 8), fur); m.position.y = -.17; m.castShadow = true; l.add(m);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), light); paw.scale.set(1, .6, 1.3); paw.position.set(0, -.33, .03); l.add(paw);
    g.add(l); legs.push(l);
  }
  // Cola curvada de dos tramos
  const tail = new THREE.Group(); tail.position.set(0, .64, -.42); body3.add(tail);
  const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(.04, .16, 4, 8), fur); t1.position.y = .1; tail.add(t1);
  const tail2 = new THREE.Group(); tail2.position.y = .2; tail.add(tail2);
  const t2 = new THREE.Mesh(new THREE.CapsuleGeometry(.035, .12, 4, 8), light); t2.position.y = .07; tail2.add(t2);
  tail.rotation.x = -.7; tail2.rotation.x = .6;
  const wag = gsap.to(tail.rotation, { z: .55, duration: .11, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  const st = { t: 0 }; let running = false;
  // Ciclo de carrera: patas en diagonal, el cuerpo bota y las orejas se sacuden
  const cycle = gsap.to(st, { t: Math.PI * 2, duration: .32, repeat: -1, ease: 'none', paused: true, onUpdate() {
    const a = Math.sin(st.t);
    legs[0].rotation.x = legs[3].rotation.x = a * .75; legs[1].rotation.x = legs[2].rotation.x = -a * .75;
    body3.position.y = Math.abs(Math.cos(st.t)) * .06; body3.rotation.x = a * .05;
    ears.forEach((e, i) => (e.rotation.x = -.3 - Math.abs(a) * .5 + i * .05));
    tongue.rotation.z = .2 + a * .25;
  } });
  g.userData.run = (on: boolean) => {
    running = on;
    if (on) cycle.play();
    else { cycle.pause(); legs.forEach(l => (l.rotation.x = 0)); body3.position.y = 0; body3.rotation.x = 0; ears.forEach(e => (e.rotation.x = 0)); }
  };
  void running;
  g.userData.head = head;
  g.userData.mouth = new THREE.Vector3(0, .72, .8); // donde lleva la carta (coordenadas del perro)
  g.userData.stop = () => { cycle.kill(); wag.kill(); };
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
