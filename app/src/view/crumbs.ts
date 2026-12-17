import * as THREE from 'three';
import gsap from 'gsap';

/** Montón de rebanadas 3D (con corteza y miga con poros en relieve) que se acumula en el centro. */
let geo: THREE.ExtrudeGeometry | null = null, mats: THREE.Material[] = [];
const THICK = .105; // grosor de una rebanada (con la corteza) más un pelín de holgura

function poresCanvas(base: string, dark: string, n: number) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < n; i++) {
    g.fillStyle = dark; g.globalAlpha = .25 + Math.random() * .5;
    g.beginPath(); g.ellipse(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3.5, 1 + Math.random() * 2.5, Math.random() * 3, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}

function build() {
  const s = new THREE.Shape();
  s.moveTo(-.1, -.13); s.lineTo(.1, -.13); s.quadraticCurveTo(.115, -.13, .114, -.11); s.lineTo(.112, .04);
  s.quadraticCurveTo(.165, .15, .07, .158); s.quadraticCurveTo(0, .165, -.07, .158);
  s.quadraticCurveTo(-.165, .15, -.112, .04); s.lineTo(-.114, -.11); s.quadraticCurveTo(-.115, -.13, -.1, -.13);
  geo = new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 2, curveSegments: 10 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, .021, 0); geo.scale(1.5, 1.5, 1.5);
  const crumb = poresCanvas('#ecca88', '#b9833a', 260), bump = poresCanvas('#ffffff', '#000000', 260);
  crumb.colorSpace = THREE.SRGBColorSpace;
  mats = [
    new THREE.MeshStandardMaterial({ map: crumb, bumpMap: bump, bumpScale: 3, roughness: .9, emissive: '#5a3a10', emissiveIntensity: .25 }), // caras: miga
    new THREE.MeshStandardMaterial({ color: '#c27530', roughness: .75, emissive: '#3a1a00', emissiveIntensity: .2 }),                           // corteza
  ];
}

/** Posición fija para la miga número i: así el montón no «salta» al crecer o menguar. */
function slot(i: number) {
  const r = (k: number) => { const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const ring = i < 6 ? .17 : .24, a = r(1) * Math.PI * 2, d = (i === 0 ? 0 : ring) * (.6 + r(2) * .5);
  return { x: Math.cos(a) * d, z: Math.sin(a) * d * .8, ry: r(4) * Math.PI * 2, rx: (r(5) - .5) * .08, rz: (r(6) - .5) * .08 };
}

export class CrumbPile {
  group = new THREE.Group();
  private items: THREE.Mesh[] = [];
  constructor(scene: THREE.Scene, at: THREE.Vector3) {
    if (!geo) build();
    this.group.position.copy(at); scene.add(this.group);
  }
  /** Ajusta el montón a n migas; las nuevas caen con un pequeño bote. */
  set(n: number, animate = true) {
    n = Math.max(0, Math.min(n, 40));
    while (this.items.length < n) {
      const i = this.items.length, p = slot(i);
      // Se apoya sobre la rebanada más alta que tenga debajo (nunca la atraviesa)
      let y = 0;
      for (const o of this.items) if (Math.hypot(o.position.x - p.x, o.position.z - p.z) < .44) y = Math.max(y, (o.userData.restY as number) + THICK);
      const m = new THREE.Mesh(geo!, mats); m.castShadow = true; m.receiveShadow = true;
      m.position.set(p.x, y, p.z); m.userData.restY = y; m.rotation.set(p.rx, p.ry, p.rz); 
      this.group.add(m); this.items.push(m);
      if (animate) {
        gsap.from(m.position, { y: y + .45, duration: .38, ease: 'bounce.out' });
        gsap.from(m.scale, { x: .4, y: .4, z: .4, duration: .2 });
      }
    }
    while (this.items.length > n) { const m = this.items.pop()!; gsap.killTweensOf(m.position); gsap.killTweensOf(m.scale); m.removeFromParent(); }
  }
}
