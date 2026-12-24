/**
 * Hơi nóng bay lên từ tách cà phê trong ảnh cuối trang chủ. Chỉ vẽ lớp khói trong suốt lên trên
 * ảnh gốc, nên thiếu WebGL hay tắt chuyển động thì ảnh vẫn nguyên vẹn.
 */
import { motionAllowed } from './effects.js';

const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';
const FRAGMENT = `
precision mediump float;
uniform vec2 size;
uniform vec3 cup;
uniform float time;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.1 + 5.0) * 0.3 + noise(p * 4.3 + 9.0) * 0.2; }
void main() {
  vec2 q = (gl_FragCoord.xy - cup.xy) / cup.z;
  float rise = q.y / 3.6;
  if (rise < 0.0 || rise > 1.0) discard;
  float sway = (noise(vec2(q.y * 1.1 - time * 0.4, time * 0.1)) - 0.5) * rise * 1.5;
  float body = exp(-pow((q.x - sway) / (0.30 + 0.42 * rise), 2.0));
  float wisps = fbm(vec2((q.x - sway) * 2.6, q.y * 1.5 - time * 0.55) + fbm(q * 1.7 - time * 0.2));
  float veil = body * smoothstep(0.36, 0.66, wisps) * smoothstep(0.0, 0.10, rise) * smoothstep(1.0, 0.25, rise) * 0.85;
  gl_FragColor = vec4(vec3(1.0, 0.95, 0.88) * veil, veil);
}`;

/** Tâm miệng tách và bán kính của nó, tính theo tỉ lệ trên ảnh gốc. */
const CUPS = { wide: [0.853, 0.54, 0.082], small: [0.894, 0.535, 0.145] };

export function startSteam(canvas) {
  if (!motionAllowed()) return;
  const watcher = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    watcher.disconnect();
    begin(canvas);
  });
  watcher.observe(canvas);
}

function begin(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const image = canvas.parentElement.querySelector('img');

  /** Đổi tọa độ trên ảnh gốc sang khung đang hiển thị, có tính phần bị cắt bởi object-fit. */
  function place() {
    const scale = 0.6;
    canvas.width = canvas.clientWidth * scale;
    canvas.height = canvas.clientHeight * scale;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const [x, y, radius] = image.currentSrc.includes('small') ? CUPS.small : CUPS.wide;
    const { naturalWidth: w, naturalHeight: h } = image;
    const zoom = Math.max(canvas.width / w, canvas.height / h);
    const [px, py] = getComputedStyle(image).objectPosition.split(' ').map(parseFloat);
    const left = ((canvas.width - w * zoom) * px) / 100;
    const top = ((canvas.height - h * zoom) * py) / 100;
    gl.uniform2f(uniform('size'), canvas.width, canvas.height);
    gl.uniform3f(
      uniform('cup'),
      left + x * w * zoom,
      canvas.height - (top + y * h * zoom),
      radius * w * zoom,
    );
  }

  let frame = 0;
  const tick = (now) => {
    gl.uniform1f(uniform('time'), now / 1000);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame = requestAnimationFrame(tick);
  };
  new IntersectionObserver(async ([entry]) => {
    cancelAnimationFrame(frame);
    if (!entry.isIntersecting) return;
    await image.decode().catch(() => {});
    place();
    frame = requestAnimationFrame(tick);
  }).observe(canvas);
  new ResizeObserver(() => image.complete && image.naturalWidth && place()).observe(canvas);
}
