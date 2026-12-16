// WebGL filter renderer. One shader handles every filter: a filter is just a
// set of numbers (see core/filters/index.json), optionally plus a LUT image.
// Used for the live preview, thumbnails and the full-resolution strip.

const VERTEX = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform sampler2D uSrc;
uniform sampler2D uLut;
uniform vec4 uCrop;      // xy = offset, zw = scale (normalized source coords)
uniform float uFlip;     // 1.0 mirrors horizontally
uniform vec2 uOutSize;
uniform float uExposure, uContrast, uSaturation, uWarmth, uTint, uFade;
uniform float uMono, uGlow, uGrain, uVignette, uLutMix, uSeed;
uniform vec3 uTone;

const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

vec2 srcUv(vec2 p) {
  p.x = mix(p.x, 1.0 - p.x, uFlip);
  return uCrop.xy + p * uCrop.zw;
}

// Standard 512x512 LUT: 8x8 tiles of 64x64, blue picks the tile.
vec3 applyLut(vec3 c) {
  float b = c.b * 63.0;
  vec2 q1 = vec2(mod(floor(b), 8.0), floor(floor(b) / 8.0));
  vec2 q2 = vec2(mod(ceil(b), 8.0), floor(ceil(b) / 8.0));
  vec2 t = 0.5 / 512.0 + (0.125 - 1.0 / 512.0) * c.rg;
  vec3 a = texture2D(uLut, q1 * 0.125 + t).rgb;
  vec3 d = texture2D(uLut, q2 * 0.125 + t).rgb;
  return mix(a, d, fract(b));
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = srcUv(vUv);
  vec3 c = texture2D(uSrc, uv).rgb;

  if (uGlow > 0.0) {
    // Glow radius: 0.6% of the output width, in source texture units.
    vec2 r = vec2(uCrop.z, uCrop.w * uOutSize.x / uOutSize.y) * 0.006;
    vec3 b = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.785398;
      vec2 o = vec2(cos(a), sin(a));
      b += texture2D(uSrc, uv + o * r).rgb + texture2D(uSrc, uv + o * r * 2.2).rgb;
    }
    b /= 16.0;
    c = 1.0 - (1.0 - c) * (1.0 - b * uGlow); // screen blend
  }

  c *= uExposure;
  c += vec3(uWarmth, uTint, -uWarmth) * 0.1;
  c = mix(vec3(dot(c, LUMA)), c, uSaturation);
  c = (c - 0.5) * uContrast + 0.5;
  c = clamp(c, 0.0, 1.0);
  c = mix(c, vec3(dot(c, LUMA)) * uTone, uMono);
  c = clamp(c, 0.0, 1.0);
  if (uLutMix > 0.0) c = mix(c, applyLut(c), uLutMix);
  c = uFade + c * (1.0 - uFade);

  vec2 d = vUv - 0.5;
  float v = 1.0 - smoothstep(0.35, 0.95, length(d * vec2(1.0, uOutSize.y / uOutSize.x)) * 1.15);
  c *= mix(1.0, v, uVignette);

  float n = hash(floor(vUv * uOutSize) + uSeed) - 0.5;
  c += n * uGrain * 0.35;

  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

export const DEFAULTS = {
  exposure: 1, contrast: 1, saturation: 1, warmth: 0, tint: 0, fade: 0,
  mono: 0, tone: [1, 1, 1], glow: 0, grain: 0, vignette: 0, lutMix: 1,
};

// Works out which part of the source to show so it fills the output
// (like CSS object-fit: cover), as normalized offset + scale.
export function coverCrop(srcW, srcH, outW, outH) {
  const src = srcW / srcH;
  const out = outW / outH;
  if (src > out) {
    const scale = out / src;
    return [(1 - scale) / 2, 0, scale, 1];
  }
  const scale = src / out;
  return [0, (1 - scale) / 2, 1, scale];
}

export class FilterRenderer {
  constructor({ canvas = document.createElement('canvas'), preserve = false } = {}) {
    this.canvas = canvas;
    const opts = { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: preserve };
    const gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
    if (!gl) throw new Error('WebGL is not available');
    this.gl = gl;
    this.program = this.#link(VERTEX, FRAGMENT);
    gl.useProgram(this.program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(this.program, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.u = {};
    for (const name of ['uSrc', 'uLut', 'uCrop', 'uFlip', 'uOutSize', 'uExposure', 'uContrast',
      'uSaturation', 'uWarmth', 'uTint', 'uFade', 'uMono', 'uGlow', 'uGrain', 'uVignette', 'uLutMix', 'uSeed', 'uTone']) {
      this.u[name] = gl.getUniformLocation(this.program, name);
    }
    this.srcTex = this.#texture();
    this.lutTex = this.#texture();
    gl.uniform1i(this.u.uSrc, 0);
    gl.uniform1i(this.u.uLut, 1);
    this.setFilter({});
  }

  #texture() {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    return tex;
  }

  #link(vs, fs) {
    const gl = this.gl;
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  // filter: a filter definition (settings). lut: a loaded image/canvas or null.
  setFilter(filter, lut = null) {
    const gl = this.gl;
    const f = { ...DEFAULTS, ...filter };
    gl.useProgram(this.program);
    gl.uniform1f(this.u.uExposure, f.exposure);
    gl.uniform1f(this.u.uContrast, f.contrast);
    gl.uniform1f(this.u.uSaturation, f.saturation);
    gl.uniform1f(this.u.uWarmth, f.warmth);
    gl.uniform1f(this.u.uTint, f.tint);
    gl.uniform1f(this.u.uFade, f.fade);
    gl.uniform1f(this.u.uMono, f.mono);
    gl.uniform3fv(this.u.uTone, f.tone);
    gl.uniform1f(this.u.uGlow, f.glow);
    gl.uniform1f(this.u.uGrain, f.grain);
    gl.uniform1f(this.u.uVignette, f.vignette);
    gl.uniform1f(this.u.uLutMix, lut ? f.lutMix : 0);
    if (lut) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.lutTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lut);
    }
  }

  // Draws `source` (video, image or canvas) filtered into this.canvas.
  render(source, { width, height, flip = false, crop, seed = 0 }) {
    const gl = this.gl;
    const srcW = source.videoWidth || source.naturalWidth || source.width;
    const srcH = source.videoHeight || source.naturalHeight || source.height;
    if (!srcW || !srcH) return false;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.useProgram(this.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);

    const [x, y, w, h] = crop ?? coverCrop(srcW, srcH, width, height);
    // Texture rows are flipped, so the crop's y offset is measured from the bottom.
    gl.uniform4f(this.u.uCrop, x, 1 - y - h, w, h);
    gl.uniform1f(this.u.uFlip, flip ? 1 : 0);
    gl.uniform2f(this.u.uOutSize, width, height);
    gl.uniform1f(this.u.uSeed, seed);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }

  dispose() {
    const gl = this.gl;
    gl.deleteTexture(this.srcTex);
    gl.deleteTexture(this.lutTex);
    gl.deleteProgram(this.program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
