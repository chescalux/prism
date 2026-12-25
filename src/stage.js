// stage: the shared 3D studio. Materials, light, a mirror floor, and sculptures made from real numbers.
import * as THREE from './three.module.min.js';
import { Reflector } from './Reflector.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
export { THREE, RoundedBoxGeometry };
export const AIR = { dark: 0x08080a, light: 0xdedcd8 };

export function makeRenderer(canvas) {
  let r; try { r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6)); r.toneMapping = THREE.ACESFilmicToneMapping; return r;
}
function brushed() { const n = 256, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) { let v = 128; for (let x = 0; x < n; x++) { v += (Math.random() * 255 - v) * .07; const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 118 + (v - 128) * .5 + Math.random() * 12; d[i + 3] = 255; } } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.4, 1.5); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
export function makeMaterials() {
  const M = p => new THREE.MeshPhysicalMaterial(p);
  return {
    platinum: M({ color: 0xd4d5d9, metalness: 1, roughness: .46, roughnessMap: brushed(), clearcoat: .3, clearcoatRoughness: .15 }),
    chrome: M({ color: 0xe6e7ea, metalness: 1, roughness: .09 }),
    graphite: M({ color: 0x5c5f67, metalness: .9, roughness: .3, clearcoat: .7, clearcoatRoughness: .12 }),
    glass: M({ color: 0x9da1a9, metalness: .1, roughness: .05, transparent: true, opacity: .26, clearcoat: 1, clearcoatRoughness: .03, side: THREE.DoubleSide, depthWrite: false }),
    ox: M({ color: 0x7d1f2e, metalness: .6, roughness: .24, clearcoat: 1, clearcoatRoughness: .06 }),
  };
}
/** Long softboxes in a dark room (or a bright one). Metal only looks like metal when it has something to reflect. */
export function makeEnv(renderer, light) {
  const s = new THREE.Scene(); s.background = new THREE.Color(light ? 0x9a9997 : 0x141518);
  const box = (w, h, x, y, z, v, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.material.color.set(c || 0xffffff).multiplyScalar(v); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(1.4, 13, -7, 2, 3, 11); box(.5, 11, -5.2, 2, 6, 7); box(1, 11, 7, 2, 4, 8); box(12, 1.1, 0, 7.5, 2, 9); box(9, 5, 2, 5, 9, light ? 2.6 : 1.7); box(4, 9, -4.5, 1, 9, light ? 1.4 : 1.1); box(5, 5, 6, 0, -7, 2.4); box(2.4, 8, -7, 0, -6, 2.2, 0x9a3a4a);
  if (light) { box(7, 9, 9, -2, 1, .05); box(7, 7, -5, -5, 7, .06); }
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, .015).texture; pm.dispose(); return t;
}
/** Polished floor: a half-size mirror, darkened, fading into the air with distance. */
export function makeFloor(size = 60, res = 640) {
  const shader = { name: 'floor', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, air: { value: new THREE.Color() }, eye: { value: new THREE.Vector3() }, amount: { value: .42 }, reach: { value: 19 } },
    vertexShader: 'uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vW;void main(){vUv=textureMatrix*vec4(position,1.);vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform vec3 air,eye;uniform float amount,reach;varying vec4 vUv;varying vec3 vW;
      void main(){vec2 u=vUv.xy/vUv.w;float d=distance(vW.xz,eye.xz);float b=.0035+.0007*d;float q=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;vec3 c=vec3(0.);for(int i=0;i<16;i++){float k=float(i);float a=k*2.39996+q;float s=sqrt((k+.5)/16.);c+=texture2D(tDiffuse,u+vec2(cos(a),sin(a)*1.7)*s*b).rgb;}c/=16.;
      float f=smoothstep(3.,reach,d);vec3 o=air+(toneMapping(c)-toneMapping(air))*amount*(1.-f);gl_FragColor=vec4(max(o,vec3(0.)),1.);
      #include <colorspace_fragment>
      }` };
  const f = new Reflector(new THREE.PlaneGeometry(size, size), { textureWidth: res, textureHeight: res, clipBias: .002, shader, multisample: 0 }); f.rotation.x = -Math.PI / 2; return f;
}
/** Words that live in the room, drawn once to a texture. */
export function makeWords(lines, { width = 1024, height = 512, scale = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = width; c.height = height; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  for (const l of lines) { x.globalAlpha = l.a ?? 1; x.font = `${l.w || 300} ${l.s}px Archivo, sans-serif`; try { x.fontStretch = l.wide === false ? 'normal' : 'expanded'; x.letterSpacing = (l.ls ?? 0) + 'px'; } catch {} x.fillText(l.t, l.x ?? 0, l.y); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width / 512 * scale, height / 512 * scale), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); return m;
}

/** Turns a calculator result into an object. Bars for something over time, stacked plates for where a price goes. */
export class Sculpture {
  constructor(mats) { this.group = new THREE.Group(); this.mats = mats; this.pool = []; this.labels = []; this.key = ''; this.unit = new RoundedBoxGeometry(1, 1, 1, 4, .045); this.plate = new THREE.Mesh(new RoundedBoxGeometry(8.6, .05, 2.9, 3, .02), mats.glass); this.plate.visible = false; this.group.add(this.plate); this.settled = false; }
  slot(i) { if (!this.pool[i]) { const m = new THREE.Mesh(this.unit, this.mats.platinum); m.scale.set(.01, .01, .01); m.userData = { to: { x: 0, y: 0, z: 0, w: .01, h: .01, d: .01 } }; this.pool[i] = m; this.group.add(m); } return this.pool[i]; }
  set(result, options, fmt, now) {
    const c = result.chart; let n = 0; this.labels = []; this.plate.visible = false; const put = (x, y, z, w, h, d, mat) => { const m = this.slot(n++), fresh = !m.visible || m.scale.x < .02; m.visible = true; m.material = this.mats[mat]; m.userData.to = { x, y: y + h / 2, z, w, h: Math.max(h, .012), d }; if (fresh) { m.position.set(x, y, z); m.scale.set(w, .012, d); } };
    if (c.kind === 'split') {
      const rows = c.rows.filter(r => !r.total), k = rows[0].values.length, sum = Math.max(...Array.from({ length: k }, (_, i) => rows.reduce((a, r) => a + Math.max(0, r.values[i]), 0)), 1e-6), cycle = ['graphite', 'glass', 'platinum', 'graphite', 'chrome', 'glass'];
      for (let i = 0; i < k; i++) { const x = k > 1 ? (i ? 1.55 : -1.55) : 0; let y = .04; rows.forEach((r, j) => { const v = Math.max(0, r.values[i]), h = v / sum * 3.1; if (h > .004) { const strong = r.strong || (j === rows.length - 1 && !rows.some(q => q.strong)); put(x, y, 0, 1.75 - (strong ? 0 : .0), h, 1.75, strong ? 'ox' : cycle[j % cycle.length]); this.labels.push({ p: new THREE.Vector3(x + (i ? .95 : -.95), y + h / 2, .87), side: i ? 'r' : 'l', t: i ? fmt(r.values[i], r.f || '$2') : r.label + '  ' + fmt(r.values[i], r.f || '$2'), strong }); y += h + .045; } }); if (k > 1) this.labels.push({ p: new THREE.Vector3(x, y + .32, 0), side: 'c', t: options[i], head: true }); }
    } else {
      const all = c.series.flatMap(s => s.points.map(p => p[1])), lo = Math.min(0, ...all), hi = Math.max(0, ...all), sc = 3.3 / (hi - lo || 1), base = .05 - lo * sc, N = Math.min(c.series[0].points.length, 21), two = c.series.length > 1, W = 7.4, step = W / N;
      c.series.forEach((s, si) => { const z = two ? (si ? -.62 : .62) : 0; for (let i = 0; i < N; i++) { const q = s.points[Math.round(i / (N - 1 || 1) * (s.points.length - 1))], h = Math.abs(q[1]) * sc, x = -W / 2 + step * (i + .5); put(x, q[1] >= 0 ? base : base - h, z, step * .66, h, two ? .72 : 1.2, q[1] < 0 ? 'ox' : si ? 'graphite' : 'platinum'); } if (two) { const q = s.points[s.points.length - 1]; this.labels.push({ p: new THREE.Vector3(W / 2 + .1, base + q[1] * sc, z), side: 'r', t: s.label, head: true }); } });
      if (lo < 0) { this.plate.visible = true; this.plate.position.y = base; } const f = c.xf || (v => v), P = c.series[0].points; this.labels.push({ p: new THREE.Vector3(-W / 2, 0, 1.25), side: 'c', t: String(f(P[0][0])) }, { p: new THREE.Vector3(W / 2, 0, 1.25), side: 'c', t: String(f(P[P.length - 1][0])) });
    }
    for (let i = n; i < this.pool.length; i++) this.pool[i].visible = false; if (now) this.step(1); this.settled = false;
  }
  step(k) { let move = 0; for (const m of this.pool) if (m.visible) { const t = m.userData.to, p = m.position, s = m.scale; const a = (o, f, v) => { const d = (v - o[f]) * k; o[f] += d; move += Math.abs(d); }; a(p, 'x', t.x); a(p, 'y', t.y); a(p, 'z', t.z); a(s, 'x', t.w); a(s, 'y', t.h); a(s, 'z', t.d); } this.settled = move < .0005; return move; }
}
/** Puts HTML labels over the points they belong to, and keeps them from sitting on each other. */
export function drawLabels(layer, labels, group, cam, W, H, box) {
  while (layer.children.length < labels.length) layer.append(document.createElement('span')); const v = new THREE.Vector3(), used = { l: [], r: [], c: [] };
  [...layer.children].forEach((el, i) => { const l = labels[i]; if (!l) { el.hidden = true; return; } v.copy(l.p).applyMatrix4(group.matrixWorld).project(cam); if (v.z > 1) { el.hidden = true; return; } el.hidden = false; if (el.textContent !== l.t) el.textContent = l.t; el.className = 'lab ' + l.side + (l.strong ? ' strong' : '') + (l.head ? ' head' : ''); let x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; if (l.side !== 'c') { let guard = 0; while (used[l.side].some(u => Math.abs(u - y) < 19) && guard++ < 40) y += 2; used[l.side].push(y); } const w = el.offsetWidth, off = l.side === 'l' ? -w - 8 : l.side === 'r' ? 8 : -w / 2; x = Math.max(box[0], Math.min(box[1] - w, x + off)); el.style.transform = `translate(${x.toFixed(1)}px,${(y - 9).toFixed(1)}px)`; });
}
