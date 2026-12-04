/* التصحيح الآلي للقراءة — نموذج «ترتيل» القرآني (tarteel-ai/whisper-base-ar-quran، رخصة Apache-2.0) داخل المتصفح.
   لا يُفرَّغ الكلام تفريغاً حرّاً: يُعطى النموذج الكلمة المطلوبة وصيغها بتغيير حركة حرف واحد، فيختار الأقرب لما سمع.
   الصوت لا يغادر جهاز الطالب. النموذج (~71 ميغا) يُحمَّل مرة واحدة ويبقى في ذاكرة المتصفح.
   من إنشاء م. كريم عادل اللوح · Created by Eng. Kareem Adel Allouh */
(function () {
"use strict";
const LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3";
const MODEL = "tarteel-base-quran", PREFIX = [50258, 50272, 50359, 50363], EOS = 50257;
const FATHA = "َ", KASRA = "ِ", DAMMA = "ُ", H = [FATHA, KASRA, DAMMA];
let T = null, proc = null, tok = null, model = null, loading = null;

// الكلمة نفسها مع تغيير حركة حرف واحد (الهمزة تُكتب تحت الألف مع الكسرة وفوقها مع غيرها)
function variants(w) {
  const L = [...w.matchAll(/(\S)([َُِ])/g)].map(m => [m[1], m[2]]);
  const fix = (c, h) => (c === "أ" || c === "إ") ? (h === KASRA ? "إ" : "أ") : c;
  const out = new Map([[w, -1]]);
  L.forEach((_, i) => H.forEach(h => { if (h !== L[i][1]) out.set(L.map(([c, x], j) => j === i ? fix(c, h) + h : c + x).join(""), i); }));
  return { list: [...out.keys()], pos: out, letters: L };
}

function load(onProgress) {
  if (model) return Promise.resolve();
  if (loading) return loading;
  loading = (async () => {
    T = await import(LIB);
    T.env.allowRemoteModels = false; T.env.allowLocalModels = true;
    T.env.localModelPath = new URL("models/", document.baseURI).href;
    const files = {}, progress_callback = (p) => {
      if (p.status !== "progress" || !p.total || !onProgress) return;
      files[p.file] = [p.loaded, p.total];
      const v = Object.values(files); onProgress(v.reduce((a, x) => a + x[0], 0), v.reduce((a, x) => a + x[1], 0));
    };
    proc = await T.AutoProcessor.from_pretrained(MODEL);
    tok = await T.AutoTokenizer.from_pretrained(MODEL);
    model = await T.WhisperForConditionalGeneration.from_pretrained(MODEL, { dtype: { encoder_model: "q4", decoder_model_merged: "q4" }, device: "wasm", progress_callback });
  })();
  loading.catch(() => { loading = null; });
  return loading;
}

// ترتيب نصوص مرشّحة حسب قربها مما سُمع (دفعة واحدة): مجموع لوغاريتم احتمال رموز كل نص بعد البادئة
async function rank(pcm, list) {
  await load();
  const { input_features } = await proc(pcm);
  const seqs = list.map(v => [...PREFIX, ...tok.encode(v, { add_special_tokens: false }), EOS]);
  const B = seqs.length, len = Math.max(...seqs.map(s => s.length)) - 1;
  const ids = new BigInt64Array(B * len).fill(BigInt(EOS));
  seqs.forEach((s, b) => s.slice(0, -1).forEach((x, k) => { ids[b * len + k] = BigInt(x); }));
  const e = await model.sessions.model.run({ input_features: input_features.ort_tensor });
  const hs = e.last_hidden_state, per = hs.data.length, big = new Float32Array(per * B);
  for (let b = 0; b < B; b++) big.set(hs.data, b * per);
  const enc = new T.Tensor("float32", big, [B, ...hs.dims.slice(1)]);
  const r = await model({ encoder_outputs: enc, decoder_input_ids: new T.Tensor("int64", ids, [B, len]) });
  const n = r.logits.dims[2], d = r.logits.data, res = [];
  seqs.forEach((s, b) => {
    let lp = 0;
    for (let k = PREFIX.length - 1; k < s.length - 1; k++) {
      const o = (b * len + k) * n; let mx = -1e9;
      for (let j = 0; j < n; j++) if (d[o + j] > mx) mx = d[o + j];
      let sum = 0; for (let j = 0; j < n; j++) sum += Math.exp(d[o + j] - mx);
      lp += d[o + s[k + 1]] - mx - Math.log(sum);
    }
    res.push({ v: list[b], i: b, lp });
  });
  return res.sort((a, b) => b.lp - a.lp);
}
// الحكم على كلمة بحركاتها: هل الأقرب هو الكلمة نفسها أم صيغة بحركة أخرى؟
async function judge(pcm, word) {
  const V = variants(word), res = (await rank(pcm, V.list)).map(r => Object.assign(r, { pos: V.pos.get(r.v) }));
  const top = res[0], ok = top.v === word;
  return { ok, heard: top.v, letter: ok ? "" : V.letters[top.pos][0], ranking: res };
}
// الحكم باختيار من قائمة (مثل اسم الحرف بين أسماء حروف أخرى)
async function choose(pcm, target, others) {
  const res = await rank(pcm, [target, ...others.filter(o => o !== target)]);
  return { ok: res[0].v === target, heard: res[0].v, ranking: res };
}

// تسجيل من الميكروفون ثم تحويله إلى 16 كيلوهرتز
async function record(ms, onTick) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
  try {
    const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", ""].find(t => !t || MediaRecorder.isTypeSupported(t));
    const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined), chunks = [];
    mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const done = new Promise(r => mr.onstop = r);
    // يتوقف وحده بعد أن يتكلّم الطالب ثم يسكت 0.8 ثانية، أو عند انتهاء المدة
    const ac = new (window.AudioContext || window.webkitAudioContext)(), an = ac.createAnalyser(); an.fftSize = 1024;
    ac.createMediaStreamSource(stream).connect(an);
    const td = new Float32Array(an.fftSize); let spoke = 0, quietSince = 0;
    mr.start(); const t0 = Date.now();
    await new Promise(r => { const tick = setInterval(() => {
      const t = Date.now() - t0; onTick && onTick(Math.min(1, t / ms));
      an.getFloatTimeDomainData(td); let e = 0; for (let i = 0; i < td.length; i++) e += td[i] * td[i];
      const loud = Math.sqrt(e / td.length) > 0.02;
      if (loud) { spoke++; quietSince = 0; } else if (spoke > 3 && !quietSince) quietSince = t;
      if (t >= ms || (quietSince && t - quietSince > 800 && t > 900)) { clearInterval(tick); r(); }
    }, 60); });
    mr.stop(); await done; ac.close();
    const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
    const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer()); ctx.close();
    return { pcm: buf.getChannelData(0), blob };
  } finally { stream.getTracks().forEach(t => t.stop()); }
}

const supported = () => !!(navigator.mediaDevices && window.MediaRecorder && window.WebAssembly);
async function cached() { try { const c = await caches.open("transformers-cache"); return !!(await c.match(new URL("models/" + MODEL + "/onnx/decoder_model_merged_q4.onnx", document.baseURI).href)); } catch (e) { return false; } }
window.ASR = { load, judge, choose, rank, cached, record, variants, supported, loaded: () => !!model, SIZE_MB: 71 };
})();
