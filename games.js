/* ألعاب الحركة في «رحلة الحروف» (لوحة رسم ثنائية الأبعاد بمنظور، بلا مكتبات، تعمل دون إنترنت)
   RehlaGames.race(host, o)  ← سباق البوابات: يسمع الطفل المقطع ويوجّه السيارة إلى بوابته
   RehlaGames.basket(host, o) ← سلة الحروف: يلتقط حروف الكلمة المتساقطة بالترتيب
   ألعاب إضافية: treasure (د1) · balloon (د2) · bridge (د3) · frog (د4) · rocket (د5)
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
    // اللوحات لها حجم أدنى يُقرأ من بعيد، ثم تكبر مع اقترابها، وتبقى فوق ممرّاتها
    const pc = proj(0, z), u = Math.max(pc.u, C.W * .3);
    for (let i = 0; i < 3; i++) {
      const p = proj(i - 1, z), w = u * .8, h = u * .62, cx = C.W / 2 + (i - 1) * Math.max(Math.abs(p.x - pc.x), u * .9), x = cx - w / 2, y = p.y - u * 1.05;
      ctx.fillStyle = "#d9d4c7"; ctx.fillRect(cx - u * .025, y + h, u * .05, Math.max(0, p.y - y - h));
      let fill = "#fffdf6", edge = ["#f08a24", "#2a5fd0", "#8e44ad"][i];
      if (i === lane && state === "run") fill = "#fff4cc";
      if (flash && flash.lane === i) { fill = flash.ok ? "#c9f2d6" : "#ffd5d5"; edge = flash.ok ? "#17804f" : "#c23b3b"; }
      if (flash && !flash.ok && i === R.ans) { fill = "#c9f2d6"; edge = "#17804f"; }
      ctx.fillStyle = "#0002"; rr(ctx, x + u * .03, y + u * .04, w, h, u * .1); ctx.fill();
      ctx.fillStyle = fill; ctx.strokeStyle = edge; ctx.lineWidth = Math.max(2, u * .05); rr(ctx, x, y, w, h, u * .1); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1b1d45"; ctx.font = `700 ${Math.round(h * .62)}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(R.opts[i], cx, y + h * .52);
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

/* ================= أدوات مشتركة للألعاب الإضافية ================= */
const PCOL = ["#ffd23f", "#2fbf71", "#4aa3ff", "#ff7a59", "#b77ce8"];
function burst(parts, x, y, n, sp, cols) { for (let k = 0; k < n; k++) parts.push({ x, y, vx: (Math.random() - .5) * sp * 2, vy: -sp * (.6 + Math.random() * .8), r: 5 + Math.random() * 6, l: 1, c: (cols || PCOL)[k % (cols || PCOL).length] }); }
function star(ctx, x, y, r) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, d = k % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } ctx.closePath(); }
function drawParts(ctx, parts, dt, g) {
  for (let i = parts.length - 1; i >= 0; i--) { const s = parts[i]; if ((s.l -= dt) <= 0) { parts.splice(i, 1); continue; }
    s.x += s.vx * dt; s.y += s.vy * dt; s.vy += (g == null ? 520 : g) * dt; ctx.globalAlpha = Math.min(1, s.l * 2); ctx.fillStyle = s.c; star(ctx, s.x, s.y, s.r); ctx.fill(); }
  ctx.globalAlpha = 1;
}
const ptr = (C, e) => { const b = C.cv.getBoundingClientRect(); return { x: (e.clientX - b.left) * C.W / b.width, y: (e.clientY - b.top) * C.H / b.height }; };
function label(ctx, txt, x, y, size, col) { ctx.fillStyle = col || "#1b1d45"; ctx.font = `700 ${Math.round(size)}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(txt, x, y + size * .06); }
// شريط التقدّم أعلى اللوحة: دوائر تمتلئ بالنجوم
function progress(ctx, W, n, done, res) {
  const s = Math.min(22, (W - 40) / n - 4), tot = n * s + (n - 1) * 4;
  for (let i = 0; i < n; i++) { const x = W / 2 + tot / 2 - (i + 1) * s - i * 4 + s / 2, y = 18;   // من اليمين
    ctx.fillStyle = "#ffffffb0"; ctx.beginPath(); ctx.arc(x, y, s / 2, 0, 7); ctx.fill();
    if (i < done) { ctx.fillStyle = res[i] ? "#ffd23f" : "#c9cbe0"; star(ctx, x, y, s * .42); ctx.fill(); } }
}
// إطار جولات «اسمع واختر»: ينتظر التعليمات، ثم يقول المقطع، ثم يستقبل جواباً واحداً
function rounds(o, n) {
  const R = { r: 0, state: "wait", t: .5, held: !!o.hold, res: [], score: 0, pick: -1 };
  if (o.hold) o.hold.then(() => { R.held = false; }, () => { R.held = false; });
  R.tick = (dt) => {
    if (R.state === "wait") { if (!R.held) R.t -= dt; if (R.t <= 0) { R.state = "ask"; R.t = 0; o.speak(R.r); } }
    else if (R.state === "show") { R.t -= dt; if (R.t <= 0) { R.r++; R.pick = -1; if (R.r >= n) { R.state = "done"; o.onEnd(R.score); } else { R.state = "wait"; R.t = .5; R.onNext && R.onNext(); } } }
    else R.t += dt;
  };
  R.answer = (k, ok, hold) => { if (R.state !== "ask") return false; R.pick = k; R.res.push(ok); if (ok) R.score++; R.state = "show"; R.t = hold || 1.8; o.onRound(R.r, ok, k); return true; };
  return R;
}

/* ================= جزيرة الكنوز (الدرس 1) ================= */
// يسمع الحرف ويحفر تحت اللافتة التي عليها الحرف نفسه
// o: { rounds: [{ opts: ["ب","ت","ث","ن"], ans: 0 }], speak(r), onRound(r, ok), onEnd(score), still(), hold }
function treasure(host, o) {
  const C = makeCanvas(host, 1.1), { ctx } = C, N = o.rounds.length, R = rounds(o, N);
  const spots = [[.28, .56], [.72, .56], [.26, .82], [.74, .82]];
  let parts = [], shake = 0, ship = 0, coins = 0;
  R.onNext = () => { shake = 0; };
  const geo = (i) => { const [fx, fy] = spots[i], x = C.W * fx, y = C.H * fy, bw = Math.min(C.W * .2, 120), bh = bw * .78; return { x, y, bw, bh, by: y - bh - C.H * .06 }; };
  const onDown = (e) => { const p = ptr(C, e); e.preventDefault();
    for (let i = 0; i < 4; i++) { const g = geo(i); if (Math.abs(p.x - g.x) < g.bw * .62 && p.y > g.by - 8 && p.y < g.y + C.H * .06) return dig(i); } };
  function dig(i) {
    const ok = i === o.rounds[R.r].ans; if (!R.answer(i, ok, 2.2)) return;
    const g = geo(i); burst(parts, g.x, g.y, 8, 160, ["#e8c27a", "#d9ad5f", "#c99a4a"]);
    if (ok) { coins++; setTimeout(() => burst(parts, g.x, g.y - g.bh * .3, 18, 330), 380); } else shake = .45;
  }
  C.cv.addEventListener("pointerdown", onDown); window.addEventListener("resize", C.fit); C.cv.style.touchAction = "none";
  function palm(x, y, s, t) {
    ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = s * .09; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + s * .25, y - s * .55, x + s * .08, y - s); ctx.stroke();
    const sw = calm() ? 0 : Math.sin(t * 1.5) * .06;
    for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * .55 + sw; ctx.strokeStyle = k % 2 ? "#2f9a4a" : "#3fb35a"; ctx.lineWidth = s * .1;
      ctx.beginPath(); ctx.moveTo(x + s * .08, y - s); ctx.quadraticCurveTo(x + s * .08 + Math.cos(a) * s * .35, y - s + Math.sin(a) * s * .35 - s * .1, x + s * .08 + Math.cos(a) * s * .55, y - s + Math.sin(a) * s * .55 + s * .2); ctx.stroke(); }
    ctx.fillStyle = "#7a4a22"; ctx.beginPath(); ctx.arc(x + s * .05, y - s * .95, s * .05, 0, 7); ctx.arc(x + s * .13, y - s * .93, s * .05, 0, 7); ctx.fill();
  }
  function chest(x, y, s, open) {
    ctx.fillStyle = "#8b4f22"; rr(ctx, x - s / 2, y - s * .55, s, s * .55, s * .06); ctx.fill();
    ctx.fillStyle = "#f2b632"; ctx.fillRect(x - s / 2, y - s * .32, s, s * .07); ctx.fillRect(x - s * .06, y - s * .55, s * .12, s * .55);
    ctx.save(); ctx.translate(x - s / 2, y - s * .55); ctx.rotate(-open * 1.1);
    ctx.fillStyle = "#a35f2b"; rr(ctx, 0, -s * .3, s, s * .3, s * .1); ctx.fill(); ctx.fillStyle = "#f2b632"; ctx.fillRect(s * .44, -s * .3, s * .12, s * .3); ctx.restore();
    if (open > .3) { ctx.fillStyle = "#ffd23f"; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x - s * .3 + k * s * .15, y - s * .58 - (k % 2) * s * .06, s * .08, 0, 7); ctx.fill(); } }
  }
  function frame(dt, t) {
    const { W, H } = C, hz = H * .3, Q = o.rounds[Math.min(R.r, N - 1)];
    R.tick(dt); if (shake > 0) shake -= dt; ship += ((R.r / N) - ship) * dt * 1.5;
    let g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, "#7fc8f5"); g.addColorStop(1, "#d8f1ff"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz);
    ctx.fillStyle = "#ffe17a"; ctx.beginPath(); ctx.arc(W * .15, hz * .45, H * .045, 0, 7); ctx.fill();
    g = ctx.createLinearGradient(0, hz, 0, H); g.addColorStop(0, "#2aa7c9"); g.addColorStop(1, "#1679a8"); ctx.fillStyle = g; ctx.fillRect(0, hz, W, H - hz);
    ctx.strokeStyle = "#ffffff55"; ctx.lineWidth = 2;
    for (let k = 0; k < 7; k++) { const y = hz + 10 + k * (H - hz) / 7, ph = calm() ? 0 : t * (1 + k * .1);
      ctx.beginPath(); for (let x = 0; x <= W; x += 12) ctx.lineTo(x, y + Math.sin(x * .04 + ph + k) * 3); ctx.stroke(); }
    // السفينة تقطع الأفق مع كل كنز
    const sx = W * (.92 - ship * .84), sy = hz + 4 + (calm() ? 0 : Math.sin(t * 2) * 2), ss = H * .05;
    ctx.fillStyle = "#6b3d1e"; ctx.beginPath(); ctx.moveTo(sx - ss, sy - ss * .2); ctx.lineTo(sx + ss, sy - ss * .2); ctx.lineTo(sx + ss * .7, sy + ss * .25); ctx.lineTo(sx - ss * .7, sy + ss * .25); ctx.fill();
    ctx.fillStyle = "#4a3020"; ctx.fillRect(sx - 1.5, sy - ss * 1.4, 3, ss * 1.2); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(sx + 3, sy - ss * 1.35); ctx.lineTo(sx + ss * .8, sy - ss * .35); ctx.lineTo(sx + 3, sy - ss * .35); ctx.fill();
    ctx.fillStyle = "#e0393e"; ctx.fillRect(sx - 1, sy - ss * 1.55, ss * .45, ss * .22);
    // الجزيرة
    ctx.fillStyle = "#f6e3a8"; ctx.beginPath(); ctx.ellipse(W / 2, H * .72, W * .56, H * .33, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#efd48c"; ctx.beginPath(); ctx.ellipse(W / 2, H * .74, W * .5, H * .29, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#ffffffaa"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(W / 2, H * .72, W * .57 + (calm() ? 0 : Math.sin(t * 2) * 3), H * .335, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    palm(W * .08, H * .5, H * .26, t); palm(W * .93, H * .52, H * .22, t + 1);
    for (let i = 0; i < 4; i++) {
      const G = geo(i), picked = R.pick === i, showing = R.state === "show", good = i === Q.ans;
      const dx = picked && !good && shake > 0 ? Math.sin(t * 60) * 5 : 0;
      ctx.fillStyle = "#0002"; ctx.beginPath(); ctx.ellipse(G.x, G.y + 4, G.bw * .62, H * .035, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#d9b467"; ctx.beginPath(); ctx.ellipse(G.x, G.y, G.bw * .58, H * .03, 0, 0, 7); ctx.fill();
      if (showing && good) {
        const k = Math.max(0, Math.min(1, (2.2 - R.t - (picked ? .2 : .5)) * 2.2));
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, G.y); ctx.clip(); chest(G.x, G.y + G.bw * .5 * (1 - k), G.bw * .7, Math.max(0, k * 1.4 - .4)); ctx.restore();
        ctx.fillStyle = "#b88a3e"; ctx.beginPath(); ctx.ellipse(G.x, G.y, G.bw * .58, H * .022, 0, 0, Math.PI); ctx.fill();
      } else { ctx.strokeStyle = "#c2412f"; ctx.lineWidth = 4; ctx.lineCap = "round"; const c = G.bw * .16;
        ctx.beginPath(); ctx.moveTo(G.x - c, G.y - c * .4); ctx.lineTo(G.x + c, G.y + c * .4); ctx.moveTo(G.x + c, G.y - c * .4); ctx.lineTo(G.x - c, G.y + c * .4); ctx.stroke(); }
      // اللافتة الخشبية
      const bx = G.x - G.bw / 2 + dx, by = G.by;
      ctx.fillStyle = "#8a5a33"; ctx.fillRect(G.x - 4 + dx, by + G.bh, 8, G.y - by - G.bh - 2);
      let fill = "#fff6dc", edge = "#9b6a3a";
      if (showing && picked) { fill = good ? "#c9f2d6" : "#ffd5d5"; edge = good ? "#17804f" : "#c23b3b"; }
      else if (showing && good) { fill = "#c9f2d6"; edge = "#17804f"; }
      ctx.fillStyle = "#0002"; rr(ctx, bx + 3, by + 4, G.bw, G.bh, 12); ctx.fill();
      ctx.fillStyle = fill; ctx.strokeStyle = edge; ctx.lineWidth = 4; rr(ctx, bx, by, G.bw, G.bh, 12); ctx.fill(); ctx.stroke();
      label(ctx, Q.opts[i], bx + G.bw / 2, by + G.bh * .5, G.bh * .66);
    }
    // عداد الكنوز
    ctx.fillStyle = "#ffffffd0"; rr(ctx, 10, 34, 74, 30, 15); ctx.fill(); chest(30, 58, 22, .3); label(ctx, String(coins), 62, 49, 20);
    progress(ctx, W, N, R.res.length, R.res);
    drawParts(ctx, parts, dt);
  }
  const stopIt = loop(o.still, frame, () => window.removeEventListener("resize", C.fit));
  return { stop: stopIt };
}

/* ================= المنطاد والمرساة (الدرس 2) ================= */
// الحرف المفخّم يصعد مع المنطاد، والمرقّق ينزل مع المرساة إلى القاع
// o: { rounds: [{ c: "ص", heavy: true }], speak(r), onRound(r, ok), onEnd(score), still(), hold }
function balloon(host, o) {
  const C = makeCanvas(host, 1.2), { ctx } = C, N = o.rounds.length, R = rounds(o, N);
  let parts = [], up = [], down = [], shake = 0, fly = null;
  const choose = (h) => { const Q = o.rounds[R.r], ok = h === Q.heavy; if (!R.answer(h ? 0 : 1, ok, 2.8)) return;
    fly = { c: Q.c, heavy: Q.heavy, k: 0 }; if (!ok) shake = .5; };
  const onDown = (e) => { const p = ptr(C, e); e.preventDefault(); choose(p.y < C.H * .5); };
  const onKey = (e) => { if (e.key === "ArrowUp") choose(true); else if (e.key === "ArrowDown") choose(false); };
  C.cv.addEventListener("pointerdown", onDown); window.addEventListener("keydown", onKey); window.addEventListener("resize", C.fit); C.cv.style.touchAction = "none";
  const crate = (x, y, s, c, col) => { ctx.fillStyle = "#0002"; rr(ctx, x - s / 2 + 3, y - s / 2 + 4, s, s, s * .15); ctx.fill();
    ctx.fillStyle = col || "#fff6dc"; ctx.strokeStyle = "#9b6a3a"; ctx.lineWidth = Math.max(2, s * .06); rr(ctx, x - s / 2, y - s / 2, s, s, s * .15); ctx.fill(); ctx.stroke();
    label(ctx, c, x, y, s * .66); };
  function frame(dt, t) {
    const { W, H } = C, sea = H * .62, Q = o.rounds[Math.min(R.r, N - 1)];
    R.tick(dt); if (shake > 0) shake -= dt;
    let g = ctx.createLinearGradient(0, 0, 0, sea); g.addColorStop(0, "#ffb88a"); g.addColorStop(.5, "#ffe1b8"); g.addColorStop(1, "#cfeeff"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, sea);
    for (let k = 0; k < 3; k++) { const cx = ((k * .37 + t * .01) % 1.2) * W * 1.1 - W * .1, cy = H * (.12 + k * .1), s = H * .03;
      ctx.fillStyle = "#ffffffcc"; ctx.beginPath(); ctx.arc(cx, cy, s, 0, 7); ctx.arc(cx + s, cy + s * .2, s * .8, 0, 7); ctx.arc(cx - s, cy + s * .25, s * .7, 0, 7); ctx.fill(); }
    g = ctx.createLinearGradient(0, sea, 0, H); g.addColorStop(0, "#3fb4d6"); g.addColorStop(1, "#0f4f7a"); ctx.fillStyle = g; ctx.fillRect(0, sea, W, H - sea);
    ctx.fillStyle = "#e6cf8f"; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H - H * .05 - Math.sin(x * .03) * 6); ctx.lineTo(W, H); ctx.fill();
    for (const x of [.1, .9, .22]) { ctx.strokeStyle = "#2f9a6a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(W * x, H - H * .04); for (let k = 1; k < 6; k++) ctx.lineTo(W * x + Math.sin(t * 1.4 + k + x * 9) * 6 * (calm() ? 0 : 1), H - H * .04 - k * H * .025); ctx.stroke(); }
    // المنطاد (يمين أعلى) والمرساة (يسار أسفل)
    const bx = W * .78, byy = H * .24 + (calm() ? 0 : Math.sin(t * 1.3) * 5), br = Math.min(W * .14, 70);
    ["#e0393e", "#ffd23f", "#2a5fd0", "#ffd23f", "#e0393e"].forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(bx, byy, br * (1 - k * .19), br * 1.1, 0, 0, 7); ctx.fill(); });
    ctx.strokeStyle = "#6b3d1e"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx - br * .6, byy + br * .8); ctx.lineTo(bx - br * .35, byy + br * 1.5); ctx.moveTo(bx + br * .6, byy + br * .8); ctx.lineTo(bx + br * .35, byy + br * 1.5); ctx.stroke();
    ctx.fillStyle = "#9b6a3a"; rr(ctx, bx - br * .45, byy + br * 1.5, br * .9, br * .5, 6); ctx.fill();
    up.forEach((c, k) => { ctx.fillStyle = "#fff6dc"; rr(ctx, bx - br * .42 + (k % 4) * br * .22, byy + br * 1.38 - Math.floor(k / 4) * br * .14, br * .18, br * .18, 3); ctx.fill(); });
    ctx.fillStyle = "#ffffffe0"; rr(ctx, bx - br - 100, byy - 15, 92, 30, 15); ctx.fill(); label(ctx, "مفخّم", bx - br - 54, byy, 20, "#c8233a");
    const ax = W * .22, ay = H * .84;
    ctx.strokeStyle = "#555c66"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ax, sea); ctx.lineTo(ax, ay - 30); ctx.stroke();
    ctx.strokeStyle = "#3d434c"; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(ax, ay - 30); ctx.lineTo(ax, ay + 10); ctx.moveTo(ax - 16, ay - 22); ctx.lineTo(ax + 16, ay - 22); ctx.stroke();
    ctx.beginPath(); ctx.arc(ax, ay - 8, 20, .2, Math.PI - .2); ctx.stroke(); ctx.beginPath(); ctx.arc(ax, ay - 36, 6, 0, 7); ctx.stroke();
    down.forEach((c, k) => { ctx.fillStyle = "#fff6dcdd"; rr(ctx, ax + 30 + (k % 5) * 18, H - H * .07 - Math.floor(k / 5) * 18, 15, 15, 3); ctx.fill(); });
    ctx.fillStyle = "#ffffffe0"; rr(ctx, ax - 46, ay + 22, 92, 30, 15); ctx.fill(); label(ctx, "مرقّق", ax, ay + 37, 20, "#2a5fd0");
    // سهما التلميح
    ctx.globalAlpha = .55; ctx.fillStyle = "#fff"; const ar = (x, y, d) => { ctx.beginPath(); ctx.moveTo(x, y - d * 16); ctx.lineTo(x - 18, y + d * 6); ctx.lineTo(x + 18, y + d * 6); ctx.fill(); };
    ar(W * .5, H * .1, 1); ar(W * .5, H * .93, -1); ctx.globalAlpha = 1;
    // القارب والصندوق
    const qx = W * .5, qy = sea + (calm() ? 0 : Math.sin(t * 2) * 3), cs = Math.min(W * .24, 110);
    ctx.fillStyle = "#a35f2b"; ctx.beginPath(); ctx.moveTo(qx - cs * .9, qy - cs * .05); ctx.lineTo(qx + cs * .9, qy - cs * .05); ctx.lineTo(qx + cs * .6, qy + cs * .3); ctx.lineTo(qx - cs * .6, qy + cs * .3); ctx.fill();
    ctx.fillStyle = "#ffffff55"; ctx.fillRect(qx - cs * .8, qy + cs * .02, cs * 1.6, 4);
    if (R.state === "ask" || R.state === "wait") { const dx = shake > 0 ? Math.sin(t * 60) * 6 : 0; crate(qx + dx, qy - cs * .55 - (calm() ? 0 : Math.abs(Math.sin(t * 3)) * 4), cs, R.state === "ask" ? Q.c : "؟"); }
    if (fly) { fly.k = Math.min(1, fly.k + dt * (R.t > 2.2 && R.pick >= 0 && (R.pick === 0) !== fly.heavy ? 0 : .9));
      const k = fly.k * fly.k * (3 - 2 * fly.k), tx = fly.heavy ? bx : ax + 40, ty = fly.heavy ? byy + br * 1.6 : H - H * .08;
      const x = qx + (tx - qx) * k, y = qy - cs * .55 + (ty - qy + cs * .55) * k - Math.sin(k * Math.PI) * H * .08 * (fly.heavy ? 1 : -.3), s = cs * (1 - k * .75);
      if (!fly.heavy) for (let b = 0; b < 3; b++) { ctx.strokeStyle = "#ffffff99"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + Math.sin(t * 4 + b) * 10, y - 20 - b * 14 - ((t * 40) % 14), 4, 0, 7); ctx.stroke(); }
      const col = R.pick >= 0 ? ((R.pick === 0) === fly.heavy ? "#c9f2d6" : "#ffd5d5") : "#fff6dc"; crate(x, y, s, fly.c, col);
      if (fly.k >= 1) { (fly.heavy ? up : down).push(fly.c); if (R.res[R.res.length - 1]) burst(parts, x, y, 14, 300); fly = null; } }
    progress(ctx, W, N, R.res.length, R.res);
    drawParts(ctx, parts, dt);
  }
  const stopIt = loop(o.still, frame, () => { window.removeEventListener("keydown", onKey); window.removeEventListener("resize", C.fit); });
  return { up: () => choose(true), down: () => choose(false), stop: stopIt };
}

/* ================= جسر الكلمة (الدرس 3) ================= */
// ألواح الحروف تطفو في النهر، يرفعها الطفل إلى الجسر بترتيب الكلمة (من اليمين) فتعبر السيارة
// o: { words: [{ letters: ["ب","ر","ق"] }], pool: [...], onWord(i), onPlace(ok, c, next), onEnd(mistakes), still() }
function bridge(host, o) {
  const C = makeCanvas(host, 1.15), { ctx } = C;
  let wi = 0, need = 0, planks = [], parts = [], mistakes = 0, car = 0, carGo = false, endT = 0, done = false, shake = 0, flying = [];
  const word = () => o.words[wi];
  const geo = () => { const W = C.W, H = C.H, n = word().letters.length, gx0 = W * .2, gx1 = W * .8, sw = (gx1 - gx0) / n, y = H * .46; return { n, gx0, gx1, sw, y }; };
  function deal() {
    const nc = word().letters[need], others = shuffle(o.pool.filter(c => c !== nc)).slice(0, 3), cs = shuffle([nc, ...others]);
    planks = cs.map((c, k) => ({ c, x: .16 + k * .227, ph: Math.random() * 6, sink: 0 }));
  }
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  o.onWord(0); deal();
  const pw = () => Math.min(C.W * .19, 96);
  const onDown = (e) => { if (done || carGo || need >= word().letters.length) return; const p = ptr(C, e); e.preventDefault();
    const y0 = C.H * .78;
    planks.forEach(pl => { if (pl.sink || pl.gone) return; const x = pl.x * C.W; if (Math.abs(p.x - x) < pw() * .6 && Math.abs(p.y - y0) < pw() * .7) take(pl); }); };
  function take(pl) {
    const nc = word().letters[need];
    if (pl.c !== nc) { mistakes++; pl.sink = 1; shake = .4; burst(parts, pl.x * C.W, C.H * .8, 8, 160, ["#bfe9ff", "#ffffff", "#7fd0f0"]); o.onPlace(false, pl.c, nc); return; }
    pl.gone = true; const i = need; need++;
    flying.push({ c: pl.c, i, x0: pl.x * C.W, y0: C.H * .78, k: 0 });
    const nx = word().letters[need] || null;
    o.onPlace(true, pl.c, nx);
    if (!nx) planks = []; else setTimeout(() => { if (o.still() && need < word().letters.length) deal(); }, 450);
  }
  C.cv.addEventListener("pointerdown", onDown); window.addEventListener("resize", C.fit); C.cv.style.touchAction = "none";
  function drawCar(x, y, s) {
    ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(x - s * .3, y - s * .08, s * .13, 0, 7); ctx.arc(x + s * .3, y - s * .08, s * .13, 0, 7); ctx.fill();
    ctx.fillStyle = "#2a5fd0"; rr(ctx, x - s * .5, y - s * .42, s, s * .3, s * .08); ctx.fill(); rr(ctx, x - s * .3, y - s * .62, s * .55, s * .25, s * .08); ctx.fill();
    ctx.fillStyle = "#bfe6ff"; rr(ctx, x - s * .25, y - s * .57, s * .2, s * .15, 3); ctx.fill(); rr(ctx, x, y - s * .57, s * .2, s * .15, 3); ctx.fill();
    ctx.fillStyle = "#ffd23f"; ctx.fillRect(x - s * .52, y - s * .36, s * .08, s * .08);
  }
  function frame(dt, t) {
    const { W, H } = C, G = geo(), wd = word();
    if (shake > 0) shake -= dt;
    let g = ctx.createLinearGradient(0, 0, 0, H * .5); g.addColorStop(0, "#9fdcff"); g.addColorStop(1, "#e7f7ff"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#b7c7e8"; ctx.beginPath(); ctx.moveTo(0, H * .4); for (let x = 0; x <= W; x += W / 6) ctx.lineTo(x, H * .4 - (x / (W / 6)) % 2 * H * .1 - H * .04); ctx.lineTo(W, H * .5); ctx.lineTo(0, H * .5); ctx.fill();
    // النهر
    g = ctx.createLinearGradient(0, H * .55, 0, H); g.addColorStop(0, "#47b6e0"); g.addColorStop(1, "#1e7fb5"); ctx.fillStyle = g; ctx.fillRect(0, H * .55, W, H * .45);
    ctx.strokeStyle = "#ffffff55"; ctx.lineWidth = 2;
    for (let k = 0; k < 6; k++) { const y = H * .6 + k * H * .065; ctx.beginPath(); for (let x = 0; x <= W; x += 14) ctx.lineTo(x, y + Math.sin(x * .05 - (calm() ? 0 : t * 2) + k) * 3); ctx.stroke(); }
    // الضفتان
    ctx.fillStyle = "#6fbf59"; ctx.fillRect(0, G.y, G.gx0, H * .1); ctx.fillRect(G.gx1, G.y, W - G.gx1, H * .1);
    ctx.fillStyle = "#9c6b3f"; ctx.beginPath(); ctx.moveTo(0, G.y + H * .1); ctx.lineTo(G.gx0, G.y + H * .1); ctx.lineTo(G.gx0 - W * .05, H * .62); ctx.lineTo(0, H * .62); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W, G.y + H * .1); ctx.lineTo(G.gx1, G.y + H * .1); ctx.lineTo(G.gx1 + W * .05, H * .62); ctx.lineTo(W, H * .62); ctx.fill();
    ctx.fillStyle = "#58a948"; ctx.fillRect(0, G.y, G.gx0, 8); ctx.fillRect(G.gx1, G.y, W - G.gx1, 8);
    // الحبال
    ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(G.gx0, G.y - H * .09); ctx.quadraticCurveTo(W / 2, G.y - H * .01, G.gx1, G.y - H * .09); ctx.stroke();
    ctx.fillStyle = "#8a5a33"; ctx.fillRect(G.gx0 - 4, G.y - H * .1, 8, H * .1); ctx.fillRect(G.gx1 - 4, G.y - H * .1, 8, H * .1);
    // خانات الجسر من اليمين
    for (let i = 0; i < G.n; i++) { const x = G.gx1 - (i + 1) * G.sw, got = i < need && !flying.some(f => f.i === i);
      if (got) { ctx.fillStyle = "#c98f55"; ctx.strokeStyle = "#8d5526"; ctx.lineWidth = 2; rr(ctx, x + 2, G.y, G.sw - 4, H * .07, 6); ctx.fill(); ctx.stroke(); label(ctx, wd.letters[i], x + G.sw / 2, G.y + H * .035, Math.min(H * .06, G.sw * .6)); }
      else { ctx.setLineDash([5, 5]); ctx.strokeStyle = i === need ? "#ffd23f" : "#ffffffaa"; ctx.lineWidth = i === need ? 3 : 2; rr(ctx, x + 2, G.y, G.sw - 4, H * .07, 6); ctx.stroke(); ctx.setLineDash([]); } }
    // الكلمة
    ctx.fillStyle = "#ffffffe6"; rr(ctx, W / 2 - 90, 34, 180, 54, 16); ctx.fill(); label(ctx, wd.letters.join(""), W / 2, 61, 38);
    ctx.fillStyle = "#1b1d4599"; ctx.font = `700 14px ${FONT}`; ctx.fillText(`${wi + 1} / ${o.words.length}`, W / 2, 18);
    // السيارة تعبر من اليمين إلى اليسار
    if (carGo) { car = Math.min(1, car + dt / 2.4); if (car >= 1 && (endT += dt) > 1) { carGo = false; car = 0; endT = 0;
      if (wi + 1 >= o.words.length) { done = true; o.onEnd(mistakes); } else { wi++; need = 0; flying = []; o.onWord(wi); deal(); } } }
    const cx = (W - 34) - car * (W - 68), cy = G.y + 2;
    if (!done) drawCar(cx, cy, Math.min(W * .14, 64));
    // الألواح الطائرة نحو الجسر
    flying = flying.filter(f => { f.k = Math.min(1, f.k + dt * 2.2); const tx = G.gx1 - (f.i + .5) * G.sw, ty = G.y + H * .035, e = f.k * f.k * (3 - 2 * f.k);
      const x = f.x0 + (tx - f.x0) * e, y = f.y0 + (ty - f.y0) * e - Math.sin(e * Math.PI) * H * .12, w = pw() + (G.sw - 4 - pw()) * e;
      ctx.fillStyle = "#c98f55"; rr(ctx, x - w / 2, y - H * .035, w, H * .07, 6); ctx.fill(); label(ctx, f.c, x, y, Math.min(H * .06, w * .6));
      if (f.k >= 1) { burst(parts, x, y, 10, 260); if (f.i === word().letters.length - 1) { carGo = true; car = 0; } return false; } return true; });
    // الألواح في الماء
    planks.forEach(pl => { if (pl.gone) return; if (pl.sink) { pl.sink += dt; if (pl.sink > 1.6) pl.sink = 0; }
      const x = pl.x * W + (pl.sink && shake > 0 ? Math.sin(t * 60) * 4 : 0), dip = pl.sink ? Math.sin(Math.min(1, (pl.sink - 1) / .6) * Math.PI) * 30 : 0,
        y = H * .78 + (calm() ? 0 : Math.sin(t * 2 + pl.ph) * 4) + dip, w = pw(), h = w * .62;
      ctx.fillStyle = "#0003"; ctx.beginPath(); ctx.ellipse(x, y + h * .5, w * .55, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = pl.sink ? "#e9b3a8" : "#d8a066"; ctx.strokeStyle = "#8d5526"; ctx.lineWidth = 3; rr(ctx, x - w / 2, y - h / 2, w, h, 8); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#b67c43"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - w * .4, y - h * .3); ctx.lineTo(x + w * .4, y - h * .3); ctx.moveTo(x - w * .4, y + h * .32); ctx.lineTo(x + w * .4, y + h * .32); ctx.stroke();
      label(ctx, pl.c, x, y, h * .72); });
    drawParts(ctx, parts, dt);
  }
  const stopIt = loop(o.still, frame, () => window.removeEventListener("resize", C.fit));
  return { stop: stopIt, need: () => word().letters[need] };
}

/* ================= قفزة الضفدع (الدرس 4) ================= */
// يسمع المقطع ويقفز الضفدع إلى ورقة اللوتس التي عليها
// o: { rounds: [{ opts: ["بَ","بِ","بُ"], ans: 1 }], speak(r), onRound(r, ok), onEnd(score), still(), hold }
function frog(host, o) {
  const C = makeCanvas(host, 1.2), { ctx } = C, N = o.rounds.length, R = rounds(o, N);
  let parts = [], ripples = [], jump = null, home = 1, prev = 1, onRow = -1, hidden = 0, scroll = 0;
  const padX = (i) => C.W * (.2 + i * .3), rowY = () => C.H * .4, homeY = () => C.H * .8, padR = () => Math.min(C.W * .13, 66);
  R.onNext = () => { prev = home; home = onRow < 0 ? o.rounds[R.r - 1].ans : onRow; onRow = -1; scroll = 1; };
  const hop = (i) => { if (R.state !== "ask" || jump) return; const ok = i === o.rounds[R.r].ans; R.answer(i, ok, 2.5);
    jump = { x0: padX(home), y0: homeY(), x1: padX(i), y1: rowY(), k: 0, ok, i }; };
  const onDown = (e) => { const p = ptr(C, e); e.preventDefault(); if (p.y > C.H * .62) return; hop(p.x < C.W / 3 ? 0 : p.x < C.W * 2 / 3 ? 1 : 2); };
  const onKey = (e) => { if (e.key === "ArrowLeft") hop(0); else if (e.key === "ArrowUp") hop(1); else if (e.key === "ArrowRight") hop(2); };
  C.cv.addEventListener("pointerdown", onDown); window.addEventListener("keydown", onKey); window.addEventListener("resize", C.fit); C.cv.style.touchAction = "none";
  function pad(x, y, r, txt, fill) {
    ctx.fillStyle = "#0a5a3a44"; ctx.beginPath(); ctx.ellipse(x + 3, y + 5, r, r * .62, 0, 0, 7); ctx.fill();
    ctx.fillStyle = fill || "#3fae5a"; ctx.beginPath(); ctx.moveTo(x, y); ctx.ellipse(x, y, r, r * .62, 0, -1.2, 4.9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#0003"; ctx.lineWidth = 2; for (let k = 0; k < 5; k++) { const a = -1 + k * 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * .8, y + Math.sin(a) * r * .5); ctx.stroke(); }
    if (txt) { ctx.fillStyle = "#fffdf6"; ctx.beginPath(); ctx.ellipse(x, y, r * .64, r * .44, 0, 0, 7); ctx.fill(); label(ctx, txt, x, y, r * .66); }
  }
  function drawFrog(x, y, s, t) {
    const b = calm() ? 0 : Math.sin(t * 3) * s * .02;
    ctx.fillStyle = "#3fa34d"; ctx.beginPath(); ctx.ellipse(x - s * .42, y + s * .12, s * .25, s * .14, -.4, 0, 7); ctx.ellipse(x + s * .42, y + s * .12, s * .25, s * .14, .4, 0, 7); ctx.fill();
    ctx.fillStyle = "#58c068"; ctx.beginPath(); ctx.ellipse(x, y - s * .05 + b, s * .48, s * .38, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#c9f0a8"; ctx.beginPath(); ctx.ellipse(x, y + s * .05 + b, s * .3, s * .22, 0, 0, 7); ctx.fill();
    for (const d of [-1, 1]) { ctx.fillStyle = "#58c068"; ctx.beginPath(); ctx.arc(x + d * s * .22, y - s * .4 + b, s * .15, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x + d * s * .22, y - s * .42 + b, s * .1, 0, 7); ctx.fill();
      ctx.fillStyle = "#1b1d45"; ctx.beginPath(); ctx.arc(x + d * s * .23, y - s * .41 + b, s * .05, 0, 7); ctx.fill(); }
    ctx.strokeStyle = "#1b5e2a"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y - s * .14 + b, s * .16, .3, Math.PI - .3); ctx.stroke();
    ctx.fillStyle = "#ff9aa8"; ctx.beginPath(); ctx.arc(x - s * .3, y - s * .12 + b, s * .05, 0, 7); ctx.arc(x + s * .3, y - s * .12 + b, s * .05, 0, 7); ctx.fill();
  }
  function frame(dt, t) {
    const { W, H } = C, Q = o.rounds[Math.min(R.r, N - 1)], r = padR(), d = homeY() - rowY();
    R.tick(dt); if (scroll > 0) scroll = Math.max(0, scroll - dt * 2.2);
    const e = 1 - scroll;
    let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#5cc2c9"); g.addColorStop(1, "#2a8fa8"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#7fd08a"; ctx.fillRect(0, 0, W, H * .08);
    ctx.fillStyle = "#4aa35a"; for (let x = 0; x < W; x += 26) { ctx.beginPath(); ctx.moveTo(x, H * .08); ctx.lineTo(x + 6, H * .03 + (x % 3) * 4); ctx.lineTo(x + 12, H * .08); ctx.fill(); }
    for (let k = 0; k < 9; k++) { const x = (k * 97 + 30) % W, y = H * .15 + ((k * 61 + (calm() ? 0 : t * 12)) % (H * .8)); ctx.strokeStyle = "#ffffff30"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 16, 5, 0, 0, 7); ctx.stroke(); }
    for (const sx of [0, W]) for (let k = 0; k < 6; k++) { const x = sx + (sx ? -1 : 1) * (8 + k * 7), y = H * (.25 + k * .12);
      ctx.strokeStyle = "#3a8a3c"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y + 40); ctx.quadraticCurveTo(x + Math.sin(t + k) * 5 * (calm() ? 0 : 1), y + 10, x, y - 20); ctx.stroke();
      ctx.fillStyle = "#8a5a33"; ctx.beginPath(); ctx.ellipse(x, y - 20, 4, 10, 0, 0, 7); ctx.fill(); }
    // الأوراق: ورقة الضفدع في الأسفل، وصف الخيارات فوقها
    if (scroll > 0) { pad(padX(prev), homeY() + e * d, r); pad(padX(home), rowY() + e * d, r); }
    else {
      pad(padX(home), homeY(), r);
      for (let i = 0; i < 3; i++) {
        if (R.state === "wait") { ctx.globalAlpha = .45; pad(padX(i), rowY(), r * .85); ctx.globalAlpha = 1; continue; }
        let fill; if (R.state === "show" && !jump && !hidden) { if (i === Q.ans) fill = "#2fbf71"; else if (i === R.pick) fill = "#d9705f"; }
        pad(padX(i), rowY() + (fill && i !== Q.ans ? 8 : 0), r, Q.opts[i], fill);
      }
    }
    // الضفدع
    let px, py;
    if (jump) { jump.k = Math.min(1, jump.k + dt * 2.4); const k = jump.k; px = jump.x0 + (jump.x1 - jump.x0) * k; py = jump.y0 + (jump.y1 - jump.y0) * k - Math.sin(k * Math.PI) * H * .15;
      if (k >= 1) { if (jump.ok) { onRow = jump.i; burst(parts, px, py - r * .3, 16, 320); }
        else { hidden = .8; for (let s = 0; s < 3; s++) ripples.push({ x: px, y: py, r: 5 + s * 12, l: 1 }); burst(parts, px, py, 10, 200, ["#bfe9ff", "#fff", "#7fd0f0"]); }
        jump = null; } }
    else if (scroll > 0) { px = padX(home); py = rowY() + e * d; }
    else if (onRow >= 0) { px = padX(onRow); py = rowY(); }
    else { px = padX(home); py = homeY(); }
    if (hidden > 0 && (hidden -= dt) <= 0) { hidden = 0; onRow = Q.ans; burst(parts, padX(onRow), rowY() - r * .3, 8, 200); }
    ripples = ripples.filter(p => { p.l -= dt; p.r += dt * 40; ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, p.l)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * .4, 0, 0, 7); ctx.stroke(); return p.l > 0; });
    if (!hidden) drawFrog(px, py - r * .2, Math.min(W * .16, 78), t);
    progress(ctx, W, N, R.res.length, R.res);
    drawParts(ctx, parts, dt);
  }
  const stopIt = loop(o.still, frame, () => { window.removeEventListener("keydown", onKey); window.removeEventListener("resize", C.fit); });
  return { hop, stop: stopIt };
}

/* ================= الصاروخ (الدرس 5) ================= */
// حركة أم تنوين؟ يسمع المقطع ويوجّه الصاروخ إلى الحلقة التي عليها
// o: { rounds: [{ opts: ["بَ","بًا"], ans: 1 }], speak(r), onRound(r, ok), onEnd(score), still(), hold }
function rocket(host, o) {
  const C = makeCanvas(host, 1.25), { ctx } = C, N = o.rounds.length, R = rounds(o, N);
  let lane = 0, rx = .5, gy = -1, parts = [], shake = 0, flash = null;
  const stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.8 + .4, v: .03 + Math.random() * .08 }));
  const planets = [{ x: .15, y: .25, r: .07, c: "#f19c79", ring: true }, { x: .85, y: .7, r: .05, c: "#9bc3e6" }, { x: .78, y: .15, r: .03, c: "#b9a7e0" }];
  const laneX = (k) => C.W * (k ? .72 : .28);
  const set = (k) => { lane = k; };
  const onDown = (e) => { const p = ptr(C, e); e.preventDefault(); set(p.x < C.W / 2 ? 0 : 1); };
  const onKey = (e) => { if (e.key === "ArrowLeft") set(0); else if (e.key === "ArrowRight") set(1); };
  C.cv.addEventListener("pointerdown", onDown); window.addEventListener("keydown", onKey); window.addEventListener("resize", C.fit); C.cv.style.touchAction = "none";
  const speed = () => .2 + Math.min(.08, R.r * .008);
  function frame(dt, t) {
    const { W, H } = C, Q = o.rounds[Math.min(R.r, N - 1)], go = R.state === "ask" ? 1 : .35;
    if (R.state === "wait" && gy < 0) gy = -.15;
    R.tick(dt); if (shake > 0) shake -= dt;
    let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0b0f3a"); g.addColorStop(1, "#2a1f6b"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    stars.forEach(s => { s.y += s.v * dt * (1 + go * 2); if (s.y > 1) { s.y = 0; s.x = Math.random(); } ctx.fillStyle = "#fff"; ctx.globalAlpha = .5 + .5 * Math.sin(t * 3 + s.x * 20) * (calm() ? 0 : 1); ctx.fillRect(s.x * W, s.y * H, s.s, s.s); });
    ctx.globalAlpha = 1;
    planets.forEach(p => { p.y += dt * .01; if (p.y > 1.2) p.y = -.2; const x = p.x * W, y = p.y * H, r = p.r * W;
      ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = "#ffffff30"; ctx.beginPath(); ctx.arc(x - r * .3, y - r * .3, r * .5, 0, 7); ctx.fill();
      if (p.ring) { ctx.strokeStyle = "#ffd9a8"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * .45, -.3, 0, 7); ctx.stroke(); } });
    // الحلقتان تنزلان نحو الصاروخ
    const rocketY = H * .8;
    if (R.state === "ask") { gy += speed() * dt; if (gy * H >= rocketY - H * .05) { const ok = lane === Q.ans; R.answer(lane, ok, 1.6); flash = { lane, ok }; if (ok) burst(parts, laneX(lane), rocketY - H * .1, 18, 340); else shake = .5; } }
    else if (R.state === "show") gy += speed() * dt * 1.2;
    else if (R.state === "wait") { gy = -.15; flash = null; }
    const gr = Math.min(W * .18, 84);
    if (gy > -.14 && !(R.state === "show" && flash && flash.ok && gy * H > rocketY)) for (let k = 0; k < 2; k++) {
      const x = laneX(k), y = gy * H; let edge = k ? "#4aa3ff" : "#ffb03b", fill = "#ffffffee";
      if (flash && flash.lane === k) { edge = flash.ok ? "#2fbf71" : "#e24b4b"; fill = flash.ok ? "#d6f7e2" : "#ffe0e0"; }
      if (flash && !flash.ok && k === Q.ans) { edge = "#2fbf71"; fill = "#d6f7e2"; }
      ctx.save(); ctx.shadowColor = edge; ctx.shadowBlur = 18; ctx.strokeStyle = edge; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(x, y, gr, gr * .9, 0, 0, 7); ctx.stroke(); ctx.restore();
      ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, gr * .78, gr * .7, 0, 0, 7); ctx.fill();
      if (R.state !== "wait") label(ctx, Q.opts[k], x, y, gr * .72);
    }
    // الصاروخ
    rx += ((lane ? .72 : .28) - rx) * Math.min(1, dt * 8);
    const x = rx * W + (shake > 0 ? Math.sin(t * 60) * 6 : 0), y = rocketY, s = Math.min(W * .12, 58), tilt = ((lane ? .72 : .28) - rx) * 1.2;
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
    const fl = calm() ? 1 : 1 + Math.sin(t * 40) * .15;
    ctx.fillStyle = "#ff7a2f"; ctx.beginPath(); ctx.moveTo(-s * .22, s * .6); ctx.lineTo(0, s * (.6 + .6 * fl)); ctx.lineTo(s * .22, s * .6); ctx.fill();
    ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.moveTo(-s * .12, s * .6); ctx.lineTo(0, s * (.6 + .35 * fl)); ctx.lineTo(s * .12, s * .6); ctx.fill();
    ctx.fillStyle = "#e0393e"; ctx.beginPath(); ctx.moveTo(-s * .3, s * .2); ctx.lineTo(-s * .55, s * .65); ctx.lineTo(-s * .2, s * .55); ctx.fill(); ctx.beginPath(); ctx.moveTo(s * .3, s * .2); ctx.lineTo(s * .55, s * .65); ctx.lineTo(s * .2, s * .55); ctx.fill();
    ctx.fillStyle = "#f4f6fb"; ctx.beginPath(); ctx.moveTo(0, -s * .9); ctx.quadraticCurveTo(s * .42, -s * .4, s * .3, s * .6); ctx.lineTo(-s * .3, s * .6); ctx.quadraticCurveTo(-s * .42, -s * .4, 0, -s * .9); ctx.fill();
    ctx.fillStyle = "#e0393e"; ctx.beginPath(); ctx.moveTo(0, -s * .9); ctx.quadraticCurveTo(s * .2, -s * .7, s * .26, -s * .5); ctx.lineTo(-s * .26, -s * .5); ctx.quadraticCurveTo(-s * .2, -s * .7, 0, -s * .9); ctx.fill();
    ctx.fillStyle = "#4aa3ff"; ctx.strokeStyle = "#c9cfdd"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -s * .1, s * .15, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
    progress(ctx, W, N, R.res.length, R.res);
    drawParts(ctx, parts, dt, 300);
  }
  const stopIt = loop(o.still, frame, () => { window.removeEventListener("keydown", onKey); window.removeEventListener("resize", C.fit); });
  return { left: () => set(0), right: () => set(1), stop: stopIt };
}

window.RehlaGames = { race, basket, treasure, balloon, bridge, frog, rocket };
})();
