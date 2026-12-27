/** The screen in the first section: one frame that becomes a watch, a phone, a foldable… with an app drawn at the
 *  sizes AppDimens gives on each of them. */
import {
  AmbientLight, BoxGeometry, CanvasTexture, Color, DirectionalLight, Group, LinearFilter, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SRGBColorSpace, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { factor, say, screenAt } from './engine';
import { Pace } from './pace';
import { PanelGeometry, RingGeometry } from './ring';

export interface StageText { hello: string; go: string }

const INK = '#1b1642';
const MINT = '#8af3d6';
const CORAL = '#ff6b4a';
/** Height in the scene of each screen of SCREENS. Real proportions, drawn at a size that fits. */
const HEIGHT = [1.75, 3.5, 3.1, 3.5, 2.55, 2.95];
const PX = 900;

const mix = (list: number[], t: number) => {
  const i = Math.min(list.length - 2, Math.max(0, Math.floor(t)));
  return list[i]! + (list[i + 1]! - list[i]!) * (t - i);
};
/** 1 at a stop of the ruler, 0 half a step away from it. */
const near = (t: number, stop: number) => { const x = Math.max(0, 1 - Math.abs(t - stop) * 2.2); return x * x * (3 - 2 * x); };

function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, Math.max(0, w), Math.max(0, h), Math.min(r, w / 2, h / 2));
  c.fill();
}

/** A small app. Every size in it is the drawn one times `k`, as a library would do. */
export function drawApp(c: CanvasRenderingContext2D, w: number, h: number, k: number, s: StageText, corner = 0) {
  const u = (n: number) => n * k;
  c.fillStyle = '#f4f3ff';
  c.fillRect(0, 0, w, h);
  const pad = u(16);
  const gap = u(12);
  const inner = w - pad * 2;
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  let y = pad + corner; // clear of the round corners
  c.fillStyle = INK;
  c.font = `700 ${u(22)}px "Instrument Sans Variable", sans-serif`;
  c.fillText(s.hello, pad, y + u(16), inner - u(44));
  box(c, w - pad - u(32), y, u(32), u(32), u(16), CORAL);
  y += u(32) + gap;

  const button = u(48);
  const bottom = h - pad - corner * 0.5 - button;
  // A wide window puts the picture beside the list
  const wide = w / h > 1.2;
  const pictureW = wide ? inner * 0.42 : inner;
  const pictureH = wide ? bottom - gap - y : Math.min(u(120), (bottom - y) * 0.42);
  if (pictureH > u(24)) {
    const sky = c.createLinearGradient(0, y, 0, y + pictureH);
    sky.addColorStop(0, '#4a3fe0');
    sky.addColorStop(1, '#12a89c');
    c.save();
    c.beginPath();
    c.roundRect(pad, y, pictureW, pictureH, u(16));
    c.clip();
    c.fillStyle = sky;
    c.fillRect(pad, y, pictureW, pictureH);
    c.fillStyle = '#ffd9a8';
    c.beginPath();
    c.arc(pad + pictureW * 0.72, y + pictureH * 0.42, Math.min(pictureW, pictureH) * 0.17, 0, 7);
    c.fill();
    for (const [base, fill, shift] of [[0.62, '#0d7f83', 0], [0.78, '#0a5a6b', 2.1]] as const) {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(pad, y + pictureH);
      for (let i = 0; i <= 24; i++) c.lineTo(pad + (pictureW * i) / 24, y + pictureH * (base + 0.09 * Math.sin(i / 3.4 + shift)));
      c.lineTo(pad + pictureW, y + pictureH);
      c.fill();
    }
    c.restore();
  }
  const left = wide ? pad + pictureW + gap : pad;
  const listW = wide ? inner - pictureW - gap : inner;
  if (!wide) y += pictureH + gap;

  const columns = Math.max(1, Math.floor((listW + gap) / (u(150) + gap)));
  const cardW = (listW - gap * (columns - 1)) / columns;
  const cardH = u(64);
  for (let i = 0; y + Math.floor(i / columns) * (cardH + gap) + cardH <= bottom - gap && i < 400; i++) {
    const cx = left + (i % columns) * (cardW + gap);
    const cy = y + Math.floor(i / columns) * (cardH + gap);
    box(c, cx, cy, cardW, cardH, u(14), '#ffffff');
    box(c, cx + u(12), cy + u(12), u(40), u(40), u(12), ['#d9d5ff', '#c9f3ea', '#ffe0d7'][i % 3]!);
    box(c, cx + u(64), cy + u(18), Math.min(u(84), cardW - u(78)), u(10), u(5), INK);
    box(c, cx + u(64), cy + u(37), Math.min(u(56), cardW - u(78)), u(8), u(4), '#b7b3d8');
  }
  box(c, pad, bottom, inner, button, u(24), '#3b2fc9');
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.font = `600 ${u(17)}px "Instrument Sans Variable", sans-serif`;
  c.fillText(s.go, w / 2, bottom + button / 2 + u(1));
}

export class Stage {
  t = 1;
  fixed = false;
  private shown = 1;
  private mode = 0; // 0 = follows the screen, 1 = fixed
  private pointer = { x: 0, y: 0 };
  private tilt = { x: 0, y: 0 };
  private running = false;
  private seen = '';
  private frame = 0;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly pace = new Pace();
  private readonly camera = new PerspectiveCamera(28, 1, 0.1, 60);
  private readonly device = new Group();
  private readonly ring = new RingGeometry();
  private readonly cross = new RingGeometry();
  private readonly back = new PanelGeometry();
  private readonly panel = new PanelGeometry();
  private readonly app = document.createElement('canvas');
  private readonly appMap: CanvasTexture;
  private readonly plate = document.createElement('canvas');
  private readonly plateMap: CanvasTexture;
  private readonly plateMesh: Mesh;
  private readonly crossMesh: Mesh;
  private readonly shadow: Mesh;
  private readonly strap: Mesh[];
  private readonly deck: Mesh;
  private readonly legs: Mesh[];

  constructor(private readonly host: HTMLElement, private readonly text: StageText, private readonly still: boolean) {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    this.renderer.setClearColor(0, 0);
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    const room = new PMREMGenerator(this.renderer);
    this.scene.environment = room.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    room.dispose();

    const texture = (canvas: HTMLCanvasElement) => {
      const map = new CanvasTexture(canvas);
      map.colorSpace = SRGBColorSpace;
      map.minFilter = LinearFilter;
      map.generateMipmaps = false;
      map.anisotropy = 4;
      return map;
    };
    const white = new MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 });
    const teal = new MeshPhysicalMaterial({ color: '#12a89c', roughness: 0.35, clearcoat: 0.8 });
    const dark = new MeshPhysicalMaterial({ color: INK, roughness: 0.5, clearcoat: 0.5 });
    this.appMap = texture(this.app);
    this.plateMap = texture(this.plate);
    this.plate.width = 512;
    this.plate.height = 320;

    this.shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: texture(softShadow()), transparent: true, depthWrite: false }));
    this.shadow.position.z = -1.6;
    this.crossMesh = new Mesh(this.cross, teal);
    this.crossMesh.position.z = -0.45;
    const screen = new Mesh(this.panel, new MeshBasicMaterial({ map: this.appMap, toneMapped: false }));
    screen.position.z = 0.03;
    const backMesh = new Mesh(this.back, dark);
    this.strap = [1, -1].map(() => new Mesh(new RoundedBoxGeometry(1, 0.95, 0.12, 4, 0.06), teal));
    this.deck = new Mesh(new RoundedBoxGeometry(1, 0.08, 1, 3, 0.035), white);
    const keys = new Mesh(new PlaneGeometry(0.94, 0.86), new MeshBasicMaterial({ map: texture(keyboard()), transparent: true }));
    keys.rotation.x = -Math.PI / 2;
    keys.position.y = 0.042;
    this.deck.add(keys);
    this.legs = [1, -1].map(() => new Mesh(new BoxGeometry(0.09, 0.5, 0.09), white));
    const plateFace = new MeshBasicMaterial({ map: this.plateMap, transparent: true, toneMapped: false });
    this.plateMesh = new Mesh(new RoundedBoxGeometry(1.6, 1, 0.2, 5, 0.1), new MeshPhysicalMaterial({ color: INK, roughness: 0.4, clearcoat: 0.6, envMapIntensity: 0.25 }));
    const face = new Mesh(new PlaneGeometry(1.44, 0.9), plateFace);
    face.position.z = 0.102;
    this.plateMesh.add(face);

    this.device.add(backMesh, screen, new Mesh(this.ring, white), this.crossMesh, ...this.strap, this.deck, ...this.legs, this.plateMesh);
    const key = new DirectionalLight(new Color('#ffffff'), 2.2);
    key.position.set(-4, 6, 7);
    const rim = new DirectionalLight(new Color(MINT), 1.6);
    rim.position.set(6, -3, 2);
    this.scene.add(this.shadow, this.device, key, rim, new AmbientLight('#b9b4ff', 0.7));

    host.append(this.renderer.domElement);
    new ResizeObserver(() => { this.resize(); this.draw(0); }).observe(host);
    this.resize();
    if (matchMedia('(pointer: fine)').matches && !still) {
      addEventListener('pointermove', (e) => { this.pointer = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 }; }, { passive: true });
    }
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    this.renderer.setPixelRatio(this.pace.ratio);
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  start() { if (!this.running) { this.running = true; this.last = performance.now(); this.frame = requestAnimationFrame(this.loop); } }
  stop() { this.running = false; cancelAnimationFrame(this.frame); }

  private last = 0;
  private readonly loop = (now: number) => {
    if (!this.running) return;
    if (this.last && this.pace.slow(now - this.last)) this.resize();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.draw(dt, now / 1000);
    this.frame = requestAnimationFrame(this.loop);
  };

  /** One frame. Without movement it goes straight to the new shape. */
  draw(dt: number, time = 0) {
    const ease = this.still || dt === 0 ? 1 : 1 - Math.exp(-dt * 7);
    this.shown += (this.t - this.shown) * ease;
    this.mode += ((this.fixed ? 1 : 0) - this.mode) * ease;
    if (Math.abs(this.t - this.shown) < 0.001) this.shown = this.t;
    if (Math.abs((this.fixed ? 1 : 0) - this.mode) < 0.002) this.mode = this.fixed ? 1 : 0;
    const t = this.shown;
    const size = screenAt(t);
    const h = mix(HEIGHT, t);
    const w = (h * size.w) / size.h;
    // The camera steps back for the wide screens
    this.camera.position.z = Math.max(4.6, (w + 1.5) / this.camera.aspect) / 2 / Math.tan((this.camera.fov * Math.PI) / 360) + 0.4;
    const [watch, laptop, tv] = [near(t, 0), near(t, 4), near(t, 5)];
    const bar = mix([0.13, 0.1, 0.09, 0.12, 0.09, 0.07], t);
    const r = mix([0.4, 0.3, 0.16, 0.18, 0.1, 0.05], t);
    this.ring.set(w + bar, h + bar, r + bar / 2, bar, 0.2);
    this.back.set(w + bar, h + bar, r + bar / 2);
    this.panel.set(w, h, r);
    const turn = 0.8 + watch * 0.2;
    this.cross.set(h * turn, w * turn, r, bar * 0.8, 0.14);
    this.shadow.scale.set(w * 1.75 + 0.8, h * 1.6 + 0.8, 1);
    this.shadow.position.set(0.35, -0.55, -1.6);

    this.strap.forEach((m, i) => { const side = i ? -1 : 1; m.visible = watch > 0.01; m.scale.set(w * 0.72, Math.max(0.01, watch), 1); m.position.set(0, side * (h / 2 + 0.47 * watch), -0.06); });
    this.deck.visible = laptop > 0.01;
    this.deck.scale.set(w + bar * 2, 1, Math.max(0.01, laptop) * 1.7);
    this.deck.position.set(0, -h / 2 - bar - 0.03, 0.85 * laptop);
    this.legs.forEach((m, i) => { const side = i ? -1 : 1; m.visible = tv > 0.01; m.scale.y = Math.max(0.01, tv); m.position.set(side * w * 0.33, -h / 2 - bar - 0.22 * tv, 0); m.rotation.z = side * 0.28; });
    this.crossMesh.visible = laptop + tv < 0.98;
    this.crossMesh.scale.setScalar(Math.max(0.01, 1 - laptop - tv * 0.98));

    const wave = this.still ? 0 : time;
    this.tilt.x += (this.pointer.x - this.tilt.x) * Math.min(1, dt * 4);
    this.tilt.y += (this.pointer.y - this.tilt.y) * Math.min(1, dt * 4);
    this.device.rotation.set(0.1 + this.tilt.y * 0.35 + Math.sin(wave * 0.7) * 0.025 + laptop * 0.08, -0.36 + this.tilt.x * 0.6 + Math.sin(wave * 0.5) * 0.05, 0.03);
    this.device.position.y = Math.sin(wave * 0.9) * 0.05 + laptop * 0.25 + tv * 0.15;
    const small = this.camera.aspect < 0.9 ? 0.82 : 1;
    this.plateMesh.scale.setScalar(small);
    this.plateMesh.position.set(Math.min(w / 2, 2.1) + 0.05, -h / 2 + 0.52, 0.75 + Math.sin(wave * 1.1) * 0.05);

    const follows = factor('auto', size);
    const k = follows + (1 - follows) * this.mode;
    const seen = `${t.toFixed(3)} ${k.toFixed(3)}`;
    if (seen !== this.seen) {
      this.seen = seen;
      this.paint(size.w, size.h, k, ((r * size.h) / h) * 0.28);
    }
    this.renderer.render(this.scene, this.camera);
  }

  private paint(w: number, h: number, k: number, corner: number) {
    const scale = PX / Math.max(w, h);
    const [cw, ch] = [Math.round(w * scale), Math.round(h * scale)];
    if (this.app.width !== cw || this.app.height !== ch) {
      this.app.width = cw;
      this.app.height = ch;
      this.appMap.dispose(); // a texture cannot change size
    }
    const c = this.app.getContext('2d')!;
    c.setTransform(cw / w, 0, 0, ch / h, 0, 0);
    drawApp(c, w, h, k, this.text, corner);
    this.appMap.needsUpdate = true;

    const p = this.plate.getContext('2d')!;
    p.clearRect(0, 0, 512, 320);
    p.textAlign = 'center';
    p.fillStyle = this.fixed ? CORAL : MINT;
    p.font = '500 46px "Martian Mono Variable", monospace';
    p.fillText(this.fixed ? '16.dp' : '16.asdp', 256, 74);
    p.fillStyle = '#ffffff';
    p.font = '800 176px "Anybody Variable", sans-serif';
    p.fillText(say(16 * k, document.documentElement.lang), 256, 252, 480);
    this.plateMap.needsUpdate = true;
  }

  refresh() { this.seen = ''; }
}

function keyboard() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 560;
  const x = c.getContext('2d')!;
  for (let row = 0; row < 5; row++) {
    const keys = row === 4 ? [1.4, 1.4, 5.4, 1.4, 1.4] : Array.from({ length: 13 - row }, () => 1);
    const unit = (1024 - 10 * (keys.length + 1)) / keys.reduce((a, b) => a + b, 0);
    let at = 10;
    for (const k of keys) { box(x, at, 14 + row * 66, unit * k, 56, 12, INK); at += unit * k + 10; }
  }
  box(x, 330, 372, 364, 176, 18, '#dcd9f2');
  return c;
}

function softShadow() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(12,6,60,.62)');
  g.addColorStop(0.55, 'rgba(12,6,60,.32)');
  g.addColorStop(1, 'rgba(12,6,60,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return c;
}
