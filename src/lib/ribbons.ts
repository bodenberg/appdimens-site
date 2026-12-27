/** The 12 strategies as ribbons over the width of the screen. The chosen one stands out and carries a ball at the current screen. */
import {
  AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PerspectiveCamera, Scene, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { curveAt, factor, STRATEGIES, type Strategy } from './engine';
import { Pace } from './pace';

const STEPS = 80;
const WIDE = 9;
const TALL = 1.05;
const DEEP = 0.72;
const x = (t: number) => (t / 5 - 0.5) * WIDE;

export class Ribbons {
  chosen: Strategy = 'auto';
  t = 3;
  private at = 3;
  private running = false;
  private frame = 0;
  private last = 0;
  private spin = 0;
  private readonly weight = new Map<Strategy, number>();
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly pace = new Pace();
  private readonly camera = new PerspectiveCamera(30, 1, 0.1, 80);
  private readonly world = new Group();
  private readonly ribbons = new Map<Strategy, Mesh<BufferGeometry, MeshStandardMaterial>>();
  private readonly ball = new Mesh(new SphereGeometry(0.17, 32, 20), new MeshStandardMaterial({ color: '#ff6b4a', roughness: 0.3 }));
  private readonly post: Line;
  /** A sheet of light from the chosen ribbon down to the floor. */
  private readonly curtain = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, side: DoubleSide, depthWrite: false }));
  private hung: Strategy | null = null;

  constructor(private readonly host: HTMLElement, names: string[], private readonly still: boolean) {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    this.renderer.setClearColor(0, 0);
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    STRATEGIES.forEach((s, i) => {
      const geometry = new BufferGeometry();
      const p = new Float32Array((STEPS + 1) * 6);
      const index: number[] = [];
      for (let j = 0; j <= STEPS; j++) {
        const t = (j / STEPS) * 5;
        const y = factor(s, curveAt(t)) * TALL;
        p.set([x(t), y, 0.5, x(t), y, -0.5], j * 6);
        if (j < STEPS) index.push(j * 2, j * 2 + 2, j * 2 + 1, j * 2 + 1, j * 2 + 2, j * 2 + 3);
      }
      geometry.setAttribute('position', new BufferAttribute(p, 3));
      geometry.setIndex(index);
      geometry.computeVertexNormals();
      const mesh = new Mesh(geometry, new MeshStandardMaterial({ side: DoubleSide, transparent: true, roughness: 0.55 }));
      mesh.position.z = (5.5 - i) * DEEP;
      this.ribbons.set(s, mesh);
      this.weight.set(s, s === this.chosen ? 1 : 0);
      this.world.add(mesh);
    });
    const lines = new LineBasicMaterial({ color: '#bff7e8', transparent: true, opacity: 0.35 });
    const line = (...points: [number, number, number][]) => new Line(new BufferGeometry().setFromPoints(points.map((q) => new Vector3(...q))), lines);
    const front = 6.2 * DEEP;
    for (let t = 0; t < 6; t++) {
      this.world.add(line([x(t), 0, front], [x(t), 0, -front]));
      const name = label(names[t]!);
      name.position.set(x(t), -0.28, front + 0.25);
      this.world.add(name);
    }
    this.world.add(line([x(0), 0, front], [x(5), 0, front]), line([x(0), 0, -front], [x(5), 0, -front]));
    for (const n of [1, 2, 3]) {
      this.world.add(line([x(0), n * TALL, -front], [x(5), n * TALL, -front]));
      const mark = label(`×${n}`);
      mark.position.set(x(0) - 0.45, n * TALL, -front);
      this.world.add(mark);
    }
    this.post = new Line(new BufferGeometry().setFromPoints([new Vector3(), new Vector3(0, 1, 0)]), new LineBasicMaterial({ color: '#ff6b4a' }));
    this.world.add(this.ball, this.post, this.curtain);
    this.world.position.y = -1.5;
    const sun = new DirectionalLight('#ffffff', 2.4);
    sun.position.set(-3, 8, 6);
    this.scene.add(this.world, sun, new AmbientLight('#d6fff5', 1.3));
    host.append(this.renderer.domElement);
    new ResizeObserver(() => { this.resize(); this.draw(0); }).observe(host);
    this.resize();
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    this.renderer.setPixelRatio(this.pace.ratio);
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.position.set(0, 6.6, Math.max(17.5, 26 / this.camera.aspect));
    this.camera.lookAt(0, -0.75, 0);
    this.camera.updateProjectionMatrix();
  }

  start() { if (!this.running) { this.running = true; this.last = performance.now(); this.frame = requestAnimationFrame(this.loop); } }
  stop() { this.running = false; cancelAnimationFrame(this.frame); }

  private readonly loop = (now: number) => {
    if (!this.running) return;
    if (this.last && this.pace.slow(now - this.last)) this.resize();
    this.draw(Math.min(0.05, (now - this.last) / 1000));
    this.last = now;
    this.frame = requestAnimationFrame(this.loop);
  };

  draw(dt: number) {
    const ease = this.still || dt === 0 ? 1 : 1 - Math.exp(-dt * 6);
    this.at += (this.t - this.at) * ease;
    if (!this.still) this.spin += dt;
    this.world.rotation.y = -0.3 + Math.sin(this.spin * 0.25) * 0.08;
    for (const [s, mesh] of this.ribbons) {
      const w = this.weight.get(s)! + ((s === this.chosen ? 1 : 0) - this.weight.get(s)!) * ease;
      this.weight.set(s, w);
      mesh.scale.z = 0.46 + w * 0.36;
      mesh.material.opacity = 0.5 + w * 0.5;
      mesh.material.color.lerpColors(FAINT, WHITE, w);
      mesh.renderOrder = w > 0.5 ? 1 : 0;
    }
    if (this.hung !== this.chosen) this.hang();
    const y = factor(this.chosen, curveAt(this.at)) * TALL;
    const z = this.ribbons.get(this.chosen)!.position.z;
    this.ball.position.x = x(this.at);
    this.ball.position.y += (y + 0.17 - this.ball.position.y) * ease;
    this.ball.position.z += (z - this.ball.position.z) * ease;
    this.post.position.set(this.ball.position.x, 0, this.ball.position.z);
    this.post.scale.y = Math.max(0.01, this.ball.position.y - 0.17);
    this.renderer.render(this.scene, this.camera);
  }

  private hang() {
    this.hung = this.chosen;
    const p: number[] = [];
    const index: number[] = [];
    for (let j = 0; j <= STEPS; j++) {
      const t = (j / STEPS) * 5;
      p.push(x(t), factor(this.chosen, curveAt(t)) * TALL, 0, x(t), 0, 0);
      if (j < STEPS) index.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
    }
    this.curtain.geometry.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
    this.curtain.geometry.setIndex(index);
    this.curtain.geometry.computeBoundingSphere();
    this.curtain.position.z = this.ribbons.get(this.chosen)!.position.z;
  }
}

const FAINT = new Color('#4fd8c4');
const WHITE = new Color('#ffffff');

function label(text: string) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 80;
  const g = c.getContext('2d')!;
  g.font = '600 44px "Instrument Sans Variable", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffffff';
  g.fillText(text, 160, 40);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  const s = new Sprite(new SpriteMaterial({ map, transparent: true, depthTest: false }));
  s.scale.set(1.5, 0.375, 1);
  return s;
}
