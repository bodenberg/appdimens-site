/** Picks the sharpness of a 3D scene: as fine as the screen, and coarser step by step on a machine that cannot keep up. */
export class Pace {
  ratio = Math.min(2, devicePixelRatio);
  private frames = 0;
  private spent = 0;

  /** Takes the time since the last frame. True when the scene has to be drawn coarser from now on. */
  slow(ms: number) {
    this.spent += ms;
    if (++this.frames < 3 || (this.frames < 20 && this.spent < 1000)) return false;
    const mean = this.spent / this.frames;
    this.frames = this.spent = 0;
    if (mean < 40 || this.ratio <= 0.5) return false;
    this.ratio = Math.max(0.5, this.ratio * (mean > 120 ? 0.5 : 0.7));
    return true;
  }
}
