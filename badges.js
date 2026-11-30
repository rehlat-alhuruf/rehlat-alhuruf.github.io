/* =====================================================================
   رحلة الحروف — رسوم الأوسمة (SVG)
   كل وسام: نجمة ثمانية بلون درجته (برونزي، فضي، ذهبي، نيلي ملكي)،
   وفي وسطها رسم يخصّ مجموعته (حرف الدرس، فانوس المواظبة، بالونات الألعاب…).
   الوسام المقفل يظهر رسمه باهتاً ليعرف الطفل ما ينتظره.
   من إنشاء م. كريم عادل اللوح · Created by Eng. Kareem Adel Allouh
   ===================================================================== */
(function () {
  const TIERS = {
    bronze: { a: "#f6c79a", b: "#c9793d", c: "#8a4a1d", rib: "#c2213d" },
    silver: { a: "#ffffff", b: "#c3c8dc", c: "#7d8299", rib: "#2b59d1" },
    gold:   { a: "#fff6c8", b: "#ffd23f", c: "#b88d00", rib: "#1b8456" },
    royal:  { a: "#fff6c8", b: "#ffd23f", c: "#b88d00", rib: "#1d2063", royal: 1 }
  };
  let uid = 0;
  // نجمة ثمانية (مربعان متراكبان) بنصف قطر r حول (50,50)
  function star8(r, rot) {
    const p = [];
    for (let i = 0; i < 16; i++) {
      const ang = (i * 22.5 + (rot || 0)) * Math.PI / 180, rr = i % 2 ? r * 0.8 : r;
      p.push((50 + rr * Math.sin(ang)).toFixed(1) + "," + (50 - rr * Math.cos(ang)).toFixed(1));
    }
    return p.join(" ");
  }
  const G = "#ffd23f", W = "#ffffff", N = "#1d2063";
  // رسوم الوسط: دوال تعيد SVG داخل دائرة نصف قطرها ~24 حول (50,50)
  const ART = {
    // الخطوة الأولى: طريق منقّط يصعد إلى راية
    step: () => `<path d="M33 66 Q42 58 46 52 T58 40" fill="none" stroke="${W}" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.1 6.5"/>
      <circle cx="33" cy="66" r="3.4" fill="${G}"/><path d="M60 30 V50" stroke="${W}" stroke-width="2.6" stroke-linecap="round"/><path d="M61 30 L72 34.5 L61 39 Z" fill="${G}"/>`,
    // أذن صاغية: نقطة ينطلق منها موج الصوت
    ear: () => `<circle cx="38" cy="50" r="5" fill="${G}"/>
      <path d="M47 41 Q52 50 47 59 M54 35 Q63 50 54 65 M61 29 Q74 50 61 71" fill="none" stroke="${W}" stroke-width="3" stroke-linecap="round"/>`,
    // الشهادة الأولى: لفافة بشريط
    scroll: () => `<rect x="34" y="36" width="32" height="26" rx="3" fill="${W}"/><path d="M39 43 H61 M39 48.5 H61 M39 54 H53" stroke="${N}" stroke-width="2" stroke-linecap="round" opacity=".45"/>
      <circle cx="61" cy="61" r="6" fill="${G}" stroke="#b88d00" stroke-width="1.2"/><path d="M57 65 L55 73 L59.5 70.5 L61 74.5 L63 66" fill="#c2213d"/>`,
    // حرف الدرس بخط النسخ
    glyph: g => `<text x="50" y="${g.length > 2 ? 57 : 60}" text-anchor="middle" font-family="Amiri, 'Noto Naskh Arabic', serif" font-weight="700" font-size="${g.length > 2 ? 21 : 31}" fill="${W}">${g}</text>`,
    // ختم المستوى: رحل (حامل الكتاب) عليه كتاب مفتوح، ونجوم بعدد المستوى
    rehal: n => `<path d="M35 46 Q42.5 42 50 46 Q57.5 42 65 46 V58 Q57.5 54 50 58 Q42.5 54 35 58 Z" fill="${W}"/><path d="M50 46 V58" stroke="${N}" stroke-width="1.3" opacity=".4"/>
      <path d="M38 58 L60 70 M62 58 L40 70" stroke="${G}" stroke-width="3.2" stroke-linecap="round"/>
      ${Array.from({ length: n }, (_, i) => { const x = 50 + (i - (n - 1) / 2) * 7; return `<path transform="translate(${x} 35) scale(.42)" d="M0 -7 L2 -2.2 L7 -2.2 L3 1 L4.6 6 L0 3 L-4.6 6 L-3 1 L-7 -2.2 L-2 -2.2 Z" fill="${G}"/>`; }).join("")}`,
    // النجوم: هلال ونجمة ورقم
    stars: n => `<path d="M44 33 A17 17 0 1 0 63 59 A13.5 13.5 0 1 1 44 33 Z" fill="${G}"/>
      <path transform="translate(57 38) scale(.7)" d="M0 -7 L2 -2.2 L7 -2.2 L3 1 L4.6 6 L0 3 L-4.6 6 L-3 1 L-7 -2.2 L-2 -2.2 Z" fill="${W}"/>
      <text x="52" y="61" text-anchor="middle" font-family="'IBM Plex Sans Arabic', sans-serif" font-weight="800" font-size="12" fill="${W}">${n}</text>`,
    // العلامة الكاملة: 10 بين غصني زيتون
    perfect: n => `${[-1, 1].map(s => `<g transform="translate(50 50) scale(${s} 1)"><path d="M-17 13 Q-23 0 -15 -13" fill="none" stroke="${G}" stroke-width="2"/>
        ${[[-19.5, 7], [-20.5, -1], [-18, -8.5]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2" transform="rotate(${-60 + y * 3} ${x} ${y})" fill="${G}"/>`).join("")}</g>`).join("")}
      <text x="50" y="57" text-anchor="middle" font-family="'IBM Plex Sans Arabic', sans-serif" font-weight="800" font-size="19" fill="${W}">10</text>
      ${n > 1 ? `<text x="50" y="68" text-anchor="middle" font-family="'IBM Plex Sans Arabic', sans-serif" font-weight="700" font-size="8" fill="${G}">× ${n}</text>` : ""}`,
    // الألعاب: بالونات يزيد عددها مع الدرجة
    balloons: n => { const cols = ["#ff6b81", G, "#5ec2ff", "#7be0a5"], k = Math.min(n, 4), xs = { 1: [50], 2: [44, 56], 3: [40, 50, 60], 4: [38, 46, 54, 62] }[k];
      return xs.map((x, i) => { const y = 42 - (i % 2) * 4; return `<path d="M${x} ${y + 9} Q${x + 2} ${y + 16} 50 68" fill="none" stroke="${W}" stroke-width="1.1" opacity=".8"/>
        <ellipse cx="${x}" cy="${y}" rx="${k > 2 ? 5.6 : 7.5}" ry="${k > 2 ? 7 : 9}" fill="${cols[i]}"/><ellipse cx="${x - 2}" cy="${y - 3}" rx="1.4" ry="2.2" fill="#fff" opacity=".7"/>`; }).join(""); },
    // الواجبات: كرّاسة وقلم وعلامة صح
    task: n => `<rect x="35" y="33" width="26" height="33" rx="3" fill="${W}"/><path d="M35 33 V66" stroke="#c2213d" stroke-width="2.2"/>
      <path d="M41 49 L46 54 L55 43" fill="none" stroke="${G}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M64 37 L70 43 L56 62 L50 63.5 L51 57.5 Z" fill="${G}" stroke="#b88d00" stroke-width="1"/>
      ${n > 1 ? `<text x="48" y="64" text-anchor="middle" font-family="'IBM Plex Sans Arabic', sans-serif" font-weight="800" font-size="7.5" fill="${N}">${n}</text>` : ""}`,
    // بدائل النجوم: (أ) نجوم يزيد عددها حول الهلال
    starsA: k => `<path d="M46 34 A16 16 0 1 0 64 58 A12.5 12.5 0 1 1 46 34 Z" fill="${G}"/>
      ${Array.from({ length: k }, (_, i) => { const a = (-70 + i * (140 / Math.max(1, k - 1 || 1))) * Math.PI / 180, x = k === 1 ? 58 : 50 + 17 * Math.sin(a) * -1, y = k === 1 ? 40 : 50 - 17 * Math.cos(a); return `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(.55)" d="M0 -7 L2 -2.2 L7 -2.2 L3 1 L4.6 6 L0 3 L-4.6 6 L-3 1 L-7 -2.2 L-2 -2.2 Z" fill="${W}"/>`; }).join("")}`,
    // (ب) نجمة كبيرة ورقم واضح داخلها
    starsB: n => `<path transform="translate(50 50) scale(3)" d="M0 -7 L2 -2.2 L7 -2.2 L3 1 L4.6 6 L0 3 L-4.6 6 L-3 1 L-7 -2.2 L-2 -2.2 Z" fill="${G}"/>
      <text x="50" y="${n > 9 ? 55.5 : 56}" text-anchor="middle" font-family="'IBM Plex Sans Arabic', sans-serif" font-weight="800" font-size="${n > 9 ? 12 : 14}" fill="${N}">${n}</text>`,
    // (ج) هلال ونجمة، والرقم على لافتة أسفل الوسام
    starsC: n => `<path d="M44 33 A17 17 0 1 0 63 59 A13.5 13.5 0 1 1 44 33 Z" fill="${G}"/>
      <path transform="translate(57 42) scale(.85)" d="M0 -7 L2 -2.2 L7 -2.2 L3 1 L4.6 6 L0 3 L-4.6 6 L-3 1 L-7 -2.2 L-2 -2.2 Z" fill="${W}"/>
      <rect x="36" y="70" width="28" height="15" rx="7.5" fill="#fff" stroke="${N}" stroke-width="1.5"/>
      <text x="50" y="81.5" text-anchor="middle" font-family="'IBM Plex Sans Arabic', sans-serif" font-weight="800" font-size="11" fill="${N}">${n}</text>`,
    // بدائل الألعاب: (أ) قطع أحجية يزيد عددها
    puzzle: k => { const P = "M0 0 H7 Q7 -4 10 -4 Q13 -4 13 0 H20 V7 Q24 7 24 10 Q24 13 20 13 V20 H0 Z", pos = [[40, 40], [50, 40], [40, 50], [50, 50]], cols = [G, W, W, G];
      return `<g transform="translate(-4 -4)">${pos.map(([x, y], i) => `<path transform="translate(${x} ${y}) scale(.5)" d="${P}" fill="${i < k ? cols[i] : "none"}" stroke="${i < k ? "none" : W}" stroke-width="2.4" stroke-dasharray="3 3" opacity="${i < k ? 1 : .6}"/>`).join("")}</g>`; },
    // (ب) هدف وسهام يزيد عددها
    target: k => `<circle cx="47" cy="53" r="15" fill="${W}"/><circle cx="47" cy="53" r="10" fill="#c2213d"/><circle cx="47" cy="53" r="5" fill="${W}"/><circle cx="47" cy="53" r="2" fill="#c2213d"/>
      ${Array.from({ length: k }, (_, i) => { const r = [-8, 6, -22, 20][i]; return `<g transform="rotate(${r} 47 53)"><path d="M47 53 L66 34" stroke="${G}" stroke-width="2.6" stroke-linecap="round"/><path d="M66 34 L70 33 L69 30 M66 34 L67 30 L64 31" stroke="${G}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`; }).join("")}`,
    // (ج) يد التحكّم
    pad: k => `<path d="M33 50 Q33 41 41 41 H59 Q67 41 67 50 L69 60 Q70 66 64 65 L58 59 H42 L36 65 Q30 66 31 60 Z" fill="${W}"/>
      <path d="M40 47 V55 M36 51 H44" stroke="${N}" stroke-width="2.6" stroke-linecap="round"/>
      ${[[60, 47], [64, 51], [56, 51], [60, 55]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${i < k ? "#c2213d" : "#c9cce6"}"/>`).join("")}`,
    // المواظبة: فانوس رمضاني ورقم الأيام
    lantern: n => `<path d="M50 27 V31" stroke="${G}" stroke-width="2"/><path d="M44 35 Q50 29 56 35 Z" fill="${G}"/>
      <path d="M42 36 H58 L61 45 V58 L57 64 H43 L39 58 V45 Z" fill="${G}"/>
      <path d="M44 45 Q50 39 56 45 V57 H44 Z" fill="#fff6c8"/>
      <text x="50" y="55" text-anchor="middle" font-family="'IBM Plex Sans Arabic', sans-serif" font-weight="800" font-size="${n > 9 ? 9 : 10.5}" fill="${N}">${n}</text>
      <path d="M45 64 H55 L52 69 H48 Z" fill="${G}"/>`
  };
  // badgeSVG({ art, arg, tier, locked, size })
  function badgeSVG(o) {
    const T = TIERS[o.tier || "gold"], id = "bg" + (++uid), lk = !!o.locked;
    const inner = (ART[o.art] || ART.step)(o.arg);
    return `<svg class="badge-svg${lk ? " locked" : ""}" viewBox="0 0 100 108" width="${o.size || 72}" height="${(o.size || 72) * 1.08}" aria-hidden="true">
      <defs><radialGradient id="${id}m" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="${lk ? "#f4f5fb" : T.a}"/><stop offset=".55" stop-color="${lk ? "#dcdeee" : T.b}"/><stop offset="1" stop-color="${lk ? "#c2c5dc" : T.c}"/></radialGradient>
        <radialGradient id="${id}c" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="${lk ? "#cfd2e6" : "#3d43a8"}"/><stop offset="1" stop-color="${lk ? "#b7bad3" : "#151858"}"/></radialGradient></defs>
      ${!lk && T.royal ? `<path d="M37 74 L31 104 L41 98 L46 106 L49 78 Z M63 74 L69 104 L59 98 L54 106 L51 78 Z" fill="${T.rib}"/>` : ""}
      ${!lk && !T.royal && o.tier !== "bronze" ? `<path d="M40 76 L36 100 L44 95 L48 101 L50 80 Z M60 76 L64 100 L56 95 L52 101 L50 80 Z" fill="${T.rib}"/>` : ""}
      <polygon points="${star8(46, 0)}" fill="${lk ? "#c2c5dc" : T.c}" transform="translate(0 2.5)"/>
      <polygon points="${star8(46, 0)}" fill="url(#${id}m)"/>
      ${T.royal && !lk ? `<polygon points="${star8(40, 22.5)}" fill="none" stroke="#fff" stroke-width="1" opacity=".55"/>` : ""}
      <circle cx="50" cy="50" r="28" fill="url(#${id}c)" stroke="${lk ? "#e6e8f4" : "#fff"}" stroke-opacity=".7" stroke-width="2"/>
      <g ${lk ? 'opacity=".55" style="filter:grayscale(1) brightness(1.6)"' : ""}>${inner}</g>
      ${!lk ? `<path d="M22 30 Q30 14 50 10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>` : ""}
      ${lk ? `<g transform="translate(70 68)"><circle r="11" fill="#fff" stroke="#c9cce6" stroke-width="1.5"/><rect x="-5.5" y="-2" width="11" height="8.5" rx="2" fill="#8d90b3"/><path d="M-3.2 -2 V-4.5 A3.2 3.2 0 0 1 3.2 -4.5 V-2" fill="none" stroke="#8d90b3" stroke-width="2"/></g>` : ""}
    </svg>`;
  }
  // درجة الوسام من ترتيبه في مجموعته
  function tierOf(i, len) { return len <= 1 ? "gold" : i === len - 1 ? "royal" : ["bronze", "silver", "gold", "gold"][Math.min(i, 3)]; }
  const LESSON_GLYPHS = ["ا", "ط", "لا", "بَ", "بً", "بْ", "هـ", "قْ", "بّ", "نّ", "آ", "نْ", "مْ", "۝", "۞"];
  window.Badges = { svg: badgeSVG, tierOf, LESSON_GLYPHS };
})();
