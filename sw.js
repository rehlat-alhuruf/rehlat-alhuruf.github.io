// يحفظ الموقع والأصوات والخطوط على الجهاز ليعمل دون إنترنت
// من إنشاء م. كريم عادل اللوح
const CACHE = "rehlat-v114", LIB = "rehlat-lib", MEDIA = "rehlat-media";
const CORE = ["./", "index.html", "teacher.html", "about.html", "privacy.html", "parent.html", "cert.js", "intro.js", "write.js", "games.js", "icons.js", "badges.js", "fx.js", "theme.css?v=60", "three3d.js", "vendor/three.min.js", "voice.js", "asr.js", "studio.html", "voices.html", "vendor/anime.umd.min.js", "config.js", "manifest.webmanifest",
  "favicon.ico", "icons/rehla-32.png", "icons/rehla.svg", "icons/rehla-192.png", "icons/rehla-512.png", "icons/rehla-touch.png", "icons/wordmark-light.svg", "icons/wordmark-dark.svg", "icons/mark-stamp.svg", "lessons-meta.js", "vendor/qrcode.js", "report.html", "audio/list.json"];
const FONTS_CSS = "https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&family=IBM+Plex+Sans+Arabic:wght@400;500;700&family=Lalezar&family=Noto+Naskh+Arabic:wght@700&display=swap";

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
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== LIB && k !== MEDIA && k !== "rehlat-state" && k !== "transformers-cache").map(k => caches.delete(k)))));
  self.clients.claim();
});

/* الأصوات كلها (~7 ميغا) في ذاكرة مستقلة لا تُمسح مع تحديثات الموقع، فتعمل دون إنترنت حتى لو لم تُسمع من قبل.
   audio/list.json فيه بصمة لكل ملف: يُحمَّل الجديد والمعدَّل وحده، ويُحذف ما لم يعد موجوداً. */
let syncing = null;
function mediaSync() {
  if (syncing) return syncing;
  syncing = (async () => {
    const c = await caches.open(MEDIA), base = new URL("audio/", self.registration.scope).href;
    const r = await fetch(base + "list.json", { cache: "no-cache" }); if (!r.ok) return;
    const list = await r.json(), oldR = await c.match("/__media-list"), old = oldR ? await oldR.json() : {};
    const todo = Object.keys(list).filter(k => old[k] !== list[k]);
    // اثنان في كل مرة، حتى لا يزاحم التحميلُ في الخلفية الأصواتَ التي يطلبها الطالب الآن
    for (let i = 0; i < todo.length; i += 2) {
      await Promise.all(todo.slice(i, i + 2).map(async k => {
        const res = await fetch(base + k, { cache: "no-cache" }).catch(() => null);
        if (res && res.ok) { await c.put(base + k, res); old[k] = list[k]; }
      }));
    }
    for (const k of Object.keys(old)) if (!(k in list)) { await c.delete(base + k); delete old[k]; }
    await c.put("/__media-list", new Response(JSON.stringify(old), { headers: { "Content-Type": "application/json" } }));
  })().finally(() => { syncing = null; });
  return syncing;
}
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
  // الأصوات: من ذاكرة الأصوات أولاً
  if (url.pathname.includes("/audio/") && url.origin === self.location.origin && !url.pathname.endsWith(".json")) {
    e.respondWith(caches.open(MEDIA).then(c => c.match(req, { ignoreSearch: true }).then(hit => hit || caches.match(req, { ignoreSearch: true }).then(h2 => h2 || fetch(req).then(res => { if (res.ok && res.status === 200) c.put(req, res.clone()); return res; })))));
    return;
  }
  // ملفات النموذج تخزّنها المكتبة نفسها (transformers-cache)
  if (url.pathname.includes("/models/")) return;
  // مكتبة التصحيح: تُحفظ مرة واحدة في ذاكرة مستقلة لا تُمسح مع تحديثات الموقع، فتعمل دون إنترنت
  if (url.hostname === "cdn.jsdelivr.net") {
    e.respondWith(caches.open(LIB).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  const isFont = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  const fresh = !isFont && (req.mode === "navigate" || /\.(html|js|css|webmanifest|json)$/.test(url.pathname) || url.pathname.endsWith("/"));
  if (fresh) {
    // الصفحات: من الشبكة أولاً حتى تصل التحديثات، ومن الذاكرة عند انقطاع الإنترنت
    const nav = req.mode === "navigate";
    // الإنترنت البطيء: إن تأخّرت الشبكة أكثر من ثانيتين (وثانية للملفات) تُعرض النسخة المحفوظة فوراً، ويُكمل التحديث في الخلفية
    const net = fetch(req, { cache: "no-cache" }).then(res => put(req, res));
    const saved = () => caches.match(req, { ignoreSearch: true }).then(h => h || (nav ? caches.match("index.html") : undefined));
    const slow = new Promise(r => setTimeout(r, !self.navigator.onLine ? 0 : nav ? 2000 : 1000)).then(saved).then(h => h || net);
    e.respondWith(Promise.race([net.catch(saved), slow]));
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
self.addEventListener("message", e => { if (e.data === "media-sync") { e.waitUntil(mediaSync().catch(() => {})); return; } if (e.data === "remind-check") e.waitUntil ? e.waitUntil(remindCheck()) : remindCheck(); });
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => list.length ? list[0].focus() : self.clients.openWindow("./")));
});
