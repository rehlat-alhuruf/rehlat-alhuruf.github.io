/* أيقونات «رحلة الحروف»: رسم موحّد بخط مستدير (يأخذ لون النص)، ولمسة صفراء من الهوية
   ic("speaker") ← نص SVG جاهز للإدراج. من إنشاء م. كريم عادل اللوح · Created by Eng. Kareem Adel Allouh */
(function () {
"use strict";
const Y = "#ffd23f"; // أصفر قلم التظليل
const P = {
  back: '<path d="M5 12h13M12 5l7 7-7 7"/>',
  speaker: `<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" stroke-linejoin="round"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18.2 6.5a7.6 7.6 0 0 1 0 11"/>`,
  replay: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>',
  bird: `<path d="M3.5 14c3 .3 5-.6 6.5-2.6 1.6-2.2 2.6-5 5.8-5 2 0 3.2 1.2 3.7 2.4l1.5.7-1.6.8c-.3 3.8-3.4 7-7.6 7-3.3 0-6.3-1.3-8.3-3.3z" fill="${Y}" stroke="currentColor"/><circle cx="16.6" cy="8.8" r=".9" fill="currentColor" stroke="none"/><path d="M9 18.5 7.5 21M12.5 18.6l-.6 2.6"/>`,
  mute: `<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" stroke-linejoin="round"/><path d="m15.5 9.5 5 5M20.5 9.5l-5 5"/>`,
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.3 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.3-3.8-8.5S9.4 5.9 12 3.5z"/>',
  user: `<circle cx="12" cy="8.5" r="3.8" fill="${Y}" stroke="currentColor"/><path d="M4.5 20c.8-3.8 3.8-6 7.5-6s6.7 2.2 7.5 6"/>`,
  exit: '<path d="M14 4.5H6.5v15H14"/><path d="M10.5 12H20M16.5 8.5 20 12l-3.5 3.5"/>',
  play: `<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l5.5-3.5z" fill="${Y}" stroke="currentColor" stroke-linejoin="round"/>`,
  lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  pen: `<path d="m14.5 5.5 4 4L9 19H5v-4z" fill="${Y}" stroke="currentColor" stroke-linejoin="round"/><path d="m12.5 7.5 4 4"/>`,
  star: `<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" fill="${Y}" stroke="#c79600" stroke-linejoin="round"/>`,
  medal: `<path d="M8 3.5h3l1.5 5M16 3.5h-3l-1.5 5"/><circle cx="12" cy="14.5" r="5.5" fill="${Y}" stroke="currentColor"/><path d="m12 12 .9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" fill="currentColor" stroke="none"/>`,
  trophy: `<path d="M7.5 4.5h9v5a4.5 4.5 0 0 1-9 0z" fill="${Y}" stroke="currentColor" stroke-linejoin="round"/><path d="M7.5 6.5H4.5c0 2.6 1.4 4 3.3 4.2M16.5 6.5h3c0 2.6-1.4 4-3.3 4.2M12 14v3.5M8.5 20h7M9.5 17.5h5v2.5h-5z"/>`,
  task: `<rect x="5" y="4" width="14" height="16.5" rx="2.5"/><path d="M9 3h6v3H9z" fill="${Y}" stroke="currentColor" stroke-linejoin="round"/><path d="m8.5 13 2.3 2.3 4.7-4.8"/>`,
  card: '<rect x="3.5" y="6" width="17" height="12" rx="2.5"/><circle cx="9" cy="11.2" r="2"/><path d="M6 15.5c.5-1.4 1.6-2 3-2s2.5.6 3 2M14.5 10.5H18M14.5 13.5H17"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".6" fill="currentColor"/>',
  mic: `<rect x="9" y="3.5" width="6" height="11" rx="3" fill="${Y}" stroke="currentColor"/><path d="M6 11.5a6 6 0 0 0 12 0M12 17.5V21M9 21h6"/>`,
  // ألعاب (تُعرض على دائرة نيلية: الخط أبيض واللمسة صفراء)
  listen: `<path d="M5 14v-2a7 7 0 0 1 14 0v2"/><rect x="3.5" y="13" width="4" height="6.5" rx="1.8" fill="${Y}" stroke="currentColor"/><rect x="16.5" y="13" width="4" height="6.5" rx="1.8" fill="${Y}" stroke="currentColor"/>`,
  balloon: `<path d="M12 3c3.4 0 5.8 2.6 5.8 6 0 3.8-3 7-5.8 7S6.2 12.8 6.2 9c0-3.4 2.4-6 5.8-6z" fill="${Y}" stroke="currentColor"/><path d="m11 16 1 1.5 1-1.5M12 17.5c-.8 1.3.8 2.2 0 3.5"/><path d="M9.5 6.5c.6-.8 1.4-1.2 2.3-1.3" stroke-width="1.6"/>`,
  scale: `<path d="M12 4v15M7 20h10M4.5 7.5h15"/><path d="M4.5 7.5 2.5 13h4z" fill="${Y}" stroke="currentColor" stroke-linejoin="round"/><path d="m19.5 7.5-2 5.5h4z" stroke-linejoin="round"/><circle cx="12" cy="4" r="1.2" fill="currentColor"/>`,
  weight: `<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.3 15.3 5 5"/><path d="M8 13.5h5l-.8-4.2H8.8z" fill="${Y}" stroke="currentColor" stroke-linejoin="round" stroke-width="1.6"/><path d="M9.6 9.3a.9.9 0 1 1 1.8 0" stroke-width="1.6"/>`,
  puzzle: `<path d="M4 7.5h4a2.3 2.3 0 1 1 4.4 0H17v4a2.3 2.3 0 1 1 0 4.4V20H4z" fill="${Y}" stroke="currentColor" stroke-linejoin="round"/>`,
  find: `<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.3 15.3 5 5"/><path d="M8.5 10.5h4" stroke="${Y}" stroke-width="3"/>`,
  tag: `<path d="M3.5 12.5V4.5h8l9 9-8 8z" fill="${Y}" stroke="currentColor" stroke-linejoin="round"/><circle cx="8" cy="9" r="1.4" fill="currentColor" stroke="none"/>`,
  clock: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
  bell: `<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" stroke-linejoin="round"/><path d="M10 20.5a2 2 0 0 0 4 0" stroke="${Y}"/>`,
  belloff: '<path d="M6 16V11a6 6 0 0 1 9.5-4.9M18 11v5l1.5 2H8M10 20.5a2 2 0 0 0 4 0M3 3l18 18"/>',
  target: `<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.6" fill="${Y}" stroke="none"/>`,
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  key: `<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2.5 2.5M14 9l2 2"/><circle cx="8" cy="15" r="1.2" fill="${Y}" stroke="none"/>`,
  print: '<path d="M7 9V3.5h10V9M7 17H4.5V9.5h15V17H17"/><path d="M7 13.5h10V20.5H7z"/>',
  child: `<circle cx="12" cy="7" r="3.2"/><path d="M6 20.5c.4-4.4 2.8-7 6-7s5.6 2.6 6 7"/><circle cx="12" cy="7" r="1" fill="${Y}" stroke="none"/>`,
  teacher: `<circle cx="9" cy="7.5" r="3"/><path d="M3.5 20c.4-4 2.6-6.3 5.5-6.3 1.6 0 3 .7 4 2"/><path d="M13 4h8v7h-5" stroke="${Y}"/><path d="m15 13 4-3"/>`,
  family: `<circle cx="7.5" cy="7" r="2.6"/><circle cx="16.5" cy="7" r="2.6"/><circle cx="12" cy="13" r="2" fill="${Y}" stroke="currentColor"/><path d="M3 20c.3-4 2-6.3 4.5-6.3M21 20c-.3-4-2-6.3-4.5-6.3M8.5 20.5c.3-2.3 1.6-3.8 3.5-3.8s3.2 1.5 3.5 3.8"/>`,
  chat: '<path d="M4 5h16v11H10l-5 4v-4H4z" stroke-linejoin="round"/>',
  mail: `<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6" stroke="${Y}"/>`,
  chart: `<path d="M4 20h16"/><path d="M7 16v-4M12 16V7M17 16v-7" stroke-width="3"/><path d="M17 16v-7" stroke="${Y}" stroke-width="3"/>`,
  hash: '<path d="M9 4 7 20M17 4l-2 16M4.5 9h16M3.5 15h16"/>',
  doc: '<path d="M6 3h8l4 4v14H6z" stroke-linejoin="round"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  book: `<path d="M3 5.5c3-1.3 6-1.3 9 .5 3-1.8 6-1.8 9-.5V19c-3-1.3-6-1.3-9 .5-3-1.8-6-1.8-9-.5z" stroke-linejoin="round"/><path d="M12 6v13.5" stroke="${Y}"/>`,
  warn: `<path d="M12 3.5 21 19.5H3z" stroke-linejoin="round"/><path d="M12 10v4"/><circle cx="12" cy="17" r=".8" fill="currentColor"/>`,
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4.5h-4.5"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M4.5 19.5h15"/>',
  upload: '<path d="M12 15.5V4M7 8.5l5-5 5 5M4.5 19.5h15"/>',
  phone: `<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2" stroke="${Y}"/>`,
  offline: '<path d="M2.5 8.5a14 14 0 0 1 5-2.8M21.5 8.5A14 14 0 0 0 11 5M5.5 12a9.5 9.5 0 0 1 3.5-2M18.5 12a9.5 9.5 0 0 0-3-1.8M9 15.5a4.5 4.5 0 0 1 6 0M3 3l18 18"/><circle cx="12" cy="19" r="1" fill="currentColor"/>',
  gift: `<rect x="4" y="9" width="16" height="11.5" rx="1.5"/><path d="M3 9h18M12 9v11.5" /><path d="M12 9c-1.5-3.5-5.5-4.5-5.5-2S10 9 12 9c1.5-3.5 5.5-4.5 5.5-2S14 9 12 9" stroke="${Y}"/>`,
  lantern: `<path d="M12 2v2.5M8.5 6.5Q12 3 15.5 6.5z"/><path d="M7 7.5h10l1.5 4v6l-2.5 3h-8l-2.5-3v-6z" stroke-linejoin="round"/><path d="M9.5 11.5q2.5-3 5 0v5h-5z" fill="${Y}" stroke="none"/>`,
  group: `<circle cx="8" cy="8" r="2.8"/><circle cx="16" cy="8" r="2.8"/><path d="M2.5 19.5c.4-3.8 2.5-6 5.5-6s5.1 2.2 5.5 6M10.5 19.5c.4-3.8 2.5-6 5.5-6s5.1 2.2 5.5 6"/><circle cx="16" cy="8" r="1" fill="${Y}" stroke="none"/>`,
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  save: '<path d="M5 3.5h11l3.5 3.5v13.5H5z" stroke-linejoin="round"/><path d="M8 3.5V9h7V3.5M8 20.5v-6h8v6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3.3-3.3a4 4 0 0 0-5.7-5.7l-1.3 1.3M14 10a4 4 0 0 0-5.7 0L5 13.3A4 4 0 0 0 10.7 19l1.3-1.3"/>',
  spark: `<path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7z" fill="${Y}" stroke="currentColor" stroke-linejoin="round"/>`,
  leaf: `<path d="M5 19C5 10 10 5 19.5 4.5 19 14 14 19 5 19z" fill="${Y}" stroke="currentColor" stroke-linejoin="round"/><path d="M5 19 13 11"/>`,
  flask: '<path d="M9.5 3.5h5M10.5 3.5v6L5 19.5h14l-5.5-10v-6"/><path d="M7.5 15h9"/>',
  hand: '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v7M14 10.5V5.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-6.5 7-3 0-4.5-2-6-5l-1.2-2.5a1.4 1.4 0 0 1 2.4-1.4L8 14"/>',
};
window.ic = function (name, cls) {
  return `<svg class="ic ${cls || ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${P[name] || ""}</svg>`;
};
window.ic.names = Object.keys(P);

/* الرموز التعبيرية ← أيقونات مرسومة: كل نص يظهر في الصفحة (أزرار، رسائل، عناوين…) تُبدَّل رموزه بأيقونات الهوية */
const EMO = { "⏳": "clock", "⏰": "clock", "⌛": "clock", "🎙": "mic", "✅": "check", "☑": "check", "📝": "pen", "✏": "pen", "✍": "pen", "🏅": "medal", "🎖": "medal",
  "🥇": "medal:gold", "🥈": "medal:silver", "🥉": "medal:bronze", "🔊": "speaker", "🔈": "speaker", "🔇": "mute", "🤫": "mute", "🔔": "bell", "🔕": "belloff",
  "⭐": "star", "🌟": "star", "✨": "spark", "🎉": "spark", "💥": "spark", "🗑": "trash", "❌": "x", "➕": "plus", "🐦": "bird", "🔒": "lock", "🔐": "lock",
  "🔑": "key", "📋": "task", "🎯": "target", "🏆": "trophy", "🐘": "weight", "📴": "offline", "🖨": "print", "👧": "child", "🧒": "child", "🪪": "card",
  "🌱": "leaf", "🔄": "refresh", "🔁": "replay", "🔀": "refresh", "👩‍🏫": "teacher", "👨‍🏫": "teacher", "👨‍👩‍👧": "family", "👪": "family", "👤": "user", "🚪": "exit",
  "💬": "chat", "📨": "mail", "📧": "mail", "📤": "upload", "📥": "download", "📊": "chart", "📈": "chart", "🔢": "hash", "📄": "doc", "🧾": "doc", "📖": "book",
  "⚠": "warn", "🧪": "flask", "👂": "listen", "🎈": "balloon", "⚙": "gear", "🔧": "gear", "🌍": "globe", "🌐": "globe", "🎮": "puzzle", "📲": "phone", "📱": "phone",
  "🎬": "play", "▶": "play", "🎁": "gift", "🤝": "group", "🏮": "lantern", "🙂": "star", "🏷": "tag", "👁": "eye", "💾": "save", "🔗": "link", "✋": "hand",
  "⬅": "←", "➡": "→", "🎒": "child", "📚": "book", "🕌": "book", "💡": "spark", "📅": "task", "🗓": "task", "⏱": "clock", "🔍": "find", "🔎": "find", "🎧": "listen", "🎤": "mic", "📣": "speaker", "📢": "speaker", "🧩": "puzzle" };
const KEYS = Object.keys(EMO).sort((a, b) => b.length - a.length);
const RE = new RegExp("(" + KEYS.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\uFE0F?", "g");
const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, OPTION: 1, TITLE: 1, SELECT: 1, INPUT: 1, svg: 1, CANVAS: 1 };
function swap(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => {
    for (let p = n.parentNode; p && p !== root.parentNode; p = p.parentNode) if (SKIP[p.nodeName] || (p.classList && p.classList.contains("noemo"))) return NodeFilter.FILTER_REJECT;
    RE.lastIndex = 0; return RE.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP; } });
  const list = []; while (w.nextNode()) list.push(w.currentNode);
  list.forEach(n => {
    const html = n.nodeValue.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]).replace(RE, (m, k) => {
      const v = EMO[k]; if (v.length === 1) return v;
      const [name, tone] = v.split(":"); return `<span class="eic${tone ? " " + tone : ""}">${window.ic(name)}</span>`; });
    const span = document.createElement("span"); span.className = "eiw"; span.innerHTML = html; n.parentNode.replaceChild(span, n);
  });
}
// للنصوص التي لا تحمل أيقونة (عنوان التبويب، الإشعارات، القوائم): حذف الرموز فقط
window.noEmoji = (t) => String(t).replace(RE, (m, k) => EMO[k].length === 1 ? EMO[k] : "").replace(/\s{2,}/g, " ").trim();
function start() {
  const st = document.createElement("style");
  st.textContent = ".eiw{display:contents}.eic{display:inline-flex;vertical-align:-.2em;width:1.15em;height:1.15em;color:inherit}.eic .ic{width:100%;height:100%}.eic.gold{color:#c08a00}.eic.silver{color:#7d8299}.eic.bronze{color:#a4592a}";
  document.head.appendChild(st);
  swap(document.body);
  document.title = window.noEmoji(document.title);
  document.querySelectorAll("option, [placeholder], [aria-label], [title]").forEach(el => {
    if (el.nodeName === "OPTION") el.textContent = window.noEmoji(el.textContent);
    ["placeholder", "aria-label", "title"].forEach(a => { if (el.hasAttribute(a)) el.setAttribute(a, window.noEmoji(el.getAttribute(a))); });
  });
  let q = false;
  new MutationObserver(ms => { if (q) return; q = true; requestAnimationFrame(() => { q = false; ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) { swap(n); n.querySelectorAll && n.querySelectorAll("option").forEach(o => o.textContent = window.noEmoji(o.textContent)); } else if (n.nodeType === 3 && n.parentNode) swap(n.parentNode); })); }); })
    .observe(document.body, { childList: true, subtree: true, characterData: false });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
