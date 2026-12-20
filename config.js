// إعدادات الموقع — ضع هنا رابط «تطبيق الويب» من Google Apps Script (انظر README.md)
window.QAIDA_CONFIG = {
  backendUrl: "https://script.google.com/macros/s/AKfycbzwMPe43C2u080BE5T3lydrWebRpfbiKPuAPWM1a88PWKWdDy3AvEJlKRedOZkwZvqh/exec",
  // بريد التواصل بشأن الخصوصية (اختياري): يظهر في صفحة privacy.html، مثل "info@example.com"
  privacyContact: "",
  // الشهادة: اترك أي خانة فارغة إن لم تحتجها
  certificate: {
    org: "",                 // اسم الجهة، مثل: "مركز تحفيظ القرآن الكريم"
    orgLogo: "",             // صورة شعار الجهة، مثل: "icons/org-logo.png" (ضعها في مجلد icons)
    intro: "",               // جملة البداية بدل «تشهد رحلة الحروف بأنّ الطالب/ـة»
    director: "",            // اسم المدير (يظهر توقيعه بخط الرقعة)
    directorTitle: "المدير", // صفته تحت التوقيع، مثل: "مدير المركز"
    directorSignature: "",   // صورة توقيع حقيقي للمدير (اختياري)، مثل: "icons/sign-director.png"
    teacherSignature: ""     // صورة توقيع موحّد للمعلمين (اختياري)
  }
};

// الإنترنت الضعيف: طلب السجل لا يبقى معلّقاً إلى ما لا نهاية. بعد المهلة يُلغى فيظهر للمستخدم أنه تعذّر الاتصال
// (أو يُستعمل المحفوظ على الجهاز) بدل أن تبقى الشاشة على «جارٍ...»
window.netFetch = function (url, opts, ms) {
  opts = Object.assign({}, opts || {});
  if (typeof AbortController === "undefined") return fetch(url, opts);
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms || 30000);
  opts.signal = ac.signal;
  return fetch(url, opts).then(r => { clearTimeout(t); return r; }, e => { clearTimeout(t); throw e; });
};
