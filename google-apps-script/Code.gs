/**
 * سجل المعلم — رحلة الحروف (الإصدار 11: بنك الأصوات — استقبال التسجيلات، المراجعة، أفضل صوت)
 * بعد التحديث: شغّل setup، ثم (مرة واحدة) installTriggers للنسخة الاحتياطية والبريد الأسبوعي، ثم انشر «إصدار جديد»
 * من إنشاء م. كريم عادل اللوح · Created by Eng. Kareem Adel Allouh
 *
 * يُلصق هذا الملف في: جدول Google ← الإضافات ← برمجة التطبيقات (Apps Script)
 * بعد اللصق: احفظ ← شغّل setup ← نشر ← إدارة عمليات النشر ← ✏️ ← الإصدار: إصدار جديد ← نشر
 */

// حساب المدير الأوّلي. بعد أول دخول غيّر كلمة المرور من الموقع (لوحة المدير ← حسابي)،
// وعندها يُحفظ الحساب الجديد داخل المشروع ولا يُستعمل ما هو مكتوب هنا.
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "غير-هذه-الكلمة";

const VERSION = 20;
const STUDENTS = "الطلاب";
const EVENTS = "سجل النشاط";
const TEACHERS = "المعلمون";
const GROUPS = "الحلقات";
// العمود 1 معرّف داخلي ثابت، والعمود 11 اسم المستخدم الذي يدخل به الطالب
const NCOL = 13;
const STUDENT_HEADERS = ["المعرّف الداخلي", "الاسم", "الحلقة", "أين وصل", "نسبة الإنجاز %", "أفضل درجة في اختبار الدرس 1 (من 10)", "عدد محاولات الاختبار", "آخر نشاط", "عدد الأنشطة", "التفاصيل", "اسم المستخدم", "رمز تقرير ولي الأمر", "رمز الدخول (4 أرقام)"];
const EVENT_HEADERS = ["الوقت", "الاسم", "الحلقة", "النشاط", "الدرجة", "من", "أين وصل", "المعرّف الداخلي"];
const TEACHER_HEADERS = ["اسم المستخدم", "كلمة المرور (مشفّرة)", "اسم المعلم", "الحلقات (افصل بينها بفاصلة)", "مدير؟ (نعم/لا)", "البريد", "الحالة", "تاريخ التسجيل"];
const GROUP_HEADERS = ["اسم الحلقة"];
const BLANK_DETAIL = () => ({ stages: [false, false, false, false], games: [false, false] });

/* ---------- الأوراق ---------- */
function sheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const make = (name, headers, color) => {
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.appendRow(headers);
      sh.setFrozenRows(1);
      sh.setRightToLeft(true);
      sh.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground(color);
    }
    return sh;
  };
  return {
    st: make(STUDENTS, STUDENT_HEADERS, "#d6ecdf"),
    ev: make(EVENTS, EVENT_HEADERS, "#fff3c9"),
    te: make(TEACHERS, TEACHER_HEADERS, "#dbe7ff"),
    gr: make(GROUPS, GROUP_HEADERS, "#f3dbff"),
  };
}

// شغّل هذه الدالة من المحرر مرة واحدة بعد كل تحديث للكود
function setup() {
  const { st, ev, te, gr } = sheets_();
  st.getRange(1, 1, 1, STUDENT_HEADERS.length).setValues([STUDENT_HEADERS]).setFontWeight("bold").setBackground("#d6ecdf");
  st.getRange("A:A").setNumberFormat("@");
  st.hideColumns(1); st.hideColumns(10); st.showColumns(11); st.hideColumns(12);
  st.getRange("M:M").setNumberFormat("@");
  te.getRange(1, 1, 1, TEACHER_HEADERS.length).setValues([TEACHER_HEADERS]).setFontWeight("bold").setBackground("#dbe7ff");
  parentsSheet_(); requestsSheet_();
  // الإصدار 13: تشفير كل كلمات المرور المكتوبة كما هي في ورقة المعلمين
  const tr = teacherRows_(te);
  tr.forEach((r, i) => { const pw = String(r[1] || "").trim(); if (r[0] && pw && !isHash_(pw)) te.getRange(i + 2, 2).setNumberFormat("@").setValue(hashPw_(pw)); });
  ev.getRange(1, 1, 1, EVENT_HEADERS.length).setValues([EVENT_HEADERS]);
  ev.getRange("H:H").setNumberFormat("@");
  te.getRange("A:B").setNumberFormat("@");
  const known = groupList_(gr);
  teachers_(te).forEach(t => t.groups.forEach(g => { if (known.indexOf(g) < 0) { gr.appendRow([g]); known.push(g); } }));
  // إعطاء اسم مستخدم لكل طالب ليس له اسم
  const last = st.getLastRow();
  if (last > 1) {
    const rows = st.getRange(2, 1, last - 1, NCOL).getValues();
    const taken = {};
    rows.forEach(r => { if (r[10]) taken[norm_(r[10])] = 1; });
    rows.forEach((r, i) => {
      if (r[0] && !r[10]) {
        const u = pickUsername_(first_(r[1]), taken);
        taken[norm_(u)] = 1;
        st.getRange(i + 2, 11).setValue(u);
      }
    });
  }
  // يعيد بناء تقدّم الدروس 2 فما بعد من «سجل النشاط» لمن ضاع تقدّمه في إصدار قديم
  const fixed = repairFromLog_({ st, ev });
  Logger.log("أُصلح تقدّم " + fixed + " طالب من سجل النشاط");
}

/* ---------- إصلاح السجلات من «سجل النشاط» ---------- */
const ORD_ = ["الأول","الثاني","الثالث","الرابع","الخامس","السادس","السابع","الثامن","التاسع","العاشر","الحادي عشر","الثاني عشر","الثالث عشر","الرابع عشر","الخامس عشر"];
const STAGE_ORD_ = ["الأولى","الثانية","الثالثة","الرابعة","الخامسة","السادسة"];
// أسماء ألعاب كل درس كما يرسلها الموقع («لعبة …»)
const GAMES_ = {
  1: ["لعبة اسمع واختر", "لعبة البالونات"],
  2: ["لعبة صنّف الحروف", "لعبة أين الحرف الثقيل؟"],
  3: ["لعبة طابق الشكل", "لعبة أين الحرف؟"],
  4: ["لعبة اسمع واختر الحركة", "لعبة ما اسم الحركة؟"],
  5: ["لعبة اسمع واختر التنوين", "لعبة حركة أم تنوين؟"]
};
const STAGES_ = { 1: 4, 2: 3, 3: 3, 4: 3, 5: 4 };
// «الدرس الرابع — الاختبار» ← {n: 4, kind: "test"}
function parseActivity_(a) {
  const m = /^الدرس (.+?) — (.+)$/.exec(String(a || "").trim());
  if (!m) return null;
  const n = ORD_.indexOf(m[1]) + 1, what = m[2].trim();
  if (n < 1) return null;
  if (what === "الاختبار") return { n, kind: "test" };
  const sm = /^المرحلة (.+)$/.exec(what);
  if (sm) { const i = STAGE_ORD_.indexOf(sm[1].trim()); return i < 0 ? null : { n, kind: "stage", i }; }
  const gi = (GAMES_[n] || []).indexOf(what);
  return gi < 0 ? null : { n, kind: "game", i: gi };
}
function repairFromLog_(S) {
  const { st, ev } = S;
  const lastS = st.getLastRow(), lastE = ev.getLastRow();
  if (lastS < 2 || lastE < 2) return 0;
  const rows = st.getRange(2, 1, lastS - 1, NCOL).getValues();
  const idx = {}; rows.forEach((r, i) => { if (r[0]) idx[String(r[0])] = i; });
  const found = {};
  ev.getRange(2, 1, lastE - 1, 8).getValues().forEach(r => {
    const sid = String(r[7]), p = parseActivity_(r[3]);
    if (!p || p.n < 2 || idx[sid] == null) return;
    const lx = found[sid] = found[sid] || {};
    const x = lx[p.n] = lx[p.n] || { stages: [], games: [], best: 0, tries: 0, passedAt: 0 };
    if (p.kind === "stage") x.stages[p.i] = true;
    if (p.kind === "game") x.games[p.i] = true;
    if (p.kind === "test") {
      const sc = Number(r[4]) || 0, t = r[0] instanceof Date ? r[0].getTime() : Date.parse(r[0]) || 0;
      x.tries++; x.best = Math.max(x.best, sc);
      if (sc >= 8 && t && (!x.passedAt || t < x.passedAt)) x.passedAt = t;
    }
  });
  // من نجح في الاختبار أنهى مراحل الدرس ولعبتيه حتماً
  Object.keys(found).forEach(sid => Object.keys(found[sid]).forEach(n => {
    const x = found[sid][n];
    if (x.best >= 8) { x.stages = Array.from({ length: STAGES_[n] || 3 }, () => true); x.games = [true, true]; }
  }));
  let fixed = 0;
  Object.keys(found).forEach(sid => {
    const i = idx[sid], d = safeParse_(rows[i][9]);
    if (d.reset) return; // أُعيد ضبطه: لا نعيد ما مُسح عمداً
    const before = JSON.stringify(d.lx || {});
    d.lx = mergeLx_(d.lx, found[sid]);
    if (JSON.stringify(d.lx) !== before) { st.getRange(i + 2, 10).setValue(JSON.stringify(d)); fixed++; }
  });
  return fixed;
}

/* ---------- ورقتا «سجل التعديلات» و«الإجابات» (تُنشآن عند أول استعمال) ---------- */
const AUDIT = "سجل التعديلات";
const ANSWERS = "الإجابات";
const HOMEWORK = "الواجبات";
const HW_HEADERS = ["المعرّف", "الوقت", "الحلقة", "الدرس", "الخطوة (-1 = الدرس كاملاً)", "ملاحظة المعلم", "آخر موعد", "أنشأه", "اسم المعلم"];
function extraSheet_(name, headers, color) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name); sh.appendRow(headers); sh.setFrozenRows(1); sh.setRightToLeft(true);
    sh.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground(color);
  }
  return sh;
}
// الإصدار 18: ملاحظات المعلمين على أحكام التصحيح الآلي (بلا صوت)
const asrFlagSheet_ = () => extraSheet_("ملاحظات التصحيح الآلي", ["الوقت", "المعلم", "الدرس", "المطلوب", "حكم النموذج", "الأقرب لما سمع", "الحكم الصحيح"], "#fde7f0");
const auditSheet_ = () => extraSheet_(AUDIT, ["الوقت", "المستخدم", "الاسم", "الدور", "العملية", "على", "التفاصيل"], "#ffe2cc");
const hwSheet_ = () => { const sh = extraSheet_(HOMEWORK, HW_HEADERS, "#e3f7d8"); sh.getRange("A:A").setNumberFormat("@"); sh.getRange("G:G").setNumberFormat("@"); return sh; };
const answersSheet_ = () => extraSheet_(ANSWERS, ["الوقت", "المعرّف الداخلي", "الحلقة", "النشاط", "السؤال", "صحيح؟ (1/0)"], "#e2f0ff");
// يحذف من الورقة كل صف قيمته في العمود col تساوي id (بإعادة كتابة الصفوف الباقية دفعة واحدة)
function purgeRows_(sh, col, id) {
  const last = sh.getLastRow(); if (last < 2) return 0;
  const w = sh.getLastColumn(), vals = sh.getRange(2, 1, last - 1, w).getValues();
  const keep = vals.filter(r => String(r[col - 1]) !== String(id));
  const n = vals.length - keep.length; if (!n) return 0;
  sh.getRange(2, 1, last - 1, w).clearContent();
  if (keep.length) sh.getRange(2, 1, keep.length, w).setValues(keep);
  return n;
}
// كل تعديل يقوم به معلم أو مدير يُسجَّل هنا (يراه المدير الرئيسي)
function audit_(t, action, target, details) {
  try {
    auditSheet_().appendRow([new Date(), t.user, t.name, t.main ? "المدير" : t.admin ? "مدير مساعد" : "معلم", action, clean_(target, 80), clean_(details || "", 300)]);
  } catch (e) {}
}

/* ---------- أدوات ---------- */
function clean_(v, max) {
  let t = String(v == null ? "" : v).trim().replace(/\s+/g, " ").slice(0, max || 80);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}
function num_(v) { const n = Number(v); return isFinite(n) && v !== "" && v != null ? n : ""; }
function out_(t) { return ContentService.createTextOutput(t); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function safeParse_(t) { try { return JSON.parse(String(t).replace(/^'/, "")); } catch (e) { return {}; } }
const splitGroups_ = (t) => String(t || "").split(/[,،;\n]/).map(s => s.trim()).filter(Boolean);
const iso_ = (d) => d instanceof Date ? d.toISOString() : d;
const props_ = () => PropertiesService.getScriptProperties();
function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}


/* =====================================================================
   الإصدار 13: الحسابات — كلمات مرور مشفّرة، تسجيل المعلم (بموافقة المدير)،
   حسابات أولياء الأمور، طلبات إضافة الطلاب، رمز دخول الطالب (4 أرقام)
   ===================================================================== */
const H_ITER = 150;
function hashPw_(pw, salt) {
  salt = salt || Utilities.getUuid().replace(/-/g, "").slice(0, 16);
  let h = salt + "|" + pw;
  for (let i = 0; i < H_ITER; i++) h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + pw, Utilities.Charset.UTF_8));
  return "h1$" + salt + "$" + h;
}
const isHash_ = (v) => /^h1\$/.test(String(v || ""));
function checkPw_(stored, pw) {
  stored = String(stored || ""); pw = String(pw || "");
  if (!stored || !pw) return false;
  if (isHash_(stored)) return hashPw_(pw, stored.split("$")[1]) === stored;
  return stored.trim() === pw.trim(); // كلمة قديمة غير مشفّرة (تُشفَّر عند أول دخول)
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const cleanEmail_ = (e) => String(e || "").trim().toLowerCase().slice(0, 120);

/* ---------- أولياء الأمور ---------- */
const PARENTS = "أولياء الأمور";
const PARENT_HEADERS = ["المعرّف", "اسم المستخدم", "كلمة المرور (مشفّرة)", "الاسم", "البريد", "الأبناء (المعرّفات الداخلية)", "التقرير الأسبوعي (نعم/لا)", "آخر اطلاع", "تاريخ التسجيل"];
const parentsSheet_ = () => { const sh = extraSheet_(PARENTS, PARENT_HEADERS, "#ffe9f2"); sh.getRange("A:C").setNumberFormat("@"); sh.getRange("F:F").setNumberFormat("@"); return sh; };
function parents_() {
  const sh = parentsSheet_(), last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 9).getValues().map((r, i) => ({ row: i + 2, pid: String(r[0]), user: String(r[1]), pass: String(r[2]), name: String(r[3]),
    email: String(r[4]).toLowerCase(), kids: String(r[5] || "").split(",").map(x => x.trim()).filter(Boolean),
    weekly: !/^(لا|no|0|false)$/i.test(String(r[6]).trim()), lastSeen: Number(r[7]) || 0, created: iso_(r[8]) })).filter(x => x.pid);
}
function parentAuth_(d) {
  const login = String(d.login || "").trim().toLowerCase(), pw = String(d.pass || "");
  if (!login || !pw) return null;
  if (locked_(login)) throw new Error("rate_limited");
  const p = parents_().find(x => x.email === login || x.user.toLowerCase() === login);
  if (!p || !checkPw_(p.pass, pw)) { noteFail_(login); return null; }
  return p;
}
const setParentKids_ = (p, kids) => parentsSheet_().getRange(p.row, 6).setNumberFormat("@").setValue(kids.join(","));

/* ---------- طلبات إضافة طالب (من وليّ الأمر، يقرّها المعلم) ---------- */
const REQUESTS = "طلبات الطلاب";
const REQ_HEADERS = ["المعرّف", "الوقت", "وليّ الأمر (المعرّف)", "اسم وليّ الأمر", "بريد وليّ الأمر", "اسم الطالب", "الحلقة", "اسم المستخدم المطلوب", "الرمز (4 أرقام)", "الحالة", "قرّره", "المعرّف الداخلي للطالب"];
const requestsSheet_ = () => { const sh = extraSheet_(REQUESTS, REQ_HEADERS, "#e8f6ff"); sh.getRange("A:A").setNumberFormat("@"); sh.getRange("I:I").setNumberFormat("@"); sh.getRange("L:L").setNumberFormat("@"); return sh; };
function requests_() {
  const sh = requestsSheet_(), last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 12).getValues().map((r, i) => ({ row: i + 2, id: String(r[0]), ts: iso_(r[1]), pid: String(r[2]), parent: String(r[3]),
    email: String(r[4]), name: String(r[5]), group: String(r[6]), username: String(r[7]), pin: String(r[8]), status: String(r[9]), by: String(r[10]), sid: String(r[11]) })).filter(x => x.id);
}
const REQ_WAIT = "بانتظار المعلم", REQ_OK = "مقبول", REQ_NO = "مرفوض";

/* ---------- أسماء المستخدمين الإنجليزية للمعلمين وأولياء الأمور ---------- */
function englishUser_(email, name, te) {
  let base = String(email || "").split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
  if (base.length < 3) base = "user";
  if (!/^[a-z]/.test(base)) base = "u" + base;
  base = base.slice(0, 16);
  const taken = {};
  teachers_(te).forEach(t => taken[t.user.toLowerCase()] = 1);
  parents_().forEach(p => taken[p.user.toLowerCase()] = 1);
  taken[adminCred_().user.toLowerCase()] = 1;
  if (!taken[base]) return base;
  for (let n = 2; n < 100000; n++) if (!taken[base + n]) return base + n;
  throw new Error("no username");
}
function emailUsed_(email, te) {
  return teachers_(te).some(t => t.email === email) || parents_().some(p => p.email === email);
}

/* ---------- رموز البريد (التسجيل واستعادة كلمة المرور) ---------- */
function sendCode_(email, subject, intro) {
  if (overLimit_("mail", email) || overLimit_("mailAll", "")) return { error: "rate_limited" };
  if (MailApp.getRemainingDailyQuota() < 3) return { error: "mail_quota" };
  const code = String(100000 + Math.floor(Math.random() * 900000));
  MailApp.sendEmail({ to: email, name: "رحلة الحروف", subject,
    body: intro + "\n\nرمزك: " + code + "\n\nالرمز صالح 15 دقيقة. إن لم تطلبه فتجاهل هذه الرسالة.\n\nرحلة الحروف · https://rehlat-alhuruf.github.io/" });
  return { code };
}
const codeCache_ = () => CacheService.getScriptCache();
function takeCode_(key, code) {
  const c = codeCache_(), raw = c.get(key);
  if (!raw) return { error: "code_expired" };
  const v = JSON.parse(raw);
  if (String(code || "").replace(/\D/g, "") !== v.code) {
    v.tries = (v.tries || 0) + 1;
    if (v.tries >= 5) { c.remove(key); return { error: "code_expired" }; }
    c.put(key, JSON.stringify(v), 900);
    return { error: "wrong_code" };
  }
  c.remove(key);
  return { v };
}
function notifyOwner_(subject, body) {
  try { MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), name: "رحلة الحروف", subject, body }); } catch (e) {}
}
function mailTo_(to, subject, body) {
  try { if (to && MailApp.getRemainingDailyQuota() > 2) MailApp.sendEmail({ to, name: "رحلة الحروف", subject, body }); } catch (e) {}
}

/* ---------- أوامر عامة (بلا دخول): التسجيل، استعادة كلمة المرور، دخول الطالب ---------- */
const PUBLIC_ = { "auth.who": 1, "signup.start": 1, "signup.verify": 1, "pw.forgot": 1, "pw.reset": 1, "student.login": 1 };
function publicCmd_(d) {
  const { st, te } = sheets_();
  switch (d.action) {
    // الإصدار 16: دخول موحّد للكبار — يعرف هل البريد (أو اسم المستخدم) لمعلم أو مدير أو وليّ أمر أو أكثر من دور
    case "auth.who": {
      const login = String(d.login || "").trim(), pw = String(d.pass || ""), key = login.toLowerCase();
      if (!login || !pw) return { error: "wrong_password" };
      if (locked_(key)) return { error: "rate_limited" };
      const roles = [], { te } = sheets_(), a = adminCred_();
      if (login === a.user && checkPw_(a.pass, pw)) roles.push("admin");
      const t = teachers_(te).find(x => x.user === login || (x.email && x.email === key));
      if (t && checkPw_(t.pass, pw)) roles.push(isActive_(t) ? "teacher" : "pending");
      const p = parents_().find(x => x.email === key || x.user.toLowerCase() === key);
      if (p && checkPw_(p.pass, pw)) roles.push("parent");
      if (!roles.length) { noteFail_(key); return { error: "wrong_password" }; }
      return { ok: true, roles };
    }
    case "signup.start": {
      const role = d.role === "parent" ? "parent" : "teacher";
      const name = clean_(d.name, 60), email = cleanEmail_(d.email), pass = String(d.pass || "");
      if (name.length < 2) return { error: "no_name" };
      if (!EMAIL_RE.test(email)) return { error: "bad_email" };
      if (pass.length < 6) return { error: "short_pass" };
      if (emailUsed_(email, te)) return { error: "email_taken" };
      const m = sendCode_(email, "رمز التسجيل في رحلة الحروف", "السلام عليكم " + name + "،\nلإكمال تسجيلك " + (role === "teacher" ? "معلماً" : "وليَّ أمر") + " في «رحلة الحروف» اكتب هذا الرمز في الموقع.");
      if (m.error) return m;
      codeCache_().put("su:" + email, JSON.stringify({ role, name, email, hash: hashPw_(pass), code: m.code, tries: 0 }), 900);
      return { ok: true };
    }
    case "signup.verify": return withLock_(() => {
      const email = cleanEmail_(d.email), r = takeCode_("su:" + email, d.code);
      if (r.error) return r;
      const v = r.v;
      if (emailUsed_(email, te)) return { error: "email_taken" };
      const user = englishUser_(email, v.name, te), now = new Date();
      if (v.role === "teacher") {
        te.appendRow([user, v.hash, v.name, "", "لا", email, "بانتظار الموافقة", now]);
        te.getRange(te.getLastRow(), 1, 1, 2).setNumberFormat("@").setValues([[user, v.hash]]);
        notifyOwner_("طلب تسجيل معلم جديد — رحلة الحروف", v.name + " (" + email + ") سجّل معلماً، واسم مستخدمه: " + user +
          "\n\nافتح سجل المعلم ← تبويب «المعلمون» لقبوله وإسناد حلقاته، أو رفضه.\nhttps://rehlat-alhuruf.github.io/teacher.html");
        return { ok: true, role: "teacher", username: user, pending: true };
      }
      const sh = parentsSheet_(), pid = "P" + Utilities.getUuid().replace(/-/g, "").slice(0, 10);
      sh.appendRow([pid, user, v.hash, v.name, email, "", "نعم", Date.now(), now]);
      sh.getRange(sh.getLastRow(), 1, 1, 3).setNumberFormat("@").setValues([[pid, user, v.hash]]);
      return { ok: true, role: "parent", username: user };
    });
    case "pw.forgot": {
      const role = d.role === "parent" ? "parent" : "teacher", login = String(d.login || "").trim().toLowerCase();
      const acc = role === "parent" ? parents_().find(x => x.email === login || x.user.toLowerCase() === login)
        : teachers_(te).find(x => isActive_(x) && (x.email === login || x.user.toLowerCase() === login));
      // لا نكشف هل الحساب موجود أم لا
      if (!acc || !acc.email) return { ok: true };
      const m = sendCode_(acc.email, "استعادة كلمة المرور — رحلة الحروف", "طلبتَ تغيير كلمة مرورك في «رحلة الحروف». اكتب هذا الرمز في الموقع ثم اختر كلمة جديدة.");
      if (m.error) return m;
      codeCache_().put("pw:" + role + ":" + acc.email, JSON.stringify({ code: m.code, tries: 0 }), 900);
      return { ok: true };
    }
    case "pw.reset": return withLock_(() => {
      const role = d.role === "parent" ? "parent" : "teacher", login = String(d.login || "").trim().toLowerCase(), np = String(d.newPass || "");
      if (np.length < 6) return { error: "short_pass" };
      const acc = role === "parent" ? parents_().find(x => x.email === login || x.user.toLowerCase() === login)
        : teachers_(te).find(x => isActive_(x) && (x.email === login || x.user.toLowerCase() === login));
      if (!acc || !acc.email) return { error: "code_expired" };
      const r = takeCode_("pw:" + role + ":" + acc.email, d.code);
      if (r.error) return r;
      if (role === "parent") parentsSheet_().getRange(acc.row, 3).setNumberFormat("@").setValue(hashPw_(np));
      else { te.getRange(acc.row, 2).setNumberFormat("@").setValue(hashPw_(np)); audit_(acc, "استعادة كلمة المرور بالبريد", acc.name, ""); }
      return { ok: true, username: acc.user };
    });
    case "student.login": {
      const u = String(d.u || "").trim();
      if (!u) return { error: "not_found" };
      if (overLimit_("lookup", "") || pinLocked_(u)) return { error: "rate_limited" };
      const r = rowByUsername_(st, u);
      if (r < 0) return { error: "not_found" };
      const s = readStudent_(st, r);
      if (s.pin && cleanPin_(d.pin) !== s.pin) { if (cleanPin_(d.pin)) pinFail_(u); return { error: cleanPin_(d.pin) ? "wrong_pin" : "pin_required" }; }
      return { student: publicStudent_(s, te), pinSet: !!s.pin };
    }
  }
  return { error: "unknown_action" };
}

/* ---------- أوامر وليّ الأمر (بالبريد أو اسم المستخدم وكلمة المرور) ---------- */
function parentCmd_(d) {
  let p;
  try { p = parentAuth_(d); } catch (e) { return { error: String(e.message || e) }; }
  if (!p) return { error: "wrong_password" };
  const S = sheets_(), { st, te, gr } = S;
  const me = { user: p.user, name: p.name, email: p.email, weekly: p.weekly };
  switch (d.action) {
    case "parent.verify": return { ok: true, me };
    case "parent.data": {
      const kids = p.kids.map(sid => { const r = studentRow_(st, sid); return r > 0 ? readStudent_(st, r) : null; }).filter(Boolean);
      // رابط التقرير الكامل لكل ابن (يُنشأ إن لم يكن موجوداً)
      kids.forEach(s => { if (!s.reportKey) { s.reportKey = Utilities.getUuid().replace(/-/g, "").slice(0, 20); st.getRange(studentRow_(st, s.sid), 12).setValue(s.reportKey); } });
      const ev = recentEvents_(S.ev, 30), notes = [];
      kids.forEach(s => {
        ev.filter(e => e.sid === s.sid).forEach(e => {
          const t = Date.parse(e.ts) || 0, m = /^الدرس (.+?) — الاختبار$/.exec(e.activity);
          if (m && Number(e.score) >= 8) notes.push({ ts: e.ts, sid: s.sid, kind: "pass", text: "🎉 نجح " + first_(s.name) + " في اختبار الدرس " + m[1] + " (" + e.score + " من 10) وحصل على شهادته" });
          else if (m) notes.push({ ts: e.ts, sid: s.sid, kind: "try", text: "📘 حاول " + first_(s.name) + " اختبار الدرس " + m[1] + " (" + e.score + " من 10)، ويحتاج 8 للنجاح" });
        });
        const seen = Date.parse(s.lastSeen) || 0, days = seen ? Math.floor((Date.now() - seen) / 864e5) : 0;
        if (days >= 7) notes.push({ ts: new Date().toISOString(), sid: s.sid, kind: "idle", text: "⏰ لم يتدرّب " + first_(s.name) + " منذ " + days + " أيام" });
        hwFor_(s.group).forEach(h => notes.push({ ts: h.ts || new Date().toISOString(), sid: s.sid, kind: "hw", hw: h, text: "📝 واجب لـ" + first_(s.name) }));
      });
      notes.sort((a, b) => (Date.parse(b.ts) || 0) - (Date.parse(a.ts) || 0));
      const reqs = requests_().filter(x => x.pid === p.pid).slice(-10).reverse().map(x => ({ id: x.id, ts: x.ts, name: x.name, group: x.group, username: x.username, status: x.status }));
      return { ok: true, me, lastSeen: p.lastSeen, children: kids.map(s => Object.assign(publicStudent_(s, te), { position: s.position, progress: s.progress, lastSeen: s.lastSeen, reportKey: s.reportKey, pin: s.pin, week: weekRank_(st, s.sid) })),
        notes: notes.slice(0, 60), requests: reqs, groups: allGroups_(te, gr), version: VERSION };
    }
    case "parent.seen": parentsSheet_().getRange(p.row, 8).setValue(Date.now()); return { ok: true };
    case "parent.settings": parentsSheet_().getRange(p.row, 7).setValue(d.weekly ? "نعم" : "لا"); return { ok: true };
    case "parent.password": {
      const np = String(d.newPass || "");
      if (np.length < 6) return { error: "short_pass" };
      parentsSheet_().getRange(p.row, 3).setNumberFormat("@").setValue(hashPw_(np));
      return { ok: true };
    }
    // ربط ابن مسجّل: باسم المستخدم ورمز الدخول (الرمز يثبت أن الطالب ابنه)
    case "parent.link": return withLock_(() => {
      const u = String(d.u || "").trim();
      if (pinLocked_(u)) return { error: "rate_limited" };
      const r = rowByUsername_(st, u);
      if (r < 0) return { error: "not_found" };
      const s = readStudent_(st, r);
      if (!s.pin) return { error: "no_pin" };
      if (cleanPin_(d.pin) !== s.pin) { pinFail_(u); return { error: "wrong_pin" }; }
      if (p.kids.indexOf(s.sid) < 0) setParentKids_(p, p.kids.concat(s.sid).slice(-10));
      return { ok: true, name: s.name };
    });
    case "parent.unlink": return withLock_(() => { setParentKids_(p, p.kids.filter(x => x !== String(d.sid))); return { ok: true }; });
    // طلب إضافة ابن جديد: يظهر لمعلم الحلقة ليقبله
    case "parent.request": return withLock_(() => {
      const name = clean_(d.name, 40), group = clean_(d.group, 40), pin = cleanPin_(d.pin);
      if (name.length < 2) return { error: "no_name" };
      if (!/^\d{4}$/.test(pin)) return { error: "bad_pin" };
      if (allGroups_(te, gr).indexOf(group) < 0) return { error: "bad_group" };
      if (requests_().filter(x => x.pid === p.pid && x.status === REQ_WAIT).length >= 5) return { error: "too_many" };
      const id = "R" + Utilities.getUuid().replace(/-/g, "").slice(0, 10);
      const sh = requestsSheet_();
      sh.appendRow([id, new Date(), p.pid, p.name, p.email, name, group, cleanUsername_(d.username || first_(name)), pin, REQ_WAIT, "", ""]);
      sh.getRange(sh.getLastRow(), 9).setNumberFormat("@").setValue(pin);
      // إخبار معلم الحلقة بالبريد
      teachers_(te).filter(t => isActive_(t) && t.email && t.groups.indexOf(group) >= 0).forEach(t =>
        mailTo_(t.email, "طلب إضافة طالب — رحلة الحروف", "وليّ الأمر " + p.name + " يطلب إضافة ابنه «" + name + "» إلى حلقة «" + group + "».\n\nافتح سجل المعلم ← تبويب «📨 الطلبات» لقبوله أو رفضه.\nhttps://rehlat-alhuruf.github.io/teacher.html"));
      return { ok: true, id };
    });
    // الإصدار 16: طالب بلا معلم ولا حلقة — ينشئه وليّ أمره مباشرة، ويُنقل إلى حلقة لاحقاً إن انضم
    case "parent.create": return withLock_(() => {
      const name = clean_(d.name, 40), pin = cleanPin_(d.pin);
      if (name.length < 2) return { error: "no_name" };
      if (!/^\d{4}$/.test(pin)) return { error: "bad_pin" };
      if (p.kids.length >= 6) return { error: "too_many" };
      const { st, ev } = sheets_(), code = newCode_(st), u = pickUsername_(d.username || first_(name), takenMap_(st));
      newRow_(st, code, name, "", u, pin);
      ev.appendRow([new Date(), name, "", "أنشأه وليّ أمره " + p.name, "", "", "لم يبدأ بعد", code]);
      setParentKids_(p, p.kids.concat(code).slice(-10));
      return { ok: true, sid: code, username: u, pin, name };
    });
    case "parent.cancel": return withLock_(() => {
      const q = requests_().find(x => x.id === String(d.id) && x.pid === p.pid && x.status === REQ_WAIT);
      if (!q) return { error: "not_found" };
      requestsSheet_().deleteRow(q.row); return { ok: true };
    });
  }
  return { error: "unknown_action" };
}

/* ---------- التقرير الأسبوعي لأولياء الأمور (كل خميس، ضمن حد Google اليومي) ---------- */
function weeklyParents() {
  const { st, ev, te } = sheets_();
  const events = recentEvents_(ev, 7).filter(e => e.activity !== "مزامنة");
  let sent = 0;
  parents_().filter(p => p.weekly && p.email && p.kids.length).forEach(p => {
    if (MailApp.getRemainingDailyQuota() < 10) return;
    let body = "السلام عليكم " + p.name + "،\nهذا ملخص أسبوع أبنائك في «رحلة الحروف»:\n\n";
    p.kids.forEach(sid => {
      const r = studentRow_(st, sid); if (r < 0) return;
      const s = readStudent_(st, r), mine = events.filter(e => e.sid === sid);
      const passed = mine.filter(e => / — الاختبار$/.test(e.activity) && Number(e.score) >= 8).map(e => e.activity.replace(" — الاختبار", ""));
      body += "■ " + s.name + "\n  أين وصل: " + (s.position || "لم يبدأ بعد") + " (" + (Number(s.progress) || 0) + "%)\n  أنشطة هذا الأسبوع: " + mine.length + "\n";
      if (passed.length) body += "  نجح في: " + passed.join("، ") + " 🎉\n";
      if (!mine.length) body += "  لم يتدرّب هذا الأسبوع، شجّعه على درس قصير اليوم.\n";
      body += "\n";
    });
    body += "تابع التفاصيل في صفحتك: https://rehlat-alhuruf.github.io/parent.html\n(لإيقاف هذه الرسائل: من صفحتك ← الإعدادات)";
    MailApp.sendEmail({ to: p.email, name: "رحلة الحروف", subject: "ملخص الأسبوع — رحلة الحروف", body });
    sent++;
  });
  Logger.log("أُرسل التقرير الأسبوعي إلى " + sent + " وليّ أمر");
}

/* ---------- سقف للطلبات (الإصدار 12): يمنع العبث أو إغراق السجل ---------- */
// يعدّ الطلبات لكل مفتاح في نافذة زمنية (CacheService)، ويرفض ما زاد على الحد
const LIMITS_ = {
  student: [60, 600],
  batch: [40, 600],       // دفعات الأنشطة المتراكمة لطالب واحد (كل دفعة حتى 25 نشاطاً)     // نشاط طالب واحد: 60 نشاطاً كل 10 دقائق (الطفل الحقيقي لا يقترب منها)
  silent: [40, 600],      // المزامنة الصامتة لطالب واحد
  all: [3000, 3600],      // كل الأنشطة من كل الطلاب: 3000 في الساعة
  lookup: [600, 600],     // البحث العام عن طالب باسم المستخدم: 600 كل 10 دقائق
  login: [20, 600],       // محاولات دخول معلم/مدير/وليّ أمر لاسم واحد: 20 كل 10 دقائق
  pin: [10, 600],         // محاولات رمز الطالب لاسم واحد: 10 كل 10 دقائق
  mail: [5, 3600],        // رسائل الرموز لبريد واحد: 5 في الساعة
  mailAll: [80, 3600]     // كل رسائل الرموز: 80 في الساعة (حد Google اليومي نحو 100)
};
function overLimit_(kind, id) {
  const L = LIMITS_[kind]; if (!L) return false;
  const c = CacheService.getScriptCache(), slot = Math.floor(Date.now() / 1000 / L[1]);
  const key = "rl:" + kind + ":" + (id || "") + ":" + slot;
  const n = Number(c.get(key) || 0) + 1;
  c.put(key, String(n), L[1] + 60);
  if (n === L[0] + 1) alert_("limit:" + kind, "تجاوز سقف الطلبات (" + kind + ")" + (id ? " للمعرّف " + id : ""), "عدد الطلبات في النافذة: " + n);
  return n > L[0];
}

// الإصدار 14: محاولات الدخول تُعدّ عند الفشل فقط (الاستعمال العادي يرسل طلبات كثيرة بالحساب نفسه)
function failsOf_(key) { return Number(CacheService.getScriptCache().get("fail:" + key) || 0); }
function noteFail_(key) {
  const c = CacheService.getScriptCache(), n = failsOf_(key) + 1;
  c.put("fail:" + key, String(n), 600);
  if (n === LIMITS_.login[0] + 1) alert_("fail:" + key, "محاولات دخول فاشلة كثيرة للحساب " + key, "عدد المحاولات الفاشلة في آخر 10 دقائق: " + n + "\nإن لم تكن أنت، فقد يحاول أحدٌ تخمين كلمة المرور. الحساب محجوب 10 دقائق تلقائياً.");
}
const locked_ = (key) => failsOf_(key) > LIMITS_.login[0];
// رمز الطالب: 10 محاولات خاطئة كل 10 دقائق لكل اسم مستخدم
const pinLocked_ = (u) => failsOf_("pin:" + norm_(u)) >= LIMITS_.pin[0];
function pinFail_(u) { const c = CacheService.getScriptCache(), k = "fail:pin:" + norm_(u); c.put(k, String(failsOf_("pin:" + norm_(u)) + 1), 600); }

/* ---------- التنبيه بالبريد عند تعطّل السجل (الإصدار 12) ---------- */
// رسالة واحدة على الأكثر لكل نوع خطأ في الساعة، إلى بريد صاحب الجدول
function alert_(kind, title, detail) {
  try {
    const c = CacheService.getScriptCache(), key = "alert:" + String(kind).slice(0, 80);
    if (c.get(key)) return;
    c.put(key, "1", 3600);
    const to = Session.getEffectiveUser().getEmail();
    if (!to) return;
    MailApp.sendEmail(to, "⚠️ تنبيه من سجل رحلة الحروف: " + title,
      title + "\n\n" + (detail || "") + "\n\nالوقت: " + new Date().toLocaleString("ar-EG") +
      "\nالإصدار: " + VERSION + "\n\nلن تصلك رسالة أخرى عن الخطأ نفسه قبل ساعة.");
  } catch (e) {}
}
function errInfo_(err, d) {
  return String(err && err.stack || err) + "\n\nالطلب: " + String((d && d.action) || "نشاط طالب");
}

/* ---------- أسماء مستخدمي الطلاب ---------- */
// «أحمد» و«احمد» و«أَحمد» تُعدّ اسماً واحداً
function norm_(u) {
  return String(u || "").toLowerCase()
    .replace(/[ً-ْٰـ]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[\s_.\-]/g, "");
}
// يحوّل ما كتبه المستخدم إلى اسم صالح: حروف عربية أو إنجليزية وأرقام فقط
function cleanUsername_(u) {
  return String(u || "").replace(/[ً-ْٰـ]/g, "")
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[^A-Za-z0-9ء-ي]/g, "").slice(0, 20);
}
// يختار اسماً غير مستعمل: إن كان مأخوذاً (أو يشبه اسماً مأخوذاً) يُضاف رقم: أحمد ← أحمد2 ← أحمد3
function pickUsername_(want, taken) {
  let u = cleanUsername_(want);
  if (u.length < 2) u = "طالب";
  if (!taken[norm_(u)]) return u;
  const base = u.replace(/\d+$/, "") || u;
  for (let n = 2; n < 100000; n++) if (!taken[norm_(base + n)]) return base + n;
  throw new Error("no username");
}
const first_ = (name) => String(name || "").trim().split(/\s+/)[0] || "";
function takenMap_(st, exceptRow) {
  const m = {};
  const last = st.getLastRow();
  if (last > 1) st.getRange(2, 11, last - 1, 1).getValues().forEach((r, i) => { if (r[0] && i + 2 !== exceptRow) m[norm_(r[0])] = 1; });
  return m;
}
function rowByUsername_(st, u) {
  const n = norm_(u), last = st.getLastRow();
  if (!n || last < 2) return -1;
  const v = st.getRange(2, 11, last - 1, 1).getValues();
  for (let i = 0; i < v.length; i++) if (v[i][0] && norm_(v[i][0]) === n) return i + 2;
  return -1;
}

/* ---------- المعلمون والحلقات ---------- */
function teacherRows_(te) {
  return te.getLastRow() > 1 ? te.getRange(2, 1, te.getLastRow() - 1, 8).getValues() : [];
}
function teachers_(te) {
  return teacherRows_(te).map((r, i) => ({ row: i + 2, user: String(r[0]).trim(), pass: String(r[1]).trim(), name: String(r[2] || r[0]).trim(),
      groups: splitGroups_(r[3]), admin: /^(نعم|yes|y|1|true)$/i.test(String(r[4]).trim()) || String(r[3]).trim() === "*",
      email: String(r[5] || "").trim().toLowerCase(), status: String(r[6] || "").trim(), created: r[7] || "" }))
    .filter(t => t.user && t.pass && !t.user.startsWith("مثال"));
}
function groupList_(gr) {
  const v = gr.getLastRow() > 1 ? gr.getRange(2, 1, gr.getLastRow() - 1, 1).getValues() : [];
  return v.map(r => String(r[0]).trim()).filter(Boolean);
}
function allGroups_(te, gr) {
  const set = {};
  groupList_(gr).forEach(g => set[g] = 1);
  teachers_(te).forEach(t => t.groups.forEach(g => set[g] = 1));
  return Object.keys(set).sort();
}
// اسم معلم كل حلقة (لختم الشهادة)
function groupTeacher_(te) {
  const m = {};
  teachers_(te).filter(t => !t.admin && isActive_(t)).forEach(t => t.groups.forEach(g => { if (!m[g]) m[g] = t.name; }));
  return m;
}
function adminCred_() {
  const p = props_();
  return { user: p.getProperty("ADMIN_USER") || ADMIN_USERNAME, pass: p.getProperty("ADMIN_PASS") || ADMIN_PASSWORD };
}
// الإصدار 13: كلمات المرور مشفّرة (بصمة SHA-256 مع ملح). الكلمات القديمة المكتوبة كما هي تُشفَّر عند أول دخول ناجح
function auth_(p, te) {
  const u = String(p.user || "").trim(), pw = String(p.pass || "");
  if (!u || !pw) return null;
  const key = u.toLowerCase();
  if (locked_(key)) throw new Error("rate_limited");
  const a = adminCred_();
  if (u === a.user && checkPw_(a.pass, pw)) {
    if (!isHash_(a.pass)) props_().setProperties({ ADMIN_USER: a.user, ADMIN_PASS: hashPw_(pw) });
    return { user: u, name: "المدير", groups: [], admin: true, main: true };
  }
  const lu = u.toLowerCase();
  const t = teachers_(te).find(x => (x.user === u || (x.email && x.email === lu)) && isActive_(x));
  if (!t || !checkPw_(t.pass, pw)) { noteFail_(key); return null; }
  if (!isHash_(t.pass)) te.getRange(t.row, 2).setNumberFormat("@").setValue(hashPw_(pw));
  return t;
}
const isActive_ = (t) => !/^(بانتظار|مرفوض)/.test(String(t.status || ""));
const canSee_ = (t, group) => t.admin || t.groups.indexOf(String(group || "").trim()) >= 0;

/* ---------- الطلاب ---------- */
function studentRow_(st, code) {
  const last = st.getLastRow();
  if (last < 2) return -1;
  const ids = st.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0]));
  const i = ids.indexOf(String(code));
  return i < 0 ? -1 : i + 2;
}
function readStudent_(st, r) { return studentObj_(st.getRange(r, 1, 1, NCOL).getValues()[0]); }
function studentObj_(r) {
  return { sid: String(r[0]), name: r[1], group: r[2], position: r[3], progress: r[4], best: r[5], tries: r[6],
    lastSeen: iso_(r[7]), activities: r[8], detail: safeParse_(r[9]), username: String(r[10] || ""), reportKey: String(r[11] || ""), pin: r[12] === "" || r[12] == null ? "" : String(r[12]).padStart(4, "0") };
}
function newCode_(st) {
  for (let k = 0; k < 50; k++) {
    const c = String(Math.floor(10000000 + Math.random() * 90000000));
    if (studentRow_(st, c) < 0 && !isDeleted_(c)) return c;
  }
  throw new Error("no code");
}
// المزايا العامة (الإصدار 17): { asr: التصحيح الآلي للقراءة }
function features_() { try { const f = JSON.parse(props_().getProperty("FEATURES") || "{}"); return { asr: !!f.asr }; } catch (e) { return { asr: false }; } }
function deletedList_() { try { return JSON.parse(props_().getProperty("DELETED") || "[]"); } catch (e) { return []; } }
function isDeleted_(c) { return deletedList_().indexOf(String(c)) >= 0; }
function markDeleted_(c) { const l = deletedList_(); l.push(String(c)); props_().setProperty("DELETED", JSON.stringify(l.slice(-3000))); }
const orArr_ = (a, b, n) => Array.from({ length: n }, (_, i) => !!((a || [])[i] || (b || [])[i]));
const minPos_ = (a, b) => { a = Number(a) || 0; b = Number(b) || 0; return a && b ? Math.min(a, b) : (a || b); };
// دمج تقدّم الدروس 2 فما بعد (من جهازين أو أكثر) دون أن يضيع شيء
function mergeLx_(a, b) {
  const out = {};
  [a || {}, b || {}].forEach(o => Object.keys(o).forEach(k => {
    if (!/^([2-9]|1[0-5])$/.test(k)) return;
    const x = out[k] || { stages: [], games: [], best: 0, tries: 0, passedAt: 0 }, y = o[k] || {};
    const ns = Math.min(10, Math.max((x.stages || []).length, (y.stages || []).length));
    const ng = Math.min(4, Math.max((x.games || []).length, (y.games || []).length));
    out[k] = { stages: orArr_(x.stages, y.stages, ns), games: orArr_(x.games, y.games, ng),
      best: Math.max(Number(x.best) || 0, Math.min(10, Number(y.best) || 0)),
      tries: Math.max(Number(x.tries) || 0, Number(y.tries) || 0),
      passedAt: minPos_(x.passedAt, y.passedAt) };
  }));
  return out;
}
function newRow_(st, sid, name, group, username, pin) {
  st.appendRow([sid, name, group, "لم يبدأ بعد", 0, 0, 0, new Date(), 0, JSON.stringify(BLANK_DETAIL()), username, "", ""]);
  const r = st.getLastRow();
  st.getRange(r, 1).setNumberFormat("@").setValue(sid);
  st.getRange(r, 13).setNumberFormat("@").setValue(pin || newPin_());
}
// رمز دخول الطالب: 4 أرقام عشوائية (يراه المعلم ليعطيه للطالب، ويُطبع على بطاقة الدخول)
function newPin_() { return String(1000 + Math.floor(Math.random() * 9000)); }
const cleanPin_ = (p) => String(p == null ? "" : p).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\D/g, "");
function publicStudent_(s, te) {
  return { sid: s.sid, username: s.username, name: s.name, group: s.group, best: s.best, tries: s.tries, detail: s.detail,
    teacher: groupTeacher_(te)[s.group] || "", homework: hwFor_(s.group) };
}

/* ---------- الواجبات: يعطيها المعلم لحلقته، وإنجازها يُحسب من تقدّم الطالب نفسه ---------- */
function hwDue_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM-dd");
  const t = String(v || "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : "";
}
function hwAll_() {
  const sh = hwSheet_(), last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 9).getValues().map((r, i) => ({ row: i + 2, id: String(r[0]), ts: iso_(r[1]), group: String(r[2] || ""),
    lesson: Number(r[3]) || 1, step: r[4] === "" || r[4] == null ? -1 : Number(r[4]), note: String(r[5] || ""), due: hwDue_(r[6]), by: String(r[7] || ""), byName: String(r[8] || "") }))
    .filter(h => h.id);
}
const hwPublic_ = (h) => ({ id: h.id, ts: h.ts, group: h.group, lesson: h.lesson, step: h.step, note: h.note, due: h.due, by: h.byName });
// واجبات الحلقة التي يراها الطالب: الأحدث أولاً، وتختفي بعد أسبوعين من موعدها
function hwFor_(group) {
  group = String(group || "").trim();
  if (!group) return [];
  try {
    const since = Utilities.formatDate(new Date(Date.now() - 14 * 864e5), Session.getScriptTimeZone(), "yyyy-MM-dd");
    return hwAll_().filter(h => h.group === group && (!h.due || h.due >= since)).reverse().slice(0, 10).map(hwPublic_);
  } catch (e) { return []; }
}

/* ---------- POST ---------- */
function doPost(e) {
  let d = {};
  try {
    d = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (d.action === "student.register") return json_(withLock_(() => selfRegister_(d)));
    if (d.action === "voice.submit") return json_(withLock_(() => voiceSubmit_(d)));
    // الإصدار 18: أنشطة متراكمة (بعد انقطاع الإنترنت) دفعة واحدة، والجهاز لا يحذفها إلا بعد تأكيد الوصول
    if (d.action === "events") {
      const evs = (Array.isArray(d.events) ? d.events : []).filter(x => x && typeof x === "object").slice(0, 25);
      const sid = String((evs[0] || {}).sid || "").slice(0, 20);
      if (overLimit_("batch", sid) || overLimit_("all", "")) return json_({ error: "rate_limited" });
      return json_(withLock_(() => ({ ok: true, results: evs.map(x => { try { return logEventCore_(x); } catch (err) { return "error"; } }) })));
    }
    if (PUBLIC_[d.action]) return json_(publicCmd_(d));
    if (/^parent\./.test(d.action || "")) return json_(parentCmd_(d));
    if (d.action) return json_(command_(d));
    // نشاط طالب: سقف لكل طالب، وسقف عام لكل الطلاب
    const sid = String(d.sid || "").slice(0, 20);
    if (overLimit_(d.silent ? "silent" : "student", sid) || overLimit_("all", "")) return out_("rate_limited");
    return withLock_(() => logEvent_(d));
  } catch (err) {
    alert_("post:" + String(err && err.message || err).slice(0, 60), "خطأ في استقبال طلب", errInfo_(err, d));
    return json_({ error: "server_error" });
  }
}

// تسجيل الطالب لنفسه من الموقع: يحصل على اسم مستخدم فريد
function selfRegister_(d) {
  const { st, ev, te } = sheets_();
  const sid = String(d.sid || "").replace(/\D/g, "");
  if (!/^[1-9]\d{7}$/.test(sid)) return { error: "bad_id" };
  if (isDeleted_(sid)) return { error: "deleted" };
  const r = studentRow_(st, sid);
  if (r > 0) {
    const s = readStudent_(st, r);
    if (!s.username) { const u = pickUsername_(d.username || first_(s.name), takenMap_(st)); st.getRange(r, 11).setValue(u); s.username = u; }
    return { ok: true, student: publicStudent_(s, te) };
  }
  // التسجيل الذاتي مغلق: لا يُضاف طالب إلا من المعلم أو المدير
  return { error: "closed" };
}

function logEvent_(d) { return out_(logEventCore_(d)); }
// وقت النشاط الحقيقي (إن أُرسل لاحقاً بعد انقطاع): يُقبل إن كان في آخر 30 يوماً وليس في المستقبل
function evTime_(ts, now) { const t = new Date(ts); return isNaN(t) || t > now || now - t > 30 * 864e5 ? now : t; }
function logEventCore_(d) {
  if (!d || !d.sid || !d.name) return "bad";
  const { st, ev } = sheets_();
  const sid = clean_(d.sid, 20);
  if (isDeleted_(sid)) return "deleted";
  const now = new Date(), when = evTime_(d.ts, now);
  let r = studentRow_(st, sid);
  if (r < 0) return "unknown"; // طالب غير مسجّل من المعلم أو المدير: لا يُنشأ له سجل
  const old = readStudent_(st, r);
  // الاسم والحلقة يحددهما السجل (يعدّلهما المدير أو المعلم). المزامنة الصامتة لا تُكتب في سجل النشاط
  if (!d.silent) ev.appendRow([when, old.name, old.group, clean_(d.activity, 60), num_(d.score), num_(d.total), clean_(d.position, 80), sid]);
  // إجابة كل سؤال (لإحصاء «أصعب الأسئلة»)
  if (!d.silent && Array.isArray(d.answers) && d.answers.length) {
    const rows = d.answers.slice(0, 30).filter(a => Array.isArray(a) && a[0])
      .map(a => [when, sid, old.group, clean_(d.activity, 60), clean_(a[0], 60), a[1] ? 1 : 0]);
    if (rows.length) { const an = answersSheet_(); an.getRange(an.getLastRow() + 1, 1, rows.length, 6).setValues(rows); }
  }

  const od = old.detail || {}, nd = d.detail || {};
  // إذا أعاد المعلم ضبط التقدّم، يُتجاهل تقدّم الأجهزة التي لم تعلم بذلك بعد
  const stale = od.reset && Number(nd.resetSeen || 0) < Number(od.reset);
  const detail = stale ? od : { stages: orArr_(od.stages, nd.stages, 4), games: orArr_(od.games, nd.games, 2),
    reset: od.reset || 0, passedAt: minPos_(od.passedAt, nd.passedAt), lx: mergeLx_(od.lx, nd.lx), wk: mergeWk_(od.wk, nd.wk), me: mergeMe_(od.me, nd.me) };
  const cp = stale ? 0 : num_(d.progress) || 0, op = Number(old.progress) || 0;
  st.getRange(r, 4, 1, 7).setValues([[
    cp >= op ? clean_(d.position, 80) : old.position,
    Math.max(cp, op),
    Math.max(stale ? 0 : num_(d.best) || 0, Number(old.best) || 0),
    Math.max(stale ? 0 : num_(d.tries) || 0, Number(old.tries) || 0),
    d.silent ? old.lastSeen ? new Date(old.lastSeen) : when : (old.lastSeen && new Date(old.lastSeen) > when ? new Date(old.lastSeen) : when), (Number(old.activities) || 0) + (d.silent ? 0 : 1), JSON.stringify(detail)]]);
  return "ok";
}

function command_(d) {
  const S = sheets_();
  const { st, ev, te, gr } = S;
  let t;
  try { t = auth_(d, te); } catch (e) { return { error: String(e.message || e) }; }
  if (!t) return { error: "wrong_password" };
  const me = { user: t.user, name: t.name, admin: t.admin, main: !!t.main, groups: t.admin ? allGroups_(te, gr) : t.groups };
  const needAdmin = () => { if (!t.admin) throw new Error("admin_only"); };
  // الحذف وإدارة المديرين للمدير الرئيسي وحده؛ المدير المساعد يرى ويعدّل ولا يحذف
  const needMain = () => { if (!t.main) throw new Error("main_only"); };

  try {
    switch (d.action) {
      case "verify": return { ok: true, me, version: VERSION };
      case "repair": needAdmin(); return withLock_(() => { const fixed = repairFromLog_(S); audit_(t, "إصلاح التقدّم من سجل النشاط", "", "أُصلح: " + fixed); return { ok: true, fixed }; });
      case "data": return dashboard_(S, t, me);

      /* --- الطلاب --- */
      case "register": return withLock_(() => {
        const name = clean_(d.name, 40), group = clean_(d.group, 40);
        if (!name) return { error: "no_name" };
        if (!canSee_(t, group)) return { error: "not_your_group" };
        const code = newCode_(st);
        const u = pickUsername_(d.username || first_(name), takenMap_(st));
        const pin = /^\d{4}$/.test(cleanPin_(d.pin)) ? cleanPin_(d.pin) : newPin_();
        newRow_(st, code, name, group, u, pin);
        ev.appendRow([new Date(), name, group, "سجّله " + t.name, "", "", "لم يبدأ بعد", code]);
        audit_(t, "تسجيل طالب", name, "الحلقة: " + (group || "بدون") + " · اسم المستخدم: " + u);
        return { ok: true, code, username: u, pin, wanted: cleanUsername_(d.username || "") };
      });
      case "student.update": return withLock_(() => {
        const r = studentRow_(st, d.sid);
        if (r < 0) return { error: "not_found" };
        const s = readStudent_(st, r);
        if (!canSee_(t, s.group)) return { error: "not_your_group" };
        const name = clean_(d.name, 40) || s.name;
        const group = d.group == null ? s.group : clean_(d.group, 40);
        if (!canSee_(t, group)) return { error: "not_your_group" };
        let u = s.username;
        if (d.username != null && norm_(d.username) !== norm_(s.username)) {
          const want = cleanUsername_(d.username);
          if (want.length < 2) return { error: "bad_username" };
          const taken = takenMap_(st, r);
          if (taken[norm_(want)]) return { error: "username_taken", suggest: pickUsername_(want, taken) };
          u = want;
        }
        st.getRange(r, 2, 1, 2).setValues([[name, group]]);
        st.getRange(r, 11).setValue(u);
        const what = [name !== s.name ? "الاسم" : "", group !== s.group ? "الحلقة" : "", u !== s.username ? "اسم المستخدم" : ""].filter(Boolean).join(" و");
        if (what) ev.appendRow([new Date(), name, group, "عدّل " + t.name + " " + what, "", "", s.position, s.sid]);
        if (what) audit_(t, "تعديل طالب", s.name, [name !== s.name ? "الاسم ← " + name : "", group !== s.group ? "الحلقة: " + (s.group || "بدون") + " ← " + (group || "بدون") : "", u !== s.username ? "اسم المستخدم: " + s.username + " ← " + u : ""].filter(Boolean).join(" · "));
        return { ok: true, username: u };
      });
      case "student.reset": return withLock_(() => {
        const r = studentRow_(st, d.sid);
        if (r < 0) return { error: "not_found" };
        const s = readStudent_(st, r);
        if (!canSee_(t, s.group)) return { error: "not_your_group" };
        const det = BLANK_DETAIL(); det.reset = Date.now();
        st.getRange(r, 4, 1, 4).setValues([["لم يبدأ بعد", 0, 0, 0]]);
        st.getRange(r, 10).setValue(JSON.stringify(det));
        ev.appendRow([new Date(), s.name, s.group, "أعاد " + t.name + " ضبط التقدّم", "", "", "لم يبدأ بعد", s.sid]);
        audit_(t, "إعادة ضبط التقدّم", s.name, "كان: " + s.position);
        return { ok: true };
      });
      case "student.delete": needMain(); return withLock_(() => {
        const r = studentRow_(st, d.sid);
        if (r < 0) return { error: "not_found" };
        const s = readStudent_(st, r);
        st.deleteRow(r);
        markDeleted_(s.sid);
        // الإصدار 12 (سياسة الخصوصية): يُحذف كل نشاط الطالب وإجاباته، ولا يبقى اسمه إلا في سجل التعديلات للمدير الرئيسي
        const removed = purgeRows_(ev, 8, s.sid) + purgeRows_(answersSheet_(), 2, s.sid);
        audit_(t, "حذف طالب", s.name, "الحلقة: " + (s.group || "بدون") + " · حُذف معه " + removed + " صفاً من النشاط والإجابات");
        return { ok: true, removed };
      });

      /* --- تقرير ولي الأمر: رابط خاص لكل طالب --- */
      case "report.link": return withLock_(() => {
        const r = studentRow_(st, d.sid);
        if (r < 0) return { error: "not_found" };
        const s = readStudent_(st, r);
        if (!canSee_(t, s.group)) return { error: "not_your_group" };
        let k = s.reportKey;
        if (!k || d.renew) {
          k = Utilities.getUuid().replace(/-/g, "").slice(0, 20);
          st.getRange(r, 12).setValue(k);
          if (d.renew) { ev.appendRow([new Date(), s.name, s.group, "جدّد " + t.name + " رابط ولي الأمر", "", "", s.position, s.sid]); audit_(t, "تجديد رابط ولي الأمر", s.name, ""); }
        }
        return { ok: true, key: k };
      });

      /* --- التقرير الأسبوعي --- */
      case "weekly": return { ok: true, since: iso_(new Date(Date.now() - 7 * 864e5)), events: recentEvents_(ev, 7).filter(e => canSee_(t, e.group)) };

      /* --- النسخة الاحتياطية (للمدير) --- */
      case "backup": needAdmin(); { const name = backupNow(); audit_(t, "نسخة احتياطية", name, ""); return { ok: true, name }; }
      // تجربة التنبيه بالبريد (للمدير الرئيسي): يرسل رسالة الآن ليتأكد أنها تصل
      case "alert.test": needMain(); {
        CacheService.getScriptCache().remove("alert:test");
        alert_("test", "رسالة تجربة", "هذه رسالة تجربة من زر «📧 تجربة التنبيه» في سجل المعلم. إن وصلتك فالتنبيهات تعمل ✓");
        return { ok: true, to: Session.getEffectiveUser().getEmail() };
      }

      /* --- نقل عدة طلاب إلى حلقة --- */
      case "students.move": return withLock_(() => {
        const to = clean_(d.group || "", 40);
        if (!canSee_(t, to) && !(t.admin && !to)) return { error: "not_your_group" };
        const want = (d.sids || []).map(String).slice(0, 500);
        const last = st.getLastRow(); if (last < 2) return { ok: true, moved: 0 };
        const v = st.getRange(2, 1, last - 1, 3).getValues();
        const names = []; let moved = 0, refused = 0;
        v.forEach((r, i) => {
          if (want.indexOf(String(r[0])) < 0 || String(r[2]) === to) return;
          if (!canSee_(t, r[2])) { refused++; return; }
          st.getRange(i + 2, 3).setValue(to); moved++; names.push(r[1]);
          ev.appendRow([new Date(), r[1], to, "نقله " + t.name + " إلى " + (to || "بدون حلقة"), "", "", "", String(r[0])]);
        });
        if (moved) audit_(t, "نقل طلاب", to || "بدون حلقة", moved + " طالب: " + names.slice(0, 20).join("، ") + (names.length > 20 ? "…" : ""));
        return { ok: true, moved, refused };
      });

      /* --- استيراد قائمة طلاب (من Excel) --- */
      case "students.import": return withLock_(() => {
        const rows = (d.rows || []).slice(0, 300), out = [], taken = takenMap_(st), now = new Date();
        const newRows = [], evRows = [];
        rows.forEach(x => {
          const name = clean_(x.name, 40), group = clean_(x.group != null && x.group !== "" ? x.group : d.group || "", 40);
          if (!name) return out.push({ name: x.name || "", error: "no_name" });
          if (!canSee_(t, group) && !(t.admin && !group)) return out.push({ name, error: "not_your_group" });
          let code; do { code = String(Math.floor(10000000 + Math.random() * 90000000)); } while (studentRow_(st, code) > 0 || isDeleted_(code) || newRows.some(r => r[0] === code));
          const u = pickUsername_(x.username || first_(name), taken); taken[norm_(u)] = 1;
          const pin = newPin_();
          newRows.push([code, name, group, "لم يبدأ بعد", 0, 0, 0, now, 0, JSON.stringify(BLANK_DETAIL()), u, "", pin]);
          evRows.push([now, name, group, "سجّله " + t.name + " (استيراد)", "", "", "لم يبدأ بعد", code]);
          out.push({ name, group, username: u, wanted: cleanUsername_(x.username || ""), sid: code, pin });
        });
        if (newRows.length) {
          const r0 = st.getLastRow() + 1;
          st.getRange(r0, 1, newRows.length, 1).setNumberFormat("@"); st.getRange(r0, 13, newRows.length, 1).setNumberFormat("@");
          st.getRange(r0, 1, newRows.length, NCOL).setValues(newRows);
          ev.getRange(ev.getLastRow() + 1, 1, evRows.length, 8).setValues(evRows);
          audit_(t, "استيراد طلاب", newRows.length + " طالب", newRows.slice(0, 20).map(r => r[1]).join("، ") + (newRows.length > 20 ? "…" : ""));
        }
        return { ok: true, added: newRows.length, results: out };
      });

      /* --- الإحصاءات: أصعب الأسئلة (آخر 90 يوماً) --- */
      case "stats": {
        const an = answersSheet_(), last = an.getLastRow(), since = Date.now() - 90 * 864e5;
        const agg = {};
        if (last > 1) {
          const n = Math.min(last - 1, 30000);
          an.getRange(last - n + 1, 1, n, 6).getValues().forEach(r => {
            const tm = r[0] instanceof Date ? r[0].getTime() : Date.parse(r[0]) || 0;
            if (tm < since || !canSee_(t, r[2])) return;
            const lm = /^الدرس (.+?) — /.exec(String(r[3])), lesson = lm ? ORD_.indexOf(lm[1]) + 1 : 0;
            const k = lesson + "|" + r[4];
            const a = agg[k] = agg[k] || { lesson, q: String(r[4]), n: 0, wrong: 0, kids: {} };
            a.n++; if (!Number(r[5])) a.wrong++; a.kids[r[1]] = 1;
          });
        }
        const list = Object.keys(agg).map(k => agg[k]).filter(a => a.n >= 3)
          .map(a => ({ lesson: a.lesson, q: a.q, n: a.n, wrong: a.wrong, students: Object.keys(a.kids).length, rate: Math.round(a.wrong / a.n * 100) }))
          .sort((a, b) => b.rate - a.rate || b.n - a.n);
        return { ok: true, hardest: list.slice(0, 40), total: list.reduce((x, a) => x + a.n, 0) };
      }

      /* --- الواجبات (المعلم لحلقاته، والمدير لكل الحلقات) --- */
      case "hw.list": {
        const items = hwAll_().filter(h => canSee_(t, h.group)).reverse().slice(0, 300)
          .map(h => Object.assign(hwPublic_(h), { mine: h.by === t.user }));
        return { ok: true, items };
      }
      case "hw.save": return withLock_(() => {
        const group = clean_(d.group, 40), lesson = Math.round(Number(d.lesson)), step = Math.round(Number(d.step));
        if (!group) return { error: "no_group" };
        if (!canSee_(t, group)) return { error: "not_your_group" };
        if (!(lesson >= 1 && lesson <= 15) || !(step >= -1 && step <= 9)) return { error: "bad_hw" };
        const note = clean_(d.note || "", 200), due = hwDue_(d.due);
        const sh = hwSheet_();
        const what = "الدرس " + ORD_[lesson - 1] + (step >= 0 ? " · الخطوة " + (step + 1) : " كاملاً") + (due ? " · حتى " + due : "");
        if (d.id) {
          const h = hwAll_().find(x => x.id === String(d.id));
          if (!h) return { error: "not_found" };
          if (!canSee_(t, h.group)) return { error: "not_your_group" };
          sh.getRange(h.row, 3, 1, 5).setValues([[group, lesson, step, note, due]]);
          audit_(t, "تعديل واجب", group, what);
          return { ok: true, id: h.id };
        }
        const id = Utilities.getUuid().replace(/-/g, "").slice(0, 10);
        sh.appendRow([id, new Date(), group, lesson, step, note, due, t.user, t.name]);
        audit_(t, "إضافة واجب", group, what + (note ? " · " + note : ""));
        return { ok: true, id };
      });
      case "hw.delete": return withLock_(() => {
        const h = hwAll_().find(x => x.id === String(d.id || ""));
        if (!h) return { error: "not_found" };
        if (!canSee_(t, h.group)) return { error: "not_your_group" };
        hwSheet_().deleteRow(h.row);
        audit_(t, "حذف واجب", h.group, "الدرس " + ORD_[h.lesson - 1] + (h.step >= 0 ? " · الخطوة " + (h.step + 1) : " كاملاً"));
        return { ok: true };
      });

      /* --- بنك الأصوات (للمدير والمدير المساعد؛ الحذف للمدير الرئيسي) --- */
      case "voice.list": needAdmin(); return voiceList_(d);
      case "voice.audio": needAdmin(); {
        const r = voiceRows_().find(x => x.id === String(d.id || ""));
        if (!r) return { error: "not_found" };
        const b = DriveApp.getFileById(r.fileId).getBlob();
        return { ok: true, mime: b.getContentType(), b64: Utilities.base64Encode(b.getBytes()) };
      }
      case "voice.review": needAdmin(); return withLock_(() => {
        const st = d.status === "ok" ? V_OK : d.status === "bad" ? V_BAD : V_NEW, ids = (d.ids || []).map(String).slice(0, 500);
        const sh = voiceSheet_(), rows = voiceRows_(), keys = {};
        rows.filter(r => ids.indexOf(r.id) >= 0).forEach(r => { sh.getRange(r.row, 9, 1, 2).setValues([[st, st === V_OK ? r.best : ""]]); keys[r.key] = 1; });
        rebuildBank_(Object.keys(keys));
        audit_(t, "مراجعة تسجيلات", st, ids.length + " تسجيل · " + Object.keys(keys).slice(0, 15).join(" "));
        return { ok: true, changed: ids.length };
      });
      case "voice.best": needAdmin(); return withLock_(() => {
        const sh = voiceSheet_(), rows = voiceRows_(), me = rows.find(x => x.id === String(d.id || ""));
        if (!me) return { error: "not_found" };
        rows.filter(r => r.key === me.key && r.best).forEach(r => sh.getRange(r.row, 10).setValue(""));
        sh.getRange(me.row, 9, 1, 2).setValues([[V_OK, "⭐"]]);
        rebuildBank_([me.key]);
        audit_(t, "أفضل صوت", me.key, me.name);
        return { ok: true };
      });
      case "voice.delete": needMain(); return withLock_(() => {
        const ids = (d.ids || []).map(String), sh = voiceSheet_(), rows = voiceRows_().filter(r => ids.indexOf(r.id) >= 0).sort((a, b) => b.row - a.row), keys = {};
        rows.forEach(r => { try { DriveApp.getFileById(r.fileId).setTrashed(true); } catch (e) {} sh.deleteRow(r.row); keys[r.key] = 1; });
        rebuildBank_(Object.keys(keys));
        audit_(t, "حذف تسجيلات", rows.length + " تسجيل", rows.slice(0, 10).map(r => r.name + " " + r.key).join("، "));
        return { ok: true, deleted: rows.length };
      });

      /* --- سجل التعديلات (للمدير الرئيسي) --- */
      /* --- مزايا يشغّلها المدير أو يوقفها لكل الطلاب (الإصدار 17) --- */
      case "asr.flag": {
        const sh = asrFlagSheet_();
        if (sh.getLastRow() > 5000) return { error: "daily_limit" };
        sh.appendRow([new Date(), t.name, num_(d.lesson), clean_(d.item, 60), d.ok ? "صحيح" : "خطأ", clean_(d.heard, 80), d.ok ? "خطأ" : "صحيح"]);
        return { ok: true };
      }
      case "asr.flags": needAdmin(); {
        const sh = asrFlagSheet_(), last = sh.getLastRow();
        const rows = last > 1 ? sh.getRange(Math.max(2, last - 99), 1, Math.min(100, last - 1), 7).getValues() : [];
        return { ok: true, items: rows.reverse().map(r => ({ ts: iso_(r[0]), by: String(r[1]), lesson: r[2], item: String(r[3]), said: String(r[4]), heard: String(r[5]) })) };
      }
      case "features.get": needAdmin(); return { ok: true, features: features_() };
      case "features.set": needMain(); {
        const f = features_();
        if ("asr" in d) f.asr = !!d.asr;
        props_().setProperty("FEATURES", JSON.stringify(f));
        audit_(t, "إعدادات المزايا", "التصحيح الآلي للقراءة", f.asr ? "مفعّل" : "موقوف");
        return { ok: true, features: f };
      }
      case "audit.list": needMain(); {
        const au = auditSheet_(), last = au.getLastRow();
        const n = Math.min(Math.max(last - 1, 0), 400);
        return { ok: true, items: n ? au.getRange(last - n + 1, 1, n, 7).getValues().reverse()
          .map(r => ({ ts: iso_(r[0]), user: String(r[1]), name: String(r[2]), role: String(r[3]), action: String(r[4]), target: String(r[5]), details: String(r[6]) })) : [] };
      }

      /* --- المعلمون (للمدير) --- */
      /* --- الإصدار 13: قبول المعلمين، طلبات أولياء الأمور، رموز الطلاب --- */
      case "teacher.approve": needAdmin(); return withLock_(() => {
        const cur = teachers_(te).find(x => x.user === String(d.tUser));
        if (!cur) return { error: "not_found" };
        if (d.approve) {
          const groups = (d.groups || []).map(g => clean_(g, 40)).filter(Boolean);
          te.getRange(cur.row, 4).setValue(groups.join("، ")); te.getRange(cur.row, 7).setValue("نشط");
          const known = groupList_(gr); groups.forEach(g => { if (known.indexOf(g) < 0) { gr.appendRow([g]); known.push(g); } });
          audit_(t, "قبول معلم", cur.name, "الحلقات: " + (groups.join("، ") || "—"));
          mailTo_(cur.email, "قُبل حسابك — رحلة الحروف", "السلام عليكم " + cur.name + "،\nقُبل حسابك معلماً في «رحلة الحروف».\nاسم المستخدم: " + cur.user + "\nالحلقات: " + (groups.join("، ") || "سيسندها المدير قريباً") + "\n\nادخل من هنا: https://rehlat-alhuruf.github.io/teacher.html");
        } else {
          te.deleteRow(cur.row);
          audit_(t, "رفض معلم", cur.name, cur.email);
          mailTo_(cur.email, "طلب التسجيل — رحلة الحروف", "السلام عليكم " + cur.name + "،\nلم يُقبل طلب تسجيلك معلماً في «رحلة الحروف». للاستفسار تواصل مع إدارة الحلقات.");
        }
        return { ok: true };
      });
      case "requests.list": {
        const all = requests_().filter(x => canSee_(t, x.group));
        return { ok: true, requests: all.slice(-200).reverse().map(x => ({ id: x.id, ts: x.ts, parent: x.parent, email: x.email, name: x.name, group: x.group, username: x.username, status: x.status, by: x.by })) };
      }
      case "request.decide": return withLock_(() => {
        const q = requests_().find(x => x.id === String(d.id));
        if (!q) return { error: "not_found" };
        if (!canSee_(t, q.group)) return { error: "not_your_group" };
        if (q.status !== REQ_WAIT) return { error: "already" };
        const sh = requestsSheet_();
        if (!d.approve) {
          sh.getRange(q.row, 10, 1, 2).setValues([[REQ_NO, t.name]]);
          audit_(t, "رفض طلب طالب", q.name, "وليّ الأمر: " + q.parent);
          mailTo_(q.email, "طلب إضافة طالب — رحلة الحروف", "لم يقبل المعلم طلب إضافة «" + q.name + "» إلى حلقة «" + q.group + "». للاستفسار تواصل مع المعلم.");
          return { ok: true };
        }
        const code = newCode_(st), u = pickUsername_(clean_(d.username, 20) || q.username || first_(q.name), takenMap_(st));
        const name = clean_(d.name, 40) || q.name;
        newRow_(st, code, name, q.group, u, q.pin);
        ev.appendRow([new Date(), name, q.group, "سجّله " + t.name + " (بطلب وليّ الأمر)", "", "", "لم يبدأ بعد", code]);
        sh.getRange(q.row, 10, 1, 3).setValues([[REQ_OK, t.name, code]]);
        const par = parents_().find(x => x.pid === q.pid);
        if (par && par.kids.indexOf(code) < 0) setParentKids_(par, par.kids.concat(code).slice(-10));
        audit_(t, "قبول طلب طالب", name, "وليّ الأمر: " + q.parent + " · اسم المستخدم: " + u);
        mailTo_(q.email, "قُبل طلب ابنك — رحلة الحروف", "قبل المعلم إضافة «" + name + "» إلى حلقة «" + q.group + "».\n\nيدخل الطالب من https://rehlat-alhuruf.github.io/\nاسم المستخدم: " + u + "\nالرمز: الذي اخترته في الطلب (" + q.pin + ")\n\nوتابعه من صفحتك: https://rehlat-alhuruf.github.io/parent.html");
        return { ok: true, username: u, sid: code };
      });
      case "student.pin": return withLock_(() => {
        const r = studentRow_(st, d.sid);
        if (r < 0) return { error: "not_found" };
        const s = readStudent_(st, r);
        if (!canSee_(t, s.group)) return { error: "not_your_group" };
        const pin = /^\d{4}$/.test(cleanPin_(d.pin)) ? cleanPin_(d.pin) : newPin_();
        st.getRange(r, 13).setNumberFormat("@").setValue(pin);
        audit_(t, "تغيير رمز الطالب", s.name, "");
        return { ok: true, pin };
      });
      case "students.pins": return withLock_(() => {
        const last = st.getLastRow(); if (last < 2) return { ok: true, count: 0 };
        const v = st.getRange(2, 1, last - 1, NCOL).getValues(); let n = 0;
        const col = v.map(r => { if (r[0] && !String(r[12] || "") && canSee_(t, r[2])) { n++; return [newPin_()]; } return [String(r[12] || "")]; });
        if (n) { st.getRange(2, 13, last - 1, 1).setNumberFormat("@").setValues(col); audit_(t, "إنشاء رموز للطلاب", n + " طالب", ""); }
        return { ok: true, count: n };
      });

      case "teachers.list": needAdmin();
        return { ok: true, teachers: teachers_(te).map(x => ({ user: x.user, name: x.name, groups: x.groups, admin: x.admin, email: x.email, status: x.status })), groups: allGroups_(te, gr) };
      case "teacher.save": needAdmin(); return withLock_(() => {
        const user = clean_(d.tUser, 40), name = clean_(d.name, 60) || user, pass = String(d.tPass || "").trim();
        const groups = (d.groups || []).map(g => clean_(g, 40)).filter(Boolean);
        if (!/^[A-Za-z0-9_.\-]{2,40}$/.test(user)) return { error: "bad_user" };
        if (user === adminCred_().user) return { error: "user_taken" };
        const list = teachers_(te), orig = String(d.orig || "");
        const cur = orig ? list.find(x => x.user === orig) : null;
        if (orig && !cur) return { error: "not_found" };
        if (!t.main && (d.admin || (cur && cur.admin))) return { error: "main_only" };
        if (list.some(x => x.user === user && x !== cur)) return { error: "user_taken" };
        if (!cur && pass.length < 4) return { error: "short_pass" };
        if (pass && pass.length < 4) return { error: "short_pass" };
        const email = d.email != null ? cleanEmail_(d.email) : (cur ? cur.email : "");
        if (email && !EMAIL_RE.test(email)) return { error: "bad_email" };
        const row = [user, pass ? hashPw_(pass) : cur.pass, name, groups.join("، "), d.admin ? "نعم" : "لا", email, cur ? cur.status : "", cur ? cur.created || "" : new Date()];
        audit_(t, cur ? "تعديل معلم" : "إضافة معلم", name, "اسم الدخول: " + user + " · الحلقات: " + (groups.join("، ") || "—") + (d.admin ? " · مدير مساعد" : "") + (cur && pass ? " · غُيّرت كلمة المرور" : ""));
        if (cur) te.getRange(cur.row, 1, 1, 8).setValues([row]);
        else { te.appendRow(row); te.getRange(te.getLastRow(), 1, 1, 2).setNumberFormat("@").setValues([[user, row[1]]]); }
        const known = groupList_(gr);
        groups.forEach(g => { if (known.indexOf(g) < 0) { gr.appendRow([g]); known.push(g); } });
        return { ok: true };
      });
      case "teacher.delete": needMain(); return withLock_(() => {
        const cur = teachers_(te).find(x => x.user === String(d.tUser));
        if (!cur) return { error: "not_found" };
        te.deleteRow(cur.row);
        audit_(t, "حذف معلم", cur.name, "اسم الدخول: " + cur.user);
        return { ok: true };
      });

      /* --- الحلقات (للمدير) --- */
      case "groups.list": needAdmin(); {
        const ts = teachers_(te);
        const counts = {};
        if (st.getLastRow() > 1) st.getRange(2, 3, st.getLastRow() - 1, 1).getValues().forEach(r => { const g = String(r[0]); counts[g] = (counts[g] || 0) + 1; });
        return { ok: true, groups: allGroups_(te, gr).map(g => ({ name: g, students: counts[g] || 0,
          teachers: ts.filter(x => x.groups.indexOf(g) >= 0).map(x => x.user) })),
          ungrouped: counts[""] || 0, teachers: ts.map(x => ({ user: x.user, name: x.name })) };
      }
      case "group.save": needAdmin(); return withLock_(() => {
        const name = clean_(d.name, 40), orig = clean_(d.orig || "", 40);
        if (!name) return { error: "no_name" };
        const all = allGroups_(te, gr);
        if (name !== orig && all.indexOf(name) >= 0) return { error: "group_taken" };
        const gl = groupList_(gr);
        const gi = orig ? gl.indexOf(orig) : -1;
        if (gi >= 0) gr.getRange(gi + 2, 1).setValue(name); else if (gl.indexOf(name) < 0) gr.appendRow([name]);
        audit_(t, orig ? "تعديل حلقة" : "إنشاء حلقة", name, (orig && orig !== name ? "الاسم القديم: " + orig + " · " : "") + "المعلمون: " + ((d.teachers || []).join("، ") || "—"));
        if (orig && orig !== name && st.getLastRow() > 1) {
          const rg = st.getRange(2, 3, st.getLastRow() - 1, 1), v = rg.getValues();
          rg.setValues(v.map(r => [String(r[0]) === orig ? name : r[0]]));
        }
        const want = (d.teachers || []).map(String);
        teachers_(te).forEach(x => {
          let gs = x.groups.filter(g => g !== orig && g !== name);
          if (want.indexOf(x.user) >= 0) gs.push(name);
          if (gs.join("|") !== x.groups.join("|")) te.getRange(x.row, 4).setValue(gs.join("، "));
        });
        return { ok: true };
      });
      case "group.delete": needMain(); return withLock_(() => {
        const name = String(d.name || "");
        const gl = groupList_(gr), gi = gl.indexOf(name);
        if (gi >= 0) gr.deleteRow(gi + 2);
        teachers_(te).forEach(x => { if (x.groups.indexOf(name) >= 0) te.getRange(x.row, 4).setValue(x.groups.filter(g => g !== name).join("، ")); });
        let moved = 0;
        if (st.getLastRow() > 1) {
          const rg = st.getRange(2, 3, st.getLastRow() - 1, 1), v = rg.getValues();
          rg.setValues(v.map(r => { if (String(r[0]) === name) { moved++; return [""]; } return r; }));
        }
        audit_(t, "حذف حلقة", name, "طلابها صاروا بدون حلقة: " + moved);
        return { ok: true, moved };
      });

      /* --- حسابي --- */
      case "account.update": return withLock_(() => {
        const np = String(d.newPass || "").trim();
        if (np.length < 6) return { error: "short_pass" };
        if (t.main) {
          const nu = clean_(d.newUser || t.user, 40);
          if (!/^[A-Za-z0-9_.\-]{2,40}$/.test(nu)) return { error: "bad_user" };
          if (teachers_(te).some(x => x.user === nu)) return { error: "user_taken" };
          props_().setProperties({ ADMIN_USER: nu, ADMIN_PASS: hashPw_(np) });
          audit_(t, "تغيير حساب المدير", nu, "");
          return { ok: true, user: nu };
        }
        te.getRange(t.row, 2).setNumberFormat("@").setValue(hashPw_(np));
        audit_(t, "تغيير كلمة المرور", t.name, "");
        return { ok: true, user: t.user };
      });
    }
    return { error: "unknown_action" };
  } catch (err) {
    const m = String(err.message || err);
    // أخطاء الصلاحيات والإدخال متوقعة؛ أما غيرها فعطل حقيقي يستحق تنبيهاً
    if (!/^(admin_only|main_only|wrong_password|not_allowed|forbidden|bad_|no_|not_found|exists|taken|empty)/.test(m))
      alert_("cmd:" + m.slice(0, 60), "خطأ في أمر من سجل المعلم", errInfo_(err, d));
    return { error: m };
  }
}

function dashboard_(S, t, me) {
  const { st, ev, te } = S;
  const gt = groupTeacher_(te);
  const students = st.getLastRow() > 1
    ? st.getRange(2, 1, st.getLastRow() - 1, NCOL).getValues().map(studentObj_).filter(s => s.sid && canSee_(t, s.group))
      .map(s => Object.assign(s, { teacher: gt[s.group] || "" }))
    : [];
  const lastEv = ev.getLastRow();
  const n = Math.min(1500, Math.max(lastEv - 1, 0));
  const events = (n ? ev.getRange(lastEv - n + 1, 1, n, 8).getValues().reverse() : [])
    .filter(r => canSee_(t, r[2])).slice(0, 400)
    .map(r => ({ ts: iso_(r[0]), name: r[1], group: r[2], activity: r[3], score: r[4], total: r[5], position: r[6], sid: String(r[7]) }));
  return { me, students, events, version: VERSION };
}

/* ---------- GET: طلبات عامة لا تحتاج كلمة مرور ---------- */
function doGet(e) {
  try { return doGet_(e); }
  catch (err) {
    alert_("get:" + String(err && err.message || err).slice(0, 60), "خطأ في طلب قراءة", errInfo_(err, { action: (e && e.parameter && e.parameter.action) || "get" }));
    return json_({ error: "server_error" });
  }
}
function doGet_(e) {
  const p = (e && e.parameter) || {};
  const { st, te, gr } = sheets_();
  if (p.action === "groups") return json_({ groups: allGroups_(te, gr), teachers: groupTeacher_(te), features: features_() });
  if (p.action === "report") return json_(parentReport_(st, te, String(p.k || "")));
  if (p.action === "board") { if (overLimit_("lookup", "")) return json_({ error: "rate_limited" }); return json_(weekBoard_(st, String(p.sid || "").replace(/\D/g, ""))); }
  if (p.action === "bank") return json_(bankGet_(String(p.keys || "")));
  if (p.action === "voice") return json_(bestVoice_(String(p.k || "")));
  if (p.action === "student") {
    if (overLimit_("lookup", "")) return json_({ error: "rate_limited" });
    let r = -1;
    const code = String(p.code || "").replace(/\D/g, "");
    if (p.u) {
      // الإصدار 13: الدخول باسم المستخدم يحتاج رمز الطالب (إن كان له رمز)
      if (pinLocked_(p.u)) return json_({ error: "rate_limited" });
      r = rowByUsername_(st, p.u);
      if (r > 0) { const s0 = readStudent_(st, r); if (s0.pin && cleanPin_(p.pin) !== s0.pin) { if (cleanPin_(p.pin)) pinFail_(p.u); return json_({ error: cleanPin_(p.pin) ? "wrong_pin" : "pin_required" }); } }
    }
    else if (code) {
      if (isDeleted_(code)) return json_({ error: "deleted" });
      r = code.length === 8 ? studentRow_(st, code) : -1;
    }
    if (r < 0) return json_({ error: "not_found" });
    return json_({ student: publicStudent_(readStudent_(st, r), te) });
  }
  return json_({ ok: true, app: "rehlat-al-huruf", version: VERSION });
}

/* ---------- ترتيب الحلقة الأسبوعي (الإصدار 15) ---------- */
// نقاط الأسبوع يحسبها جهاز الطالب ويرسلها في التفاصيل: { id: "سبت الأسبوع", pts, prevId, prev }
function cleanWk_(w) { return w && /^\d{4}-\d\d-\d\d$/.test(String(w.id)) ? { id: String(w.id), pts: Math.max(0, Math.min(5000, Number(w.pts) || 0)), prevId: /^\d{4}-\d\d-\d\d$/.test(String(w.prevId || "")) ? String(w.prevId) : "", prev: Math.max(0, Math.min(5000, Number(w.prev) || 0)) } : null; }
function mergeWk_(a, b) {
  a = cleanWk_(a); b = cleanWk_(b);
  if (!a || !b) return a || b || null;
  if (a.id !== b.id) return a.id > b.id ? a : b;
  return { id: a.id, pts: Math.max(a.pts, b.pts), prevId: a.prevId || b.prevId, prev: Math.max(a.prev, b.prev) };
}
// حالة الطالب اليومية من أجهزته (الإصدار 15): الهدف، عدّاد اليوم، أيام التدريب، حروف المراجعة، الهدايا، أبطال الأسبوع
function mergeMe_(a, b) {
  a = a && typeof a === "object" ? a : {}; b = b && typeof b === "object" ? b : {};
  const day = (x) => x && /^\d{4}-\d\d-\d\d$/.test(String(x.d)) ? { d: String(x.d), n: Math.max(0, Math.min(99, Number(x.n) || 0)) } : null;
  const ta = day(a.today), tb = day(b.today);
  const today = !ta || !tb ? ta || tb : ta.d !== tb.d ? (ta.d > tb.d ? ta : tb) : { d: ta.d, n: Math.max(ta.n, tb.n) };
  const goalB = (Number(b.goalAt) || 0) >= (Number(a.goalAt) || 0);
  const days = [...new Set([].concat(a.days || [], b.days || []).map(String).filter(x => /^\d{4}-\d\d-\d\d$/.test(x)))].sort().slice(-60);
  const miss = {}; Object.keys(b.miss || a.miss || {}).slice(0, 40).forEach(k => { if (String(k).length <= 2) miss[k] = Math.max(1, Math.min(3, Number((b.miss || a.miss)[k]) || 1)); });
  const ints = (x) => (Array.isArray(x) ? x : []).map(Number).filter(n => n >= 1 && n <= 5);
  const champ = []; [].concat(a.champ || [], b.champ || []).forEach(c => { if (c && /^\d{4}-\d\d-\d\d$/.test(String(c.wk)) && !champ.some(x => x.wk === c.wk)) champ.push({ wk: String(c.wk), r: Math.max(1, Math.min(3, Number(c.r) || 3)) }); });
  return { goal: [2, 3, 5].includes(Number(goalB ? b.goal : a.goal)) ? Number(goalB ? b.goal : a.goal) : Number(a.goal || b.goal) || 0,
    goalAt: Math.max(Number(a.goalAt) || 0, Number(b.goalAt) || 0), today, days, miss,
    gifts: [...new Set(ints(a.gifts).concat(ints(b.gifts)))], champ: champ.slice(-60), read: mergeRead_(a.read, b.read) };
}
// ما قرأه الطالب في «اقرأ أنت» لكل درس (الإصدار 18): اتحاد المجموعتين
function mergeRead_(a, b) {
  const out = {};
  [a, b].forEach(x => { if (!x || typeof x !== "object") return; Object.keys(x).slice(0, 20).forEach(n => {
    if (!/^\d{1,2}$/.test(n) || !Array.isArray(x[n])) return;
    out[n] = [...new Set((out[n] || []).concat(x[n].map(k => String(k).slice(0, 40))))].slice(0, 60); }); });
  return out;
}
function weekOf_(back) {
  const tz = Session.getScriptTimeZone(), d = new Date();
  const dow = Number(Utilities.formatDate(d, tz, "u")) % 7; // 1=الاثنين … 6=السبت، 7=الأحد ← 0
  const since = (dow + 1) % 7 + (back ? 7 : 0);
  return Utilities.formatDate(new Date(d.getTime() - since * 864e5), tz, "yyyy-MM-dd");
}
const wkPts_ = (wk, id) => !wk ? 0 : wk.id === id ? wk.pts : wk.prevId === id ? wk.prev : 0;
function groupWeek_(rows, week, last) {
  return rows.map(s => { const w = cleanWk_((s.detail || {}).wk); return { sid: s.sid, name: s.name, p: wkPts_(w, week), lp: wkPts_(w, last) }; });
}
// ترتيب طالب في حلقته هذا الأسبوع (لصفحة وليّ الأمر)
function weekRank_(st, sid) {
  try { const b = weekBoard_(st, sid); if (!b.rows) return null;
    const rows = b.rows.slice().sort((x, y) => y.p - x.p), i = rows.findIndex(r => r.me);
    return { pts: i >= 0 ? rows[i].p : 0, rank: i + 1, of: rows.length, total: rows.reduce((t, r) => t + r.p, 0), target: b.target };
  } catch (e) { return null; }
}
function weekBoard_(st, sid) {
  if (!/^[1-9]\d{7}$/.test(sid)) return { error: "not_found" };
  const last = st.getLastRow(); if (last < 2) return { error: "not_found" };
  const all = st.getRange(2, 1, last - 1, NCOL).getValues().map(studentObj_);
  const me = all.find(s => s.sid === sid); if (!me || !me.group) return { error: "not_found" };
  const week = weekOf_(0), prev = weekOf_(1);
  const g = groupWeek_(all.filter(s => s.group === me.group), week, prev);
  const lastTop = g.filter(x => x.lp > 0).sort((a, b) => b.lp - a.lp).slice(0, 3);
  const lr = lastTop.findIndex(x => x.sid === sid);
  // الاسم الأول فقط، حفاظاً على الخصوصية
  return { week, group: me.group, target: Math.max(30, g.length * 25),
    rows: g.map(x => ({ n: first_(x.name), p: x.p, me: x.sid === sid || undefined })),
    last: lastTop.map(x => ({ n: first_(x.name), p: x.lp })), lastWeek: prev, lastRank: lr >= 0 ? lr + 1 : 0 };
}

/* ---------- تقرير ولي الأمر (عام، بالرمز الخاص فقط) ---------- */
function parentReport_(st, te, key) {
  if (!/^[0-9a-f]{20}$/.test(key)) return { error: "not_found" };
  const last = st.getLastRow();
  if (last < 2) return { error: "not_found" };
  const keys = st.getRange(2, 12, last - 1, 1).getValues();
  let r = -1;
  for (let i = 0; i < keys.length; i++) if (String(keys[i][0]) === key) { r = i + 2; break; }
  if (r < 0) return { error: "not_found" };
  const s = readStudent_(st, r);
  const ev = sheets_().ev;
  const events = recentEvents_(ev, 60).filter(e => e.sid === s.sid && e.activity !== "مزامنة").slice(0, 30)
    .map(e => ({ ts: e.ts, activity: e.activity, score: e.score, total: e.total }));
  const d = s.detail || {};
  const serials = {};
  for (let n = 1; n <= 15; n++) {
    const best = n === 1 ? Number(s.best) || 0 : Number(((d.lx || {})[n] || {}).best) || 0;
    if (best >= 8) serials[n] = serial_(s.sid, n - 1, n === 1 ? d.passedAt : (d.lx[n] || {}).passedAt);
  }
  // شهادات ختم المستوى: لكل مستوى نجح الطالب في كل دروسه
  LEVELS_.forEach((L, i) => {
    let at = 0;
    for (let n = L[0]; n <= L[1]; n++) { if (!serials[n]) return; at = Math.max(at, Number(n === 1 ? d.passedAt : ((d.lx || {})[n] || {}).passedAt) || 0); }
    serials["L" + (i + 1)] = levelSerial_(s.sid, i + 1, at);
  });
  // لا يُرسل المعرّف الداخلي ولا اسم المستخدم: الرابط للاطلاع فقط
  return { student: { name: s.name, group: s.group, teacher: groupTeacher_(te)[s.group] || "", position: s.position, progress: s.progress,
    best: s.best, tries: s.tries, lastSeen: s.lastSeen, detail: { stages: d.stages, games: d.games, passedAt: d.passedAt, lx: d.lx || {} }, serials, homework: hwFor_(s.group) }, events };
}
// رقم الشهادة (نفس طريقة cert.js تماماً)
function serial_(sid, lessonIndex, date) {
  const str = String(sid) + ":" + (lessonIndex + 1);
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 + c, 2246822519) >>> 0; }
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let code = "";
  for (let i = 0; i < 6; i++) code += A[((i < 3 ? h1 : h2) >>> ((i % 3) * 5 + 3)) & 31];
  const y = new Date(Number(date) || Date.now()).getFullYear();
  return "RH-" + y + "-" + String(lessonIndex + 1).padStart(2, "0") + "-" + code;
}
// المستويات (نفس Certificate.LEVELS في cert.js): [أول درس، آخر درس]
const LEVELS_ = [[1, 3], [4, 6], [7, 10], [11, 12], [13, 15]];
// رقم شهادة ختم المستوى (نفس Certificate.levelSerial في cert.js)
function levelSerial_(sid, level, date) {
  const str = String(sid) + ":L" + level;
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 + c, 2246822519) >>> 0; }
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let code = "";
  for (let i = 0; i < 6; i++) code += A[((i < 3 ? h1 : h2) >>> ((i % 3) * 5 + 3)) & 31];
  return "RH-" + new Date(Number(date) || Date.now()).getFullYear() + "-L" + level + "-" + code;
}
// أنشطة آخر أيام (من أسفل «سجل النشاط» صعوداً)
function recentEvents_(ev, days) {
  const last = ev.getLastRow();
  if (last < 2) return [];
  const since = Date.now() - days * 864e5, out = [];
  const CH = 1000;
  for (let end = last; end >= 2; end -= CH) {
    const start = Math.max(2, end - CH + 1);
    const rows = ev.getRange(start, 1, end - start + 1, 8).getValues().reverse();
    for (const r of rows) {
      const t = r[0] instanceof Date ? r[0].getTime() : Date.parse(r[0]) || 0;
      if (t && t < since) return out;
      out.push({ ts: iso_(r[0]), name: r[1], group: String(r[2] || ""), activity: String(r[3] || ""), score: r[4], total: r[5], position: r[6], sid: String(r[7]) });
    }
    if (out.length > 20000) break;
  }
  return out;
}

/* ---------- بنك الأصوات ---------- */
// المقاطع المقبولة: كل حرف (من الهمزة إلى الياء، والتاء المربوطة) بالفتحة والكسرة والضمة، والتهجئة «sp:»
const V_LET = "ءبتثجحخدذرزسشصضطظعغفقكلمنهوية", V_HAR = [["َ", "أ"], ["ِ", "إ"], ["ُ", "أ"]];
const V_KEYS = (() => { const s = {}; V_LET.split("").forEach(c => V_HAR.forEach(([m, hz]) => { const k = (c === "ء" ? hz : c) + m; s[k] = 1; s["sp:" + k] = 1; })); return s; })();
const VOICES = "التسجيلات", BANK = "بنك الأصوات", PARTS = "المشاركون";
const V_NEW = "جديد", V_OK = "مقبول", V_BAD = "مرفوض";
const VOICE_HEADERS = ["المعرّف", "الوقت", "رقم المشاركة", "الاسم", "الصوت", "العمر", "المقطع", "ملف Drive", "الحالة", "أفضل صوت", "البصمة"];
const voiceSheet_ = () => { const sh = extraSheet_(VOICES, VOICE_HEADERS, "#e7f0ff"); return sh; };
const bankSheet_ = () => extraSheet_(BANK, ["المقطع", "أفضل صوت (ملف)", "آخر تحديث", "عدد المراجع", "بصمة 1", "بصمة 2", "بصمة 3", "بصمة 4", "بصمة 5", "بصمة 6"], "#fff0c9");
const partsSheet_ = () => extraSheet_(PARTS, ["رقم المشاركة", "الوقت", "الاسم", "الصوت", "العمر", "الجهاز", "عدد التسجيلات", "ملخص التجربة", "الموافقة"], "#e9ffe0");
function voiceFolder_() {
  const name = "رحلة الحروف - بنك الأصوات", it = DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : DriveApp.createFolder(name);
}
function voiceRows_() {
  const sh = voiceSheet_(), last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 10).getValues().map((r, i) => ({ row: i + 2, id: String(r[0]), ts: iso_(r[1]), sub: String(r[2]), name: String(r[3]),
    voice: String(r[4]), age: r[5], key: String(r[6]), fileId: String(r[7]), status: String(r[8]) || V_NEW, best: String(r[9]) })).filter(r => r.id);
}
// المشارك يرسل تسجيلاته (دفعة حتى 25 تسجيلاً) بعد أن يوافق
function voiceSubmit_(d) {
  if (d.consent !== true) return { error: "no_consent" };
  const name = clean_(d.name, 40), voice = d.voice === "child" ? "طفل" : "بالغ", age = num_(d.age), sub = String(d.sub || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 24);
  if (!name || !sub) return { error: "bad_request" };
  const items = (d.items || []).slice(0, 25);
  // حدّ يومي يحمي Drive من الإغراق
  const p = props_(), today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
  const day = (p.getProperty("VOICE_DAY") || "").split("|"), used = day[0] === today ? Number(day[1]) || 0 : 0;
  if (used + items.length > 3000) return { error: "daily_limit" };
  const folder = voiceFolder_(), now = new Date(), rows = [];
  items.forEach(it => {
    const key = String(it.key || ""), b64 = String(it.b64 || ""), f = it.f;
    if (!V_KEYS[key] || !b64 || b64.length > 400000 || !Array.isArray(f) || !f.length || f.length > 600) return;
    const feat = JSON.stringify(f.map(fr => (fr || []).slice(0, 12).map(v => Math.round(Number(v) * 10) / 10)));
    if (feat.length > 49000) return;
    const id = Utilities.getUuid().replace(/-/g, "").slice(0, 12);
    const file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(b64), "audio/wav", key.replace("sp:", "تهجئة ") + " — " + name + " — " + id + ".wav"));
    rows.push([id, now, sub, name, voice, age, key, file.getId(), V_NEW, "", "'" + feat]);
  });
  if (rows.length) { const sh = voiceSheet_(); sh.getRange(sh.getLastRow() + 1, 1, rows.length, VOICE_HEADERS.length).setValues(rows); }
  p.setProperty("VOICE_DAY", today + "|" + (used + rows.length));
  // سجل المشاركة (صف واحد لكل مشاركة، يُحدَّث مع كل دفعة)
  const ps = partsSheet_(), last = ps.getLastRow(), subs = last > 1 ? ps.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0])) : [];
  const i = subs.indexOf(sub), prev = i >= 0 ? Number(ps.getRange(i + 2, 7).getValue()) || 0 : 0;
  const row = [sub, now, name, voice, age, clean_(d.device || "", 40), prev + rows.length, clean_(d.summary || "", 2000), "نعم، موافق (" + clean_(d.consentVersion || "1", 10) + ")"];
  if (i >= 0) ps.getRange(i + 2, 1, 1, row.length).setValues([row]); else ps.appendRow(row);
  return { ok: true, saved: rows.length, skipped: items.length - rows.length };
}
function voiceList_(d) {
  const want = d.status === "ok" ? V_OK : d.status === "bad" ? V_BAD : d.status === "all" ? "" : V_NEW;
  const rows = voiceRows_(), counts = {}, cover = {};
  rows.forEach(r => { counts[r.status] = (counts[r.status] || 0) + 1; if (r.status === V_OK) { const c = cover[r.key] = cover[r.key] || { ok: 0, best: false }; c.ok++; if (r.best) c.best = true; } });
  const list = rows.filter(r => (!want || r.status === want) && (!d.key || r.key === d.key)).reverse().slice(0, 600)
    .map(r => ({ id: r.id, ts: r.ts, sub: r.sub, name: r.name, voice: r.voice, age: r.age, key: r.key, status: r.status === V_OK ? "ok" : r.status === V_BAD ? "bad" : "new", best: !!r.best }));
  return { ok: true, items: list, counts: { new: counts[V_NEW] || 0, ok: counts[V_OK] || 0, bad: counts[V_BAD] || 0 }, cover };
}
// يعيد بناء صفوف البنك لمقاطع معيّنة: أفضل صوت أولاً، ثم أصوات مختلفة، ثم الأحدث (حتى 6 مراجع)
function rebuildBank_(keys) {
  if (!keys.length) return;
  const vs = voiceSheet_(), rows = voiceRows_(), bs = bankSheet_(), last = bs.getLastRow();
  const bkeys = last > 1 ? bs.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0])) : [];
  keys.forEach(key => {
    const ok = rows.filter(r => r.key === key && r.status === V_OK).sort((a, b) => (b.best ? 1 : 0) - (a.best ? 1 : 0) || String(b.ts).localeCompare(String(a.ts)));
    const pick = [], names = {};
    ok.forEach(r => { if (pick.length < 6 && !names[r.name]) { pick.push(r); names[r.name] = 1; } });
    ok.forEach(r => { if (pick.length < 6 && pick.indexOf(r) < 0) pick.push(r); });
    const feats = pick.map(r => String(vs.getRange(r.row, 11).getValue()).replace(/^'/, ""));
    const best = ok.find(r => r.best);
    const row = [key, best ? best.fileId : "", new Date(), pick.length].concat(feats.map(f => "'" + f), Array(6 - feats.length).fill(""));
    const i = bkeys.indexOf(key);
    if (i >= 0) bs.getRange(i + 2, 1, 1, row.length).setValues([row]);
    else if (pick.length) { bs.appendRow(row); bkeys.push(key); }
  });
  CacheService.getScriptCache().removeAll(keys.map(k => "best:" + k));
}
// عام: بصمات البنك لمقاطع معيّنة (أو كلها)، ورمز أفضل صوت لكل مقطع
function bankGet_(keysParam) {
  const bs = bankSheet_(), last = bs.getLastRow(), want = keysParam ? keysParam.split(",").filter(k => V_KEYS[k]) : null, out = {};
  if (last > 1) bs.getRange(2, 1, last - 1, 10).getValues().forEach(r => {
    const key = String(r[0]); if (!key || (want && want.indexOf(key) < 0) || !Number(r[3])) return;
    out[key] = { f: r.slice(4).filter(Boolean).map(s => safeParse_(s)).filter(a => Array.isArray(a) && a.length), best: String(r[1] || "").slice(-10) };
  });
  return { ok: true, bank: out };
}
// عام: ملف «أفضل صوت» لمقطع (فقط الصوت الذي اختاره المدير)
function bestVoice_(key) {
  if (!V_KEYS[key]) return { error: "not_found" };
  const cache = CacheService.getScriptCache(), hit = cache.get("best:" + key);
  if (hit) return JSON.parse(hit);
  const bs = bankSheet_(), last = bs.getLastRow();
  const row = last > 1 ? bs.getRange(2, 1, last - 1, 2).getValues().find(r => String(r[0]) === key) : null;
  if (!row || !row[1]) return { error: "not_found" };
  const b = DriveApp.getFileById(String(row[1])).getBlob(), out = { ok: true, mime: b.getContentType() || "audio/wav", b64: Utilities.base64Encode(b.getBytes()) };
  const s = JSON.stringify(out); if (s.length < 95000) cache.put("best:" + key, s, 21600);
  return out;
}

/* ---------- النسخة الاحتياطية والبريد الأسبوعي ---------- */
const BACKUP_FOLDER = "رحلة الحروف - نسخ احتياطية";
// ينسخ الجدول كاملاً إلى مجلد في Drive، ويبقي آخر 12 نسخة
function backupNow() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const it = DriveApp.getFoldersByName(BACKUP_FOLDER);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(BACKUP_FOLDER);
  const name = "نسخة " + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH-mm") + " — " + ss.getName();
  DriveApp.getFileById(ss.getId()).makeCopy(name, folder);
  const files = [], fit = folder.getFiles();
  while (fit.hasNext()) files.push(fit.next());
  files.sort((a, b) => b.getDateCreated() - a.getDateCreated()).slice(12).forEach(f => f.setTrashed(true));
  return name;
}
// ملخص الأسبوع لكل حلقة، يُرسل إلى بريد صاحب الجدول
function weeklyEmail() {
  const { st, ev } = sheets_();
  const events = recentEvents_(ev, 7).filter(e => e.activity !== "مزامنة");
  const students = st.getLastRow() > 1 ? st.getRange(2, 1, st.getLastRow() - 1, NCOL).getValues().map(studentObj_).filter(s => s.sid) : [];
  const groups = {};
  students.forEach(s => { const g = s.group || "بدون حلقة"; (groups[g] = groups[g] || { students: [], ev: [] }).students.push(s); });
  events.forEach(e => { const g = e.group || "بدون حلقة"; if (groups[g]) groups[g].ev.push(e); });
  let body = "التقرير الأسبوعي — رحلة الحروف\n\n";
  Object.keys(groups).sort().forEach(g => {
    const G = groups[g], active = {}, passed = [];
    G.ev.forEach(e => { active[e.sid] = (active[e.sid] || 0) + 1; if (/ — الاختبار$/.test(e.activity) && Number(e.score) >= 8) passed.push(e.name + ": " + e.activity.replace(" — الاختبار", "")); });
    const idle = G.students.filter(s => !active[s.sid]).map(s => s.name);
    body += "■ " + g + " (" + G.students.length + " طالب)\n";
    body += "  نشط هذا الأسبوع: " + Object.keys(active).length + "\n";
    if (passed.length) body += "  نجح في اختبار: " + passed.join("، ") + "\n";
    if (idle.length) body += "  لم يتدرّب: " + idle.join("، ") + "\n";
    body += "\n";
  });
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), "التقرير الأسبوعي — رحلة الحروف", body);
}
// شغّلها مرة واحدة من المحرر: نسخة احتياطية كل جمعة، وبريد التقرير كل خميس
function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(tr => { if (["backupNow", "weeklyEmail", "weeklyParents", "archiveOld"].indexOf(tr.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(tr); });
  ScriptApp.newTrigger("archiveOld").timeBased().onWeekDay(ScriptApp.WeekDay.FRIDAY).atHour(4).create();
  ScriptApp.newTrigger("weeklyParents").timeBased().onWeekDay(ScriptApp.WeekDay.THURSDAY).atHour(17).create();
  ScriptApp.newTrigger("backupNow").timeBased().onWeekDay(ScriptApp.WeekDay.FRIDAY).atHour(3).create();
  ScriptApp.newTrigger("weeklyEmail").timeBased().onWeekDay(ScriptApp.WeekDay.THURSDAY).atHour(18).create();
  backupNow();
}

/* ---------- حماية السجل (الإصدار 19): أرشفة لا حذف ----------
   كل جمعة (بعد النسخة الاحتياطية): أسطر «سجل النشاط» و«الإجابات» الأقدم من 180 يوماً تُنقل إلى ملف مستقل
   «رحلة الحروف - أرشيف السجل» في مجلد النسخ الاحتياطية، ولا يُحذف شيء قبل أن يُكتب في الأرشيف.
   لا تُمسّ ورقة الطلاب (التقدّم والشهادات) ولا المعلمون ولا الحلقات، وكل ما يعرضه الموقع من آخر 90 يوماً أو أقل.
   لا يعمل إلا إذا تجاوزت الورقة 20 ألف سطر، ويعمل على دفعات صغيرة حتى لا يؤخّر الطلاب. */
const ARCHIVE_DAYS = 180, ARCHIVE_MIN_ROWS = 20000, ARCHIVE_CHUNK = 2000, ARCHIVE_NAME = "رحلة الحروف - أرشيف السجل";
function archiveFile_() {
  const id = props_().getProperty("ARCHIVE_ID");
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  const ss = SpreadsheetApp.create(ARCHIVE_NAME);
  const it = DriveApp.getFoldersByName(BACKUP_FOLDER), folder = it.hasNext() ? it.next() : DriveApp.createFolder(BACKUP_FOLDER);
  DriveApp.getFileById(ss.getId()).moveTo(folder);
  props_().setProperty("ARCHIVE_ID", ss.getId());
  return ss;
}
function archiveSheet_(sh, width, started) {
  const cutoff = Date.now() - ARCHIVE_DAYS * 864e5;
  let moved = 0;
  while (Date.now() - started < 4.5 * 60e3) {
    const last = sh.getLastRow(); if (last - 1 <= ARCHIVE_MIN_ROWS) break;
    const n = Math.min(ARCHIVE_CHUNK, last - 1 - ARCHIVE_MIN_ROWS);
    const done = withLock_(() => {
      const rows = sh.getRange(2, 1, n, width).getValues();
      let k = 0;   // الأسطر مرتبة بالوقت تقريباً: نتوقف عند أول سطر أحدث من الحد
      for (; k < rows.length; k++) { const t = rows[k][0] instanceof Date ? rows[k][0].getTime() : Date.parse(rows[k][0]) || 0; if (!t || t >= cutoff) break; }
      if (!k) return 0;
      const A = archiveFile_();
      let a = A.getSheetByName(sh.getName());
      if (!a) { a = A.insertSheet(sh.getName()); a.appendRow(sh.getRange(1, 1, 1, width).getValues()[0]); a.setFrozenRows(1); a.setRightToLeft(true); }
      a.getRange(a.getLastRow() + 1, 1, k, width).setValues(rows.slice(0, k));
      SpreadsheetApp.flush();
      // تأكيد الكتابة في الأرشيف قبل الحذف من الأصل
      const chk = a.getRange(a.getLastRow() - k + 1, 1, k, width).getValues();
      if (String(chk[k - 1][0]) !== String(rows[k - 1][0]) || String(chk[0][width - 1]) !== String(rows[0][width - 1])) throw new Error("archive_verify");
      sh.deleteRows(2, k);
      return k;
    });
    moved += done; if (done < n) break;
  }
  return moved;
}
function archiveOld() {
  const started = Date.now(), { ev } = sheets_();
  let msg = "";
  try {
    const m1 = archiveSheet_(ev, EVENT_HEADERS.length, started), m2 = archiveSheet_(answersSheet_(), 6, started);
    if (m1 || m2) msg += "نُقل إلى الأرشيف: " + m1 + " سطراً من سجل النشاط، و" + m2 + " من الإجابات.\n";
  } catch (err) { msg += "تعذّرت الأرشفة هذه المرة ولم يُحذف شيء: " + (err && err.message || err) + "\n"; }
  // تنبيه قبل امتلاء الجدول (حد Google: 10 ملايين خلية)
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cells = ss.getSheets().reduce((a, sh) => a + sh.getMaxRows() * sh.getMaxColumns(), 0);
  if (cells > 7e6) msg += "تنبيه: الجدول يستعمل " + Math.round(cells / 1e5) / 10 + " مليون خلية من 10 ملايين. أخبر المطوّر.\n";
  if (msg) try { MailApp.sendEmail(Session.getEffectiveUser().getEmail(), "حماية السجل — رحلة الحروف", msg); } catch (e) {}
  return msg || "لا حاجة للأرشفة الآن";
}
