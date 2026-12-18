/* ألعاب الحركة في «رحلة الحروف» (لوحة رسم ثنائية الأبعاد بمنظور، بلا مكتبات، تعمل دون إنترنت)
   RehlaGames.race(host, o)  ← سباق البوابات: يسمع الطفل المقطع ويوجّه السيارة إلى بوابته
   RehlaGames.basket(host, o) ← سلة الحروف: يلتقط حروف الكلمة المتساقطة بالترتيب
   من إنشاء م. كريم عادل اللوح · Created by Eng. Kareem Adel Allouh */
(function () {
"use strict";
const FONT = '"Noto Naskh Arabic", "IBM Plex Sans Arabic", serif';
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// لوحة رسم بحجم المضيف وبدقة الشاشة
function makeCanvas(host, ratio) {
  host.innerHTML = "";
  const cv = document.createElement("canvas"); cv.className = "gcv"; host.appendChild(cv);
  const ctx = cv.getContext("2d");
  const st = { cv, ctx, W: 0, H: 0 };
  const fit = () => {
    const w = host.clientWidth || 360, h = Math.round(Math.min(w * ratio, (window.innerHeight || 700) * .62));
    const d = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + "px"; cv.style.height = h + "px";
    ctx.setTransform(d, 0, 0, d, 0, 0); st.W = w; st.H = h;
  };
  fit(); st.fit = fit;
  return st;
}
const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
// حلقة رسم تتوقف وحدها حين يغادر الطفل الشاشة
function loop(still, frame, cleanup) {
  let last = performance.now(), id = 0, dead = false;
  const tick = (t) => {
    if (dead) return;
    if (!still()) { dead = true; cleanup && cleanup(); return; }
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    frame(dt, t / 1000); id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  return () => { dead = true; cancelAnimationFrame(id); cleanup && cleanup(); };
}

/* ================= سباق البوابات ================= */
// o: { rounds: [{ opts: ["بَ","بِ","بُ"], ans: 1 }], speak(r), onRound(r, ok, lane), onEnd(score), still() }
function race(host, o) {
  const C = makeCanvas(host, 1.15), { ctx } = C;
  const ZN = 1.1, ZCAR = 1.3, ZFAR = 34, HALF = 1.75;
  let lane = 1, carX = 0, r = 0, score = 0, gz = 0, state = "wait", flash = null, shake = 0, scroll = 0, wait = .6, parts = [];
  let held = !!o.hold; if (o.hold) o.hold.then(() => { held = false; }, () => { held = false; });   // ينتظر انتهاء التعليمات الصوتية
  const sky = Array.from({ length: 12 }, (_, i) => ({ x: i / 12 + Math.random() * .04, w: .05 + Math.random() * .05, h: .05 + Math.random() * .13, c: ["#f3c77a", "#9bc3e6", "#f19c79", "#b9a7e0", "#8fd1b0"][i % 5] }));
  const clouds = Array.from({ length: 4 }, (_, i) => ({ x: Math.random(), y: .04 + i * .05, s: .7 + Math.random() * .6 }));
  const proj = (X, z) => { const s = ZN / z, hz = C.H * .34; return { x: C.W / 2 + X * (C.W / 2 / HALF) * s, y: hz + (C.H - hz) * s, s, u: (C.W / 2 / HALF) * s }; };
  const speed = () => (ZFAR - ZCAR) / Math.max(3.4, 5.6 - r * .2);   // يقترب أسرع قليلاً مع كل جولة
  const start = () => { gz = ZFAR; state = "run"; o.speak(r); };
  const setLane = (k) => { if (state === "done") return; lane = Math.max(0, Math.min(2, k)); };
  const onDown = (e) => { const b = C.cv.getBoundingClientRect(); const x = (e.clientX - b.left) / b.width; setLane(x < 1 / 3 ? 0 : x < 2 / 3 ? 1 : 2); e.preventDefault(); };
  const onKey = (e) => { if (e.key === "ArrowLeft") setLane(lane - 1); else if (e.key === "ArrowRight") setLane(lane + 1); };
  C.cv.addEventListener("pointerdown", onDown); window.addEventListener("keydown", onKey); window.addEventListener("resize", C.fit);
  C.cv.style.touchAction = "none";

  function drawTree(X, z) {
    if (z < ZN * .9 || z > ZFAR) return;
    const p = proj(X, z), u = p.u;
    ctx.fillStyle = "#8a5a33"; ctx.fillRect(p.x - u * .05, p.y - u * .45, u * .1, u * .45);
    ctx.fillStyle = "#3fa34d"; ctx.beginPath(); ctx.arc(p.x, p.y - u * .6, u * .28, 0, 7); ctx.fill();
    ctx.fillStyle = "#58bf5f"; ctx.beginPath(); ctx.arc(p.x - u * .08, p.y - u * .68, u * .15, 0, 7); ctx.fill();
  }
  function drawGate(z) {
    const R = o.rounds[r];
    for (let i = 0; i < 3; i++) {
      const p = proj(i - 1, z), u = p.u, w = u * .8, h = u * .62, x = p.x - w / 2, y = p.y - u * 1.05;
      ctx.fillStyle = "#d9d4c7"; ctx.fillRect(x + w * .08, y + h, u * .05, u * .43); ctx.fillRect(x + w * .92 - u * .05, y + h, u * .05, u * .43);
      let fill = "#fffdf6", edge = ["#f08a24", "#2a5fd0", "#8e44ad"][i];
      if (flash && flash.lane === i) { fill = flash.ok ? "#c9f2d6" : "#ffd5d5"; edge = flash.ok ? "#17804f" : "#c23b3b"; }
      if (flash && !flash.ok && i === R.ans) { fill = "#c9f2d6"; edge = "#17804f"; }
      ctx.fillStyle = "#0002"; rr(ctx, x + u * .03, y + u * .04, w, h, u * .1); ctx.fill();
      ctx.fillStyle = fill; ctx.strokeStyle = edge; ctx.lineWidth = Math.max(2, u * .05); rr(ctx, x, y, w, h, u * .1); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1b1d45"; ctx.font = `700 ${Math.round(h * .62)}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(R.opts[i], p.x, y + h * .52);
    }
  }
  function drawHud() {
    const R = o.rounds[r], hz = C.H * .34, w = Math.min(C.W * .27, 120), h = w * .72, y = hz + C.H * .03;
    for (let i = 0; i < 3; i++) {
      const cx = C.W * (i + .5) / 3, x = cx - w / 2;
      let fill = "#fffdf6", edge = ["#f08a24", "#2a5fd0", "#8e44ad"][i], lw = 3;
      if (i === lane && state === "run") { fill = "#fff4cc"; lw = 5; }
      if (flash && flash.lane === i) { fill = flash.ok ? "#c9f2d6" : "#ffd5d5"; edge = flash.ok ? "#17804f" : "#c23b3b"; }
      if (flash && !flash.ok && i === R.ans) { fill = "#c9f2d6"; edge = "#17804f"; }
      ctx.fillStyle = "#0003"; rr(ctx, x + 2, y + 4, w, h, 14); ctx.fill();
      ctx.fillStyle = fill; ctx.strokeStyle = edge; ctx.lineWidth = lw; rr(ctx, x, y, w, h, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1b1d45"; ctx.font = `700 ${Math.round(h * .6)}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(R.opts[i], cx, y + h * .54);
    }
  }
  function drawCar(t) {
    const p = proj(carX, ZCAR), u = p.u, w = u * .78, h = u * .5;
    const bob = calm() ? 0 : Math.sin(t * 18) * u * .006, sx = shake > 0 ? Math.sin(t * 60) * u * .05 : 0;
    const x = p.x - w / 2 + sx, y = p.y - h - u * .08 + bob;
    ctx.fillStyle = "#0003"; ctx.beginPath(); ctx.ellipse(p.x, p.y - u * .03, w * .58, u * .07, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#222"; rr(ctx, x - u * .02, y + h * .62, u * .16, h * .42, u * .04); ctx.fill(); rr(ctx, x + w - u * .14, y + h * .62, u * .16, h * .42, u * .04); ctx.fill();
    ctx.fillStyle = "#e0393e"; rr(ctx, x, y + h * .3, w, h * .62, u * .1); ctx.fill();
    ctx.fillStyle = "#c22a30"; rr(ctx, x + w * .14, y, w * .72, h * .45, u * .1); ctx.fill();
    ctx.fillStyle = "#bfe6ff"; rr(ctx, x + w * .2, y + h * .06, w * .6, h * .28, u * .06); ctx.fill();
    ctx.fillStyle = "#ffd23f"; rr(ctx, x + w * .06, y + h * .5, w * .16, h * .14, u * .03); ctx.fill(); rr(ctx, x + w * .78, y + h * .5, w * .16, h * .14, u * .03); ctx.fill();
    ctx.fillStyle = "#fff"; rr(ctx, x + w * .36, y + h * .66, w * .28, h * .14, u * .02); ctx.fill();
  }
  function frame(dt, t) {
    const { W, H } = C, hz = H * .34;
    scroll += dt * (state === "run" ? speed() : 4);
    carX += (lane - 1 - carX) * Math.min(1, dt * 9);
    if (shake > 0) shake -= dt;
    // السماء والمدينة البعيدة والعشب
    let g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, "#86cdf7"); g.addColorStop(1, "#dff3ff");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz);
    ctx.fillStyle = "#ffe17a"; ctx.beginPath(); ctx.arc(W * .82, hz * .3, H * .045, 0, 7); ctx.fill();
    clouds.forEach(c => { c.x = (c.x + dt * .008) % 1.2; const cx = c.x * W * 1.1 - W * .1, cy = c.y * H, s = c.s * H * .03;
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(cx, cy, s, 0, 7); ctx.arc(cx + s, cy + s * .2, s * .8, 0, 7); ctx.arc(cx - s, cy + s * .25, s * .7, 0, 7); ctx.fill(); });
    sky.forEach(b => { ctx.fillStyle = b.c; ctx.fillRect(b.x * W, hz - b.h * H, b.w * W, b.h * H);
      ctx.fillStyle = "#ffffff88"; for (let k = 1; k < b.h * 40; k += 2) ctx.fillRect(b.x * W + b.w * W * .2, hz - b.h * H + k * H * .012, b.w * W * .6, H * .004); });
    g = ctx.createLinearGradient(0, hz, 0, H); g.addColorStop(0, "#9ad37c"); g.addColorStop(1, "#6fbf59"); ctx.fillStyle = g; ctx.fillRect(0, hz, W, H - hz);
    // الطريق والحافة الحمراء والبيضاء والخطوط
    const a = proj(-HALF, ZFAR), b = proj(HALF, ZFAR), c = proj(HALF, ZN * .8), d = proj(-HALF, ZN * .8);
    ctx.fillStyle = "#5d6470"; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.fill();
    for (let z = ZN * .8; z < ZFAR; z += .6) {
      const k = Math.floor((z + scroll) / .6) % 2, p1 = proj(HALF, z), p2 = proj(HALF, z + .6), q1 = proj(-HALF, z), q2 = proj(-HALF, z + .6);
      ctx.fillStyle = k ? "#e8453c" : "#fff";
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p2.x + p2.u * .12, p2.y); ctx.lineTo(p1.x + p1.u * .12, p1.y); ctx.fill();
      ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.lineTo(q2.x - q2.u * .12, q2.y); ctx.lineTo(q1.x - q1.u * .12, q1.y); ctx.fill();
      if (k) for (const X of [-.5, .5]) { const m1 = proj(X, z), m2 = proj(X, z + .6);
        ctx.fillStyle = "#f4f4f4"; ctx.beginPath(); ctx.moveTo(m1.x - m1.u * .025, m1.y); ctx.lineTo(m2.x - m2.u * .025, m2.y); ctx.lineTo(m2.x + m2.u * .025, m2.y); ctx.lineTo(m1.x + m1.u * .025, m1.y); ctx.fill(); }
    }
    // الأشجار من البعيد إلى القريب، والبوابة في موضعها بينها
    const trees = [];
    for (let k = 0; k < 14; k++) { const z = ZFAR - ((k * 2.6 + scroll) % (14 * 2.6)); trees.push(z); }
    trees.sort((p, q) => q - p);
    let gateDrawn = state !== "run" && state !== "hit";
    trees.forEach(z => { if (!gateDrawn && gz > z) { drawGate(gz); gateDrawn = true; } drawTree(-HALF - .7, z); drawTree(HALF + .7, z); });
    if (!gateDrawn) drawGate(gz);
    drawCar(t);
    if (state === "run" || state === "hit") drawHud();
    // نجوم الفوز
    parts = parts.filter(s => (s.l -= dt) > 0);
    parts.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 500 * dt; ctx.globalAlpha = Math.min(1, s.l * 2); ctx.fillStyle = s.c;
      ctx.beginPath(); for (let k = 0; k < 10; k++) { const ang = k * Math.PI / 5 - Math.PI / 2, rad = k % 2 ? s.r * .45 : s.r; ctx.lineTo(s.x + Math.cos(ang) * rad, s.y + Math.sin(ang) * rad); } ctx.fill(); ctx.globalAlpha = 1; });
    // سير الجولة
    if (state === "wait") { if (!held) wait -= dt; if (wait <= 0) start(); }
    else if (state === "run" || state === "hit") {
      gz -= speed() * dt;
      if (state === "run" && gz <= ZCAR + .25) {
        const R = o.rounds[r], ok = lane === R.ans; state = "hit"; flash = { lane, ok };
        if (ok) { score++; const p = proj(carX, ZCAR); for (let k = 0; k < 14; k++) parts.push({ x: p.x, y: p.y - p.u * .5, vx: (Math.random() - .5) * 420, vy: -250 - Math.random() * 300, r: 6 + Math.random() * 6, l: 1, c: ["#ffd23f", "#2fbf71", "#4aa3ff", "#ff7a59"][k % 4] }); }
        else shake = .45;
        o.onRound(r, ok, lane);
      }
      if (state === "hit" && gz < ZN * .75) {
        flash = null; r++;
        if (r >= o.rounds.length) { state = "done"; o.onEnd(score); }
        else { state = "wait"; wait = 1.1; }
      }
    }
  }
  const stopIt = loop(o.still, frame, () => { window.removeEventListener("keydown", onKey); window.removeEventListener("resize", C.fit); });
  return { setLane: (k) => setLane(k), left: () => setLane(lane - 1), right: () => setLane(lane + 1), round: () => r, stop: stopIt };
}

/* ================= سلة الحروف ================= */
// o: { words: [{ letters: ["ب","ا","ب"] }], pool: ["ب","ت",...], onWord(i), onCatch(ok, c, next), onEnd(mistakes), still() }
function basket(host, o) {
  const C = makeCanvas(host, 1.25), { ctx } = C;
  let topY = 150, wi = 0, need = 0, bx = .5, target = .5, items = [], spawnT = .4, since = 0, mistakes = 0, shake = 0, pause = .8, parts = [], done = false, down = false;
  const W = () => C.W, H = () => C.H;
  const word = () => o.words[wi];
  const setX = (e) => { const b = C.cv.getBoundingClientRect(); target = Math.max(.1, Math.min(.9, (e.clientX - b.left) / b.width)); };
  const pd = (e) => { down = true; setX(e); try { C.cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); };
  const pm = (e) => { if (down || e.pointerType === "mouse") setX(e); };
  const pu = () => { down = false; };
  const onKey = (e) => { if (e.key === "ArrowLeft") target = Math.max(.1, target - .12); else if (e.key === "ArrowRight") target = Math.min(.9, target + .12); };
  C.cv.addEventListener("pointerdown", pd); C.cv.addEventListener("pointermove", pm); C.cv.addEventListener("pointerup", pu); C.cv.addEventListener("pointercancel", pu);
  window.addEventListener("keydown", onKey); window.addEventListener("resize", C.fit); C.cv.style.touchAction = "none";
  o.onWord(0);

  function spawn() {
    const w = word(), nc = w.letters[need];
    // الحرف المطلوب يظهر كثيراً، ولا تمرّ ثلاث كرات بدونه
    const want = since >= 2 || Math.random() < .45;
    let c = nc;
    if (!want) { const others = o.pool.filter(x => x !== nc); c = others[Math.floor(Math.random() * others.length)]; since++; } else since = 0;
    const lanes = [.14, .32, .5, .68, .86].filter(x => !items.some(it => Math.abs(it.x - x) < .1 && it.y < (topY + 34) / H() + .15));
    const x = lanes.length ? lanes[Math.floor(Math.random() * lanes.length)] : .2 + Math.random() * .6;
    items.push({ c, x, y: (topY + 34) / H(), v: .16 + Math.min(.06, wi * .012), col: ["#ff8a5b", "#4aa3ff", "#2fbf71", "#b77ce8", "#ffbf3c"][Math.floor(Math.random() * 5)], wob: Math.random() * 6 });
  }
  function drawBasket(t) {
    const w = W(), h = H(), x = bx * w + (shake > 0 ? Math.sin(t * 60) * 8 : 0), y = h * .88, bw = Math.min(w * .26, 130), bh = bw * .55;
    ctx.fillStyle = "#0002"; ctx.beginPath(); ctx.ellipse(x, y + bh * .55, bw * .55, bh * .14, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#b9783f"; ctx.beginPath(); ctx.moveTo(x - bw / 2, y - bh * .2); ctx.lineTo(x + bw / 2, y - bh * .2); ctx.lineTo(x + bw * .38, y + bh * .5); ctx.lineTo(x - bw * .38, y + bh * .5); ctx.fill();
    ctx.strokeStyle = "#8d5526"; ctx.lineWidth = 2;
    for (let k = 1; k < 4; k++) { const yy = y - bh * .2 + k * bh * .17; ctx.beginPath(); ctx.moveTo(x - bw / 2 + k * bw * .03, yy); ctx.lineTo(x + bw / 2 - k * bw * .03, yy); ctx.stroke(); }
    for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(x + k * bw * .13, y - bh * .2); ctx.lineTo(x + k * bw * .1, y + bh * .5); ctx.stroke(); }
    ctx.fillStyle = "#d39455"; rr(ctx, x - bw * .54, y - bh * .32, bw * 1.08, bh * .16, 6); ctx.fill();
    return { x, y: y - bh * .25, bw };
  }
  function drawWord() {
    const w = W(), wd = word(), n = wd.letters.length, s = Math.min(50, (w - 40) / n - 8), gap = 8, tot = n * s + (n - 1) * gap, bw = Math.max(tot, 150);
    ctx.fillStyle = "#ffffffe6"; rr(ctx, w / 2 - bw / 2 - 14, 10, bw + 28, s + 82, 16); ctx.fill(); topY = s + 92;
    ctx.fillStyle = "#1b1d45"; ctx.font = `700 40px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(wd.letters.join(""), w / 2, 40);
    for (let i = 0; i < n; i++) {
      // من اليمين إلى اليسار كما تُكتب الكلمة
      const x = w / 2 + tot / 2 - (i + 1) * s - i * gap, y = 76, got = i < need;
      ctx.fillStyle = got ? "#c9f2d6" : i === need ? "#fff4cc" : "#f1f1f7"; ctx.strokeStyle = got ? "#17804f" : i === need ? "#e2a500" : "#c9cbe0"; ctx.lineWidth = i === need ? 3 : 2;
      rr(ctx, x, y, s, s, 10); ctx.fill(); ctx.stroke();
      if (got || done) { ctx.fillStyle = "#1b1d45"; ctx.font = `700 ${Math.round(s * .62)}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(wd.letters[i], x + s / 2, y + s * .55); }
    }
  }
  function frame(dt, t) {
    const w = W(), h = H();
    let g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#9fdcff"); g.addColorStop(.72, "#e7f7ff"); g.addColorStop(.72, "#8fd27a"); g.addColorStop(1, "#68b956");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffe17a"; ctx.beginPath(); ctx.arc(w * .9, h * .42, h * .04, 0, 7); ctx.fill();
    for (let k = 0; k < 7; k++) { const x = (k + .5) * w / 7; ctx.fillStyle = "#5cae4c"; ctx.beginPath(); ctx.arc(x, h * .73, w * .06, Math.PI, 0); ctx.fill(); }
    bx += (target - bx) * Math.min(1, dt * 12); if (shake > 0) shake -= dt;
    drawWord();
    const B = drawBasket(t);
    if (!done) {
      if (pause > 0) pause -= dt;
      else { spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = 1.25; } }
    }
    items = items.filter(it => {
      it.y += it.v * dt * (calm() ? .8 : 1);
      const x = it.x * w + (calm() ? 0 : Math.sin(t * 2 + it.wob) * 6), y = it.y * h, rad = Math.min(30, w * .075);
      if (!it.hit && !done && y + rad > B.y && y < B.y + 20 && Math.abs(x - B.x) < B.bw * .5) {
        it.hit = true;
        const ok = it.c === word().letters[need];
        if (ok) {
          need++;
          for (let k = 0; k < 10; k++) parts.push({ x, y, vx: (Math.random() - .5) * 300, vy: -200 - Math.random() * 200, l: .8, c: it.col });
          if (need >= word().letters.length) {
            o.onCatch(true, it.c, null); items = []; pause = 2.2; const fin = wi + 1 >= o.words.length;
            setTimeout(() => { if (!o.still()) return; if (fin) { done = true; o.onEnd(mistakes); } else { wi++; need = 0; since = 0; o.onWord(wi); } }, 1400);
            return false;
          }
          o.onCatch(true, it.c, word().letters[need]);
        } else { mistakes++; shake = .4; o.onCatch(false, it.c, word().letters[need]); }
        return false;
      }
      if (y - rad > h) return false;
      ctx.fillStyle = "#0002"; ctx.beginPath(); ctx.arc(x + 3, y + 4, rad, 0, 7); ctx.fill();
      ctx.fillStyle = it.col; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, rad * .78, 0, 7); ctx.fill();
      ctx.fillStyle = "#1b1d45"; ctx.font = `700 ${Math.round(rad * 1.05)}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(it.c, x, y + rad * .08);
      return true;
    });
    parts = parts.filter(s => (s.l -= dt) > 0);
    parts.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 600 * dt; ctx.globalAlpha = Math.min(1, s.l * 2); ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, 7); ctx.fill(); ctx.globalAlpha = 1; });
  }
  const stopIt = loop(o.still, frame, () => { window.removeEventListener("keydown", onKey); window.removeEventListener("resize", C.fit); });
  return { stop: stopIt, need: () => word().letters[need] };
}

window.RehlaGames = { race, basket };
})();
