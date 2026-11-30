/* مجسّمات «رحلة الحروف» ثلاثية الأبعاد بالكود (three.js r149، MIT — vendor/three.min.js، يُحمَّل عند الحاجة فقط)
   Rehla3D.medal(host, { size, label, sub }) ← وسام النجمة الثمانية الذهبية، في وسطه حرف أو رقم
   يعملان دون إنترنت. إن لم يدعم الجهاز WebGL يبقى محتوى host كما هو (أيقونة بديلة).
   من إنشاء م. كريم عادل اللوح · Created by Eng. Kareem Adel Allouh */
(function () {
"use strict";
let threeP = null;
function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  return threeP = threeP || new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = "vendor/three.min.js";
    s.onload = () => res(window.THREE); s.onerror = rej; document.head.appendChild(s);
  });
}
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// بيئة انعكاس مرسومة (سماء دافئة وأشرطة ضوء) تعطي المعدن لمعته دون ملفات خارجية
function envTexture(T, renderer) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128;
  const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, "#fffdf0"); gr.addColorStop(.45, "#ffe9a8"); gr.addColorStop(.55, "#8a6a1a"); gr.addColorStop(1, "#2b2a55");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#ffffff"; g.fillRect(30, 20, 30, 40); g.fillRect(150, 26, 60, 18); g.fillRect(100, 70, 18, 10);
  const tex = new T.CanvasTexture(c); tex.mapping = T.EquirectangularReflectionMapping;
  const pm = new T.PMREMGenerator(renderer), env = pm.fromEquirectangular(tex).texture; pm.dispose(); tex.dispose();
  return env;
}

function stage(T, host, size, camZ) {
  const canvas = document.createElement("canvas");
  canvas.className = "r3d"; canvas.style.width = canvas.style.height = size + "px";
  if (T.ColorManagement) T.ColorManagement.legacyMode = false; // الألوان بقيمها الحقيقية (لا باهتة)
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(size, size, false);
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 100);
  cam.position.set(0, .4, camZ); cam.lookAt(0, 0, 0);
  scene.add(new T.HemisphereLight(0xffffff, 0x8a7a55, .55));
  const key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(2.5, 4, 3); scene.add(key);
  const rim = new T.DirectionalLight(0xbfd4ff, .8); rim.position.set(-3, 1.5, -2); scene.add(rim);
  host.innerHTML = ""; host.appendChild(canvas);
  return { renderer, scene, cam, canvas };
}
// حلقة رسم تتوقف وحدها حين تُزال اللوحة من الصفحة
function loop(st, tick) {
  const t0 = performance.now();
  const f = (now) => {
    if (!st.canvas.isConnected) { st.renderer.dispose(); try { st.renderer.forceContextLoss(); } catch (e) {} return; }
    tick((now - t0) / 1000); st.renderer.render(st.scene, st.cam);
    if (!calm()) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}

/* ---------- وسام النجمة الثمانية (۞) ---------- */
// نجمة ذهبية مضلّعة الأوجه (تلمع كل ذرّاعها على حدة)، وحلقة مجدولة، وقرص مينا نيلي منقوش
// عليه الرقم بالذهب وكلمة صغيرة تحته، وشريطان خلفها، ولمعة تعبر الوسام كل بضع ثوانٍ
function starPts(R, r, n) {
  const p = [];
  for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r : R; p.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  return p;
}
// غطاء هرمي: مثلثات من مركز مرتفع إلى حافة النجمة، فلكل وجه لمعته
function facetCap(T, pts, z0, h) {
  const v = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    v.push(0, 0, z0 + h, a[0], a[1], z0, b[0], b[1], z0);
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  return g;
}
function discTexture(T, label, sub) {
  const c = document.createElement("canvas"); c.width = c.height = 1024; const x = c.getContext("2d"), C = 512;
  const rg = x.createRadialGradient(400, 360, 40, C, C, 560); rg.addColorStop(0, "#4a51c4"); rg.addColorStop(.6, "#262a85"); rg.addColorStop(1, "#14164a");
  x.fillStyle = rg; x.fillRect(0, 0, 1024, 1024);
  // نقش هندسي خفيف: نجمة ثمانية متكرّرة حول المركز
  x.save(); x.translate(C, C); x.strokeStyle = "#ffffff"; x.globalAlpha = .09; x.lineWidth = 5;
  for (let k = 0; k < 2; k++) { x.beginPath(); for (let i = 0; i < 4; i++) { const a = k * Math.PI / 4 + i * Math.PI / 2; x.lineTo(Math.cos(a) * 470, Math.sin(a) * 470); } x.closePath(); x.stroke(); }
  for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); x.beginPath(); x.arc(0, -330, 70, 0, Math.PI * 2); x.stroke(); x.restore(); }
  x.globalAlpha = .22; x.beginPath(); x.arc(0, 0, 470, 0, Math.PI * 2); x.lineWidth = 10; x.stroke();
  x.restore();
  // الرقم بتدرّج ذهبي وحافة داكنة
  const big = String(label || "ب"), fs = big.length > 2 ? 380 : big.length > 1 ? 470 : 560;
  x.font = `700 ${fs}px "Noto Naskh Arabic", serif`; x.textAlign = "center"; x.textBaseline = "middle";
  const ty = sub ? C - 40 : C + 20, gg = x.createLinearGradient(0, ty - fs * .45, 0, ty + fs * .4);
  gg.addColorStop(0, "#fff8d6"); gg.addColorStop(.45, "#ffd23f"); gg.addColorStop(1, "#d99a00");
  x.shadowColor = "#0009"; x.shadowOffsetY = 14; x.shadowBlur = 18; x.fillStyle = "#8a5f00"; x.fillText(big, C, ty + 6);
  x.shadowColor = "transparent"; x.fillStyle = gg; x.fillText(big, C, ty);
  if (sub) {
    x.font = '700 120px "Noto Naskh Arabic", serif'; x.fillStyle = "#ffe48a"; x.fillText(sub, C, C + 270);
    x.fillStyle = "#ffd23f"; [-1, 1].forEach(s => { x.save(); x.translate(C + s * 230, C + 275); x.rotate(Math.PI / 4); x.fillRect(-14, -14, 28, 28); x.restore(); });
  }
  const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding; tex.anisotropy = 8;
  return tex;
}
async function medal(host, opts) {
  opts = opts || {};
  let T; try { T = await loadThree(); } catch (e) { return; }
  try { await document.fonts.load('700 100px "Noto Naskh Arabic"', "بسم١٢درس"); } catch (e) {}
  const st = stage(T, host, opts.size || 140, 6.1); if (!st) return;
  st.renderer.setPixelRatio(Math.min(3, window.devicePixelRatio || 1)); st.renderer.setSize(opts.size || 140, opts.size || 140, false);
  const env = envTexture(T, st.renderer);
  const gold = new T.MeshPhysicalMaterial({ color: 0xf5bd22, metalness: 1, roughness: .16, clearcoat: .6, clearcoatRoughness: .2, envMap: env, envMapIntensity: 1.6 });
  const goldFacet = gold.clone(); goldFacet.flatShading = true; goldFacet.roughness = .12;
  const goldDark = new T.MeshStandardMaterial({ color: 0xb07a00, metalness: 1, roughness: .35, envMap: env, envMapIntensity: 1 });
  const g = new T.Group();
  // الشريطان خلف الوسام
  const rib = (col, side) => {
    const sh = new T.Shape(); sh.moveTo(-.2, 0); sh.lineTo(.2, 0); sh.lineTo(.2, -1.05); sh.lineTo(0, -.86); sh.lineTo(-.2, -1.05); sh.closePath();
    const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: false }), new T.MeshStandardMaterial({ color: col, roughness: .45, metalness: .1, envMap: env, envMapIntensity: .4 }));
    m.position.set(side * .3, -.35, -.22); m.rotation.z = side * .32; return m;
  };
  g.add(rib(0x23266b, -1), rib(0x1b8456, 1));
  // جسم النجمة: نجمة ثمانية مبثوقة، وفوقها غطاء مضلّع
  const P = starPts(1.08, .8, 8), sh = new T.Shape();
  P.forEach(([px, py], i) => sh[i ? "lineTo" : "moveTo"](px, py));
  const body = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: true, bevelThickness: .04, bevelSize: .03, bevelSegments: 3 }), goldDark);
  body.position.z = -.1; g.add(body);
  const cap = new T.Mesh(facetCap(T, P, .04, .2), goldFacet); g.add(cap);
  // نجمة داخلية مضلّعة أصغر بزاوية مختلفة (طبقة ثانية)
  const P2 = starPts(.86, .7, 8).map(([a, b]) => { const r = Math.PI / 8, c = Math.cos(r), s = Math.sin(r); return [a * c - b * s, a * s + b * c]; });
  const cap2 = new T.Mesh(facetCap(T, P2, .1, .14), goldFacet); g.add(cap2);
  // حلقة مجدولة (حبل ذهبي) حول القرص
  const rope = new T.Mesh(new T.TorusGeometry(.6, .05, 12, 120), gold); rope.position.z = .3; g.add(rope);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, b = new T.Mesh(new T.SphereGeometry(.038, 10, 8), gold); b.position.set(Math.cos(a) * .6, Math.sin(a) * .6, .34); g.add(b); }
  // القرص (مينا نيلية) مقعّر قليلاً
  const disc = new T.Mesh(new T.CircleGeometry(.56, 96), new T.MeshPhysicalMaterial({ map: discTexture(T, opts.label, opts.sub), roughness: .25, metalness: 0, clearcoat: 1, clearcoatRoughness: .08, envMap: env, envMapIntensity: .55 }));
  disc.position.z = .29; g.add(disc);
  // كرات على رؤوس النجمة
  P.forEach(([px, py], i) => { if (i % 2) return; const b = new T.Mesh(new T.SphereGeometry(.06, 16, 12), gold); b.position.set(px * .93, py * .93, .1); g.add(b); });
  g.position.y = .12;
  // لمعة: ضوء نقطي يعبر الوسام كل بضع ثوانٍ
  const sweep = new T.PointLight(0xfff3c4, 0, 3.2); st.scene.add(sweep);
  const sparks = [], spMat = new T.SpriteMaterial({ map: sparkTex(T), transparent: true, depthWrite: false });
  for (let i = 0; i < 5; i++) { const sp = new T.Sprite(spMat.clone()); sp.scale.setScalar(.3); st.scene.add(sp); sparks.push({ sp, a: i / 5 * Math.PI * 2, p: Math.random() * 6 }); }
  st.scene.add(g);
  loop(st, (t) => {
    // تتمايل يميناً ويساراً (لا تدور كاملة حتى يبقى الرقم مقروءاً)
    g.rotation.y = calm() ? .25 : Math.sin(t * .9) * .45; g.rotation.x = -.06; g.position.y = .12 + Math.sin(t * 1.8) * .04;
    const ph = (t % 4.5) / 1.4; // تعبر في 1.4 ثانية ثم تستريح
    sweep.intensity = ph < 1 ? Math.sin(ph * Math.PI) * 6 : 0; sweep.position.set(-1.4 + ph * 2.8, 1.2 - ph * 2.2, 1.1);
    sparks.forEach(k => { const a = k.a + t * .35; k.sp.position.set(Math.cos(a) * 1.35, Math.sin(a) * 1.35 + .12, .5); k.sp.material.opacity = Math.max(0, Math.sin(t * 2.2 + k.p)); });
  });
}
function sparkTex(T) {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, "#fff"); r.addColorStop(.25, "#fff6b0"); r.addColorStop(1, "#fff0");
  g.fillStyle = r; g.beginPath(); g.moveTo(32, 0); g.quadraticCurveTo(36, 28, 64, 32); g.quadraticCurveTo(36, 36, 32, 64); g.quadraticCurveTo(28, 36, 0, 32); g.quadraticCurveTo(28, 28, 32, 0); g.fill();
  return new T.CanvasTexture(c);
}

window.Rehla3D = { medal, load: loadThree };
})();
