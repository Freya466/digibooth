// ?debug: a test panel for the landing scene on a real device (built to chase iPad-only streaks).
// It reports what the device's graphics chip can do, tests the noise formula the scene's shaders used to rely on,
// and switches one suspect effect at a time (each switch is a URL setting the harness or stage reads; Apply reloads).
// It changes nothing unless the page is opened with ?debug.

const SWITCHES = [
  { key: 'bare', label: 'Page layers over the scene', options: [['', 'shown (normal)'], ['1', 'hidden (tags, corners, caption, switcher)']] },
  { key: 'bg', label: 'Background colour', options: [['', 'normal'], ['pink', 'bright pink']] },
  { key: 'depth', label: 'Depth buffer', options: [['', 'float (normal)'], ['24', '24-bit'], ['msaa', 'multisampled']] },
  { key: 'clear', label: 'Clearing each frame', options: [['', 'normal'], ['strict', 'forced full clear']] },
  { key: 'shadow', label: 'Shadows', options: [['', 'soft (normal)'], ['hard', 'hard'], ['off', 'off']] },
  { key: 'post', label: 'Lens effects (blur, shading, grain, colour)', options: [['', 'on (normal)'], ['off', 'all off']] },
  { key: 'lens', label: 'One lens effect off', options: [['', 'none'], ['maxBlur:0', 'focus blur'], ['ao:0', 'contact shading'], ['edgeLine:0', 'edge lines'], ['grain:0', 'film grain'], ['hazeAmount:0', 'haze']] },
  { key: 'normal', label: 'Paper grain bumps', options: [['', 'on (normal)'], ['off', 'off']] },
  { key: 'flat', label: 'Lighting', options: [['', 'on (normal)'], ['1', 'off (flat colours)']] },
  { key: 'aniso', label: 'Texture sharpening at angles', options: [['', 'max (normal)'], ['1', 'off']] },
  { key: 'mips', label: 'Texture smoothing (mipmaps)', options: [['', 'on (normal)'], ['off', 'off']] },
  { key: 'bias', label: 'Shadow offset', options: [['', 'normal'], ['3', '3×'], ['10', '10×']] },
  { key: 'smap', label: 'Shadow detail', options: [['', '4096 (normal)'], ['2048', '2048'], ['1024', '1024']] },
  { key: 'pr', label: 'Pixel density', options: [['', 'normal'], ['1', '1×'], ['2', '2×']] },
  { key: 'live', label: 'Printed pictures', options: [['', 'pre-baked (normal)'], ['1', 'drawn on this device']] },
];

// Draws a noise formula into a 64×64 target on the GPU and counts how many different values it gives along a row
// and down a column. A healthy formula varies both ways; the iPad streak theory is a formula that loses one axis.
function noiseTest(gl, body) {
  const vs = '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
  const fs = `#version 300 es\nprecision highp float; out vec4 o;\n${body}\nvoid main(){ float v = noise(gl_FragCoord.xy + vec2(300.0, 200.0)); o = vec4(v, v, v, 1.0); }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return 'shader failed';
  const N = 64, tex = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.viewport(0, 0, N, N); gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const px = new Uint8Array(N * N * 4); gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const row = new Set(), col = new Set();
  for (let i = 0; i < N; i++) { row.add(px[(10 * N + i) * 4]); col.add(px[(i * N + 10) * 4]); }
  return `${row.size} across, ${col.size} down (of 64)`;
}

function deviceReport() {
  const lines = [];
  const c = document.createElement('canvas'), gl = c.getContext('webgl2');
  if (!gl) return ['WebGL 2: not available'];
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  lines.push(`GPU: ${dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)}`);
  const p = (t, q) => { const f = gl.getShaderPrecisionFormat(t, q); return `${f.precision} bits (range 2^${f.rangeMax})`; };
  lines.push(`highp float: fragment ${p(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)}, vertex ${p(gl.VERTEX_SHADER, gl.HIGH_FLOAT)}`);
  lines.push(`mediump float (fragment): ${p(gl.FRAGMENT_SHADER, gl.MEDIUM_FLOAT)}`);
  lines.push(`Max texture: ${gl.getParameter(gl.MAX_TEXTURE_SIZE)}, max samples: ${gl.getParameter(gl.MAX_SAMPLES)}`);
  const ext = ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear', 'EXT_texture_filter_anisotropic', 'EXT_float_blend'];
  lines.push('Extensions: ' + ext.map((e) => `${e.replace(/^(EXT|OES)_/, '')} ${gl.getExtension(e) ? 'yes' : 'no'}`).join(', '));
  try {
    lines.push('Old noise (kit original): ' + noiseTest(gl, 'float noise(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }'));
    lines.push('New noise (installed fix): ' + noiseTest(gl, 'float noise(vec2 p){ vec2 q = mod(floor(p), 16.0); return mod(q.x * 7.0 + q.y * 11.0 + q.x * q.y * 3.0, 256.0) / 256.0; }'));
    lines.push('Sine hash: ' + noiseTest(gl, 'float noise(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }'));
  } catch (e) { lines.push('Noise test failed: ' + e.message); }
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return lines;
}

export async function mountDebug(container, H) {
  const Q = new URLSearchParams(location.search);
  const caches_ = await (self.caches?.keys?.() ?? Promise.resolve([])).catch(() => []);
  const r = H.renderer;
  const info = [
    `App: ${caches_.filter((k) => k.startsWith('digibooth-')).join(', ') || 'no offline copy'} (panel build 1.5.13)`,
    `Screen ${screen.width}×${screen.height}, window ${innerWidth}×${innerHeight}, device pixels ${devicePixelRatio}, drawing at ${r.getPixelRatio()}`,
    `Shadow map ${H.renderer.shadowMap.enabled ? 'on' : 'off'}, settings: ${[...Q].filter(([k]) => k !== 'debug').map(([k, v]) => v ? `${k}=${v}` : k).join(' ') || 'normal'}`,
    ...deviceReport(),
    navigator.userAgent,
  ];

  const box = document.createElement('div');
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Scene test panel');
  box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;max-width:min(420px,calc(100vw - 16px));max-height:70vh;overflow:auto;' +
    'background:rgba(255,255,255,.96);color:#111;font:13px/1.35 system-ui,sans-serif;padding:10px 12px;border-radius:10px;box-shadow:0 4px 20px rgba(0,0,0,.35)';
  const head = document.createElement('div');
  head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:600';
  head.innerHTML = '<span>Scene test panel</span>';
  const fold = document.createElement('button'); fold.type = 'button'; fold.textContent = 'Hide';
  const body = document.createElement('div');
  fold.onclick = () => { body.hidden = !body.hidden; fold.textContent = body.hidden ? 'Show' : 'Hide'; };
  head.append(fold); box.append(head, body);

  const help = document.createElement('p');
  help.style.margin = '6px 0';
  help.textContent = 'Change one setting and tap Apply. Then turn the view down to the floor and back up, and look for streaks. Set it back before the next one.';
  body.append(help);

  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:1fr auto;gap:4px 8px;align-items:center';
  const selects = {};
  for (const s of SWITCHES) {
    const lab = document.createElement('label'); lab.textContent = s.label; lab.htmlFor = 'dbg-' + s.key;
    const sel = document.createElement('select'); sel.id = 'dbg-' + s.key;
    const flag = s.key === 'live' || s.key === 'bare';
    const cur = flag ? (Q.has(s.key) ? '1' : '') : (Q.get(s.key) ?? '');
    for (const [v, t] of s.options) { const o = new Option(t, v); o.selected = v === cur; sel.add(o); }
    selects[s.key] = sel; grid.append(lab, sel);
  }
  body.append(grid);

  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;margin:8px 0;flex-wrap:wrap';
  const btn = (t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.style.cssText = 'padding:6px 10px;font:inherit'; b.onclick = fn; row.append(b); return b; };
  btn('Apply', () => {
    const q = new URLSearchParams(); q.set('debug', '');
    const theme = document.documentElement.dataset.theme; if (theme) q.set('theme', theme);
    for (const [k, sel] of Object.entries(selects)) if (sel.value) q.set(k, k === 'live' || k === 'bare' ? '' : sel.value);
    location.replace(location.pathname + '?' + q.toString().replace(/=(&|$)/g, '$1') + location.hash);
  });
  btn('Reset all', () => { for (const sel of Object.values(selects)) sel.value = ''; });
  const copy = btn('Copy report', async () => {
    const text = info.join('\n');
    try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; }
    catch { pre.focus(); getSelection().selectAllChildren(pre); copy.textContent = 'Selected: copy it'; }
  });
  body.append(row);

  const pre = document.createElement('pre'); pre.tabIndex = 0;
  pre.style.cssText = 'white-space:pre-wrap;word-break:break-word;font:11px/1.3 ui-monospace,monospace;margin:0;background:#f3f3f3;padding:6px;border-radius:6px';
  pre.textContent = info.join('\n');
  body.append(pre);

  for (const e of ['pointerdown', 'wheel', 'keydown', 'touchstart']) box.addEventListener(e, (ev) => ev.stopPropagation());
  document.body.append(box);
  // ?bare: hide every page element drawn over the scene, to test the browser's compositing of those layers
  let bare = null;
  if (Q.has('bare')) {
    bare = document.createElement('style');
    bare.textContent = '.stage-tags, .hero::after, .hero::before, .curl, [class*="switch"], .hero-caption, .entrance-caption { display: none !important; } .hero { isolation: auto !important; }';
    document.head.append(bare);
  }
  return () => { box.remove(); bare?.remove(); };
}
