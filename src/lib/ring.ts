import { BufferAttribute, BufferGeometry } from 'three';

const CORNER = 14;
const AROUND = 4 * (CORNER + 1);
const PROFILE = 20;

/** Points of a rounded rectangle, with the direction that points out of it. */
function outline(w: number, h: number, r: number, each: (i: number, x: number, y: number, nx: number, ny: number) => void) {
  const cx = w / 2 - r;
  const cy = h / 2 - r;
  for (let q = 0; q < 4; q++) for (let s = 0; s <= CORNER; s++) {
    const a = (q + s / CORNER) * (Math.PI / 2);
    const nx = Math.cos(a);
    const ny = Math.sin(a);
    each(q * (CORNER + 1) + s, (q === 0 || q === 3 ? cx : -cx) + r * nx, (q < 2 ? cy : -cy) + r * ny, nx, ny);
  }
}

/** The frame of a screen: a soft bar that runs around it. Its shape can change on every frame without new memory. */
export class RingGeometry extends BufferGeometry {
  constructor() {
    super();
    const n = AROUND * PROFILE;
    this.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
    this.setAttribute('normal', new BufferAttribute(new Float32Array(n * 3), 3));
    const index: number[] = [];
    for (let i = 0; i < AROUND; i++) for (let j = 0; j < PROFILE; j++) {
      const a = i * PROFILE + j;
      const b = ((i + 1) % AROUND) * PROFILE + j;
      const c = ((i + 1) % AROUND) * PROFILE + ((j + 1) % PROFILE);
      const d = i * PROFILE + ((j + 1) % PROFILE);
      index.push(a, b, d, b, c, d);
    }
    this.setIndex(index);
  }

  set(w: number, h: number, r: number, bar: number, depth: number) {
    const p = this.attributes.position!.array as Float32Array;
    const n = this.attributes.normal!.array as Float32Array;
    const soft = Math.min(bar, depth) * 0.42;
    outline(w, h, r, (i, x, y, nx, ny) => {
      for (let j = 0; j < PROFILE; j++) {
        const a = ((j + 0.5) / PROFILE) * Math.PI * 2;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const u = Math.sign(c) * (bar / 2 - soft) + c * soft;
        const v = Math.sign(s) * (depth / 2 - soft) + s * soft;
        const k = (i * PROFILE + j) * 3;
        p[k] = x + nx * u;
        p[k + 1] = y + ny * u;
        p[k + 2] = v;
        n[k] = nx * c;
        n[k + 1] = ny * c;
        n[k + 2] = s;
      }
    });
    this.attributes.position!.needsUpdate = true;
    this.attributes.normal!.needsUpdate = true;
  }
}

/** A flat rounded rectangle, with the picture stretched over it. */
export class PanelGeometry extends BufferGeometry {
  constructor() {
    super();
    const n = AROUND + 1;
    this.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
    this.setAttribute('uv', new BufferAttribute(new Float32Array(n * 2), 2));
    const normal = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) normal[i * 3 + 2] = 1;
    this.setAttribute('normal', new BufferAttribute(normal, 3));
    const index: number[] = [];
    for (let i = 0; i < AROUND; i++) index.push(AROUND, i, (i + 1) % AROUND);
    this.setIndex(index);
    (this.attributes.uv!.array as Float32Array).set([0.5, 0.5], AROUND * 2);
  }

  set(w: number, h: number, r: number) {
    const p = this.attributes.position!.array as Float32Array;
    const uv = this.attributes.uv!.array as Float32Array;
    outline(w, h, r, (i, x, y) => {
      p[i * 3] = x;
      p[i * 3 + 1] = y;
      uv[i * 2] = x / w + 0.5;
      uv[i * 2 + 1] = y / h + 0.5;
    });
    this.attributes.position!.needsUpdate = true;
    this.attributes.uv!.needsUpdate = true;
  }
}
