// يحفظ الموقع والأصوات والخطوط على الجهاز ليعمل دون إنترنت
// من إنشاء م. كريم عادل اللوح
const CACHE = "rehlat-v99", LIB = "rehlat-lib";
const LETTER_IDS = "alif ba ta tha jim hha kha dal dhal ra zay sin shin sad dad tta dha ain ghain fa qaf kaf lam mim nun ha waw hamza ya".split(" ");
const CORE = ["./", "index.html", "teacher.html", "about.html", "privacy.html", "parent.html", "cert.js", "intro.js", "write.js", "icons.js", "badges.js", "fx.js", "theme.css?v=60", "three3d.js", "vendor/three.min.js", "audio/cheer/great1.mp3", "audio/cheer/great2.mp3", "audio/cheer/great3.mp3", "audio/cheer/great4.mp3", "audio/cheer/again1.mp3", "audio/cheer/again2.mp3", "audio/cheer/pass.mp3", "audio/cheer/badge.mp3", "voice.js", "asr.js", "studio.html", "voices.html", "vendor/anime.umd.min.js", "config.js", "manifest.webmanifest",
  "favicon.ico", "icons/rehla-32.png", "icons/rehla.svg", "icons/rehla-192.png", "icons/rehla-512.png", "icons/rehla-touch.png", "icons/wordmark-light.svg", "icons/wordmark-dark.svg", "icons/mark-stamp.svg", "lessons-meta.js", "audio/intro/1.mp3", "audio/intro/2.mp3", "audio/intro/3b.mp3", "audio/intro/4.mp3", "audio/intro/5.mp3", "audio/intro/l-alif.mp3", "audio/intro/l-qaf.mp3", "audio/intro/l-ra.mp3", "audio/intro/l-hamza.mp3", "vendor/qrcode.js", "report.html",
  ...LETTER_IDS.map(id => `audio/letters/${id}.mp3`)];
const FONTS_CSS = "https://fonts.googleapis.com/css2?family=Baloo+Bhaijaan+2:wght@500;700;800&family=Noto+Naskh+Arabic:wght@700&display=swap";

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all([
    ...CORE.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {})),
    // الخطوط: ملف الوصف وملفات الخط نفسها
    fetch(FONTS_CSS).then(async r => {
      if (!r.ok) return;
      await c.put(FONTS_CSS, r.clone());
      const css = await r.text();
      const urls = [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com[^)]+)\)/g)].map(m => m[1]);
      await Promise.all(urls.map(u => c.add(u).catch(() => {})));
    }).catch(() => {})
  ])));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== LIB && k !== "rehlat-state").map(k => caches.delete(k)))));
  self.clients.claim();
});

// صفحات الموقع «معزولة» (عزل المصدر) ليعمل نموذج التصحيح على عدة أنوية فيكون أسرع
const isolate = (res) => {
  if (!res || res.status !== 200 || res.type === "opaque") return res;
  const h = new Headers(res.headers);
  h.set("Cross-Origin-Opener-Policy", "same-origin"); h.set("Cross-Origin-Embedder-Policy", "credentialless");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
};
const put = (req, res) => {
  if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
  return res;
};

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // سجل المعلم (Google): لا يُخزَّن، فالبيانات يجب أن تكون حديثة
  if (url.hostname.endsWith("google.com") || url.hostname.endsWith("googleusercontent.com")) return;
  // ملفات النموذج تخزّنها المكتبة نفسها (transformers-cache)
  if (url.pathname.includes("/models/")) return;
  // مكتبة التصحيح: تُحفظ مرة واحدة في ذاكرة مستقلة لا تُمسح مع تحديثات الموقع، فتعمل دون إنترنت
  if (url.hostname === "cdn.jsdelivr.net") {
    e.respondWith(caches.open(LIB).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  const isFont = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  const fresh = !isFont && (req.mode === "navigate" || /\.(html|js|css|webmanifest)$/.test(url.pathname) || url.pathname.endsWith("/"));
  if (fresh) {
    // الصفحات: من الشبكة أولاً حتى تصل التحديثات، ومن الذاكرة عند انقطاع الإنترنت
    const nav = req.mode === "navigate", iso = nav && /(\/|index\.html)$/.test(url.pathname);   // العزل لصفحة الطالب وحدها (فيها النموذج)
    // الإنترنت البطيء: إن تأخّرت الشبكة أكثر من ثانيتين (وثانية للملفات) تُعرض النسخة المحفوظة فوراً، ويُكمل التحديث في الخلفية
    const net = fetch(req, { cache: "no-cache" }).then(res => put(req, res));
    const saved = () => caches.match(req, { ignoreSearch: true }).then(h => h || (nav ? caches.match("index.html") : undefined));
    const slow = new Promise(r => setTimeout(r, !self.navigator.onLine ? 0 : nav ? 2000 : 1000)).then(saved).then(h => h || net);
    e.respondWith(Promise.race([net.catch(saved), slow]).then(r => iso ? isolate(r) : r));
    e.waitUntil(net.catch(() => {}));
  } else {
    // الأصوات والخطوط والأيقونات: من الذاكرة أولاً
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => put(req, res))));
  }
});

/* ---------- التذكير اليومي (أندرويد، الموقع المثبّت): يستيقظ العامل مرة كل بضع ساعات
   فإن جاء وقت التذكير ولم يتمرّن الطالب اليوم، يُظهر إشعاراً. الحالة تكتبها الصفحة في ذاكرة «rehlat-state». */
async function remindCheck() {
  try {
    const c = await caches.open("rehlat-state"), r = await c.match("/__state"); if (!r) return;
    const st = await r.json(); if (!st || !st.on) return;
    const now = new Date(), today = now.toISOString().slice(0, 10);
    if (st.practiced === today || st.notified === today || now.getHours() < (st.hour || 17)) return;
    const s = st.streak || 0;
    await self.registration.showNotification("رحلة الحروف", {
      body: s > 0 ? `يا ${st.name || "بطل"}، لم تتمرّن اليوم بعد. حافظ على سلسلتك: ${s} ${s === 1 ? "يوم" : s === 2 ? "يومان" : "أيام"}!` : `يا ${st.name || "بطل"}، حان وقت تمرين اليوم. هيا نتمرّن!`,
      icon: "icons/rehla-192.png", badge: "icons/rehla-192.png", tag: "daily", lang: "ar", dir: "rtl" });
    st.notified = today; await c.put("/__state", new Response(JSON.stringify(st), { headers: { "Content-Type": "application/json" } }));
  } catch (e) {}
}
self.addEventListener("periodicsync", e => { if (e.tag === "daily-reminder") e.waitUntil(remindCheck()); });
self.addEventListener("message", e => { if (e.data === "remind-check") e.waitUntil ? e.waitUntil(remindCheck()) : remindCheck(); });
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => list.length ? list[0].focus() : self.clients.openWindow("./")));
});
