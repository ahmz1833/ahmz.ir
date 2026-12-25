// One set of blocks, nine arrangements. Scrolling only decides which two are mixed.
import { sector } from './boot.js'
import { face } from './face.js'

const TAU = Math.PI * 2
const LAYERS = 9
const MEMORY = 8
export const NODES = [[0, 0, 0], [-3.4, 1.7, -1], [-0.6, 3, 1.4], [3.2, 1.9, -0.6], [3.6, -1.6, 1.2], [0.4, -3, -1.2], [-3.2, -1.7, 1.2]]
const LINKS = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1]]

// Heat fades to dawn on the way up. yaw, pitch, distance, height of the target.
const LOOK = [
  { cam: [-0.2, 0.05, 20, -0.6], side: 0, top: [0.035, 0.016, 0.014], low: [0.15, 0.05, 0.022], base: [0.9, 0.76, 0.64], glow: [1, 0.5, 0.17] },
  { cam: [0.16, 0.02, 20, 0], side: 1, top: [0.04, 0.02, 0.018], low: [0.13, 0.055, 0.035], base: [0.5, 0.36, 0.28], glow: [1, 0.6, 0.27] },
  { cam: [0.62, 0.72, 21, 0], side: 1, top: [0.05, 0.022, 0.02], low: [0.17, 0.055, 0.045], base: [0.36, 0.2, 0.17], glow: [1, 0.66, 0.32] },
  { cam: [0.2, 0.5, 26, 0], side: -1, top: [0.045, 0.026, 0.045], low: [0.14, 0.06, 0.12], base: [0.37, 0.25, 0.38], glow: [1, 0.56, 0.5] },
  { cam: [-0.62, 0.36, 21.5, 0], side: 1, top: [0.03, 0.035, 0.07], low: [0.07, 0.1, 0.2], base: [0.25, 0.32, 0.52], glow: [0.62, 0.74, 1] },
  { cam: [0.3, 0.2, 23.5, 0], side: -1, top: [0.02, 0.045, 0.06], low: [0.04, 0.14, 0.18], base: [0.2, 0.4, 0.46], glow: [0.5, 0.92, 0.86] },
  { cam: [-0.42, 0.12, 21, 0], side: 1, top: [0.03, 0.06, 0.09], low: [0.09, 0.19, 0.25], base: [0.42, 0.52, 0.57], glow: [1, 0.93, 0.76] },
  { cam: [0, 0.2, 19, 2.4], side: 0, top: [0.05, 0.08, 0.15], low: [0.5, 0.29, 0.27], base: [0.4, 0.42, 0.55], glow: [1, 0.8, 0.55] },
]

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Each builder returns [x, y, z, size, glow, kind, a, b] for block i.
// kind: 0 still, 1 packet (a = from*8+to, b = network + phase), 2 wave, 3 ring (a = speed), 4 blinking (a = phase), 5 node (a = id), 6 byte (a = address), 7 hex digit (a = digit, b = brightness)
function memory(n) {
  const per = n / 512, cols = 8, rows = per / cols
  return (i) => {
    const byte = Math.floor(i / per), k = i % per, bit = k % cols, row = Math.floor(k / cols)
    const on = (sector[byte] >> (7 - bit)) & 1
    const x = ((byte % 32) - 15.5) * 0.62 + (bit - 3.5) * 0.062
    const y = (7.5 - Math.floor(byte / 32)) * 0.62 + ((rows - 1) / 2 - row) * (0.24 / rows)
    return [x, y, 0, on ? 0.026 : 0.012, on ? 0.35 : 0, 6, byte, 0]
  }
}

function title(n, R) {
  const c = document.createElement('canvas')
  c.width = 1200; c.height = 340
  const g = c.getContext('2d', { willReadFrequently: true })
  g.font = '900 330px Recursive, monospace'
  // A monospaced space is too wide at this size, so the two halves are set apart by hand.
  const half = g.measureText('AH').width, fit = Math.min(1.25, 1180 / (half * 2 + 90))
  g.setTransform(fit, 0, 0, 1, 0, 0)
  g.fillText('AH', 5, 290)
  g.fillText('MZ', half + 95, 290)
  const px = g.getImageData(0, 0, 1200, 340).data
  const split = (half + 50) * fit
  let area = 0
  for (let i = 3; i < px.length; i += 4) area += px[i] > 128
  const depth = 4
  const step = Math.sqrt((area * depth) / (n * 0.97))
  const pts = []
  for (let y = step / 2; y < 340; y += step)
    for (let x = step / 2; x < 1200; x += step)
      if (px[((y | 0) * 1200 + (x | 0)) * 4 + 3] > 128)
        for (let d = 0; d < depth; d++) pts.push([x, y, d])
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]] }
  const u = 13 / 1200
  return (i) => {
    const p = pts[i]
    if (!p) return [(R() - 0.5) * 26, (R() - 0.5) * 14, -4 - R() * 8, 0.02, 0.5, 4, R() * TAU, 0]
    const [x, y, d] = p
    return [(x - 600) * u, (170 - y) * u + 1.1, (d - 1.5) * step * u, step * u * 0.41, x > split ? 0.62 : 0.03, 0, 0, 0]
  }
}

function portrait(n, R) {
  const H = face.length, W = face[0].length, u = 10.2 / H, ratio = 0.6
  const cells = []
  face.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '.') return
    const fx = x / W, fy = y / H
    // No depth map exists, so the head is a dome and the shoulders a lower one.
    const head = Math.max(0, 1 - ((fx - 0.54) / 0.34) ** 2 - ((fy - 0.34) / 0.4) ** 2)
    const body = Math.max(0, 1 - ((fx - 0.42) / 0.75) ** 2 - ((fy - 1.15) / 0.5) ** 2)
    const z = Math.max(Math.sqrt(head) * 2.4, Math.sqrt(body) * 1.4)
    cells.push([(x - W / 2) * u * ratio, (H / 2 - y) * u, z, +c / 6])
  }))
  const wide = Math.ceil(Math.sqrt((n - cells.length * 1.6) * 3))
  return (i) => {
    const digit = Math.floor(R() * 16)
    if (i < cells.length) {
      const [x, y, z, v] = cells[i]
      return [x, y, z, u * (0.4 + v * 0.16), 0, 7, digit, 0.27 + v * 0.72]
    }
    if (i < cells.length * 1.6) {
      // A sparse echo behind the face; it slides out of register when the head turns.
      const [x, y, z, v] = cells[Math.floor(R() * cells.length)]
      return [x * 1.07, y * 1.05, z - 1.5 - R(), u * 0.42, 0, 7, digit, 0.08 + v * 0.22]
    }
    const k = i - Math.floor(cells.length * 1.6)
    return [((k % wide) - wide / 2) * u * 1.15, (Math.floor(k / wide) - n / wide / 3) * u * 1.6, -4 - R() * 1.5, u * 0.36, 0, 7, digit, 0.03 + R() * R() * 0.13]
  }
}

function die(n, R) {
  const rects = []
  const cut = (x, y, w, h, k) => {
    if (k === 0 || (k < 3 && R() < 0.2)) return rects.push([x, y, w, h, 0.12 + R() * R() * 1.5, R() < 0.3 ? 0.45 : 0.04, R() * TAU])
    const t = 0.3 + R() * 0.4
    if (w > h) { cut(x, y, w * t, h, k - 1); cut(x + w * t, y, w * (1 - t), h, k - 1) } else { cut(x, y, w, h * t, k - 1); cut(x, y + h * t, w, h * (1 - t), k - 1) }
  }
  cut(0, 0, 1, 1, 5)
  const cols = 128, rows = n / 128, W = 10
  return (i) => {
    const u = ((i % cols) + 0.5) / cols, v = (Math.floor(i / cols) + 0.5) / rows
    const r = rects.find(([x, y, w, h]) => u >= x && u < x + w && v >= y && v < y + h) || rects[0]
    const edge = Math.min(u - r[0], r[0] + r[2] - u, v - r[1], r[1] + r[3] - v)
    const wire = edge < 0.007
    return [(u - 0.5) * W, wire ? -0.5 : r[4] - 0.5, (v - 0.5) * W, (W / Math.sqrt(n)) * 0.4, wire ? 0.75 : r[5], wire || r[5] > 0.1 ? 4 : 0, wire ? u * 30 + v * 17 : r[6], 0]
  }
}

function rings(n, R) {
  const share = [0.12, 0.34, 0.63, 1]
  return (i) => {
    const t = i / n, k = share.findIndex((s) => t < s)
    const radius = [0.75, 2.1, 3.5, 4.9][k], tall = [2.6, 1.7, 1, 0.5][k]
    const slots = [40, 110, 184, 256][k], a = (Math.floor(R() * slots) / slots) * TAU
    const y = (Math.round(R() * tall * 9) / 9 - tall / 2) * 1.5, r = radius + Math.floor(R() * 3) * 0.13
    const gap = k > 0 && Math.sin(a * (k + 2)) > 0.86
    return [Math.cos(a) * r, gap ? -tall : y, Math.sin(a) * r, 0.05, k === 0 ? 0.8 : R() < 0.06 ? 0.6 : 0.04, 3, [0.32, -0.16, 0.09, -0.05][k], 0]
  }
}

function boxes(n, R) {
  const list = []
  for (let x = -1; x <= 1; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 2; z++) if (y < 2 || x + z !== 1) list.push([x * 2.9, (y - 1) * 2.05, (z - 0.5) * 3.1])
  const h = [1.3, 0.88, 1.35]
  return (i) => {
    const b = i % list.length, c = list[b]
    if (R() < 0.68) {
      const ax = Math.floor(R() * 3), p = [0, 0, 0]
      for (let k = 0; k < 3; k++) p[k] = k === ax ? (Math.round(R() * 44) / 22 - 1) * h[k] : (R() < 0.5 ? -1 : 1) * h[k]
      return [c[0] + p[0], c[1] + p[1], c[2] + p[2], 0.036, 0.06, 0, 0, 0]
    }
    const q = () => Math.floor(R() * 7) / 6 - 0.5
    return [c[0] + q() * 1.15, c[1] + q() * 0.95, c[2] + q() * 1.15, 0.055, 0.5, 4, b * 1.7, 0]
  }
}

function cluster(n, R) {
  return (i) => {
    const t = R()
    if (t < 0.34) {
      const [a, b] = LINKS[i % LINKS.length], back = R() < 0.5
      return [0, 0, 0, 0.038, 0.8, 1, back ? b * 8 + a : a * 8 + b, (R() < 0.5 ? 1 : 0) + Math.floor(R() * 5) / 5 + R() * 0.05]
    }
    const id = i % NODES.length, c = NODES[id], s = id === 0 ? 0.85 : 0.62
    if (t < 0.8) {
      const f = Math.floor(R() * 3), g = () => Math.round(R() * 14) / 7 - 1
      const p = [g(), g(), g()]; p[f] = R() < 0.5 ? -1 : 1
      return [c[0] + p[0] * s, c[1] + p[1] * s, c[2] + p[2] * s, 0.043, 0.05, 5, id, 0]
    }
    const p = [0, 1, 2].map(() => (R() < 0.5 ? -1 : 1) * s * 1.14); p[Math.floor(R() * 3)] *= Math.round(R() * 20) / 10 - 1
    return [c[0] + p[0], c[1] + p[1], c[2] + p[2], 0.034, 0.7, 5, id, 0]
  }
}

function page(n, R) {
  // Alternating direction: even paragraphs start at the left margin, odd ones at the right.
  const runs = []
  for (let line = 0; line < 19; line++) {
    const para = Math.floor(line / 4)
    if (line % 4 === 3) continue
    const width = line % 4 === 2 ? 0.35 + R() * 0.3 : 0.88 + R() * 0.12
    let x = 0
    while (x < width - 0.03) {
      const w = Math.min(width - x, 0.05 + R() * 0.15)
      runs.push([para % 2 ? 1 - x - w : x, line, w, R() < 0.13 ? 0.8 : 0.12])
      x += w + 0.022
    }
  }
  const total = runs.reduce((s, r) => s + r[2], 0)
  const W = 7.4, H = 9
  return (i) => {
    let t = R()
    if (t < 0.16) {
      const u = R() * 2 * (W + H), m = 0.55
      const p = u < W ? [u, 0] : u < W + H ? [W, u - W] : u < 2 * W + H ? [u - W - H, H] : [0, u - 2 * W - H]
      return [(p[0] / W - 0.5) * (W + m * 2), (0.5 - p[1] / H) * (H + m * 2), 0, 0.028, 0.05, 0, 0, 0]
    }
    if (t < 0.19) return [-W / 2 - 0.12, H / 2 - 0.1 - R() * 0.36, 0.1, 0.05, 1, 4, 0, 0]
    t = R() * total
    const r = runs.find((q) => (t -= q[2]) < 0) || runs[0]
    return [(r[0] + Math.round(R() * r[2] * 90) / 90 - 0.5) * W, H / 2 - (r[1] + 0.5) * (H / 19) + (Math.floor(R() * 4) - 1.5) * 0.075, R() * 0.12, 0.036, r[3], 0, 0, 0]
  }
}

function horizon(n, R) {
  const cols = 128, rows = n / 128
  return (i) => {
    if (R() < 0.05) return [(R() - 0.5) * 46, 3 + R() * 11, -14 - R() * 6, 0.025 + R() * 0.03, 1, 4, R() * TAU, 0]
    const x = ((i % cols) / cols - 0.5) * 44, z = (Math.floor(i / cols) / rows) * -30 + 9
    return [x, -2.7, z, 0.05, R() < 0.04 ? 0.8 : 0.05, 2, 0, 0]
  }
}

const VERT = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal;
uniform sampler2DArray uPos, uMeta;
uniform mat4 uView; uniform vec4 uProj; uniform vec2 uShift, uPointer, uRun;
uniform float uTime, uMix, uMotion, uFault, uPush, uFar;
uniform int uA, uB, uFaultNode; uniform vec3 uNodes[7];
out vec3 vNormal; out vec4 vTint; out vec2 vCell; out float vGlow, vBad, vFade;
struct Block { vec3 p; float s, g, bad; vec3 tint; };
Block at(int layer, ivec2 uv, float seed) {
  vec4 a = texelFetch(uPos, ivec3(uv, layer), 0), m = texelFetch(uMeta, ivec3(uv, layer), 0);
  Block o = Block(a.xyz, a.w, m.x, 0., vec3(0));
  int kind = int(m.y + .5), id = int(m.z + .5);
  if (kind == 1) {
    int from = id / 8, to = id % 8; float net = floor(m.w), f = fract(m.w + uTime * .22);
    vec3 A = uNodes[from], B = uNodes[to], d = normalize(B - A);
    o.p = mix(A + d, B - d, f) + vec3(0, net * .22 - .11, 0) + (vec3(fract(seed * 7.), fract(seed * 13.), fract(seed * 29.)) - .5) * .1;
    float lost = uFaultNode >= 0 ? float(to == uFaultNode || from == uFaultNode) : net;
    lost *= uFault; o.bad = lost;
    o.s *= mix(1., (from == uFaultNode ? 0. : 1. - smoothstep(.45, .6, f)), lost);
    o.p.y -= lost * smoothstep(.35, .6, f) * .8;
  } else if (kind == 2) {
    o.p.y += (sin(a.x * .45 + uTime * .5) + sin(a.z * .6 - uTime * .4 + a.x * .2)) * .42;
  } else if (kind == 3) {
    float r = uTime * m.z, c = cos(r), s = sin(r); o.p.xz = mat2(c, s, -s, c) * o.p.xz;
  } else if (kind == 4) {
    o.g *= .55 + .45 * sin(uTime * 1.6 + m.z);
  } else if (kind == 5 && id == uFaultNode) {
    float k = uFault; vec3 r = vec3(fract(seed * 17.), fract(seed * 31.), fract(seed * 43.)) - .5;
    o.p += r * 2.6 * k + vec3(0, -k * k * (1. + 2.4 * fract(seed * 5.)), 0); o.s *= 1. - .35 * k; o.bad = k;
  } else if (kind == 6) {
    float hit = step(uRun.x, m.z) * step(m.z, uRun.y - .5); o.g = min(1., o.g + hit); o.s += hit * .012;
  } else if (kind == 7) {
    float beat = floor(uTime * 5. + seed * 9.), flip = step(.93, fract(sin(beat * 7.1 + seed * 311.) * 4375.5));
    float band = floor(a.y * 1.6), slip = step(.955, fract(sin(band * 12.7 + floor(uTime * 3.) * 3.3) * 9631.7)) * uMotion;
    o.p.x += slip * (fract(band * .37) - .5) * 1.6;
    o.tint = vec3(mod(m.z + flip * uMotion * beat, 16.), min(1., m.w * (1. + slip * .5)), 1);
  }
  return o;
}
void main() {
  ivec2 uv = ivec2(gl_InstanceID % 128, gl_InstanceID / 128);
  float seed = fract(sin(float(gl_InstanceID) * 12.9898) * 43758.5453);
  Block a = at(uA, uv, seed), b = at(uB, uv, seed);
  float k = smoothstep(seed * .45, seed * .45 + .55, uMix), arc = sin(k * 3.14159) * uMotion;
  vec3 p = mix(a.p, b.p, k);
  float w = seed * 6.283 + k * 4.;
  p += vec3(cos(w) * 1.7, .6 + seed * 2.2, sin(w) * 1.7) * arc;
  float s = mix(a.s, b.s, k), t = arc * (seed - .5) * 9.;
  mat3 R = mat3(cos(t), sin(t), 0, -sin(t), cos(t), 0, 0, 0, 1) * mat3(cos(t), 0, -sin(t), 0, 1, 0, sin(t), 0, cos(t));
  float flatness = mix(a.tint.z, b.tint.z, k);
  vec4 v = uView * vec4(p + R * (aPos * mix(vec3(1), vec3(.72, 1, .03), flatness)) * s, 1);
  vec4 c = vec4(v.x * uProj.x, v.y * uProj.y, v.z * uProj.z + uProj.w, -v.z);
  c.xy += uShift * c.w;
  vec2 d = c.xy / c.w - uPointer; d.x *= uProj.y / uProj.x;
  c.xy += normalize(d + 1e-5) * vec2(uProj.x / uProj.y, 1) * smoothstep(.26, 0., length(d)) * .05 * uPush * (.4 + seed) * c.w;
  gl_Position = c;
  vNormal = R * aNormal; vGlow = mix(a.g, b.g, k) + arc * .12; vBad = mix(a.bad, b.bad, k);
  vec3 q = a.tint.z > 0. ? a.tint : b.tint;
  vTint = vec4(floor(q.x + .5), q.y, aNormal.z, mix(a.tint.z, b.tint.z, k)); vCell = aPos.xy * .5 + .5;
  vFade = 1. - smoothstep(uFar, uFar + 16., -v.z);
}`

const FRAG = `#version 300 es
precision highp float;
in vec3 vNormal; in vec4 vTint; in vec2 vCell; in float vGlow, vBad, vFade; out vec4 o;
uniform vec3 uBase, uGlow, uSky; uniform sampler2D uDigits;
void main() {
  vec3 n = normalize(vNormal);
  float key = max(dot(n, normalize(vec3(.45, .75, .6))), 0.), up = n.y * .5 + .5;
  vec3 hot = mix(uGlow, vec3(1., .16, .12), vBad);
  vec3 c = mix(uBase, hot, clamp(vGlow, 0., 1.) * .8) * (.16 + key * 1.05) + uSky * up * .9 + hot * vGlow * .75;
  // Blocks thin into tiles, and each tile keeps only the ink of its digit.
  float ink = vTint.z > .5 ? texture(uDigits, vec2((vTint.x + vCell.x) / 16., 1. - vCell.y)).r : 0., a = mix(1., ink, vTint.w) * vFade;
  if (a < .04) discard;
  float v = vTint.y;
  vec3 ember = mix(uGlow * vec3(.5, .22, .12), uGlow, smoothstep(.1, .6, v));
  c = mix(c, mix(ember, vec3(1., .95, .87), smoothstep(.55, 1., v)) * (.18 + v * .95), vTint.w);
  o = vec4(c * a, a);
}`

const QUAD = `#version 300 es
out vec2 uv; void main() { uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(uv * 2. - 1., 0, 1); }`

const BLUR = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uTex; uniform vec2 uStep; uniform float uCut;
void main() {
  vec3 s = vec3(0); float w[5] = float[](.227, .1945, .1216, .054, .0162);
  for (int i = -4; i <= 4; i++) { vec3 c = texture(uTex, uv + uStep * float(i)).rgb; s += max(c - uCut, 0.) * w[abs(i)]; }
  o = vec4(s, 1);
}`

const FINAL = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D uScene, uBloomA, uBloomB; uniform vec3 uTop, uLow; uniform float uTime, uSun;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec4 s = texture(uScene, uv);
  float h = abs(uv.y - mix(-.1, .43, uSun));
  vec3 bg = mix(uLow, uTop, smoothstep(0., mix(1.05, .5, uSun), h));
  vec3 c = bg * (1. - s.a) + s.rgb + texture(uBloomA, uv).rgb * .55 + texture(uBloomB, uv).rgb * .75;
  c = c / (1. + max(max(c.r, max(c.g, c.b)) - .75, 0.));
  c *= 1. - .35 * dot(uv - .5, uv - .5) * 2.;
  o = vec4(c + (hash(gl_FragCoord.xy + fract(uTime) * 91.) - .5) * .022, 1);
}`

export async function createScene(canvas, { still = false, small = false } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
  if (!gl) return null
  const hdr = !!gl.getExtension('EXT_color_buffer_float') && !!gl.getExtension('OES_texture_float_linear')
  const TW = 128, TH = small ? 64 : 128, N = TW * TH

  await Promise.race([document.fonts.load('900 330px Recursive', 'AH MZ'), new Promise((r) => setTimeout(r, 2500))])

  const program = (vs, fs) => {
    const p = gl.createProgram()
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type)
      gl.shaderSource(s, src); gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
      gl.attachShader(p, s)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    const u = {}
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(p, i).name.replace('[0]', '')
      u[name] = gl.getUniformLocation(p, name)
    }
    return { p, u }
  }
  const main = program(VERT, FRAG), blur = program(QUAD, BLUR), final = program(QUAD, FINAL)

  const pos = new Float32Array(N * 4 * LAYERS), meta = new Float32Array(N * 4 * LAYERS)
  ;[title, portrait, die, rings, boxes, cluster, page, horizon, memory].forEach((make, layer) => {
    const f = make(N, rng(1833 + layer))
    for (let i = 0; i < N; i++) {
      const v = f(i), o = (layer * N + i) * 4
      pos.set(v.slice(0, 4), o); meta.set(v.slice(4), o)
    }
  })
  const array = (unit, data) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture())
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA32F, TW, TH, LAYERS, 0, gl.RGBA, gl.FLOAT, data)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.NEAREST)
  }
  array(0, pos); array(1, meta)

  const sheet = document.createElement('canvas')
  sheet.width = 1024; sheet.height = 96
  const ink = sheet.getContext('2d')
  ink.fillRect(0, 0, 1024, 96)
  ink.fillStyle = '#fff'; ink.font = '700 92px Recursive, monospace'; ink.textAlign = 'center'
  for (let d = 0; d < 16; d++) ink.fillText(d.toString(16), d * 64 + 32, 80)
  gl.activeTexture(gl.TEXTURE5)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)

  const cube = []
  for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
    const quad = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]
    if (sign < 0) quad.reverse()
    for (const [a, b] of quad) {
      const p = [0, 0, 0], n = [0, 0, 0]
      p[axis] = sign; p[(axis + 1) % 3] = a; p[(axis + 2) % 3] = b; n[axis] = sign
      cube.push(...p, ...n)
    }
  }
  const box = gl.createVertexArray(), none = gl.createVertexArray()
  gl.bindVertexArray(box)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cube), gl.STATIC_DRAW)
  for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12) }

  let W = 0, H = 0, quality = 1, targets = null
  const texture = (w, h) => {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t)
    if (hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
    const f = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
    return { t, f, w, h, free() { gl.deleteTexture(t); gl.deleteFramebuffer(f) } }
  }
  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75) * quality
    const w = Math.max(2, Math.round(canvas.clientWidth * ratio)), h = Math.max(2, Math.round(canvas.clientHeight * ratio))
    if (w === W && h === H) return
    W = canvas.width = w; H = canvas.height = h
    if (targets) { for (const t of targets.all) t.free(); gl.deleteFramebuffer(targets.ms); for (const r of targets.rb) gl.deleteRenderbuffer(r) }
    const rb = [gl.RGBA8, gl.DEPTH_COMPONENT24].map((format, i) => {
      const r = gl.createRenderbuffer()
      gl.bindRenderbuffer(gl.RENDERBUFFER, r)
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, i === 0 && hdr ? gl.RGBA16F : format, w, h)
      return r
    })
    const ms = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb[0])
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb[1])
    const s = texture(w, h), q = [4, 4, 16, 16].map((d) => texture(Math.max(1, (w / d) | 0), Math.max(1, (h / d) | 0)))
    targets = { ms, rb, s, q, all: [s, ...q] }
  }

  const lerp = (a, b, t) => a + (b - a) * t
  const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t) }

  // state: { at, intro, run: [from, to], fault, faultNode, pointer: [x, y, strength] }
  function draw(time, state) {
    resize()
    const i = Math.min(Math.floor(state.at), LOOK.length - 2), raw = state.at - i
    const f = raw * raw * (3 - 2 * raw), a = LOOK[i], b = LOOK[i + 1]
    const intro = state.intro < 1
    const aspect = W / H, tall = aspect < 0.9
    const fovY = 0.3, reach = tall ? Math.min(2.7, lerp(0.92, 1.2, Math.max(0, 1 - state.at)) / aspect) : Math.max(1, 1.45 / aspect)
    const drift = still ? 0 : 1
    const cam = a.cam.map((v, k) => lerp(v, b.cam[k], f))
    // The portrait turns toward the pointer.
    const facing = Math.max(0, 1 - Math.abs(state.at - 1))
    const yaw = cam[0] * state.intro + (state.pointer[0] * (0.07 - 0.42 * facing) + Math.sin(time * 0.13) * 0.04) * drift
    const pitch = cam[1] - state.pointer[1] * (0.04 - 0.16 * facing) * drift
    const dist = cam[2] * reach
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), ty = cam[3]
    const view = [cy, -sy * sp, sy * cp, 0, 0, cp, sp, 0, -sy, -cy * sp, cy * cp, 0, 0, -ty * cp, -ty * sp - dist, 1]
    const near = 0.5, far = 90, py = 1 / Math.tan(fovY)
    const base = mix3(a.base, b.base, f), glow = mix3(a.glow, b.glow, f), low = mix3(a.low, b.low, f), top = mix3(a.top, b.top, f)
    const side = lerp(a.side, b.side, f)

    gl.bindFramebuffer(gl.FRAMEBUFFER, targets.ms)
    gl.viewport(0, 0, W, H)
    gl.clearColor(0, 0, 0, 0)
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.useProgram(main.p)
    const u = main.u
    gl.uniform1i(u.uPos, 0); gl.uniform1i(u.uMeta, 1); gl.uniform1i(u.uDigits, 5)
    gl.uniformMatrix4fv(u.uView, false, view)
    gl.uniform4f(u.uProj, py / aspect, py, (far + near) / (near - far), (2 * far * near) / (near - far))
    // Text sits beside the scene on wide screens and below it on tall ones.
    const hero = 1 - Math.min(1, state.at)
    gl.uniform2f(u.uShift, tall ? 0 : side * (side < 0 ? 0.56 : 0.36), tall ? lerp(0.4, 0.22, hero) * state.intro : hero * 0.12 * state.intro)
    gl.uniform2f(u.uPointer, state.pointer[0], state.pointer[1])
    gl.uniform1f(u.uPush, still || intro ? 0 : state.pointer[2])
    gl.uniform2f(u.uRun, state.run[0], state.run[1])
    gl.uniform1f(u.uTime, still ? 4 : time)
    gl.uniform1i(u.uA, intro ? MEMORY : i); gl.uniform1i(u.uB, intro ? 0 : i + 1)
    gl.uniform1f(u.uMix, intro ? state.intro : raw)
    gl.uniform1f(u.uMotion, still ? 0 : 1)
    gl.uniform1f(u.uFault, state.fault); gl.uniform1i(u.uFaultNode, state.faultNode)
    gl.uniform1f(u.uFar, dist + 9)
    gl.uniform3fv(u.uNodes, NODES.flat())
    gl.uniform3fv(u.uBase, base); gl.uniform3fv(u.uGlow, glow); gl.uniform3fv(u.uSky, low)
    gl.bindVertexArray(box)
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N)

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, targets.ms)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, targets.s.f)
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST)

    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE)
    gl.bindVertexArray(none)
    gl.useProgram(blur.p)
    gl.uniform1i(blur.u.uTex, 2)
    const [h1, v1, h2, v2] = targets.q
    for (const [src, dst, dx, dy, cut] of [[targets.s, h1, 1, 0, 0.55], [h1, v1, 0, 1, 0], [v1, h2, 1, 0, 0], [h2, v2, 0, 1, 0]]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f)
      gl.viewport(0, 0, dst.w, dst.h)
      bind(2, src.t)
      gl.uniform2f(blur.u.uStep, dx / dst.w, dy / dst.h)
      gl.uniform1f(blur.u.uCut, cut)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, W, H)
    gl.useProgram(final.p)
    bind(2, targets.s.t); bind(3, v1.t); bind(4, v2.t)
    gl.uniform1i(final.u.uScene, 2); gl.uniform1i(final.u.uBloomA, 3); gl.uniform1i(final.u.uBloomB, 4)
    gl.uniform3fv(final.u.uTop, top); gl.uniform3fv(final.u.uLow, low)
    gl.uniform1f(final.u.uTime, still ? 0 : time)
    gl.uniform1f(final.u.uSun, Math.max(0, state.at - (LOOK.length - 2)))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    return { glow, top }
  }
  return { draw, slower() { if (quality > 0.5) quality *= 0.8 } }
}
