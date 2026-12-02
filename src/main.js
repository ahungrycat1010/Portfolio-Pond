import * as S from './shaders.js';

const LINKEDIN = 'https://www.linkedin.com/in/callista-ramadhany-396b6b395';
const GITHUB = 'https://github.com/ahungrycat1010';
// koi that carry little pill tags: external LinkedIn links + jumps to page sections
const PILLS = [
  { koi: 'kohaku', label: 'linkedin ↗', href: LINKEDIN },
  { koi: 'tancho', label: 'connect with me ↗', href: LINKEDIN },
  { koi: 'skyblue', label: 'say hi ↗', href: LINKEDIN },
  { koi: 'gold', label: 'projects ↓', href: '#projects' },
  { koi: 'pink', label: 'market views ↓', href: '#market-views' },
  { koi: 'platinum', label: 'beyond finance ↓', href: '#beyond-finance' },
  { koi: 'shusui', label: 'github ↗', href: GITHUB },
];

const canvas = document.getElementById('pond');
const hero = document.getElementById('top');
const pillLayer = document.getElementById('pills');
const asset = (p) => new URL(`pond/${p}`, document.baseURI).href;

const gl = canvas.getContext('webgl2', {
  antialias: false,
  alpha: false,
  depth: false,
  stencil: false,
  premultipliedAlpha: false,
  powerPreference: 'high-performance',
});

const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = reduceMQ.matches;
reduceMQ.addEventListener?.('change', (e) => (reduced = e.matches));

if (!gl) {
  fallback();
} else {
  start().catch((err) => {
    console.error(err);
    fallback();
  });
}

function fallback() {
  hero.classList.add('fallback');
  hero.style.backgroundImage = `url(${asset('floor.webp')})`;
  const w = hero.clientWidth, h = hero.clientHeight;
  PILLS.forEach((p, i) => {
    const a = makePill(p);
    a.classList.add('on');
    const x = w * (0.2 + (i % 3) * 0.3), y = h * (i < 3 ? 0.2 : 0.8);
    a.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  });
}

function makePill({ label, href }) {
  const a = document.createElement('a');
  a.className = 'pill';
  a.href = href;
  a.textContent = label;
  if (href.startsWith('http')) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    const site = href.includes('github.com') ? 'GitHub' : 'LinkedIn';
    a.setAttribute('aria-label', `Callista on ${site} (${label.replace(' ↗', '')})`);
  } else {
    a.classList.add('pill-section');
    a.setAttribute('aria-label', `Jump to ${label.replace(' ↓', '')}`);
  }
  pillLayer.appendChild(a);
  return a;
}

// ------------------------------------------------------------------ helpers
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const lerpArr = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

function program(vsSrc, fsSrc) {
  const mk = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fsSrc));
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.bindAttribLocation(p, 0, 'aUV');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const name = gl.getActiveUniform(p, i).name.replace('[0]', '');
    u[name] = gl.getUniformLocation(p, name.includes('Ripples') ? 'uRipples' : name);
  }
  return { p, u };
}

function vao(data, size, indices) {
  const v = gl.createVertexArray();
  gl.bindVertexArray(v);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0);
  if (indices) {
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  }
  gl.bindVertexArray(null);
  return v;
}

async function loadTexture(file, wrap = gl.CLAMP_TO_EDGE) {
  const img = new Image();
  img.decoding = 'async';
  img.src = asset(file);
  await img.decode();
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return { tex: t, w: img.naturalWidth, h: img.naturalHeight };
}

// ------------------------------------------------------------------ palettes
const PAL = {
  night: {
    deep: [0.09, 0.22, 0.23], depthMix: 0.8, floorLight: 0.6, caustic: [0.55, 0.88, 0.9], causticAmt: 0.3,
    surface: [0.03, 0.19, 0.21], surfaceMix: 0.1, spec: [0.55, 0.85, 0.88], specAmt: 0.35,
    light: [0.68, 0.8, 0.84], shadow: [0.0, 0.03, 0.04], shadowAmt: 0.42, vignette: [0.0, 0.05, 0.06], vigAmt: 0.72,
    land: [0.4, 0.5, 0.54],
  },
  day: {
    deep: [0.6, 0.79, 0.72], depthMix: 0.72, floorLight: 0.9, caustic: [1.0, 1.0, 0.9], causticAmt: 0.45,
    surface: [0.84, 0.93, 0.88], surfaceMix: 0.2, spec: [1, 1, 1], specAmt: 0.4,
    light: [1.02, 1.02, 1.0], shadow: [0.1, 0.25, 0.22], shadowAmt: 0.32, vignette: [0.44, 0.64, 0.57], vigAmt: 0.42,
    land: [0.98, 0.97, 0.92],
  },
  roseNight: {
    deep: [0.28, 0.14, 0.2], depthMix: 0.78, floorLight: 0.6, caustic: [1.0, 0.76, 0.84], causticAmt: 0.32,
    surface: [0.33, 0.15, 0.22], surfaceMix: 0.14, spec: [1.0, 0.82, 0.88], specAmt: 0.35,
    light: [0.82, 0.72, 0.78], shadow: [0.06, 0.0, 0.03], shadowAmt: 0.4, vignette: [0.09, 0.02, 0.05], vigAmt: 0.7,
    land: [0.55, 0.43, 0.5],
  },
  roseDay: {
    deep: [0.83, 0.58, 0.66], depthMix: 0.74, floorLight: 0.82, caustic: [1.0, 0.88, 0.9], causticAmt: 0.32,
    surface: [0.93, 0.76, 0.81], surfaceMix: 0.22, spec: [1, 0.97, 0.98], specAmt: 0.38,
    light: [1.0, 0.95, 0.97], shadow: [0.32, 0.1, 0.17], shadowAmt: 0.32, vignette: [0.66, 0.4, 0.48], vigAmt: 0.45,
    land: [1.0, 0.92, 0.93],
  },
};

function mixPal(a, b, t) {
  const o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? lerpArr(a[k], b[k], t) : lerp(a[k], b[k], t);
  return o;
}

// ------------------------------------------------------------------ main
async function start() {
  const manifest = await (await fetch(asset('manifest.json'))).json();

  const progFloor = program(S.fullscreenVS, S.floorFS);
  const progWater = program(S.fullscreenVS, S.waterFS);
  const progKoi = program(S.koiVS, S.koiFS);
  const progSprite = program(S.spriteVS, S.spriteFS);

  const fsTri = vao([-1, -1, 3, -1, -1, 3], 2);
  const quad = vao([0, 0, 1, 0, 0, 1, 1, 1], 2);

  // koi strip: dense along the body, enough across for fin sway
  const SU = 36, SV = 10;
  const grid = [], idx = [];
  for (let j = 0; j <= SV; j++) for (let i = 0; i <= SU; i++) grid.push(i / SU, j / SV);
  for (let j = 0; j < SV; j++)
    for (let i = 0; i < SU; i++) {
      const a = j * (SU + 1) + i, b = a + 1, c = a + SU + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const koiMesh = vao(grid, 2, idx);
  const koiCount = idx.length;

  const [floorTex, koiTex, floraTex] = await Promise.all([
    loadTexture(manifest.floor.file, gl.MIRRORED_REPEAT),
    Promise.all(manifest.koi.map((k) => loadTexture(k.file))),
    Promise.all(manifest.flora.map((f) => loadTexture(f.file))),
  ]);

  // ---------------------------------------------------------------- state
  let W = 0, H = 0, dpr = 1;
  let quality = Math.min(innerWidth, innerHeight) < 700 ? 0.85 : 1;
  let sceneFB = null, sceneTex = null;
  const floorRect = [0, 0, 1, 1];
  let floorRot = 0;
  let textRect = null;
  const welcome = document.querySelector('.welcome');
  const moon = { x: 0, y: 0, r: 20 };
  let unit = 200; // base koi length

  // The page is one long garden seen from above. Positions below are in
  // world (page) pixels: screen y = world y - scrollY.
  const world = { shoreY: 1e6, bridgeY: -1e6, stillA: 1e6, stillB: 1e6 };
  const garden = { ready: false, tex: {}, bridge: null, shore: [], boulders: [], stones: [], pagoda: null };
  const interlude = document.querySelector('.interlude');
  Promise.all(Object.entries(manifest.garden || {}).map(([name, g]) =>
    loadTexture(g.file).then((t) => (garden.tex[name] = { ...g, tex: t.tex }))))
    .then(() => {
      garden.ready = true;
      layoutWorld();
    })
    .catch((e) => console.warn('garden art unavailable', e));

  const koi = manifest.koi.map((m, i) => ({
    m,
    tex: koiTex[i].tex,
    x: 0, y: 0,
    angle: rand(-Math.PI, Math.PI),
    angVel: 0,
    speed: 0,
    phase: rand(0, 10),
    finT: rand(0, 10),
    scale: rand(0.84, 1.12),
    depth: rand(0, 1),
    seed: rand(0, 100),
    target: null,
    retarget: 0,
    scatterUntil: 0,
    flee: [0, 0],
    orbit: rand(0, Math.PI * 2),
    orbitR: rand(0.35, 0.95),
    hold: false,
    pill: null,
  }));
  koi.sort((a, b) => b.depth - a.depth); // deep first

  const flora = manifest.flora.map((f, i) => ({ ...f, tex: floraTex[i].tex }));
  const pads = flora.filter((f) => f.kind === 'pad').map((f, i) => ({
    f, i, x: 0, y: 0, hx: 0, hy: 0, vx: 0, vy: 0, rot: rand(0, 6.28), seed: rand(0, 100), size: 1, bob: 0,
  }));
  const lotus = flora.filter((f) => f.kind === 'lotus').map((f, i) => ({
    f, i, pad: pads[i], x: 0, y: 0, rot: rand(0, 6.28), size: 1, pulse: 0, seed: rand(0, 100),
  }));
  const petals = flora.filter((f) => f.kind === 'petal').map((f) => ({
    f, x: 0, y: 0, vx: 0, vy: 0, rot: rand(0, 6.28), vr: rand(-0.12, 0.12), size: 1, seed: rand(0, 100), dir: rand(0, 6.28),
  }));

  const ripples = [];
  const pointer = { x: 0, y: 0, t: -99, touch: false, down: null };
  let time = 0, water = 0, last = performance.now();
  let dayT = 0, dayTarget = 0, roseT = 0, roseTarget = 0, lastPal = null;
  let lotusTaps = 0, lotusLast = 0;
  let firstLayout = true;

  // ---------------------------------------------------------------- layout
  function resize() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 2) * quality;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const effDpr = canvas.width / W;
    dpr = effDpr;

    if (sceneTex) gl.deleteTexture(sceneTex);
    if (sceneFB) gl.deleteFramebuffer(sceneFB);
    sceneTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    sceneFB = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFB);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    // floor: cover the viewport, pebbles at a calm, natural scale
    floorRot = H > W ? 1 : 0;
    const fw = floorRot ? manifest.floor.h : manifest.floor.w;
    const fh = floorRot ? manifest.floor.w : manifest.floor.h;
    const s = Math.max(W / fw, H / fh, 0.5) * 1.04;
    floorRect[2] = fw * s;
    floorRect[3] = fh * s;
    floorRect[0] = (W - floorRect[2]) / 2;
    floorRect[1] = (H - floorRect[3]) / 2;

    const portrait = H > W;
    const small = Math.min(W, H) < 600;
    unit = clamp(Math.sqrt(W * H) * (small ? 0.27 : 0.26), 130, 370);
    moon.x = W * (portrait ? 0.78 : 0.8);
    moon.y = H * (portrait ? 0.14 : 0.2);
    moon.r = clamp(Math.min(W, H) * 0.04, 16, 34);

    const padSize = clamp(Math.min(W, H) * (small ? 0.26 : 0.18), 96, 210);
    const homes = portrait
      ? [[0.16, 0.12], [0.8, 0.87], [0.12, 0.72]]
      : [[0.12, 0.22], [0.86, 0.74], [0.24, 0.85]];
    pads.forEach((p, i) => {
      p.size = padSize * [1, 0.9, 0.78][i];
      p.hx = homes[i][0] * W;
      p.hy = homes[i][1] * H;
      if (firstLayout) { p.x = p.hx; p.y = p.hy; }
    });
    lotus.forEach((l) => (l.size = padSize * 0.6));
    petals.forEach((p, i) => {
      p.size = padSize * 0.26;
      if (firstLayout) { p.x = rand(0, W); p.y = rand(0, H); p.dir = rand(0, 6.28); }
    });
    if (firstLayout) {
      koi.forEach((k) => {
        k.x = rand(unit * 0.6, W - unit * 0.6);
        k.y = rand(unit * 0.5, H - unit * 0.5);
        k.speed = unit * 0.2;
      });
    }
    if (firstLayout) {
      // the third pad floats by the bridge, out in the still water
      pads[2].hx = W * 0.2;
    }
    layoutWorld();
    if (firstLayout) {
      koi.forEach((k, i) => {
        if (!k.pill && i % 3 === 0) k.y = rand(H, Math.max(H + 1, world.shoreY - unit));
      });
      pads[2].x = pads[2].hx;
      pads[2].y = pads[2].hy;
    }
    firstLayout = false;
    const hr = hero.getBoundingClientRect();
    const r = [...welcome.children].map((c) => c.getBoundingClientRect());
    textRect = {
      l: Math.min(...r.map((q) => q.left)) - hr.left - 12, r: Math.max(...r.map((q) => q.right)) - hr.left + 12,
      t: Math.min(...r.map((q) => q.top)) - hr.top - 14, b: Math.max(...r.map((q) => q.bottom)) - hr.top + 14,
    };
  }

  function layoutWorld() {
    const top = (el) => el.getBoundingClientRect().top + scrollY;
    const bf = document.getElementById('beyond-finance');
    if (!bf || !interlude || !W) return;
    const iTop = top(interlude);
    const iH = interlude.offsetHeight;
    // the pond ends where the bridge lands: the bottom of the still stretch
    world.shoreY = iTop + iH;
    world.bridgeY = iTop + iH * 0.5;
    world.stillA = H * 0.7;
    world.stillB = Math.max(world.stillA + 1, iTop + iH * 0.3);
    if (pads[2]) pads[2].hy = iTop + iH * 0.45;
    if (!garden.ready) return;
    const T = garden.tex;
    const small = W < 700;

    // the arched bridge runs down the page, from the still water onto the shore
    const bTop = iTop + iH * 0.1, bEnd = world.shoreY + (small ? 34 : 46);
    const bLen = bEnd - bTop;
    const bW = bLen * (T.bridge.w / T.bridge.h);
    garden.bridge = { f: T.bridge, x: W / 2, y: (bTop + bEnd) / 2, size: bLen, rot: 0, kind: 'bridge' };

    // a band of mossy rocks along the shore
    garden.shore = [];
    const tile = clamp(W * 0.55, 380, 860);
    for (let x = -tile * 0.3, i = 0; x < W + tile * 0.5; x += tile * 0.86, i++) {
      garden.shore.push({ f: T.shore, x, y: world.shoreY + 6 + (i % 2 ? 8 : -4), size: tile, rot: i % 2 ? Math.PI : 0, kind: 'shore' });
    }

    // the pagoda, turned 45 degrees with its steps on the lower-left face
    const bfTop = top(bf);
    const ps = small ? clamp(W * 0.42, 150, 220) : clamp(Math.min(W, H) * 0.48, 190, 440);
    const pg = { f: T.pagoda, x: W - ps * (small ? 0.42 : 0.5), y: small ? bfTop + ps * 0.62 : bfTop + H * 0.33, size: ps, rot: 0, kind: 'pagoda' };
    garden.pagoda = pg;

    // stepping stones: from the foot of the bridge, curving out to the right
    // margin, down the side of the page, and round to the pagoda's steps
    const margin = Math.max(0, (W - Math.min(W - 48, 1080)) / 2);
    const gx = small ? W - 16 : W - Math.max(40, margin * 0.55);
    const steps = [pg.x - ps * 0.4, pg.y + ps * 0.34];
    const way = [
      [W / 2, bEnd - 10],
      [W / 2 + (gx - W / 2) * 0.45, bEnd + H * 0.22],
      [gx, bEnd + H * 0.55],
      [gx, pg.y - ps * 1.3],
      [pg.x - ps * 0.82, pg.y - ps * 0.45],
      [pg.x - ps * 0.74, pg.y + ps * 0.2],
      steps,
    ];
    const ss = small ? 34 : clamp(W * 0.034, 40, 58);
    const pts = [];
    const cr = (p0, p1, p2, p3, t) => {
      const t2 = t * t, t3 = t2 * t;
      return [0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3));
    };
    for (let i = 0; i < way.length - 1; i++) {
      const p0 = way[Math.max(0, i - 1)], p1 = way[i], p2 = way[i + 1], p3 = way[Math.min(way.length - 1, i + 2)];
      for (let t = 0; t < 1; t += 0.02) pts.push(cr(p0, p1, p2, p3, t));
    }
    pts.push(steps);
    garden.stones = [];
    let acc = ss * 1.4, rng = 7;
    const rnd = () => ((rng = (rng * 16807) % 2147483647) / 2147483647);
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      acc += Math.hypot(x1 - x0, y1 - y0);
      if (acc < ss * 1.45) continue;
      // the pavilion stands on its own footprint: no stones underneath it
      const ex = (x1 - pg.x) / (ps * 0.47), ey = (y1 - pg.y) / (ps * 0.5);
      if (ex * ex + ey * ey < 1) continue;
      acc = 0;
      const nx = -(y1 - y0), ny = x1 - x0, nl = Math.hypot(nx, ny) || 1;
      const j = (rnd() - 0.5) * ss * 0.35;
      garden.stones.push({ f: T.stone, x: x1 + (nx / nl) * j, y: y1 + (ny / nl) * j, size: ss * (0.85 + rnd() * 0.3), rot: rnd() * 6.28, kind: 'stone' });
    }

    // mossy boulders: by the bridge landing, on the pond banks, along the
    // pebble ground and gathered round the pagoda, clear of the path
    const bs = clamp(Math.min(W, H) * (small ? 0.34 : 0.24), 120, 280);
    const spots = [
      ['boulder3', W / 2 - bW * 0.5 - bs * 0.48, world.shoreY - 6, 0.66, 0.3],
      ['boulder1', W / 2 + bW * 0.5 + bs * 0.4, world.shoreY + 14, 0.62, 2.0],
      ['boulder2', W * 0.03, iTop + iH * 0.28, 0.9, 1.1],
      ['boulder1', W * 0.98, iTop + iH * 0.7, 0.8, 4.2],
    ];
    const side = [['boulder1', 0.4], ['boulder2', 2.6], ['boulder3', 4.1]];
    let n = 0;
    for (let y = world.shoreY + H * 0.45; y < pg.y - ps * 1.2; y += H * 0.62, n++) {
      const [name, rot] = side[n % 3];
      const left = n % 2 === 0;
      spots.push([name, left ? W * (small ? 0.04 : 0.05) : W + bs * 0.22, y, left ? 0.95 : 0.85, rot]);
    }
    spots.push(
      ['boulder2', pg.x + ps * 0.42, pg.y + ps * 0.44, 0.62, 0.9],
      ['boulder1', pg.x + ps * 0.12, pg.y - ps * 0.52, 0.55, 3.3],
      ['boulder3', pg.x - ps * 0.05, pg.y + ps * 0.72, 0.5, 5.2],
      ['boulder2', W * 0.06, bfTop + H * 0.9, 0.8, 1.7],
    );
    const nearPath = (x, y, r) => garden.stones.some((t) => Math.hypot(t.x - x, t.y - y) < r + ss * 0.6);
    garden.boulders = spots
      .map(([name, x, y, sc, rot]) => ({ f: T[name], x, y, size: bs * sc, rot, kind: 'boulder' }))
      .filter((b) => !nearPath(b.x, b.y, b.size * 0.42));
  }

  // ---------------------------------------------------------------- interaction
  function addRipple(x, y, s) {
    ripples.push({ x, y, t0: water, s: s * (reduced ? 0.45 : 1) });
    if (ripples.length > S.MAX_RIPPLES) ripples.shift();
  }

  function setDay(on) {
    dayTarget = on ? 1 : 0;
    document.body.classList.toggle('day', on);
    themeColor();
  }
  function setRose(on) {
    roseTarget = on ? 1 : 0;
    document.body.classList.toggle('rose', on);
    themeColor();
  }
  function themeColor() {
    const meta = document.querySelector('meta[name="theme-color"]');
    const day = dayTarget > 0.5, rose = roseTarget > 0.5;
    meta.content = rose ? (day ? '#ecc3cb' : '#4a2a3a') : day ? '#a9d6c6' : '#062a2f';
  }

  function tap(x, sy) {
    const y = sy + scrollY; // world position
    if (y > world.shoreY) return; // dry pebbles: nothing to ripple
    if (Math.hypot(x - moon.x, y - moon.y) < Math.max(moon.r * 1.7, 30)) {
      setDay(dayTarget < 0.5);
      addRipple(moon.x, moon.y, 0.9);
      return;
    }
    for (const l of lotus) {
      if (Math.hypot(x - l.x, y - l.y) < l.size * 0.45) {
        const now = performance.now();
        if (now - lotusLast > 4000) lotusTaps = 0;
        lotusLast = now;
        lotusTaps++;
        l.pulse = 1;
        addRipple(x, y, 0.45);
        if (lotusTaps >= 5) {
          lotusTaps = 0;
          setRose(roseTarget < 0.5);
          addRipple(l.x, l.y, 1.1);
        }
        return;
      }
    }
    addRipple(x, y, 1);
    const R = Math.max(W, H) * 0.34;
    for (const k of koi) {
      const dx = k.x - x, dy = k.y - y, d = Math.hypot(dx, dy);
      if (d < R) {
        k.flee = [dx / (d || 1), dy / (d || 1)];
        k.scatterUntil = time + rand(1.2, 1.9);
      }
    }
    for (const p of [...pads, ...petals]) {
      const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1;
      const f = Math.max(0, 1 - d / (R * 0.8)) * (reduced ? 10 : 34);
      p.vx += (dx / d) * f;
      p.vy += (dy / d) * f;
    }
  }

  // pointer position inside the pond (the page can be scrolled)
  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  canvas.addEventListener('pointermove', (e) => {
    [pointer.x, pointer.y] = local(e);
    pointer.touch = e.pointerType !== 'mouse';
    if (!pointer.touch || pointer.down) pointer.t = time;
  });
  canvas.addEventListener('pointerdown', (e) => {
    [pointer.x, pointer.y] = local(e);
    pointer.down = { x: pointer.x, y: pointer.y, t: performance.now() };
    pointer.touch = e.pointerType !== 'mouse';
  });
  canvas.addEventListener('pointerup', (e) => {
    const d = pointer.down;
    pointer.down = null;
    const [x, y] = local(e);
    if (d && Math.hypot(x - d.x, y - d.y) < 14 && performance.now() - d.t < 600) tap(x, y);
  });
  canvas.addEventListener('pointercancel', () => (pointer.down = null));
  canvas.addEventListener('pointerleave', () => (pointer.t = -99));
  let lastSize = '';
  new ResizeObserver(() => {
    const size = `${canvas.clientWidth}x${canvas.clientHeight}`;
    if (size !== lastSize && lastSize) resize();
    lastSize = size;
  }).observe(canvas);

  // pills: a few koi carry little tags (LinkedIn, and jumps to page sections)
  PILLS.forEach((p, i) => {
    const k = koi.find((q) => q.m.name === p.koi) || koi[i];
    const a = makePill(p);
    a.addEventListener('pointerenter', () => (k.hold = true));
    a.addEventListener('pointerleave', () => (k.hold = false));
    a.addEventListener('focus', () => (k.hold = true));
    a.addEventListener('blur', () => (k.hold = false));
    k.pill = a;
    k.depth = Math.min(k.depth, 0.35); // tagged koi swim near the surface
  });
  koi.sort((a, b) => b.depth - a.depth);

  // ---------------------------------------------------------------- simulation
  // the welcome words in world coordinates, padded by a margin
  function textZone(pad) {
    if (!textRect) return null;
    return { l: textRect.l - pad, r: textRect.r + pad, t: textRect.t - pad, b: textRect.b + pad };
  }
  const pondBottom = () => Math.max(H, world.shoreY - unit * 0.5);

  function newTarget(k) {
    const m = unit * 0.7;
    if (k.pill) {
      // tag-carrying koi cruise around the words so their tags stay readable
      const z = textZone(unit * 0.35);
      k.target = [rand(m, W - m), rand(m, H - m)]; // fallback if the pond is mostly words
      for (let i = 0; i < 12; i++) {
        const t = [rand(m, W - m), rand(m, H - m)];
        if (!z || t[0] < z.l || t[0] > z.r || t[1] < z.t || t[1] > z.b) {
          k.target = t;
          break;
        }
      }
      k.retarget = time + rand(7, 15);
      return;
    }
    if (Math.random() < 0.35) {
      // drift under the welcome text now and then
      k.target = [W * 0.5 + rand(-0.28, 0.28) * W, H * 0.5 + rand(-0.12, 0.12) * H];
    } else {
      // pick somewhere well across the pond, so each leg is a long arc;
      // most legs stay in the lively landing pond, some roam the still water
      const yMax = Math.random() < 0.55 ? H - m : pondBottom() - m;
      let best = null, bestD = -1;
      for (let i = 0; i < 4; i++) {
        const t = [rand(m, W - m), rand(m, yMax)];
        const d = Math.hypot(t[0] - k.x, t[1] - k.y);
        if (d > bestD) { best = t; bestD = d; }
      }
      k.target = best;
    }
    k.retarget = time + rand(9, 18);
  }

  function stepKoi(dt, motion) {
    const pwy = pointer.y + scrollY;
    const gathering = time - pointer.t < (pointer.touch ? 2.5 : 6) && pwy < world.shoreY;
    for (const k of koi) {
      const L = unit * k.scale;
      if (!k.target || time > k.retarget || Math.hypot(k.target[0] - k.x, k.target[1] - k.y) < L * 1.2) newTarget(k);
      let dx = k.target[0] - k.x, dy = k.target[1] - k.y;
      let d = Math.hypot(dx, dy) || 1;
      let vx = dx / d, vy = dy / d;
      let targetSpeed = L * 0.22;

      const scattering = time < k.scatterUntil;
      if (gathering && !scattering) {
        k.orbit += dt * 0.35;
        const ox = pointer.x + Math.cos(k.orbit) * L * k.orbitR;
        const oy = pwy + Math.sin(k.orbit) * L * k.orbitR;
        const cx = ox - k.x, cy = oy - k.y, cd = Math.hypot(cx, cy) || 1;
        vx = vx * 0.25 + (cx / cd) * 1.6;
        vy = vy * 0.25 + (cy / cd) * 1.6;
        targetSpeed = L * clamp(cd / L, 0.14, 0.42);
        if (cd < L * 0.5 && Math.random() < dt * 0.18) {
          addRipple(k.x + Math.cos(k.angle) * L * 0.4, k.y + Math.sin(k.angle) * L * 0.4, 0.22);
        }
      }
      // gentle meander
      // a slowly wandering drift direction in pond space (not relative to the
      // fish's own heading, which would keep it turning in circles)
      const drift = k.seed + time * 0.06 + Math.sin(time * 0.11 + k.seed * 2) * 1.2;
      vx += Math.cos(drift) * 0.3;
      vy += Math.sin(drift) * 0.3;

      // personal space
      for (const o of koi) {
        if (o === k) continue;
        const sx = k.x - o.x, sy = k.y - o.y, sd = Math.hypot(sx, sy);
        const r = L * 0.9;
        if (sd < r && sd > 0) {
          const w = (1 - sd / r) ** 2 * (Math.abs(k.depth - o.depth) < 0.4 ? 1.6 : 0.6);
          vx += (sx / sd) * w;
          vy += (sy / sd) * w;
        }
      }
      // tag carriers steer out of the welcome words
      if (k.pill) {
        const z = textZone(L * 0.3);
        if (z && k.x > z.l && k.x < z.r && k.y > z.t && k.y < z.b) {
          const cy = (z.t + z.b) / 2;
          const up = k.y < cy ? -1 : 1;
          const depth = Math.min(k.y - z.t, z.b - k.y) / ((z.b - z.t) / 2);
          vy += up * (1.2 + depth * 1.8);
        }
      }
      // stay in the pond
      const m = L * 1.1;
      const edge = (d) => Math.max(0, 1 - d / m) ** 2 * 3;
      vx += edge(k.x) - edge(W - k.x);
      vy += edge(k.y) - edge((k.pill ? H : pondBottom()) - k.y);

      if (scattering) {
        vx = vx * 0.25 + k.flee[0] * 2.5;
        vy = vy * 0.25 + k.flee[1] * 2.5;
        targetSpeed = L * 1.15;
      }
      if (k.hold) targetSpeed = L * 0.05;

      // low-pass the steering so small nudges never become sudden turns
      if (k.sx === undefined) { k.sx = Math.cos(k.angle); k.sy = Math.sin(k.angle); }
      const follow = Math.min(1, dt * (scattering ? 6 : 1.1));
      k.sx += (vx - k.sx) * follow;
      k.sy += (vy - k.sy) * follow;
      const want = Math.atan2(k.sy, k.sx);
      const diff = wrapAngle(want - k.angle);
      // turning is tied to speed so a koi never turns tighter than ~2/3 of its
      // body length: every change of direction is a round, unhurried arc
      const maxTurn = (scattering ? 2.6 : clamp(k.speed / (L * 0.65), 0.15, 0.5)) * (reduced ? 0.6 : 1);
      const targetAng = clamp(diff * (scattering ? 1.4 : 0.55), -maxTurn, maxTurn);
      k.angVel += (targetAng - k.angVel) * Math.min(1, dt * (scattering ? 3 : 1.4));
      k.angle = wrapAngle(k.angle + k.angVel * dt * motion);
      k.speed += (targetSpeed - k.speed) * Math.min(1, dt * (scattering ? 5 : 0.8));
      const sp = k.speed * motion;
      k.x += Math.cos(k.angle) * sp * dt;
      k.y += Math.sin(k.angle) * sp * dt;
      k.phase += dt * motion * (1.6 + (k.speed / L) * 9);
      k.finT += dt * motion * (0.8 + (k.speed / L) * 2);
      k.amp = (0.04 + Math.min(0.04, (k.speed / L) * 0.06)) * (reduced ? 0.6 : 1);
      const curve = clamp(k.angVel / Math.max(k.speed, L * 0.25), -0.7 / L, 0.7 / L);
      k.curve = (k.curve ?? curve) + (curve - (k.curve ?? curve)) * Math.min(1, dt * 4);
      k.L = L;
    }
  }

  function stepFloating(dt, motion) {
    for (const p of pads) {
      const t = time * 0.06 + p.seed;
      const ax = (p.hx + Math.sin(t) * p.size * 0.35 - p.x) * 0.02 + Math.cos(t * 1.7) * 1.2;
      const ay = (p.hy + Math.cos(t * 0.8) * p.size * 0.3 - p.y) * 0.02 + Math.sin(t * 1.3) * 1.2;
      p.vx = (p.vx + ax * dt * 8) * Math.pow(0.55, dt);
      p.vy = (p.vy + ay * dt * 8) * Math.pow(0.55, dt);
      p.x += p.vx * dt * motion;
      p.y += p.vy * dt * motion;
      p.rot += Math.sin(time * 0.05 + p.seed) * 0.03 * dt * motion;
    }
    for (const l of lotus) {
      const p = l.pad;
      const ox = p.size * 0.3, oy = -p.size * 0.16;
      const c = Math.cos(p.rot), s = Math.sin(p.rot);
      l.x = p.x + ox * c - oy * s;
      l.y = p.y + ox * s + oy * c;
      l.rot += Math.sin(time * 0.07 + l.seed) * 0.02 * dt * motion;
      l.pulse = Math.max(0, l.pulse - dt * 1.6);
    }
    for (const p of petals) {
      p.dir += Math.sin(time * 0.1 + p.seed) * 0.08 * dt;
      const base = p.size * 0.12;
      const tx = Math.cos(p.dir) * base, ty = Math.sin(p.dir) * base;
      p.vx += (tx - p.vx) * Math.min(1, dt * 0.6);
      p.vy += (ty - p.vy) * Math.min(1, dt * 0.6);
      p.x += p.vx * dt * motion;
      p.y += p.vy * dt * motion;
      p.rot += p.vr * dt * motion + p.vx * 0.0006;
      const m = p.size;
      if (p.x < -m) p.x = W + m;
      if (p.x > W + m) p.x = -m;
      const pb = Math.max(H, world.shoreY - m);
      if (p.y < -m) p.y = pb;
      if (p.y > pb) p.y = -m;
    }
  }

  // ---------------------------------------------------------------- render
  function drawKoi(pal, shadow) {
    const P = progKoi;
    gl.useProgram(P.p);
    gl.bindVertexArray(koiMesh);
    gl.uniform2f(P.u.uRes, W, H);
    gl.uniform3fv(P.u.uDeep, pal.deep);
    gl.uniform3fv(P.u.uLight, pal.light);
    gl.uniform3fv(P.u.uShadowCol, pal.shadow);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(P.u.uTex, 0);
    const sy = scrollY;
    for (const k of koi) {
      const L = k.L * (1 - k.depth * 0.1);
      const Wd = L * (k.m.h / k.m.w);
      if (k.y - sy < -L || k.y - sy > H + L) continue;
      gl.bindTexture(gl.TEXTURE_2D, k.tex);
      gl.uniform2f(P.u.uPos, k.x, k.y - sy);
      gl.uniform2f(P.u.uDir, Math.cos(k.angle), Math.sin(k.angle));
      gl.uniform2f(P.u.uSize, L, Wd);
      gl.uniform1f(P.u.uPhase, k.phase);
      gl.uniform1f(P.u.uAmp, k.amp);
      gl.uniform1f(P.u.uCurve, k.curve);
      gl.uniform1f(P.u.uFinT, k.finT);
      gl.uniform1f(P.u.uBodyHalf, k.m.bodyHalf);
      gl.uniform1f(P.u.uTailStart, k.m.tailStart);
      gl.uniform1f(P.u.uSpine, k.m.spine);
      gl.uniform1f(P.u.uDepth, k.depth);
      if (shadow) {
        const off = unit * (0.06 + k.depth * 0.02 + (1 - k.depth) * 0.1);
        gl.uniform2f(P.u.uOffset, off * 0.55, off);
        gl.uniform1f(P.u.uShadow, pal.shadowAmt * (1 - k.depth * 0.5));
      } else {
        gl.uniform2f(P.u.uOffset, 0, 0);
        gl.uniform1f(P.u.uShadow, 0);
      }
      gl.drawElements(gl.TRIANGLES, koiCount, gl.UNSIGNED_SHORT, 0);
    }
  }

  function drawSprites(items, pal, shadow) {
    const P = progSprite;
    gl.useProgram(P.p);
    gl.bindVertexArray(quad);
    gl.uniform2f(P.u.uRes, W, H);
    gl.uniform3fv(P.u.uLight, pal.light);
    gl.uniform3fv(P.u.uShadowCol, pal.shadow);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(P.u.uTex, 0);
    const sy = scrollY;
    for (const it of items) {
      const f = it.f;
      if (!f || it.y - sy < -it.size || it.y - sy > H + it.size) continue;
      const pulse = it.pulse ? Math.sin(it.pulse * Math.PI) * 0.08 : 0;
      const s = it.size * (1 + pulse);
      const aspect = f.w / f.h;
      const w = aspect >= 1 ? s : s * aspect, h = aspect >= 1 ? s / aspect : s;
      gl.bindTexture(gl.TEXTURE_2D, f.tex);
      gl.uniform2f(P.u.uPos, it.x, it.y - sy);
      gl.uniform2f(P.u.uSize, w, h);
      gl.uniform1f(P.u.uRot, it.rot);
      gl.uniform1f(P.u.uGlow, (it.pulse || 0) * 0.25);
      gl.uniform1f(P.u.uGrow, shadow ? 1.25 : 1);
      if (shadow) {
        const lift = { bridge: 0.1, pagoda: 0.07, boulder: 0.1, shore: 0.05, stone: 0.04 }[it.kind] ?? 0.09;
        const off = Math.min(h, w) * lift + 6;
        gl.uniform2f(P.u.uOffset, off * 0.6, off);
        gl.uniform1f(P.u.uShadow, pal.shadowAmt * (it.kind ? 1.15 : 0.85));
      } else {
        gl.uniform2f(P.u.uOffset, 0, 0);
        gl.uniform1f(P.u.uShadow, 0);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  const rippleData = new Float32Array(S.MAX_RIPPLES * 4);

  function render(pal) {
    // 1. underwater scene
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFB);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(progFloor.p);
    gl.bindVertexArray(fsTri);
    const U = progFloor.u;
    gl.uniform2f(U.uRes, W, H);
    gl.uniform1f(U.uDpr, dpr);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, floorTex.tex);
    gl.uniform1i(U.uFloor, 0);
    gl.uniform4fv(U.uFloorRect, floorRect);
    gl.uniform1f(U.uFloorRot, floorRot);
    gl.uniform1f(U.uTime, water);
    gl.uniform3fv(U.uDeep, pal.deep);
    gl.uniform1f(U.uDepthMix, pal.depthMix);
    gl.uniform1f(U.uFloorLight, pal.floorLight);
    gl.uniform3fv(U.uCausticCol, pal.caustic);
    gl.uniform1f(U.uCaustic, pal.causticAmt);
    gl.uniform1f(U.uScroll, scrollY);
    gl.uniform1f(U.uShoreY, world.shoreY);
    gl.uniform3fv(U.uLand, pal.land);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    // keep the water mask in alpha untouched while drawing fish and shadows
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    drawKoi(pal, true);
    drawKoi(pal, false);
    drawSprites([...pads, ...lotus, ...petals], pal, true);

    // 2. water surface
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    const V = progWater.u;
    gl.useProgram(progWater.p);
    gl.bindVertexArray(fsTri);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.uniform1i(V.uScene, 0);
    gl.uniform2f(V.uRes, W, H);
    gl.uniform1f(V.uDpr, dpr);
    gl.uniform1f(V.uTime, water);
    gl.uniform1f(V.uAmbient, reduced ? 0.25 : 1);
    rippleData.fill(0);
    ripples.forEach((r, i) => {
      rippleData.set([r.x, r.y - scrollY, water - r.t0, r.s], i * 4);
    });
    gl.uniform4fv(V.uRipples, rippleData);
    gl.uniform3fv(V.uSurface, pal.surface);
    gl.uniform1f(V.uSurfaceMix, pal.surfaceMix);
    gl.uniform3fv(V.uSpecCol, pal.spec);
    gl.uniform1f(V.uSpec, pal.specAmt);
    gl.uniform2f(V.uMoon, moon.x, moon.y - scrollY);
    gl.uniform1f(V.uScroll, scrollY);
    gl.uniform2f(V.uStill, world.stillA, world.stillB);
    gl.uniform1f(V.uMoonR, moon.r);
    gl.uniform1f(V.uDay, dayT);
    gl.uniform1f(V.uMoonPulse, reduced ? 0 : (Math.sin(time * 0.8) * 0.5 + 0.5) * 0.25);
    gl.uniform3fv(V.uVignette, pal.vignette);
    gl.uniform1f(V.uVignetteAmt, pal.vigAmt);
    // the water is fixed behind the whole page: the calm patch follows the
    // welcome words as they scroll away, and a soft veil settles over the
    // pond while reading the sections below
    const sy = scrollY;
    if (textRect) gl.uniform4f(V.uCalm, (textRect.l + textRect.r) / 2, (textRect.t + textRect.b) / 2 - sy, (textRect.r - textRect.l) * 0.62, (textRect.b - textRect.t) * 0.85);
    gl.uniform1f(V.uVeil, clamp(sy / (H * 0.8), 0, 1));
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 3. the garden: rocks on the pebbles and the shore, then things floating
    //    on the water, the bridge above them, and the pagoda
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (garden.ready) {
      const ground = [...garden.stones, ...garden.shore, ...garden.boulders];
      drawSprites(ground, pal, true);
      drawSprites(ground, pal, false);
    }
    drawSprites(petals, pal, false);
    drawSprites(pads, pal, false);
    drawSprites(lotus, pal, false);
    if (garden.ready) {
      const above = [garden.bridge, garden.pagoda].filter(Boolean);
      drawSprites(above, pal, true);
      drawSprites(above, pal, false);
    }
  }

  const placed = [];
  let pillsAway = false;
  function placePills() {
    placed.length = 0;
    // tags belong to the pond's front page; they slip away once you scroll
    const away = scrollY > H * 0.35;
    if (away !== pillsAway) {
      pillsAway = away;
      pillLayer.classList.toggle('away', away);
    }
    if (away) return;
    const sy = scrollY;
    for (const k of koi) {
      if (!k.pill) continue;
      if (!k.pillW) {
        k.pillW = k.pill.offsetWidth || 90;
        k.pillH = k.pill.offsetHeight || 24;
      }
      // the tag rides on the koi's back, a little behind the head, and
      // follows the body as it bends through a turn
      const L = k.L * (1 - k.depth * 0.1);
      const along = 0.38; // fraction of the body from the nose
      const c = Math.cos(k.angle), sn = Math.sin(k.angle);
      const lat = (k.curve || 0) * (along * L) ** 2 * 0.5;
      let x = k.x + c * (0.5 - along) * L - sn * lat;
      let y = k.y - sy + sn * (0.5 - along) * L + c * lat;
      x = clamp(x, k.pillW / 2 + 6, W - k.pillW / 2 - 6);
      y = clamp(y, k.pillH / 2 + 6, H - k.pillH / 2 - 6);
      // tilt gently with the fish, never past what is comfortable to read
      let tilt = k.angle;
      if (tilt > Math.PI / 2) tilt -= Math.PI;
      if (tilt < -Math.PI / 2) tilt += Math.PI;
      tilt = clamp(tilt, -0.45, 0.45) * 0.6;
      k.pill.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${tilt.toFixed(3)}rad)`;
      // stay out of the welcome words, and if two tagged koi cross, the later
      // tag ducks under for a moment instead of leaving its fish
      const overText = textRect && x > textRect.l && x < textRect.r && y + sy > textRect.t && y + sy < textRect.b;
      const overPill = placed.some((o) => Math.abs(x - o.x) < (k.pillW + o.w) / 2 + 4 && Math.abs(y - o.y) < (k.pillH + o.h) / 2 + 2);
      const over = overText || overPill;
      if (over !== k.pillHidden) {
        k.pillHidden = over;
        k.pill.classList.toggle('hide', over);
      }
      if (!over) placed.push({ x, y, w: k.pillW, h: k.pillH });
    }
  }


  // adaptive resolution: drop pixel density if frames run long
  let slowFrames = 0, frameCount = 0;
  function adapt(ms) {
    frameCount++;
    if (frameCount < 60) return;
    slowFrames = ms > 24 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 45 && quality > 0.55) {
      quality = Math.max(0.55, quality - 0.15);
      slowFrames = 0;
      resize();
    }
  }

  let raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const ms = now - last;
    const dt = Math.min(0.05, ms / 1000);
    last = now;
    const motion = reduced ? 0.3 : 1;
    time += dt;
    water += dt * (reduced ? 0.15 : 1);
    const fade = dt / (reduced ? 0.4 : 2.4);
    dayT = dayTarget > dayT ? Math.min(dayTarget, dayT + fade) : Math.max(dayTarget, dayT - fade);
    roseT = roseTarget > roseT ? Math.min(roseTarget, roseT + fade) : Math.max(roseTarget, roseT - fade);
    const ease = (t) => t * t * (3 - 2 * t);
    const pal = lastPal = mixPal(mixPal(PAL.night, PAL.day, ease(dayT)), mixPal(PAL.roseNight, PAL.roseDay, ease(dayT)), ease(roseT));

    while (ripples.length && water - ripples[0].t0 > 7) ripples.shift();
    stepKoi(dt, motion);
    stepFloating(dt, motion);
    render(pal);
    placePills();
    adapt(ms);
  }

  // only animate while the pond is on screen and the tab is visible
  let running = true;
  function updateRunning() {
    const should = !document.hidden;
    if (should === running) return;
    running = should;
    if (should) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else cancelAnimationFrame(raf);
  }
  document.addEventListener('visibilitychange', updateRunning);

  resize();
  new ResizeObserver(() => layoutWorld()).observe(document.body);
  document.fonts?.ready.then(() => {
    koi.forEach((k) => (k.pillW = 0));
    resize();
  });
  // let the koi settle into natural poses before the first paint
  for (let i = 0; i < 30; i++) stepKoi(1 / 30, 1);
  raf = requestAnimationFrame((t) => {
    last = t;
    frame(t);
    canvas.classList.add('ready');
    koi.forEach((k) => k.pill && k.pill.classList.add('on'));
  });

  // small hook for testing in the browser console
  window.__pond = {
    tap,
    setDay,
    setRose,
    get moon() { return { ...moon, y: moon.y - scrollY }; },
    get world() { return { ...world }; },
    get state() { return { dayT, roseT, pal: lastPal }; },
    get lotus() { return lotus.map((l) => ({ x: l.x, y: l.y })); },
    get koi() { return koi.map((k) => ({ x: k.x, y: k.y, angle: k.angle, angVel: k.angVel, speed: k.speed, L: k.L, sx: k.sx, sy: k.sy, target: k.target, pill: !!k.pill })); },
  };
}
