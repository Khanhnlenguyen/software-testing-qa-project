/**
 * Dò tia một ly nước hình nón cụt. Mọi độ dài tính bằng xentimét.
 * Tia đi qua thành ly, khúc xạ vào nước, tích lũy hấp thụ và tán xạ theo định luật Beer–Lambert,
 * né phần đá chiếm chỗ, rồi khúc xạ ra ngoài và gặp bức tường có dòng chữ phía sau.
 */
export const MAX_CUBES = 8;

export const VERTEX = `
attribute vec2 aPosition;
void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }`;

export const FRAGMENT = `
precision highp float;
#define CUBES ${MAX_CUBES}
#define STEPS 22

uniform vec2 uResolution;
uniform float uPixel;
uniform float uTime;
uniform vec2 uCenter;
uniform float uFocal;
uniform vec3 uCamera;
uniform mat3 uView;
uniform sampler2D uWords;
uniform vec3 uWall;
uniform vec3 uGlow;
uniform vec4 uVessel;
uniform float uLevel;
uniform float uTilt;
uniform float uRipple;
uniform float uMix;
uniform float uSwirl;
uniform float uSplit;
uniform vec3 uTopScatter;
uniform vec3 uTopAbsorb;
uniform float uTopDensity;
uniform vec3 uLowScatter;
uniform vec3 uLowAbsorb;
uniform float uLowDensity;
uniform vec4 uFroth;
uniform vec3 uTint;
uniform float uPour;
uniform float uSteam;
uniform float uDew;
uniform vec4 uSlice;
uniform vec3 uSliceColor;
uniform int uCubeCount;
uniform vec3 uCube[CUBES];
uniform mat3 uCubeTurn[CUBES];

const float WALL = 0.17;
const float BASE = 1.0;
const float HALF_CUBE = 1.25;
const float WALL_Z = -15.0;

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { return noise(p) * 0.55 + noise(p * 2.03 + 7.1) * 0.29 + noise(p * 4.1 + 3.7) * 0.16; }

vec2 project(vec3 world) {
  vec3 v = (world - uCamera) * uView;
  return uCenter + uFocal * v.xy / -v.z;
}

/** Bàn và tường nối liền nhau như phông chụp ảnh, có bóng ly và vệt nắng nhuộm màu nước. */
vec3 studio(vec3 origin, vec3 ray) {
  float table = ray.y < -1e-4 ? -origin.y / ray.y : 1e5;
  float wall = ray.z < -1e-4 ? (WALL_Z - origin.z) / ray.z : 1e5;
  if (wall < table) {
    vec3 hit = origin + ray * wall;
    vec2 uv = project(hit) / uResolution;
    vec3 color = uWall * (1.0 + 0.05 * smoothstep(0.0, 26.0, hit.y));
    color = mix(color, uGlow, 0.20 * exp(-dot(hit.xy - vec2(-9.0, 15.0), hit.xy - vec2(-9.0, 15.0)) / 340.0));
    vec4 word = texture2D(uWords, vec2(uv.x, 1.0 - uv.y));
    float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
    return mix(color, word.rgb / max(word.a, 0.001), word.a * inside);
  }
  if (table > 9e4) return uWall;
  vec3 hit = origin + ray * table;
  float height = uVessel.z + BASE;
  float radius = uVessel.x + WALL;
  vec2 along = normalize(vec2(0.72, 0.62));
  float s = dot(hit.xz, along);
  float w = dot(hit.xz, vec2(-along.y, along.x));
  float reach = height * 0.62;
  float grow = radius * (1.0 + 0.22 * clamp(s / reach, 0.0, 1.0));
  float soft = 0.25 + 0.16 * max(s, 0.0);
  float shade = smoothstep(grow + soft, grow - soft, abs(w)) * smoothstep(reach + radius + 2.5, reach - 2.0, s) * smoothstep(-0.5, 1.5, s);
  float contact = exp(-pow(max(length(hit.xz) - radius * 0.92, 0.0) / 1.1, 1.3));
  vec3 color = uWall * mix(1.0, 0.92, smoothstep(WALL_Z, 18.0, hit.z));
  vec2 cove = vec2(hit.x + 9.0, 15.0);
  color = mix(color, uGlow, 0.20 * exp(-dot(cove, cove) / 340.0) * smoothstep(20.0, WALL_Z, hit.z));
  color *= 1.0 - 0.30 * shade - 0.42 * contact;
  float filled = clamp(uLevel / uVessel.z, 0.0, 1.0);
  float beam = exp(-pow((w + 0.35 * sin(s * 0.9 + uTime * 0.3) * 0.4) / (radius * 0.42), 2.0));
  float sparkle = 0.75 + 0.5 * noise(vec3(hit.xz * 0.9, uTime * 0.25));
  color += uTint * filled * shade * (0.34 * beam * sparkle + 0.10) * smoothstep(reach + 2.0, 2.0, s);
  return color;
}

/** Giao của tia với mặt nón r(y) = r0 + k·y; trả về hai nghiệm và khoảng hở tới mép. */
vec3 cone(vec3 o, vec3 d, float r0, float k) {
  float m = r0 + k * o.y;
  float a = dot(d.xz, d.xz) - k * k * d.y * d.y;
  float b = dot(o.xz, d.xz) - k * m * d.y;
  float c = dot(o.xz, o.xz) - m * m;
  float disc = b * b - a * c;
  if (disc < 0.0) return vec3(1e5, 1e5, disc);
  float root = sqrt(disc);
  return vec3((-b - root) / a, (-b + root) / a, root / sqrt(a));
}

/** Phần sữa hoặc xi-rô (0: lớp trên, 1: lớp dưới) tại một điểm trong nước. */
float lower(vec3 p, float top) {
  float angle = uSwirl + 0.14 * p.y;
  mat2 turn = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
  vec3 q = vec3(turn * p.xz, p.y).xzy;
  vec3 drift = vec3(0.0, -uTime * 0.10, 0.0);
  float warp = noise(q * 0.42 + drift * 0.6);
  float plume = fbm(vec3(q.x * 0.62, q.y * 0.30, q.z * 0.62) + drift + warp * 2.1);
  float y = p.y / max(top, 0.01);
  float layered = smoothstep(uSplit + 0.16, uSplit - 0.16, y + (plume - 0.5) * 0.95);
  return mix(layered, clamp(uSplit * 0.92 + (plume - 0.5) * 0.16, 0.0, 1.0), uMix);
}

vec4 slice(vec3 o, vec3 d) {
  if (uSlice.w <= 0.0) return vec4(0.0, 0.0, 0.0, 1e5);
  vec3 normal = normalize(vec3(0.28, 0.20, 1.0));
  float t = dot(uSlice.xyz - o, normal) / dot(d, normal);
  vec3 p = o + d * t - uSlice.xyz;
  vec3 u = normalize(cross(vec3(0.0, 1.0, 0.0), normal));
  vec2 q = vec2(dot(p, u), dot(p, cross(normal, u)));
  float r = length(q) / uSlice.w;
  if (t < 0.0 || r > 1.0) return vec4(0.0, 0.0, 0.0, 1e5);
  float angle = atan(q.y, q.x) + 0.3;
  float wedge = abs(fract(angle / 6.2832 * 9.0) - 0.5) * 2.0;
  float gap = smoothstep(0.86, 0.95, wedge + 0.08 * (1.0 - r) / max(r, 0.12));
  float pulp = 0.82 + 0.36 * noise(vec3(q * vec2(2.0), angle * 6.0));
  vec3 flesh = uSliceColor * pulp;
  vec3 pith = mix(uSliceColor, vec3(1.0, 0.97, 0.88), 0.78);
  vec3 color = mix(flesh, pith, max(gap, smoothstep(0.80, 0.85, r)));
  color = mix(color, uSliceColor * vec3(1.0, 0.86, 0.62), smoothstep(0.90, 0.94, r));
  return vec4(color, t);
}

void main() {
  vec2 pixel = gl_FragCoord.xy;
  vec3 ray = normalize(uView * vec3((pixel - uCenter) / uFocal, -1.0));
  vec3 eye = uCamera;
  float k = (uVessel.y - uVessel.x) / uVessel.z;
  float height = uVessel.z + BASE;
  float outer0 = uVessel.x + WALL - k * BASE;
  float inner0 = uVessel.x - k * BASE;
  float size = uPixel;

  vec3 back = studio(eye, ray);
  vec3 color = back;
  vec3 shell = cone(eye, ray, outer0, k);
  float topT = (height - eye.y) / ray.y;
  vec3 topHit = eye + ray * topT;
  float topRadius = length(topHit.xz);
  float outerTop = outer0 + k * height;
  float innerTop = inner0 + k * height;

  vec3 entry = eye + ray * shell.x;
  bool throughWall = shell.x < 9e4 && entry.y < height && entry.y > 0.0;
  bool throughMouth = topRadius < outerTop && ray.y < 0.0;

  if (throughWall || throughMouth) {
    float surface = BASE + uLevel;
    vec3 o = throughWall ? entry : topHit;
    vec3 d = ray;
    vec3 normal = normalize(vec3(entry.x, -k * length(entry.xz), entry.z));
    float facing = clamp(dot(-ray, normal), 0.0, 1.0);
    bool wet = throughWall && entry.y < surface;

    float drop = 0.0;
    vec2 lens = vec2(0.0);
    if (throughWall && uDew > 0.0) {
      vec2 skin = vec2(atan(entry.x, entry.z) * uVessel.y, entry.y);
      for (int layer = 0; layer < 2; layer++) {
        float cell = layer == 0 ? 0.62 : 0.31;
        vec2 g = skin / cell; vec2 id = floor(g);
        float seed = hash(id + float(layer) * 17.0);
        vec2 jitter = vec2(hash(id + 3.1), hash(id + 9.7)) * 0.5 + 0.25;
        float grain = 0.10 + 0.22 * fract(seed * 7.3);
        vec2 off = (fract(g) - jitter) * vec2(1.0, 0.86);
        float hit = step(1.0 - uDew * (entry.y < surface + 0.6 ? 0.62 : 0.10), seed) * smoothstep(grain, grain * 0.72, length(off));
        if (hit > drop) { drop = hit; lens = off / grain; }
      }
      normal = normalize(normal + vec3(lens.x, lens.y, 0.0) * drop * 0.75);
    }

    if (throughWall) d = refract(ray, normal, wet ? (entry.y < BASE ? 0.68 : 0.76) : 0.97);
    vec3 inner = cone(o, d, inner0, k);
    float exitT = inner.y < 9e4 ? max(inner.y, 0.0) : 0.0;
    vec3 outside = cone(o, d, outer0, k);
    float rimPath = inner.z < 0.0 ? 1.0 : 0.0;
    if (rimPath > 0.5) exitT = max(outside.y, 0.0);
    float startT = wet ? max(inner.x, 0.0) : 0.0;

    vec3 light = vec3(0.0);
    vec3 through = vec3(1.0);

    float wave = 0.10 * uRipple * sin(length(o.xz) * 2.6 - uTime * 7.0);
    float plane = surface + wave;
    bool crossed = false;
    if (!wet && uLevel > 0.02) {
      float t = (plane + uTilt * (o.x + d.x * exitT * 0.5) - o.y) / d.y;
      if (t > 0.0 && t < exitT) {
        vec3 hit = o + d * t;
        float wallR = inner0 + k * hit.y;
        float r = length(hit.xz) / wallR;
        if (r < 1.0) {
          crossed = true;
          startT = t;
          float bubbles = noise(vec3(hit.xz * 5.0, 1.0)) * 0.5 + noise(vec3(hit.xz * 11.0, 4.0)) * 0.5;
          float veins = fbm(vec3(hit.xz * 1.1, 2.0) + fbm(vec3(hit.xz * 0.8, uSwirl)) * 1.6);
          vec3 froth = uFroth.rgb * (0.80 + 0.28 * bubbles + 0.22 * (veins - 0.5));
          float cover = clamp(uFroth.a + (bubbles - 0.55) * 0.35 * step(0.01, uFroth.a), 0.0, 1.0);
          light += through * froth * cover;
          through *= 1.0 - cover;
          float glint = smoothstep(0.93, 0.985, r) * 0.34 + 0.07;
          glint += 0.35 * smoothstep(0.62, 0.70, noise(vec3(hit.xz * 0.9, uTime * 0.7))) * uRipple;
          light += through * vec3(glint) * 0.85;
          through *= 1.0 - glint * 0.6;
          d = refract(d, vec3(0.0, 1.0, 0.0), 0.76);
          o = hit;
          startT = 0.0;
          inner = cone(o, d, inner0, k);
          exitT = max(inner.y, 0.0);
        }
      }
    }

    float floorT = d.y < -1e-4 ? (BASE - o.y) / d.y : 1e5;
    bool onFloor = floorT > 0.0 && floorT < exitT;
    if (onFloor) exitT = floorT;
    if (wet && entry.y < BASE) exitT = 0.0;

    vec4 fruit = slice(o, d);
    float cubeIn[CUBES]; float cubeOut[CUBES]; float cubeGlow[CUBES];
    for (int i = 0; i < CUBES; i++) {
      cubeIn[i] = 1e5; cubeOut[i] = -1.0; cubeGlow[i] = 0.0;
      if (i >= uCubeCount) continue;
      vec3 lo = (o - uCube[i]) * uCubeTurn[i];
      vec3 ld = d * uCubeTurn[i];
      vec3 inv = 1.0 / (ld + vec3(1e-5));
      vec3 t0 = (-HALF_CUBE - lo) * inv; vec3 t1 = (HALF_CUBE - lo) * inv;
      vec3 a = min(t0, t1); vec3 b = max(t0, t1);
      float near = max(max(a.x, a.y), a.z); float far = min(min(b.x, b.y), b.z);
      if (far <= max(near, 0.0)) continue;
      vec3 q = abs(lo + ld * near) / HALF_CUBE;
      float mid = max(min(max(q.x, q.y), max(q.y, q.z)), min(q.z, q.x));
      mid = max(max(min(q.x, q.y), min(q.y, q.z)), min(q.z, q.x));
      vec3 e = abs(lo + ld * far) / HALF_CUBE;
      float midFar = max(max(min(e.x, e.y), min(e.y, e.z)), min(e.z, e.x));
      vec3 face = step(vec3(near - 1e-3), a) * -sign(ld);
      vec3 worldFace = uCubeTurn[i] * face;
      cubeIn[i] = max(near, 0.0); cubeOut[i] = far;
      cubeGlow[i] = 0.10 + 0.34 * smoothstep(0.80, 0.99, mid) + 0.13 * smoothstep(0.86, 1.0, midFar)
        + 0.30 * pow(clamp(dot(worldFace, normalize(vec3(-0.55, 0.75, 0.45))), 0.0, 1.0), 2.0);
    }

    bool liquid = (wet || crossed) && exitT > startT;
    float dither = fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715))));
    float span = exitT - startT;
    float stepSize = span / float(STEPS);
    for (int i = 0; i < STEPS; i++) {
      float ta = startT + stepSize * float(i);
      float tb = ta + stepSize;
      vec3 p = o + d * (ta + stepSize * dither);
      float dry = 0.0;
      for (int c = 0; c < CUBES; c++) {
        if (c >= uCubeCount) break;
        dry += max(0.0, min(tb, cubeOut[c]) - max(ta, cubeIn[c]));
        if (cubeIn[c] >= ta && cubeIn[c] < tb) {
          float gleam = cubeGlow[c] * (liquid ? 0.62 : 0.95);
          light += through * vec3(1.0, 0.985, 0.96) * gleam;
          through *= 1.0 - gleam * 0.8;
        }
      }
      if (fruit.w >= ta && fruit.w < tb) {
        light += through * fruit.rgb * 0.97;
        through *= 0.05;
      }
      if (liquid) {
        float path = max(0.0, stepSize - dry);
        float m = lower(p - vec3(0.0, BASE, 0.0), uLevel);
        float density = mix(uTopDensity, uLowDensity, m);
        vec3 absorb = mix(uTopAbsorb, uLowAbsorb, m);
        vec3 scatter = mix(uTopScatter, uLowScatter, m);
        float side = 0.80 + 0.30 * smoothstep(3.5, -3.5, p.x) + 0.10 * (p.y - BASE) / max(uLevel, 0.1);
        light += through * scatter * side * (1.0 - exp(-density * path));
        through *= exp(-(absorb + density) * path);
      }
    }

    vec3 leave = o + d * exitT;
    vec3 out2 = d;
    vec3 far2;
    if (!onFloor && (wet || crossed)) {
      vec3 n2 = normalize(vec3(leave.x, -k * length(leave.xz), leave.z));
      out2 = refract(d, -n2, wet || crossed ? 1.33 : 1.02);
      if (dot(out2, out2) < 0.01) { far2 = uWall * 0.62 + uTint * 0.12; out2 = vec3(0.0); }
    }
    if (dot(out2, out2) > 0.01) far2 = studio(leave, out2);
    if (onFloor || entry.y < BASE && throughWall) {
      float depth = throughWall && entry.y < BASE ? entry.y / BASE : 0.5;
      vec3 inside = uWall * 0.86 + uTint * 0.30 * (0.4 + 0.6 * noise(vec3(leave.x * 1.4, depth * 3.0, 2.0)));
      far2 = mix(far2, inside, onFloor ? 0.55 : 0.50 + 0.28 * depth);
      if (!onFloor) {
        float bar = smoothstep(0.10, 0.0, abs(depth - 0.86)) * 0.45 + smoothstep(0.16, 0.0, depth) * 0.25;
        far2 += vec3(bar) * (0.4 + 0.6 * facing) - 0.10 * smoothstep(0.5, 0.2, abs(depth - 0.45));
      }
    }
    color = light + through * far2;

    if (uPour > 0.0) {
      vec2 axis = vec2(0.35, 0.2);
      vec3 flat3 = vec3(ray.x, 0.0, ray.z);
      float tc = dot(axis - eye.xz, ray.xz) / dot(ray.xz, ray.xz);
      vec3 pc = eye + ray * tc;
      float wobble = 0.10 * sin(pc.y * 1.7 - uTime * 16.0) * (0.3 + 0.05 * (height - pc.y));
      float gap = length(pc.xz - axis - vec2(wobble, 0.0));
      float radius = 0.42 * uPour;
      if (pc.y > plane && !wet) {
        float body = smoothstep(radius + 0.05, radius - 0.05, gap);
        vec3 stream = mix(uTopScatter, uTint, 0.35) * (0.75 + 0.5 * (1.0 - gap / max(radius, 0.01)));
        color = mix(color, stream, body * 0.94);
      }
    }

    if (throughWall) {
      float fres = pow(1.0 - facing, 3.0);
      float u = entry.x / (outer0 + k * entry.y);
      float v = entry.y / height;
      float key = smoothstep(0.055, 0.0, abs(u + 0.70)) * smoothstep(0.10, 0.22, v) * smoothstep(0.95, 0.84, v);
      float key2 = smoothstep(0.025, 0.0, abs(u + 0.58)) * smoothstep(0.16, 0.30, v) * smoothstep(0.88, 0.70, v);
      float fill = smoothstep(0.03, 0.0, abs(u - 0.83)) * smoothstep(0.14, 0.3, v) * smoothstep(0.9, 0.6, v);
      color = mix(color, uWall * 1.12 + 0.05, fres * 0.55);
      color += vec3(1.0, 0.99, 0.97) * (key * 0.42 + key2 * 0.22 + fill * 0.24);
      float spark = drop * smoothstep(0.55, 0.0, length(lens - vec2(-0.35, 0.4)));
      color += vec3(spark * 0.55) - drop * 0.05 * smoothstep(0.4, 1.0, length(lens));
      float level2 = smoothstep(0.10, 0.0, abs(entry.y - surface)) * step(0.05, uLevel);
      color += vec3(level2 * 0.16);
      float inset = shell.z * shell.z / (2.0 * (outer0 + k * entry.y));
      float edge = clamp(inset / size, 0.0, 1.0) * clamp(entry.y / (size * 1.4), 0.0, 1.0);
      color = mix(back, color, edge);
    }
    float soft = size * mix(1.0, 3.4, abs(topHit.z) / max(topRadius, 0.01));
    float middle = 0.5 * (innerTop + outerTop);
    float band = 1.0 - smoothstep(0.05, 0.10 + soft, abs(topRadius - middle));
    if (topT > 0.0) {
      float lit = 0.42 + 0.40 * smoothstep(-0.3, -1.0, topHit.x / outerTop) + 0.22 * smoothstep(0.5, 1.0, topHit.x / outerTop) ;
      color = mix(color, mix(uWall * 1.1, vec3(1.0), 0.6), band * lit);
    }
  } else if (uPour > 0.0) {
    vec2 axis = vec2(0.35, 0.2);
    float tc = dot(axis - eye.xz, ray.xz) / dot(ray.xz, ray.xz);
    vec3 pc = eye + ray * tc;
    if (pc.y > height) {
      float wobble = 0.10 * sin(pc.y * 1.7 - uTime * 16.0) * 0.3;
      float gap = length(pc.xz - axis - vec2(wobble, 0.0));
      float radius = 0.42 * uPour;
      vec3 stream = mix(uTopScatter, uTint, 0.35) * (0.75 + 0.5 * (1.0 - gap / max(radius, 0.01)));
      color = mix(color, stream, smoothstep(radius + 0.05, radius - 0.05, gap) * 0.94);
    }
  }

  if (uSteam > 0.0) {
    float tc = -eye.z / ray.z;
    vec3 p = eye + ray * tc;
    float rise = (p.y - BASE - uLevel) / 13.0;
    if (rise > 0.0 && rise < 1.0) {
      float sway = 1.5 * (noise(vec3(p.y * 0.18 - uTime * 0.35, 3.0, uTime * 0.1)) - 0.5) * rise * 5.0;
      float width = 1.6 + 2.6 * rise;
      float body = exp(-pow((p.x - sway) / width, 2.0));
      float wisps = fbm(vec3((p.x - sway) * 0.55, p.y * 0.26 - uTime * 0.85, uTime * 0.12));
      float veil = body * smoothstep(0.44, 0.78, wisps) * smoothstep(0.0, 0.10, rise) * smoothstep(1.0, 0.25, rise);
      color = mix(color, vec3(1.0, 0.98, 0.95), veil * 0.55 * uSteam);
    }
  }
  color += (hash(pixel + uTime) - 0.5) / 255.0;
  gl_FragColor = vec4(color, 1.0);
}`;
