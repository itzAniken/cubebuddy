import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { indexAt, NORMAL, quarters, STICKERS, TURN, FACES, type Face, type Move, type State, type Vec } from '../cube/model';
import { SIDE } from '../cube/words';

const AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
const square = (size: number, r: number, hole = 0) => {
  const path = (s: number, rad: number, p: THREE.Shape | THREE.Path) => {
    const h = s / 2;
    p.moveTo(-h + rad, -h); p.lineTo(h - rad, -h); p.quadraticCurveTo(h, -h, h, -h + rad); p.lineTo(h, h - rad); p.quadraticCurveTo(h, h, h - rad, h);
    p.lineTo(-h + rad, h); p.quadraticCurveTo(-h, h, -h, h - rad); p.lineTo(-h, -h + rad); p.quadraticCurveTo(-h, -h, -h + rad, -h);
    return p;
  };
  const s = path(size, r, new THREE.Shape()) as THREE.Shape;
  if (hole) s.holes.push(path(hole, r * 0.75, new THREE.Path()));
  return s;
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** The 3D cube. It only draws; the cube's true state always lives outside. */
export class CubeScene {
  static HOME = { theta: 0.62, phi: 1.06, dist: 12.1 };
  onMove?: (m: Move) => void;
  onPick?: (sticker: number) => void;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  private root = new THREE.Group();
  private cubies: { group: THREE.Group; body: THREE.Mesh; p: Vec }[] = [];
  private tiles: THREE.Mesh<THREE.ExtrudeGeometry, THREE.MeshStandardMaterial>[] = [];
  private rings: THREE.Group[] = [];
  private labels: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private arrow = new THREE.Group();
  private arrowSpin: { axis: number; dir: number } | null = null;
  private dark = new THREE.MeshStandardMaterial({ color: '#17131f', roughness: 0.42 });
  private lit = new THREE.MeshStandardMaterial({ color: '#ff4fae', roughness: 0.4, emissive: '#e5248c', emissiveIntensity: 0.55 });
  private turning: { finish: (ok: boolean) => void; step: (t: number) => boolean } | null = null;
  private view = { ...CubeScene.HOME };
  private goal: typeof this.view | null = null;
  private dirty = true;
  private raf = 0;
  private ro: ResizeObserver;
  private pointers = new Map<number, { x: number; y: number }>();
  private drag: { x: number; y: number; tile: number | null; moved: boolean; theta: number; phi: number } | null = null;
  private pinch = 0;

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    host.append(this.renderer.domElement);
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.32;
    pm.dispose();
    const sun = new THREE.DirectionalLight('#fff', 1.15); sun.position.set(3, 7, 6);
    this.scene.add(new THREE.AmbientLight('#fff', 1.05), sun, this.root, this.arrow);

    const body = new RoundedBoxGeometry(0.985, 0.985, 0.985, 4, 0.11);
    const tile = new THREE.ExtrudeGeometry(square(0.82, 0.14), { depth: 0.025, bevelEnabled: false, curveSegments: 6 });
    const ringA = new THREE.ShapeGeometry(square(0.78, 0.13, 0.46)), ringB = new THREE.ShapeGeometry(square(0.71, 0.11, 0.53));
    const ink = new THREE.MeshBasicMaterial({ color: '#17131f' }), white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) {
      if (!x && !y && !z) continue;
      const p: Vec = [x, y, z], group = new THREE.Group(), mesh = new THREE.Mesh(body, this.dark);
      group.position.set(x, y, z); group.add(mesh); this.root.add(group);
      this.cubies.push({ group, body: mesh, p });
      for (const f of FACES) {
        const i = indexAt(p, f);
        if (i === undefined) continue;
        const holder = new THREE.Group(), n = new THREE.Vector3(...NORMAL[f]);
        const up = f === 'U' ? new THREE.Vector3(0, 0, -1) : f === 'D' ? new THREE.Vector3(0, 0, 1) : AXES[1];
        holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(n), up, n));
        holder.position.copy(n).multiplyScalar(0.487);
        const t = new THREE.Mesh(tile, new THREE.MeshStandardMaterial({ roughness: 0.32 }));
        t.userData.i = i;
        const ring = new THREE.Group(), a = new THREE.Mesh(ringA, ink), b = new THREE.Mesh(ringB, white);
        a.position.z = 0.032; b.position.z = 0.038; ring.add(a, b); ring.visible = false;
        holder.add(t, ring);
        if (i % 9 === 4) {
          const l = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.3), new THREE.MeshBasicMaterial({ transparent: true, map: label(SIDE[f]) }));
          l.position.z = 0.045; holder.add(l); this.labels.push(l);
        }
        group.add(holder);
        this.tiles[i] = t; this.rings[i] = ring;
      }
    }
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.down); el.addEventListener('pointermove', this.move);
    el.addEventListener('pointerup', this.up); el.addEventListener('pointercancel', this.up);
    el.addEventListener('wheel', this.wheel, { passive: false });
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize();
    const loop = (t: number) => { this.raf = requestAnimationFrame(loop); this.frame(t); };
    this.raf = requestAnimationFrame(loop);
  }
  private resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.dirty = true;
  }
  private frame(t: number) {
    if (this.turning) { this.dirty = true; if (this.turning.step(t)) this.turning.finish(true); }
    if (this.goal) {
      const g = this.goal; let far = 0;
      for (const k of ['theta', 'phi', 'dist'] as const) { const d = g[k] - this.view[k]; this.view[k] += d * 0.2; far = Math.max(far, Math.abs(d)); }
      if (far < 0.004) { this.view = { ...g }; this.goal = null; }
      this.dirty = true;
    }
    if (this.arrowSpin && this.arrow.visible && !calm.matches) { this.arrow.rotateOnWorldAxis(AXES[this.arrowSpin.axis], this.arrowSpin.dir * 0.016); this.dirty = true; }
    if (!this.dirty) return;
    this.dirty = false;
    const { theta, phi, dist } = this.view;
    this.camera.position.setFromSphericalCoords(dist, phi, theta); this.camera.lookAt(0, 0, 0);
    this.renderer.render(this.scene, this.camera);
  }
  paint(state: State, hex: (v: string) => string) {
    this.turning?.finish(false);
    state.forEach((v, i) => this.tiles[i].material.color.set(hex(v)));
    this.labels.forEach((l, i) => { const c = new THREE.Color(hex(state[STICKERS.findIndex((_, k) => Math.floor(k / 9) === this.labelFace(i) && k % 9 === 4)])); const { r, g, b } = c; l.material.color.set(0.21 * r + 0.72 * g + 0.07 * b > 0.24 ? '#17131f' : '#ffffff'); });
    this.dirty = true;
  }
  private labelFace(i: number) { return Math.floor((this.labels[i].parent!.children[0].userData.i as number) / 9); }
  setNames(on: boolean) { this.labels.forEach((l) => (l.visible = on)); this.dirty = true; }
  setFocus(ix: number[]) { this.rings.forEach((r, i) => (r.visible = ix.includes(i))); this.dirty = true; }
  /** Lights up the pieces that will move and shows arrows around them. */
  setNext(m: Move | null) {
    this.arrow.clear(); this.arrow.rotation.set(0, 0, 0); this.arrowSpin = null; this.dirty = true;
    const inLayer = (p: Vec) => { if (!m || m[0] === 'y') return false; const [a, l] = TURN[m[0]]; return p[a] === l; };
    for (const c of this.cubies) c.body.material = inLayer(c.p) ? this.lit : this.dark;
    if (!m) return;
    const [axis, layer, sign] = TURN[m[0]], dir = quarters(m) === 3 ? -sign : sign, R = 2.36;
    const pink = new THREE.MeshBasicMaterial({ color: '#ff2f9c' });
    const inner = new THREE.Group();
    inner.quaternion.setFromUnitVectors(AXES[2], AXES[axis]);
    for (let k = 0; k < 4; k++) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(R, 0.06, 8, 24, 1.05), pink); arc.rotation.z = (k * Math.PI) / 2; inner.add(arc);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.46, 16), pink), ang = (k * Math.PI) / 2 + (dir > 0 ? 1.12 : -0.07);
      cone.position.set(Math.cos(ang) * R, Math.sin(ang) * R, 0); cone.rotation.z = ang + (dir > 0 ? 0 : Math.PI); inner.add(cone);
    }
    this.arrow.add(inner); this.arrow.position.copy(AXES[axis]).multiplyScalar(layer ?? 0);
    this.arrowSpin = { axis, dir };
  }
  /** Turns a layer, then shows `after`. Resolves false if something interrupted it. */
  turn(m: Move, ms: number, after: State, hex: (v: string) => string): Promise<boolean> {
    this.turning?.finish(false);
    const [a, layer, sign] = TURN[m[0]], q = quarters(m), angle = (sign * (q === 3 ? -1 : q) * Math.PI) / 2;
    const pivot = new THREE.Group(), part = this.cubies.filter((c) => layer === null || c.p[a] === layer);
    this.root.add(pivot); part.forEach((c) => pivot.add(c.group));
    if (calm.matches) ms = Math.min(ms, 120);
    let start = 0;
    return new Promise((done) => {
      this.turning = {
        step: (t) => { start ||= t; const x = Math.min(1, (t - start) / (ms * (q === 2 ? 1.5 : 1))); pivot.quaternion.setFromAxisAngle(AXES[a], angle * (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2)); return x >= 1; },
        finish: (ok) => { this.turning = null; part.forEach((c) => this.root.add(c.group)); pivot.removeFromParent(); if (ok) this.paint(after, hex); this.dirty = true; done(ok); },
      };
    });
  }
  zoom(by: number) { const v = this.goal ?? this.view; this.goal = { ...v, dist: Math.max(7.5, Math.min(20, v.dist * by)) }; }
  look(theta: number, phi: number) { this.goal = { theta, phi, dist: this.view.dist }; }
  home() { const t = CubeScene.HOME; this.view.theta = Math.atan2(Math.sin(this.view.theta), Math.cos(this.view.theta)); this.goal = { ...t }; }

  private hit(e: PointerEvent): number | null {
    const r = this.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    const h = ray.intersectObjects([...this.tiles, ...this.cubies.map((c) => c.body)], false)[0];
    return h && h.object.userData.i !== undefined ? h.object.userData.i : null;
  }
  private down = (e: PointerEvent) => {
    this.renderer.domElement.setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 2) { this.drag = null; this.pinch = this.spread(); return; }
    this.goal = null;
    this.drag = { x: e.clientX, y: e.clientY, tile: this.hit(e), moved: false, theta: this.view.theta, phi: this.view.phi };
  };
  private spread() { const [a, b] = [...this.pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }
  private move = (e: PointerEvent) => {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 2) { const s = this.spread(); this.view.dist = Math.max(7.5, Math.min(20, (this.view.dist * this.pinch) / s)); this.pinch = s; this.dirty = true; return; }
    const d = this.drag; if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.hypot(dx, dy) > 9) d.moved = true;
    if (d.tile !== null && this.onMove) {
      if (Math.hypot(dx, dy) < 16) return;
      const m = this.swipe(d.tile, dx, dy);
      if (m) { this.drag = null; this.onMove(m); return; }
      d.tile = null;
    }
    this.view.theta = d.theta - dx * 0.009; this.view.phi = Math.max(0.25, Math.min(2.9, d.phi - dy * 0.009)); this.dirty = true;
  };
  private up = (e: PointerEvent) => {
    this.pointers.delete(e.pointerId);
    const d = this.drag; this.drag = null;
    if (d && !d.moved && d.tile !== null && e.type === 'pointerup') this.onPick?.(d.tile);
  };
  private wheel = (e: WheelEvent) => { if (!e.ctrlKey) return; e.preventDefault(); this.zoom(e.deltaY > 0 ? 1.08 : 0.93); };
  /** Which layer a finger swipe on a sticker should turn. */
  private swipe(tile: number, dx: number, dy: number): Move | null {
    const { p, n } = STICKERS[tile], nv = new THREE.Vector3(...n), pv = new THREE.Vector3(...p);
    const from = pv.clone().project(this.camera);
    let best: { score: number; t: THREE.Vector3 } | null = null;
    for (const f of FACES) {
      const t = new THREE.Vector3(...NORMAL[f]); if (Math.abs(t.dot(nv)) > 0.5) continue;
      const to = pv.clone().addScaledVector(t, 0.5).project(this.camera).sub(from), x = to.x * this.camera.aspect, y = -to.y, score = (x * dx + y * dy) / Math.hypot(x, y);
      if (!best || score > best.score) best = { score, t };
    }
    const ax = nv.cross(best!.t).toArray().map(Math.round), a = ax.findIndex(Boolean), layer = p[a];
    if (!layer) return a === 1 ? (TURN.y[2] === ax[1] ? 'y' : "y'") : null;
    const f = (FACES as Face[]).find((k) => TURN[k][0] === a && TURN[k][1] === layer)!;
    return f + (TURN[f][2] === ax[a] ? '' : "'");
  }
  dispose() {
    cancelAnimationFrame(this.raf); this.turning?.finish(false); this.ro.disconnect();
    this.scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); });
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
}
function label(text: string) {
  const c = document.createElement('canvas'); c.width = 304; c.height = 120;
  const g = c.getContext('2d')!; g.font = '800 82px "Baloo 2",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(text, 152, 64, 296);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
