import * as THREE from 'three';
import gsap from 'gsap';

export const TABLE = { rx: 2.3, rz: 3.0, y: 0 }; // tablero ovalado (más largo hacia la cámara, pensado para vertical)

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function cobbles() {
  return canvasTex(512, 512, g => {
    g.fillStyle = '#b9a58a'; g.fillRect(0, 0, 512, 512);
    const n = 8, s = 512 / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const ox = (y % 2) * s / 2;
      const l = rnd(-14, 14);
      g.fillStyle = `hsl(${rnd(28, 40)},${rnd(14, 24)}%,${62 + l}%)`;
      g.beginPath(); g.roundRect((x * s + ox) % 512 + 3, y * s + 3, s - 6, s - 6, 10); g.fill();
      if (x * s + ox + s > 512) { g.beginPath(); g.roundRect(x * s + ox - 512 + 3, y * s + 3, s - 6, s - 6, 10); g.fill(); }
      g.fillStyle = '#ffffff18'; g.fillRect((x * s + ox) % 512 + 8, y * s + 8, s - 22, 6);
    }
  }, 14);
}
function wood() {
  return canvasTex(512, 512, g => {
    g.fillStyle = '#b8743c'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#c4803f' : '#a9672f'; g.fillRect(0, i * 57, 512, 55); g.fillStyle = '#6e3f1a'; g.fillRect(0, i * 57 + 55, 512, 3); }
    g.globalAlpha = .18; g.strokeStyle = '#5a3212';
    for (let i = 0; i < 60; i++) { g.beginPath(); const y = rnd(0, 512); g.moveTo(0, y); g.bezierCurveTo(170, y + rnd(-8, 8), 340, y + rnd(-8, 8), 512, y + rnd(-4, 4)); g.stroke(); }
  });
}
function cloth() {
  return canvasTex(512, 512, g => {
    g.fillStyle = '#2f9e5b'; g.fillRect(0, 0, 512, 512);
    g.globalAlpha = .07; g.fillStyle = '#fff';
    for (let i = 0; i < 4000; i++) g.fillRect(rnd(0, 512), rnd(0, 512), 2, 2);
  }, 3);
}
function facade(hue: number) {
  return canvasTex(256, 256, g => {
    g.fillStyle = `hsl(${hue},62%,74%)`; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
      const X = 30 + x * 76, Y = 26 + y * 80;
      g.fillStyle = '#5a3a2a'; g.fillRect(X - 4, Y - 4, 44, 60);
      g.fillStyle = y === 2 && x === 1 ? '#3b2a20' : '#9fd4f0'; g.fillRect(X, Y, 36, 52);
      g.fillStyle = '#2f6e3e'; g.fillRect(X - 10, Y, 8, 52); g.fillRect(X + 38, Y, 8, 52);
      if (y < 2) { g.fillStyle = '#333'; g.fillRect(X - 8, Y + 50, 52, 4); }
    }
  });
}

export interface Seat { pos: THREE.Vector3; angle: number; color: string; name: string; human: boolean;
  nest: THREE.Group; pigeon?: THREE.Group; handAnchor: THREE.Vector3; frontAnchor: THREE.Vector3 }

export const PLAYER_COLORS = ['#ffc21a', '#ff5a5f', '#3fa7ff', '#3ccf7a', '#b46cff', '#ff8a1f'];

export class Stage {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera: THREE.PerspectiveCamera;
  rig = { yaw: 0, pitch: 38, dist: 12, focus: new THREE.Vector3(0, 0, 0.2), zoom: 1 };
  base = { yaw: 0, pitch: 38 };
  pigeons: THREE.Group[] = []; seats: Seat[] = []; private clock = new THREE.Clock();
  onFrame: ((dt: number) => void)[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
    this.build(); this.resize(); addEventListener('resize', () => this.resize());
    this.controls(canvas);
    this.pause(false);
  }
  /** Deja de dibujar (la imagen se queda quieta) o sigue. */
  pause(on: boolean) { this.renderer.setAnimationLoop(on ? null : () => this.frame()); }

  private build() {
    const s = this.scene;
    s.background = canvasTex(4, 256, g => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#3d9cf0'); gr.addColorStop(.6, '#a9dcff'); gr.addColorStop(1, '#ffe9c4'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); });
    s.fog = new THREE.Fog('#cfe6f5', 26, 70);
    s.add(new THREE.HemisphereLight('#cfe8ff', '#b39b7a', 1.4));
    const sun = new THREE.DirectionalLight('#fff1d6', 2.4); sun.position.set(-6, 12, 4);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 2, far: 30 });
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; s.add(sun);

    const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshLambertMaterial({ map: cobbles() }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -1.6; ground.receiveShadow = true; s.add(ground);

    // Mesa: tablero ovalado de madera con tapete verde
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.22, 64), new THREE.MeshLambertMaterial({ map: wood() }));
    top.scale.set(TABLE.rx + .25, 1, TABLE.rz + .25); top.position.y = -0.12; top.receiveShadow = true; top.castShadow = true; s.add(top);
    const felt = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshLambertMaterial({ map: cloth() }));
    felt.rotation.x = -Math.PI / 2; felt.scale.set(TABLE.rx - .05, TABLE.rz - .05, 1); felt.position.y = 0.001; felt.receiveShadow = true; s.add(felt);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.35, .9, 1.5, 20), new THREE.MeshLambertMaterial({ color: '#5b3a1e' }));
    leg.position.y = -.9; s.add(leg);
    // Marca del centro
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.16, 1.24, 64), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .35 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, .004, .15); s.add(ring);

    // Plaza: fachadas, árboles, farolas, bancos, fuente
    const hues = [32, 12, 45, 200, 20, 38, 8];
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * (0.05 + i / 13 * 1.9) + Math.PI * 0.95; const r = 21;
      const h = rnd(7, 12), w = rnd(6, 9);
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 4), [
        new THREE.MeshLambertMaterial({ color: `hsl(${hues[i % 7]},55%,68%)` }), new THREE.MeshLambertMaterial({ color: `hsl(${hues[i % 7]},55%,68%)` }),
        new THREE.MeshLambertMaterial({ color: '#b5533c' }), new THREE.MeshLambertMaterial({ color: '#b5533c' }),
        new THREE.MeshLambertMaterial({ map: facade(hues[i % 7]) }), new THREE.MeshLambertMaterial({ color: `hsl(${hues[i % 7]},55%,68%)` })]);
      b.position.set(Math.sin(a) * r, h / 2 - 2.2, Math.cos(a) * r); b.lookAt(0, b.position.y, 0); s.add(b);
    }
    const trunkM = new THREE.MeshLambertMaterial({ color: '#6b4423' });
    const leafM = [new THREE.MeshLambertMaterial({ color: '#4caf50', flatShading: true }), new THREE.MeshLambertMaterial({ color: '#3d9442', flatShading: true })];
    const tree = (x: number, z: number, k = 1) => {
      const g = new THREE.Group();
      const t = new THREE.Mesh(new THREE.CylinderGeometry(.18 * k, .28 * k, 3 * k, 8), trunkM); t.position.y = 1.5 * k; g.add(t);
      for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(rnd(1.1, 1.6) * k, 0), leafM[i % 2]); l.position.set(rnd(-.7, .7) * k, (3 + rnd(0, 1.2)) * k, rnd(-.7, .7) * k); l.castShadow = true; g.add(l); }
      g.position.set(x, -1.6, z); s.add(g);
      gsap.to(g.rotation, { z: .02, duration: rnd(2, 3.5), yoyo: true, repeat: -1, ease: 'sine.inOut' });
    };
    tree(-8, -6); tree(8.5, -7, 1.2); tree(-11, -14, 1.3); tree(12, -15, 1.1); tree(-6, -18); tree(5, -20, 1.3); tree(-13, 2, 1.2); tree(13, 1);
    const lampM = new THREE.MeshLambertMaterial({ color: '#2b3440' });
    const lamp = (x: number, z: number) => {
      const g = new THREE.Group();
      const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .12, 4.5, 8), lampM); p.position.y = 2.25; g.add(p);
      const l = new THREE.Mesh(new THREE.SphereGeometry(.32, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); l.position.y = 4.6; g.add(l);
      g.position.set(x, -1.6, z); s.add(g);
    };
    lamp(-5.5, -4); lamp(5.5, -4); lamp(-9, -10); lamp(9, -11);
    const bench = (x: number, z: number, ry: number) => {
      const g = new THREE.Group(); const wm = new THREE.MeshLambertMaterial({ color: '#9b5d2a' });
      for (let i = 0; i < 3; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(2.4, .08, .22), wm); sl.position.set(0, .55, i * .26); g.add(sl); }
      for (let i = 0; i < 2; i++) { const bk = new THREE.Mesh(new THREE.BoxGeometry(2.4, .08, .22), wm); bk.position.set(0, .8 + i * .25, .7); bk.rotation.x = -.25; g.add(bk); }
      for (const sx of [-1, 1]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(.1, .6, .7), lampM); lg.position.set(sx * 1.05, .28, .3); g.add(lg); }
      g.position.set(x, -1.6, z); g.rotation.y = ry; s.add(g);
    };
    bench(-7, -9, .4); bench(7, -10, -.4); bench(3, -12, -.2);
    const stone = new THREE.MeshLambertMaterial({ color: '#d9cdb8' });
    const pts = [[0, 0], [2.4, 0], [2.5, .6], [2.2, .7], [.5, .75], [.4, 1.8], [1.2, 2], [1.25, 2.2], [.2, 2.3], [.15, 3]].map(([x, y]) => new THREE.Vector2(x, y));
    const fountain = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), stone); fountain.position.set(-7, -1.6, -13); s.add(fountain);
    const water = new THREE.Mesh(new THREE.CircleGeometry(2.2, 24), new THREE.MeshLambertMaterial({ color: '#5cb8e6' }));
    water.rotation.x = -Math.PI / 2; water.position.set(-7, -.95, -13); s.add(water);

    // Palomas paseando por el suelo
    for (let i = 0; i < 6; i++) {
      const p = makePigeon('#8d96a6'); p.scale.setScalar(.9);
      p.position.set(rnd(-7, 7), -1.6, rnd(-12, -4)); p.rotation.y = rnd(0, 6.28); s.add(p); this.wander(p);
    }
  }

  private wander(p: THREE.Group) {
    const go = () => {
      const tx = THREE.MathUtils.clamp(p.position.x + rnd(-2, 2), -9, 9), tz = THREE.MathUtils.clamp(p.position.z + rnd(-2, 2), -15, -4);
      const ang = Math.atan2(tx - p.position.x, tz - p.position.z);
      const tl = gsap.timeline({ onComplete: go });
      tl.to(p.rotation, { y: ang, duration: .3 });
      const d = Math.hypot(tx - p.position.x, tz - p.position.z);
      tl.to(p.position, { x: tx, z: tz, duration: d * .8, ease: 'none' });
      tl.to(p.children[0].rotation, { x: .25, duration: .12, yoyo: true, repeat: Math.ceil(d * 4) * 2 - 1 }, '<');
      for (let i = 0; i < 3; i++) tl.to(p.userData.head.rotation, { x: .9, duration: .12, yoyo: true, repeat: 1 }, `+=${rnd(.2, .8)}`);
    };
    gsap.delayedCall(rnd(0, 2), go);
  }

  setupSeats(names: string[]) {
    for (const st of this.seats) { this.scene.remove(st.nest); if (st.pigeon) this.scene.remove(st.pigeon); }
    this.seats = [];
    const n = names.length;
    for (let i = 0; i < n; i++) {
      // Yo abajo (hacia la cámara); los demás siguen hacia mi izquierda
      const angle = Math.PI / 2 + (i * 2 * Math.PI) / n;
      const ex = Math.cos(angle), ez = Math.sin(angle);
      const at = (k: number) => new THREE.Vector3(ex * TABLE.rx * k, 0, ez * TABLE.rz * k);
      const human = i === 0;
      const color = PLAYER_COLORS[i];
      const nest = makeNest(color);
      const np = human ? new THREE.Vector3(0, 0, 2.3) : at(.8);
      nest.position.copy(np); nest.rotation.y = -angle; this.scene.add(nest);
      let pigeon: THREE.Group | undefined;
      if (!human) {
        pigeon = makePigeon('#9aa3b2', color); pigeon.scale.setScalar(1.45);
        pigeon.position.copy(np).add(new THREE.Vector3(0, .05, 0));
        // Mira hacia el jugador (la cámara) para que se le vea la cara
        pigeon.lookAt(np.x * .35, pigeon.position.y, 6); this.scene.add(pigeon);
        gsap.to(pigeon.userData.head.rotation, { x: .5, duration: .25, yoyo: true, repeat: -1, repeatDelay: rnd(1.5, 4) });
      }
      this.seats.push({
        pos: at(1), angle, color, name: names[i], human, nest, pigeon,
        handAnchor: human ? new THREE.Vector3(0, 0, 4) : at(.97).setY(.45),
        frontAnchor: np.clone().setY(.3),
      });
    }
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Ajusta la distancia para que quepa el ancho de la mesa también en vertical
    const vf = THREE.MathUtils.degToRad(this.camera.fov / 2);
    const hTan = Math.tan(vf) * this.camera.aspect;
    this.rig.dist = THREE.MathUtils.clamp(Math.max((TABLE.rx + .95) / hTan, (TABLE.rz + 1.5) / Math.tan(vf)), 7, 20);
    this.camera.updateProjectionMatrix();
  }

  private controls(el: HTMLElement) {
    let id = -1, sx = 0, sy = 0, y0 = 0, p0 = 0, moved = false;
    el.addEventListener('pointerdown', e => { id = e.pointerId; sx = e.clientX; sy = e.clientY; y0 = this.base.yaw; p0 = this.base.pitch; moved = false; });
    addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
      this.base.yaw = THREE.MathUtils.clamp(y0 - dx * .12, -22, 22);
      this.base.pitch = THREE.MathUtils.clamp(p0 + dy * .12, 30, 72);
    });
    const up = (e: PointerEvent) => { if (e.pointerId === id) { id = -1; if (moved) el.dataset.dragged = '1'; } };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    let last = 0;
    el.addEventListener('pointerup', () => { const t = performance.now(); if (t - last < 300) gsap.to(this.base, { yaw: 0, pitch: 38, duration: .6 }); last = t; });
  }

  /** Acerca la cámara a un punto de la mesa y luego vuelve. */
  private focusTl: gsap.core.Timeline | null = null;
  /** Acerca la cámara a un punto y vuelve sola a la vista normal. Un nuevo enfoque sustituye al anterior. */
  focusOn(p: THREE.Vector3, hold = 1.2, zoom = .62) {
    this.focusTl?.kill();
    const f = this.rig.focus, home = new THREE.Vector3(0, 0, .2);
    return this.focusTl = gsap.timeline()
      .to(f, { x: p.x, y: p.y, z: p.z, duration: .7, ease: 'power2.inOut' }, 0)
      .to(this.rig, { zoom, duration: .7, ease: 'power2.inOut' }, 0)
      .to(f, { x: home.x, y: home.y, z: home.z, duration: .8, ease: 'power2.inOut' }, .7 + hold)
      .to(this.rig, { zoom: 1, duration: .8, ease: 'power2.inOut' }, .7 + hold);
  }

  updateCamera() {
    const { yaw, pitch } = this.base, r = this.rig;
    const d = r.dist * r.zoom, ph = THREE.MathUtils.degToRad(pitch), th = THREE.MathUtils.degToRad(yaw);
    this.camera.position.set(r.focus.x + Math.sin(th) * Math.cos(ph) * d, r.focus.y + Math.sin(ph) * d, r.focus.z + Math.cos(th) * Math.cos(ph) * d);
    this.camera.lookAt(r.focus);
    this.camera.updateMatrixWorld();
  }

  /** Calidad automática: si el móvil no llega a ~40 fps, baja la resolución y refresca las sombras solo unas 6 veces por segundo. */
  quality = 2; private qT = 0; private qN = 0; private shadowT = 0;
  private autoQuality(raw: number) {
    if (document.hidden || raw > .5) return; // pestaña en segundo plano o pausa larga: no cuenta
    this.qT += raw; this.qN++;
    if (this.qT < 3) return;
    const fps = this.qN / this.qT; this.qT = 0; this.qN = 0;
    if (fps >= 40 || this.quality === 0) return;
    this.quality--;
    if (this.quality === 1) this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    else { this.renderer.setPixelRatio(1); this.renderer.shadowMap.autoUpdate = false; this.renderer.shadowMap.needsUpdate = true; }
    this.renderer.setSize(innerWidth, innerHeight, false);
  }

  private frame() {
    const raw = this.clock.getDelta(); this.autoQuality(raw);
    const dt = Math.min(raw, .05);
    // Con la calidad mínima las sombras van a saltos, pero nunca se quedan las de algo que ya no está
    if (this.quality === 0 && (this.shadowT += raw) > .16) { this.shadowT = 0; this.renderer.shadowMap.needsUpdate = true; }
    this.updateCamera();
    for (const f of this.onFrame) f(dt);
    this.renderer.render(this.scene, this.camera);
  }

  /** Punto del mundo que se ve en (x,y) de pantalla a una profundidad dada, y tamaño de 1px a esa profundidad. */
  screenToWorld(x: number, y: number, depth: number) {
    const ndc = new THREE.Vector3((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1, .5);
    const dir = ndc.unproject(this.camera).sub(this.camera.position).normalize();
    const fwd = new THREE.Vector3(); this.camera.getWorldDirection(fwd);
    const p = this.camera.position.clone().addScaledVector(dir, depth / dir.dot(fwd));
    const pxWorld = 2 * depth * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) / innerHeight;
    return { p, pxWorld };
  }
  worldToScreen(v: THREE.Vector3) {
    const p = v.clone().project(this.camera);
    return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, behind: p.z > 1 };
  }
}

export function makePigeon(body: string, scarf?: string) {
  const g = new THREE.Group();
  const inner = new THREE.Group(); g.add(inner);
  const bm = new THREE.MeshLambertMaterial({ color: body, flatShading: true });
  const b = new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 8), bm); b.scale.set(1, .85, 1.35); b.position.y = .38; b.castShadow = true; inner.add(b);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.16, .4, 6), new THREE.MeshLambertMaterial({ color: '#6c7585', flatShading: true }));
  tail.rotation.x = -Math.PI / 2 + .35; tail.position.set(0, .32, -.5); inner.add(tail);
  const head = new THREE.Group(); head.position.set(0, .68, .3); inner.add(head);
  const h = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), bm); head.add(h);
  const neck = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), new THREE.MeshLambertMaterial({ color: '#6aa58a', flatShading: true }));
  neck.scale.set(1, .8, 1); neck.position.set(0, -.15, -.05); head.add(neck);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(.06, .2, 6), new THREE.MeshLambertMaterial({ color: '#ffb020' }));
  beak.rotation.x = Math.PI / 2; beak.position.set(0, -.02, .24); head.add(beak);
  const eyeW = new THREE.MeshBasicMaterial({ color: '#fff' }), eyeB = new THREE.MeshBasicMaterial({ color: '#111' });
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 6), eyeW); e.position.set(sx * .12, .06, .13); head.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 4), eyeB); p.position.set(sx * .14, .07, .19); head.add(p);
  }
  if (scarf) {
    const sc = new THREE.Mesh(new THREE.TorusGeometry(.2, .06, 6, 14), new THREE.MeshLambertMaterial({ color: scarf }));
    sc.rotation.x = Math.PI / 2 - .3; sc.position.set(0, .55, .22); inner.add(sc);
  }
  const legM = new THREE.MeshLambertMaterial({ color: '#ff8a3a' });
  for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .2, 4), legM); l.position.set(sx * .1, .1, .05); inner.add(l); }
  g.userData.head = head;
  return g;
}

export function makeNest(color: string) {
  const g = new THREE.Group();
  const straw = canvasTex(256, 64, gg => {
    gg.fillStyle = '#a07436'; gg.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 260; i++) { gg.strokeStyle = `hsl(${rnd(28, 42)},${rnd(40, 60)}%,${rnd(28, 58)}%)`; gg.lineWidth = rnd(1, 3); gg.beginPath(); const x = rnd(0, 256), y = rnd(0, 64); gg.moveTo(x, y); gg.lineTo(x + rnd(-30, 30), y + rnd(-12, 12)); gg.stroke(); }
  });
  straw.wrapS = straw.wrapT = THREE.RepeatWrapping; straw.repeat.set(3, 1);
  const m = new THREE.MeshLambertMaterial({ map: straw });
  const torus = new THREE.Mesh(new THREE.TorusGeometry(.42, .17, 10, 26), m);
  torus.rotation.x = Math.PI / 2; torus.position.y = .12; torus.castShadow = true; torus.receiveShadow = true; g.add(torus);
  const bowl = new THREE.Mesh(new THREE.CircleGeometry(.45, 20), new THREE.MeshLambertMaterial({ map: straw, color: '#8a6a3a' }));
  bowl.rotation.x = -Math.PI / 2; bowl.position.y = .03; g.add(bowl);
  // Cinta de color del jugador
  const band = new THREE.Mesh(new THREE.TorusGeometry(.5, .05, 6, 30), new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: .25 }));
  band.rotation.x = Math.PI / 2; band.position.y = .2; g.add(band);
  return g;
}
