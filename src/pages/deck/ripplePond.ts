/** A small height field that behaves like the surface of a pond: push a spot down and rings travel out and fade. */
export interface RipplePond { width: number; height: number; now: Float32Array; before: Float32Array }

/** How fast rings travel (0.5 is the stability limit) and how much of a ring survives each step. */
const SPEED = 0.24;
const KEEP = 0.984;
/** Slope that reaches the end of the 8-bit range. */
const FULL_SLOPE = 0.55;

export const createRipplePond = (width: number, height: number): RipplePond =>
  ({ width, height, now: new Float32Array(width * height), before: new Float32Array(width * height) });

/** Push the surface down around a point; depth falls off smoothly to nothing at `radius` * 2. */
export function splash({ width, height, now }: RipplePond, x: number, y: number, radius: number, depth: number) {
  const reach = Math.ceil(radius * 2);
  for (let row = Math.max(1, Math.floor(y) - reach); row <= Math.min(height - 2, Math.floor(y) + reach); row++) {
    for (let col = Math.max(1, Math.floor(x) - reach); col <= Math.min(width - 2, Math.floor(x) + reach); col++) {
      const spread = ((col - x) ** 2 + (row - y) ** 2) / (radius * radius);
      const cell = row * width + col;
      now[cell] = Math.max(-2, now[cell] - depth * Math.exp(-spread * 1.5));
    }
  }
}

/** Advance one step of the wave equation. The outer cells stay flat. */
export function stepPond(pond: RipplePond) {
  const { width, height, now, before } = pond;
  for (let row = 1; row < height - 1; row++) {
    for (let col = 1, cell = row * width + 1; col < width - 1; col++, cell++) {
      const pull = now[cell - 1] + now[cell + 1] + now[cell - width] + now[cell + width] - 4 * now[cell];
      before[cell] = (2 * now[cell] - before[cell] + SPEED * pull) * KEEP;
    }
  }
  pond.now = before;
  pond.before = now;
}

/** Write the surface slopes as RGBA bytes: red is the x slope, green the y slope, 128 is flat. */
export function encodeSlopes({ width, height, now }: RipplePond, out: Uint8Array) {
  const byte = (slope: number) => 128 + Math.round(Math.max(-1, Math.min(1, slope / FULL_SLOPE)) * 127);
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const cell = row * width + col;
      const inside = row > 0 && col > 0 && row < height - 1 && col < width - 1;
      out[cell * 4] = inside ? byte(now[cell + 1] - now[cell - 1]) : 128;
      out[cell * 4 + 1] = inside ? byte(now[cell + width] - now[cell - width]) : 128;
      out[cell * 4 + 2] = 0;
      out[cell * 4 + 3] = 255;
    }
  }
}
