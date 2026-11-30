/* رحلة الحروف — مؤثرات خفيفة (مستوحاة من Magic UI، بكود عادي يعمل دون إنترنت)
   FX.confetti()  قصاصات ذهبية ونيلية ونجوم ثمانية
   FX.ticker(el)  عدّاد يعدّ من الصفر حتى قيمته
   FX.bars(root)  أشرطة التقدّم تمتلئ بحركة
   من إنشاء م. كريم عادل اللوح · Created by Eng. Kareem Adel Allouh */
(function () {
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function confetti() {
    if (calm()) return;
    const c = document.createElement("canvas"), x = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1);
    c.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999";
    const W = innerWidth, H = innerHeight; c.width = W * dpr; c.height = H * dpr; x.scale(dpr, dpr); document.body.appendChild(c);
    const cols = ["#ffd23f", "#ffe48a", "#1d2063", "#3d43a8", "#ffffff", "#e0ac00"];
    const P = Array.from({ length: 140 }, (_, i) => {
      const side = i % 2, a = (side ? -1 : 1) * (0.5 + Math.random() * 0.6);
      return { x: side ? W + 10 : -10, y: H * (0.55 + Math.random() * 0.3), vx: -Math.sin(a) * (6 + Math.random() * 7) * (side ? 1 : -1) * (side ? -1 : 1), vy: -(9 + Math.random() * 8),
        r: 4 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[i % cols.length], star: i % 5 === 0, w: Math.random() * 6 };
    });
    P.forEach((p, i) => { p.vx = (i % 2 ? -1 : 1) * (3 + Math.random() * 7); });
    const t0 = performance.now();
    (function f(now) {
      const t = now - t0; x.clearRect(0, 0, W, H);
      P.forEach(p => {
        p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.w += .15;
        x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.globalAlpha = Math.max(0, 1 - t / 2800); x.fillStyle = p.c;
        if (p.star) { x.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, rr = k % 2 ? p.r * .55 : p.r * 1.3; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.fill(); }
        else x.fillRect(-p.r / 2, -p.r * Math.abs(Math.cos(p.w)) / 2, p.r, p.r * 1.6 * Math.abs(Math.cos(p.w)) + 1);
        x.restore();
      });
      if (t < 2900) requestAnimationFrame(f); else c.remove();
    })(t0);
  }
  function ticker(el) {
    const tn = [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.textContent)); if (!tn) return;
    const end = parseInt(tn.textContent, 10); if (!end || calm()) return;
    const t0 = performance.now(), d = Math.min(1400, 500 + end * 40);
    (function f(now) { const k = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - k, 3); tn.textContent = Math.round(end * e); if (k < 1 && el.isConnected) requestAnimationFrame(f); })(t0);
  }
  function bars(root) {
    if (calm()) return;
    root.querySelectorAll(".achbar i").forEach(i => {
      const w = i.style.width; i.style.transition = "none"; i.style.width = "0";
      requestAnimationFrame(() => requestAnimationFrame(() => { i.style.transition = "width 1.1s cubic-bezier(.2,.8,.2,1)"; i.style.width = w; }));
    });
  }
  window.FX = { confetti, ticker, bars };
})();
