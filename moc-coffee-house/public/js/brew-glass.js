import { createIce, settleIce, STEP, stepIce } from '/domain/brew/physics.mjs';
import { brew } from '/domain/brew/recipe.mjs';
import { DRINKS, toRgb } from './brew-drinks.js';
import { FRAGMENT, MAX_CUBES, VERTEX } from './brew-shader.js';

/** Tên món viết sau ly, cùng phông với cả trang. */
const WORD_FONT = "bold SIZEpx Arial, 'Helvetica Neue', sans-serif";

const VECTORS = {
  float: (gl, at, value) => gl.uniform1f(at, value),
  int: (gl, at, value) => gl.uniform1i(at, value),
  vec2: (gl, at, value) => gl.uniform2fv(at, value),
  vec3: (gl, at, value) => gl.uniform3fv(at, value),
  vec4: (gl, at, value) => gl.uniform4fv(at, value),
  mat3: (gl, at, value) => gl.uniformMatrix3fv(at, false, value),
};

/** Phần mềm giả lập đồ họa vẽ rất chậm; khi đó chỉ vẽ một khung hình tĩnh ở độ nét vừa phải. */
function drawsInSoftware(gl) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  return /swiftshader|llvmpipe|basic render|software/i.test(name);
}

/** Biên dịch ở luồng khác của trình duyệt nếu được, để trang vẫn phản hồi trong lúc chờ. */
async function link(gl) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const program = gl.createProgram();
  const shaders = [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ].map(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  while (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))
    await new Promise((resolve) => setTimeout(resolve, 16));
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  const log = [gl.getProgramInfoLog(program), ...shaders.map((one) => gl.getShaderInfoLog(one))];
  throw new Error(log.filter(Boolean).join(' ') || 'Không dựng được shader.');
}

const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => 1 - (1 - t) ** 3;
const approach = (value, target, rate, dt) => mix(target, value, Math.exp(-rate * dt));
const mixArray = (a, b, t) => a.map((value, index) => mix(value, b[index], t));

/** Ma trận quay từ ba góc, xếp theo cột như WebGL yêu cầu. */
function rotation([a, b, c]) {
  const [sa, ca, sb, cb, sc, cc] = [a, b, c].flatMap((angle) => [Math.sin(angle), Math.cos(angle)]);
  return [
    cb * cc,
    ca * sc + sa * sb * cc,
    sa * sc - ca * sb * cc,
    -cb * sc,
    ca * cc - sa * sb * sc,
    sa * cc + ca * sb * sc,
    sb,
    -sa * cb,
    ca * cb,
  ];
}

const DRAIN = 0.32;
const POUR = 1.15;
const IDLE_AFTER = 14;
/** Máy vẽ chậm hơn mức này (ms mỗi khung) thì giảm độ nét, rồi chuyển sang ảnh tĩnh. */
const SLOW_FRAME = 34;

/**
 * Vị trí ly và dòng chữ trong khung vẽ, tính theo điểm ảnh CSS. Ly luôn đứng giữa ô `box`
 * nên bố cục do CSS quyết định, không phải do mã vẽ.
 */
function place({ left, top, width, height }) {
  const wide = width > 700;
  const scale = Math.min((height * (wide ? 0.9 : 0.84)) / 16.6, 40);
  return {
    x: left + width / 2,
    y: top + height - scale * (wide ? 2.3 : 1.7),
    scale,
    word: {
      top: top + height * (wide ? 0.035 : 0.03),
      bottom: top + height * (wide ? 0.36 : 0.42),
      width: width * (wide ? 0.92 : 0.94),
    },
  };
}

const sheet = () =>
  typeof OffscreenCanvas === 'undefined'
    ? document.createElement('canvas')
    : new OffscreenCanvas(1, 1);

/**
 * Bộ vẽ ly nước. Không đụng tới DOM nên chạy được cả trong worker lẫn trên luồng chính.
 * `view` gồm kích thước khung vẽ, tỉ lệ điểm ảnh và ô đặt ly.
 */
export async function createGlass(canvas, { view, still = false, onState = () => {} }) {
  const gl = canvas.getContext('webgl', {
    antialias: false,
    alpha: false,
    powerPreference: 'low-power',
  });
  if (!gl) throw new Error('Trình duyệt không có WebGL.');
  const software = drawsInSoftware(gl);
  still ||= software;
  const program = await link(gl);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'aPosition');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'aPosition'), 2, gl.FLOAT, false, 0, 0);

  const places = new Map();
  const set = (type, name, value) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    VECTORS[type](gl, places.get(name), value);
  };

  const words = sheet();
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const [name, value] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ])
    gl.texParameteri(gl.TEXTURE_2D, name, value);

  let order = null;
  let recipe = null;
  let drink = null;
  let cubes = [];
  let level = 0;
  let from = null;
  let wall = [1, 1, 1];
  let clock = 0;
  let phase = 1e3;
  let swirl = 0;
  let angle = 0;
  let mixed = 0;
  let ripple = 0;
  let tilt = 0;
  let pointer = 0;
  let quality = software ? 0.8 : 1;
  let frame = 0;
  let last = 0;
  let idle = 0;
  let slow = 0;
  let accumulator = 0;
  let dark = false;
  let vessel = null;
  let announced = false;

  function paintWords() {
    const scale = Math.min(2, view.ratio);
    words.width = Math.max(1, Math.round(view.width * scale));
    words.height = Math.max(1, Math.round(view.height * scale));
    const pen = words.getContext('2d');
    const { x, word } = place(view.box);
    pen.clearRect(0, 0, words.width, words.height);
    pen.scale(scale, scale);
    pen.textAlign = 'center';
    pen.textBaseline = 'alphabetic';
    pen.fillStyle = drink.words;
    pen.globalAlpha = dark ? 0.55 : 1;
    // Chữ có dấu cao hơn chữ thường, nên cỡ chữ suy từ khung bao thật của từng từ.
    const probe = 200;
    pen.letterSpacing = `${-0.02 * probe}px`;
    pen.font = WORD_FONT.replace('SIZE', probe);
    const box = pen.measureText(drink.word);
    const room = word.bottom - word.top;
    const fit = Math.min(word.width / box.width, room / box.actualBoundingBoxAscent);
    pen.letterSpacing = `${-0.02 * probe * fit}px`;
    pen.font = WORD_FONT.replace('SIZE', probe * fit);
    pen.fillText(
      drink.word,
      x,
      word.bottom - (room - fit * box.actualBoundingBoxAscent) * (word.width > 700 ? 0.5 : 0),
    );
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, words);
  }

  function resize() {
    const scale = Math.min(software ? 1 : 1.5, view.ratio) * quality;
    canvas.width = Math.max(1, Math.round(view.width * scale));
    canvas.height = Math.max(1, Math.round(view.height * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (drink) paintWords();
  }

  function camera() {
    const scale = canvas.width / view.width;
    const spot = place(view.box);
    const distance = 62;
    const pitch = 0.285;
    const target = [0, 0, 0];
    const eye = [0, Math.sin(pitch) * distance, Math.cos(pitch) * distance];
    const [s, c] = [Math.sin(pitch), Math.cos(pitch)];
    set('vec2', 'uResolution', [canvas.width, canvas.height]);
    set('float', 'uFocal', spot.scale * distance * scale);
    set('float', 'uPixel', 1 / (spot.scale * scale));
    set('vec2', 'uCenter', [spot.x * scale, canvas.height - spot.y * scale]);
    set(
      'vec3',
      'uCamera',
      eye.map((value, index) => value + target[index]),
    );
    set('mat3', 'uView', [1, 0, 0, 0, c, -s, 0, s, c]);
  }

  function draw() {
    const sweet = Math.round(recipe.sweetness * 2);
    camera();
    set('float', 'uTime', clock);
    set('vec3', 'uWall', wall);
    set('vec3', 'uGlow', mixArray(wall, [1, 0.96, 0.88], dark ? 0.35 : 0.85));
    set('vec4', 'uVessel', [vessel.bottom, vessel.top, vessel.height, 0]);
    set('float', 'uLevel', level);
    set('float', 'uTilt', tilt);
    set('float', 'uRipple', ripple);
    set('float', 'uMix', mixed);
    set('float', 'uSwirl', angle);
    set('float', 'uSplit', drink.split[sweet]);
    set('vec3', 'uTopScatter', drink.top.scatter);
    set('vec3', 'uTopAbsorb', drink.top.absorb);
    set('float', 'uTopDensity', drink.top.density);
    set('vec3', 'uLowScatter', drink.low.scatter);
    set('vec3', 'uLowAbsorb', drink.low.absorb);
    set('float', 'uLowDensity', drink.low.density);
    set('vec4', 'uFroth', level > 0.3 ? (drink.froth ?? [0, 0, 0, 0]) : [0, 0, 0, 0]);
    set('vec3', 'uTint', drink.tint);
    set('float', 'uPour', phase > DRAIN && phase < DRAIN + POUR ? 1 : 0);
    set('float', 'uSteam', recipe.hot ? Math.min(1, level / recipe.level) : 0);
    set('float', 'uDew', recipe.cubes ? Math.min(1, recipe.cubes / 6) * 0.75 : 0);
    set('vec3', 'uSliceColor', drink.slice ?? [0, 0, 0]);
    set('vec4', 'uSlice', [1.0, level + 0.75, 1.3, drink.slice && level > 1 ? 2.05 : 0]);
    set('int', 'uCubeCount', cubes.length);
    if (cubes.length) {
      const place = new Float32Array(MAX_CUBES * 3);
      const turn = new Float32Array(MAX_CUBES * 9);
      cubes.forEach((cube, index) => {
        place.set([cube.x, cube.y + 1, cube.z], index * 3);
        turn.set(rotation(cube.turn), index * 9);
      });
      set('vec3', 'uCube[0]', place);
      set('mat3', 'uCubeTurn[0]', turn);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!announced) announce();
  }

  /** Báo món đang hiện sau khi khung hình đầu tiên của nó đã lên màn hình. */
  function announce() {
    announced = true;
    const shown = [order.id, order.size, order.sugar, order.ice].join('-');
    const report = () => onState(still ? 'still' : 'live', shown);
    requestAnimationFrame(() => requestAnimationFrame(report));
  }

  const goal = () => {
    const base = toRgb(drink.wall);
    return dark ? base.map((value) => value * 0.26) : base;
  };

  function advance(dt) {
    clock += dt;
    phase += dt;
    wall = wall.map((value, index) => approach(value, goal()[index], 7, dt));
    if (phase < DRAIN) level = from * (1 - ease(phase / DRAIN));
    else if (phase < DRAIN + POUR) {
      const t = (phase - DRAIN) / POUR;
      level = recipe.level * t * (2 - t) * 0.985;
      ripple = 1;
    } else level = approach(level, recipe.level, 6, dt);
    ripple = approach(ripple, 0, 1.1, dt);
    swirl = approach(swirl, 0, 0.55, dt);
    angle += swirl * dt;
    tilt = approach(tilt, pointer * 0.05, 4, dt);
    accumulator = Math.min(accumulator + dt, 0.1);
    while (accumulator >= STEP) {
      stepIce(cubes, { vessel, level, swirl });
      accumulator -= STEP;
    }
  }

  /** Vẽ một khung đã lắng xuống, dùng khi người xem tắt chuyển động hoặc máy vẽ quá chậm. */
  function drawStill() {
    level = recipe.level;
    phase = 1e3;
    ripple = 0;
    tilt = 0;
    wall = goal();
    cubes = settleIce(createIce(recipe.cubes, vessel), { vessel, level });
    draw();
  }

  function tick(now) {
    const elapsed = now - last;
    last = now;
    if (elapsed < 250) slow = mix(slow, elapsed, 0.12);
    else slow = mix(slow, 250, 0.35);
    advance(Math.min(elapsed / 1000, 0.05));
    draw();
    idle += elapsed / 1000;
    if (slow > SLOW_FRAME && clock > 0.35) {
      if (quality > 0.5) {
        quality -= 0.25;
        slow = SLOW_FRAME * 0.6;
        resize();
      } else if (slow > 110) {
        still = true;
        announced = false;
        frame = 0;
        return drawStill();
      }
    }
    frame = idle < IDLE_AFTER ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    idle = 0;
    if (still) return drawStill();
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  resize();
  return {
    /** Đổi món hoặc tùy chọn. Đổi món thì rót lại từ đầu, đổi tùy chọn chỉ thêm bớt đá và nước. */
    serve(next) {
      const fresh = !order || order.id !== next.id || brew(next).vessel !== recipe.vessel;
      const moreSugar = order && order.sugar !== next.sugar;
      const previous = recipe;
      order = next;
      announced = false;
      recipe = brew(next);
      vessel = recipe.vessel;
      drink = DRINKS[next.id];
      if (!previous) wall = goal();
      if (fresh) {
        from = previous ? Math.min(level, vessel.height * 0.9) : 0;
        phase = previous ? 0 : DRAIN;
        mixed = 0;
        cubes = createIce(recipe.cubes, vessel);
      } else if (cubes.length > recipe.cubes) cubes = cubes.slice(0, recipe.cubes);
      else if (cubes.length < recipe.cubes)
        cubes = cubes.concat(
          createIce(recipe.cubes, vessel, 11).slice(cubes.length - recipe.cubes),
        );
      if (moreSugar && !fresh) mixed = 0;
      ripple = 1;
      paintWords();
      wake();
      return recipe;
    },
    stir() {
      swirl = 9;
      ripple = 1;
      const target = Math.min(1, mixed + 0.5);
      if (still) mixed = target;
      else {
        const start = performance.now();
        const begin = mixed;
        const blend = (now) => {
          const t = Math.min(1, (now - start) / 1800);
          mixed = mix(begin, target, ease(t));
          if (t < 1) requestAnimationFrame(blend);
        };
        requestAnimationFrame(blend);
      }
      wake();
    },
    lean(value) {
      pointer = value;
      if (!still) wake();
    },
    setDark(value) {
      dark = value;
      if (drink) paintWords();
      if (recipe) wake();
    },
    /** Gọi khi khung vẽ đổi kích thước hoặc bố cục. */
    refresh(next) {
      view = next;
      resize();
      if (recipe) wake();
    },
    pause,
    wake,
  };
}
