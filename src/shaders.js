// All coordinates handed to shaders are CSS pixels, y pointing down.

const toClip = /* glsl */ `
vec4 toClip(vec2 p) {
  return vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;

export const fullscreenVS = /* glsl */ `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

// ---------------------------------------------------------------- floor
export const floorFS = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;       // css px
uniform float uDpr;
uniform sampler2D uFloor;
uniform vec4 uFloorRect; // offset.xy, size.xy (css px)
uniform float uFloorRot;  // 1 => texture turned 90deg (portrait screens)
uniform float uTime;
uniform vec3 uDeep;
uniform float uDepthMix;
uniform float uFloorLight;
uniform vec3 uCausticCol;
uniform float uCaustic;
uniform float uScroll;    // page scroll (css px): the ground is one long map
uniform float uShoreY;    // world y where the pond meets the pebble ground
uniform vec3 uLand;       // light on the dry ground (moonlit / daylight)
out vec4 o;

// the wavy line where water meets the pebble ground
float shoreAt(float x) {
  return uShoreY + sin(x * 0.011) * 22.0 + sin(x * 0.027 + 1.3) * 12.0;
}

// Classic trig-iteration water caustic, tuned soft.
float caustic(vec2 p, float t) {
  vec2 i = p;
  float c = 1.0;
  float inten = 0.005;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 4.0;
  c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 8.0), 0.0, 1.5);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 w = vec2(p.x, p.y + uScroll);            // world position
  vec2 uv = (w - uFloorRect.xy) / uFloorRect.zw;
  if (uFloorRot > 0.5) uv = vec2(uv.y, 1.0 - uv.x);

  // dry pebble ground beyond the shore: crisp, lit by moon or sun, a little
  // darker and wetter right at the water's edge
  float d = w.y - shoreAt(w.x);
  float waterMask = 1.0 - smoothstep(-6.0, 6.0, d);
  // soft focus and calmer contrast, so text on top stays easy to read
  vec3 dry = texture(uFloor, uv, 1.4).rgb;
  vec3 dryAvg = textureLod(uFloor, uv, 6.0).rgb;
  dry = mix(dryAvg, dry, 0.55);
  dry = mix(dry, vec3(dot(dry, vec3(0.333))), 0.3);
  dry *= uLand * mix(0.72, 1.0, smoothstep(0.0, 90.0, d));

  // pebbles sit under deep water: soften, calm the contrast, mute colour
  vec3 floorCol = texture(uFloor, uv, 2.6).rgb;
  vec3 local = textureLod(uFloor, uv, 6.0).rgb;
  floorCol = mix(local, floorCol, 0.45);
  floorCol = mix(floorCol, vec3(dot(floorCol, vec3(0.333))), 0.25);
  float c = caustic(w / 260.0 + vec2(2.0, 7.0), uTime * 0.35);
  c = c * 0.75 + caustic(w / 170.0 - vec2(3.0), uTime * 0.27 + 4.0) * 0.35;
  vec3 col = floorCol * uFloorLight + floorCol * uCausticCol * c * uCaustic;
  col = mix(col, uDeep, uDepthMix);
  // alpha carries the water mask to the surface pass
  o = vec4(mix(dry, col, waterMask), waterMask);
}`;

// ---------------------------------------------------------------- koi
export const koiVS = /* glsl */ `#version 300 es
precision highp float;
in vec2 aUV;
uniform vec2 uRes;
uniform vec2 uPos;      // css px, body centre
uniform vec2 uDir;      // heading unit vector
uniform vec2 uSize;     // length, width (css px) of the full image quad
uniform float uPhase;   // tail-beat phase
uniform float uAmp;     // tail-beat amplitude (fraction of length)
uniform float uCurve;   // turning curvature (1/px)
uniform float uFinT;    // fin sway clock
uniform float uBodyHalf;// body half-width as fraction of image height
uniform float uTailStart;
uniform float uSpine;   // spine row (fraction of image height)
uniform vec2 uOffset;   // extra offset (shadows)
out vec2 vUV;
out float vFin;
${toClip}

float lateral(float s) {
  float env = 0.12 + 0.88 * pow(s, 1.5);
  float l = uAmp * uSize.x * env * sin(uPhase - s * 5.5);
  float tail = smoothstep(uTailStart - 0.15, 1.0, s);
  l += uAmp * 0.6 * uSize.x * tail * sin(uPhase * 1.0 - s * 9.0 - 0.8);
  // a slow, constant sway of the veil tail, so it never looks frozen
  l += 0.022 * uSize.x * tail * tail * sin(uFinT * 2.4 - s * 6.5);
  float d = s * uSize.x;
  l += uCurve * d * d * 0.5;  // body trails along the arc it just swam
  return l;
}

void main() {
  float s = aUV.x;                       // 0 head .. 1 tail
  float yImg = (aUV.y - uSpine) * uSize.y; // + = image-down
  float vRel = abs(aUV.y - uSpine);
  float fin = smoothstep(uBodyHalf * 1.05, uBodyHalf * 2.4, vRel);
  vFin = fin;

  // fins breathe in and out, and lag a little behind the body
  float sway = sin(uFinT * 2.1 + s * 3.0 + sign(aUV.y - uSpine) * 0.9);
  yImg *= 1.0 + fin * 0.13 * sway;
  float finLag = fin * 0.035 * uSize.x * sin(uFinT * 1.7 + s * 2.0);

  float ds = 0.01;
  float l0 = lateral(s);
  float l1 = lateral(s + ds);
  vec2 T = normalize(vec2(-ds * uSize.x, l1 - l0));   // head -> tail
  vec2 N = vec2(T.y, -T.x);                            // image-down side
  vec2 spine = vec2((0.5 - s) * uSize.x, l0);
  vec2 local = spine + N * yImg + T * finLag;
  // rotate into heading (local +x forward, +y image-down mirrored to screen)
  vec2 world = vec2(local.x * uDir.x - local.y * uDir.y, local.x * uDir.y + local.y * uDir.x);
  gl_Position = toClip(uPos + world + uOffset);
  vUV = aUV;
}`;

export const koiFS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec3 uDeep;
uniform float uDepth;      // 0 near surface .. 1 deep
uniform vec3 uLight;       // ambient tint
uniform float uShadow;     // >0 => shadow pass, value is opacity
uniform vec3 uShadowCol;
in vec2 vUV;
in float vFin;
out vec4 o;
void main() {
  if (uShadow > 0.0) {
    vec2 e = min(vUV, 1.0 - vUV);
    float edge = smoothstep(0.0, 0.05, e.x) * smoothstep(0.0, 0.12, e.y);
    float a = texture(uTex, vUV, 2.5).a * uShadow * (1.0 - vFin * 0.55) * edge;
    o = vec4(uShadowCol * a, a);
    return;
  }
  vec4 t = texture(uTex, vUV);            // premultiplied
  vec3 c = t.rgb * uLight;
  c = mix(c, uDeep * t.a, 0.12 + uDepth * 0.3);
  o = vec4(c, t.a);
}`;

// ---------------------------------------------------------------- sprites (pads, lotus, petals)
export const spriteVS = /* glsl */ `#version 300 es
precision highp float;
in vec2 aUV;
uniform vec2 uRes;
uniform vec2 uPos;
uniform vec2 uSize;
uniform float uRot;
uniform vec2 uOffset;
uniform float uGrow;
out vec2 vUV;
out vec2 vQ;
${toClip}
void main() {
  vec2 q = (aUV - 0.5) * uSize * uGrow;
  float c = cos(uRot), s = sin(uRot);
  vec2 w = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  gl_Position = toClip(uPos + w + uOffset);
  vUV = (aUV - 0.5) * uGrow + 0.5;
  vQ = aUV;
}`;

export const spriteFS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec3 uLight;
uniform float uShadow;
uniform vec3 uShadowCol;
uniform float uGlow;
in vec2 vUV;
in vec2 vQ;
out vec4 o;
void main() {
  if (uShadow > 0.0) {
    vec2 e = min(vQ, 1.0 - vQ);
    float edge = smoothstep(0.0, 0.14, min(e.x, e.y));
    float a = texture(uTex, clamp(vUV, 0.0, 1.0), 2.6).a * uShadow * edge;
    o = vec4(uShadowCol * a, a);
    return;
  }
  vec4 t = texture(uTex, vUV);
  vec3 c = t.rgb * uLight + t.rgb * uGlow;
  o = vec4(c, t.a);
}`;

// ---------------------------------------------------------------- water surface composite
export const MAX_RIPPLES = 12;

export const waterFS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uAmbient;      // ambient wave strength
uniform vec4 uRipples[${MAX_RIPPLES}]; // x, y, age (s), strength
uniform vec3 uSurface;
uniform float uSurfaceMix;
uniform vec3 uSpecCol;
uniform float uSpec;
uniform vec2 uMoon;
uniform float uMoonR;
uniform float uDay;
uniform float uMoonPulse;
uniform vec3 uVignette;
uniform float uVignetteAmt;
uniform float uVeil;         // 0 on the pond front page .. 1 while reading below
uniform float uScroll;
uniform vec2 uStill;         // world y range over which the swell dies down
uniform vec4 uCalm;          // centre.xy, radii.xy of the welcome text
out vec4 o;

vec2 gradAt(vec2 p, float still) {
  vec2 g = vec2(0.0);
  // gentle ambient swell: a few long, slow, crossing waves
  float t = uTime;
  g += vec2(0.8, 0.6)  * cos(dot(p, vec2(0.8, 0.6)) / 90.0 + t * 0.55) * 0.55;
  g += vec2(-0.5, 0.86)* cos(dot(p, vec2(-0.5, 0.86)) / 63.0 + t * 0.71) * 0.38;
  g += vec2(0.96, -0.28)* cos(dot(p, vec2(0.96, -0.28)) / 41.0 - t * 0.9) * 0.22;
  g += vec2(0.2, 0.98) * cos(dot(p, vec2(0.2, 0.98)) / 27.0 + t * 1.2) * 0.12;
  g *= uAmbient * still;
  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    vec4 r = uRipples[i];
    if (r.w <= 0.0) continue;
    vec2 d = p - r.xy;
    float dist = length(d) + 1e-3;
    float front = r.z * 150.0;           // ring speed px/s
    float x = dist - front;
    float env = exp(-r.z * 0.9) * exp(-x * x / (2.0 * 55.0 * 55.0));
    env *= smoothstep(0.0, 30.0, dist);
    float slope = r.w * env * cos(x * 0.085) * 4.2;
    // trailing inner rings
    slope += r.w * exp(-r.z * 1.6) * exp(-pow(max(front - dist, 0.0) / 120.0, 2.0)) * step(dist, front) * cos(x * 0.11) * 0.9;
    g += slope * d / dist;
  }
  return g;
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 p = vec2(frag.x, uRes.y * uDpr - frag.y) / uDpr;
  vec4 here = texture(uScene, frag / uDpr / uRes);
  float wet = here.a;                    // 1 over water, 0 over the pebble ground
  vec3 land = here.rgb;
  // the lively landing pond gradually stills as you scroll down
  float still = 1.0 - 0.88 * smoothstep(uStill.x, uStill.y, p.y + uScroll);
  vec2 g = gradAt(p, still) * wet;

  // refraction of the floor + fish
  vec2 off = g * 5.0;
  vec2 uv = (frag / uDpr + vec2(off.x, -off.y)) / uRes;
  vec3 col = texture(uScene, uv).rgb;

  // milky / tinted surface layer
  col = mix(col, uSurface, uSurfaceMix);

  // soft sky highlights on wave slopes
  float h = clamp(dot(g, normalize(vec2(-0.45, -0.9))), 0.0, 3.0);
  col += uSpecCol * pow(h * 0.45, 3.0) * uSpec;

  // moon (night) / sun (day) reflection, wobbling with the surface
  vec2 mp = p + g * 9.0 - uMoon;
  mp.y *= 0.92;
  float md = length(mp);
  float disc = smoothstep(uMoonR, uMoonR * 0.82, md);
  float halo = exp(-md / (uMoonR * 1.6)) * 0.45 + exp(-md / (uMoonR * 5.0)) * 0.18;
  float streak = exp(-abs(mp.x) / (uMoonR * 0.9)) * exp(-max(mp.y, 0.0) / (uMoonR * 9.0)) * step(0.0, mp.y) * 0.12;
  vec3 moonCol = vec3(0.93, 0.97, 0.95);
  float night = 1.0 - uDay;
  col += moonCol * (disc * 0.75 + halo * (0.8 + uMoonPulse) + streak) * night;
  vec3 sunCol = vec3(1.0, 0.99, 0.93);
  float sunHalo = exp(-md / (uMoonR * 2.2)) * 0.35 + exp(-md / (uMoonR * 7.0)) * 0.12;
  col += sunCol * (sunHalo + smoothstep(uMoonR * 0.9, uMoonR * 0.4, md) * 0.25) * uDay * (1.0 + uMoonPulse * 0.6);

  // everything above is water; the pebble ground just shows through as is
  col = mix(land, col, wet);

  // a calm, softly hazed patch of water behind the welcome words
  vec2 cq = (p - uCalm.xy) / max(uCalm.zw, vec2(1.0));
  col = mix(col, uSurface, exp(-dot(cq, cq) * 1.6) * 0.28);

  col = mix(col, uSurface, uVeil * mix(0.3, 0.26, wet));

  // vignette
  vec2 q = (p / uRes - 0.5) * vec2(uRes.x / max(uRes.y, 1.0), 1.0);
  float v = smoothstep(0.35, 1.05, length(q) * 1.15);
  col = mix(col, uVignette, v * uVignetteAmt);

  col += (hash(frag + fract(uTime)) - 0.5) / 255.0;
  o = vec4(col, 1.0);
}`;
