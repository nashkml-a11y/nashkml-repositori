import * as THREE from 'three';
import gsap from 'gsap';
import type { Stage } from './scene';

export const CARD_W = .62, CARD_H = .93;
const geo = new THREE.PlaneGeometry(CARD_W, CARD_H);
const texCache = new Map<HTMLCanvasElement, THREE.Texture>();
export function tex(c: HTMLCanvasElement) {
  let t = texCache.get(c);
  if (!t) { t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(c, t); }
  return t;
}
const mat = (c: HTMLCanvasElement) => new THREE.MeshBasicMaterial({ map: tex(c), alphaTest: .5, toneMapped: false });

export class Card3D {
  group = new THREE.Group(); front: THREE.Mesh; back: THREE.Mesh;
  constructor(face: HTMLCanvasElement | null, backC: HTMLCanvasElement) {
    this.back = new THREE.Mesh(geo, mat(backC)); this.back.rotation.y = Math.PI; this.back.castShadow = true;
    this.front = new THREE.Mesh(geo, face ? mat(face) : mat(backC)); this.front.castShadow = true;
    this.group.add(this.front, this.back);
  }
  setFace(face: HTMLCanvasElement) { (this.front.material as THREE.MeshBasicMaterial).map = tex(face); (this.front.material as THREE.MeshBasicMaterial).needsUpdate = true; }
  dispose() { this.group.removeFromParent(); (this.front.material as THREE.Material).dispose(); (this.back.material as THREE.Material).dispose(); }
}

/** Orientación: tumbada boca arriba/abajo sobre la mesa con un giro en el plano. */
export function flatQ(faceUp: boolean, spin = 0) {
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(faceUp ? -Math.PI / 2 : Math.PI / 2, 0, faceUp ? spin : -spin, 'XYZ'));
}
/** Orientación mirando a la cámara (cara o reverso). */
export function camQ(stage: Stage, faceUp: boolean) {
  const q = stage.camera.quaternion.clone();
  if (!faceUp) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
  return q;
}

/** Vuelo con arco: posición, orientación (slerp) y escala. */
export function fly(obj: THREE.Object3D, to: { p: THREE.Vector3; q: THREE.Quaternion; s?: number }, dur = .6, arc = .8, ease = 'power2.inOut') {
  const p0 = obj.position.clone(), q0 = obj.quaternion.clone(), s0 = obj.scale.x, s1 = to.s ?? s0;
  const st = { t: 0 };
  return gsap.to(st, {
    t: 1, duration: dur, ease,
    onUpdate: () => {
      const t = st.t;
      obj.position.lerpVectors(p0, to.p, t); obj.position.y += Math.sin(Math.PI * t) * arc;
      obj.quaternion.slerpQuaternions(q0, to.q, t);
      obj.scale.setScalar(s0 + (s1 - s0) * t);
    },
  });
}

export class Deck {
  group = new THREE.Group(); private box: THREE.Mesh; count = 0;
  constructor(back: HTMLCanvasElement, pos: THREE.Vector3) {
    const side = document.createElement('canvas'); side.width = 64; side.height = 64;
    const g = side.getContext('2d')!; for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? '#f4f4f4' : '#d7dde5'; g.fillRect(0, i * 2, 64, 2); }
    const sm = new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(side) });
    const top = new THREE.MeshBasicMaterial({ map: tex(back), toneMapped: false });
    this.box = new THREE.Mesh(new THREE.BoxGeometry(CARD_W * .97, 1, CARD_H * .97), [sm, sm, top, sm, sm, sm]);
    this.box.castShadow = true; this.box.receiveShadow = true;
    this.group.add(this.box); this.group.position.copy(pos); this.group.rotation.y = .08;
  }
  set(n: number) { this.count = n; const h = Math.max(.004, n * .0045); this.box.scale.y = h; this.box.position.y = h / 2; this.box.visible = n > 0; }
  topY() { return this.box.scale.y + .005; }
}
