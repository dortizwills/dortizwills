import { useEffect, useRef } from 'react';
import { createRipplePond, encodeSlopes, splash, stepPond } from './ripplePond';
import { glide, smoothBetween } from './deckMotion';
import { toRgb, type DeckPalette } from './deckPalettes';

type SaveDataNavigator = Navigator & { connection?: { saveData?: boolean } };

/** Motion is off for visitors who ask for less of it, and on devices in a power or data saving mode. */
export function prefersStillBackdrop() {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || (navigator.hardwareConcurrency ?? 8) <= 2
    || (navigator as SaveDataNavigator).connection?.saveData === true;
}

const VERTEX = 'attribute vec2 p; varying vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';

/**
 * Four slow colour fields fold into each other over black. Water slopes bend where the colours are sampled, so a ripple
 * moves the colour itself, and light the crest a little so it still reads where the background is black. A fixed grain
 * breaks the gradients up. The last lines cap luminance, so light text over any part of the background keeps its contrast.
 */
const FRAGMENT = `
precision highp float;
varying vec2 uv;
uniform vec2 size; uniform float time; uniform sampler2D water; uniform vec3 tint[4];
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 grad(vec2 i){ float a = hash(i) * 6.2832; return vec2(cos(a), sin(a)); }
// Simplex noise, 0 to 1: it has no grid to line up with, so the pools stay round.
float noise(vec2 p){
  vec2 i = floor(p + (p.x + p.y) * .36602540); vec2 a = p - i + (i.x + i.y) * .21132487;
  vec2 o = a.x > a.y ? vec2(1., 0.) : vec2(0., 1.); vec2 b = a - o + .21132487; vec2 c = a - .57735027;
  vec3 h = max(.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.); h *= h; h *= h;
  return .5 + 35. * dot(h, vec3(dot(a, grad(i)), dot(b, grad(i + o)), dot(c, grad(i + 1.))));
}
float fbm(vec2 p){ return .72*noise(p) + .28*noise(p*2.03+17.); }
void main(){
  vec2 slope = (texture2D(water, uv).rg * 255. - 128.) / 127.;
  vec2 p = uv * vec2(size.x / size.y, 1.) * .62 + slope * .11;
  float t = time * .045;
  vec2 fold = vec2(fbm(p + vec2(t, -t*.6)), fbm(p + vec2(5.2 - t*.7, 1.3 + t)));
  vec2 q = p + .9 * (fold - .5);
  vec4 w = vec4(fbm(q*.9 + vec2(-t, 3.)), fbm(q*.9 + vec2(11. + t*.8, t)), fbm(q*.9 + vec2(t*.6, 23. - t)), fbm(q*.9 + vec2(37. - t*.5, 7. + t*.4)));
  vec4 near = pow(w, vec4(12.)); near /= dot(near, vec4(1.));
  vec3 hue = tint[0]*near.x + tint[1]*near.y + tint[2]*near.z + tint[3]*near.w;
  // Pastels turn muddy when dimmed; deepening them first keeps each colour clean on black.
  hue = pow(hue, vec3(2.4)); hue /= max(max(hue.r, hue.g), hue.b);
  float pool = smoothstep(.48, .92, fbm(q*.8 + vec2(t*.5, -t*.9)));
  float grain = hash(gl_FragCoord.xy);
  vec3 col = hue * pool * .66 * mix(.62, 1.25, grain);
  float crest = dot(slope, normalize(vec2(-.6, .8)));
  col += hue * (max(crest, 0.) * .8 - max(-crest, 0.) * .3) * mix(.75, 1.15, grain);
  col = max(col, 0.);
  float light = dot(pow(col, vec3(2.2)), vec3(.2126, .7152, .0722));
  col *= pow(min(1., .06 / max(light, .0001)), 1. / 2.2);
  gl_FragColor = vec4(col, 1.);
}`;

function buildProgram(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/**
 * The deck's background: palette colours drifting over black, with a pond simulation the pointer drags ripples through.
 * Turning `moving` off or on glides to a stop or back up to speed; when still it draws nothing more. Without WebGL, deck.css shows a faint static gradient instead.
 */
export function DeckBackdrop({ palette, moving }: { palette: DeckPalette; moving: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ palette, moving });
  const wake = useRef<() => void>(() => {});

  useEffect(() => { live.current = { palette, moving }; wake.current(); }, [palette, moving]);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    const program = gl && buildProgram(gl);
    if (!canvas || !gl || !program) return;
    canvas.dataset.ready = 'true';
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const [sizeAt, timeAt, tintAt] = [uniform('size'), uniform('time'), uniform('tint')];

    let pond = createRipplePond(1, 1);
    let pixels = new Uint8Array(4);
    const resize = () => {
      const { innerWidth: width, innerHeight: height } = window;
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      // One pond cell is about 6 screen pixels: fine enough for a smooth ring, small enough to simulate every frame.
      pond = createRipplePond(Math.ceil(width / 6), Math.ceil(height / 6));
      pixels = new Uint8Array(pond.width * pond.height * 4);
      wake.current();
    };

    let frame = 0;
    let clock = 40;
    let owed = 0;
    let last = 0;
    /** 1 at full speed, 0 stopped, and in between while the pause button takes effect. */
    let level = live.current.moving ? 1 : 0;
    const draw = (now: number) => {
      frame = 0;
      const { palette: colours, moving: running } = live.current;
      const elapsed = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      level = glide(level, running, elapsed);
      if (level > 0) {
        const speed = smoothBetween(0, 1, level);
        clock += elapsed * speed;
        // The pond steps at a fixed rate, so ripples travel at the same speed on 60 and 120 Hz screens.
        for (owed += elapsed * 60 * speed; owed >= 1; owed -= 1) stepPond(pond);
      }
      encodeSlopes(pond, pixels);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, pond.width, pond.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const { product, personal, visual, page } = colours.swatches;
      gl.uniform3fv(tintAt, [product, personal, visual, page].flatMap(({ fill }) => toRgb(fill)));
      gl.uniform2f(sizeAt, canvas.width, canvas.height);
      gl.uniform1f(timeAt, clock);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if ((running || level > 0) && !document.hidden) frame = requestAnimationFrame(draw);
    };
    wake.current = () => { if (!frame) { last = 0; frame = requestAnimationFrame(draw); } };

    // The stick in the water: every stretch the pointer covers pushes the surface down along its path.
    let previous: { x: number; y: number } | null = null;
    const toPond = (event: PointerEvent) => ({ x: event.clientX / window.innerWidth * pond.width, y: (1 - event.clientY / window.innerHeight) * pond.height });
    const onMove = (event: PointerEvent) => {
      if (!live.current.moving) return;
      const point = toPond(event);
      if (previous) {
        const distance = Math.hypot(point.x - previous.x, point.y - previous.y);
        const dabs = Math.min(Math.ceil(distance / 2), 40);
        const push = Math.min(0.12 + distance * 0.02, 0.4);
        for (let i = 1; i <= dabs; i++) splash(pond, previous.x + (point.x - previous.x) * i / dabs, previous.y + (point.y - previous.y) * i / dabs, 2.6, push);
      }
      previous = point;
    };
    const onDown = (event: PointerEvent) => {
      if (!live.current.moving) return;
      previous = toPond(event);
      splash(pond, previous.x, previous.y, 4, 1.6);
    };
    const onLeave = () => { previous = null; };
    const onVisible = () => { if (!document.hidden) wake.current(); };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onLeave, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelAnimationFrame(frame);
      wake.current = () => {};
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onLeave);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return <div className="deck-backdrop" aria-hidden="true"><canvas ref={ref} /></div>;
}
