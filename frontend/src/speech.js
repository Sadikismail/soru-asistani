// Sesli anlatım: tarayıcının kendi konuşma motoru (Web Speech API).
// Ücretsiz, API kotası harcamaz, internet gerektirmez. Aynı anda tek metin okunur.

const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
export const canSpeak =
  !!synth && typeof window.SpeechSynthesisUtterance !== "undefined";

const SUP = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "eksi " };

// Matematik işaretlerini Türkçe okunuşa çevirir: "2³ · 2⁴ = 2⁷" → "2 üssü 3 çarpı 2 üssü 4 eşittir 2 üssü 7"
export function toSpeech(text) {
  return String(text || "")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => " üssü " + [...m].map((c) => SUP[c]).join("") + " ")
    .replace(/\^/g, " üssü ")
    .replace(/√/g, " karekök ")
    .replace(/%\s*(\d+(?:[.,]\d+)?)/g, " yüzde $1 ")
    .replace(/(\d+(?:[.,]\d+)?)\s*%/g, " yüzde $1 ")
    .replace(/(\d)\s*[×·*]\s*(?=[\d(])/g, "$1 çarpı ")
    .replace(/(\d|\))\s+x\s+(?=[\d(])/g, "$1 çarpı ")
    .replace(/\s[×·]\s/g, " çarpı ")
    .replace(/(\d|\))\s*\+\s*(?=[\d(])/g, "$1 artı ")
    .replace(/÷/g, " bölü ")
    .replace(/(\d|\))\s*\/\s*(?=[\d(])/g, "$1 bölü ")
    .replace(/(\d|\))\s*[−-]\s*(?=[\d(])/g, "$1 eksi ")
    .replace(/(^|[\s(=])[−-](?=\d)/g, "$1eksi ")
    .replace(/−/g, " eksi ")
    .replace(/≠/g, " eşit değildir ")
    .replace(/≤/g, " küçük eşittir ")
    .replace(/≥/g, " büyük eşittir ")
    .replace(/</g, " küçüktür ")
    .replace(/>/g, " büyüktür ")
    .replace(/=/g, " eşittir ")
    .replace(/→/g, ", ")
    .replace(/\bTL\b/g, "lira")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

let voice = null;
function pickVoice() {
  const voices = synth.getVoices();
  voice =
    voices.find((v) => /^tr(-|_|$)/i.test(v.lang) && v.localService) ||
    voices.find((v) => /^tr(-|_|$)/i.test(v.lang)) ||
    null;
}
if (canSpeak) {
  pickVoice();
  synth.addEventListener?.("voiceschanged", pickVoice);
}

const listeners = new Set();
let token = 0;
export function subscribe(fn) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
const emit = (id) => listeners.forEach((fn) => fn(id));

export function stop() {
  if (!canSpeak) return;
  token++;
  synth.cancel();
  emit(null);
}

// Uzun metni cümlelere böler: bazı tarayıcılar uzun tek bir metni yarıda keser.
function chunks(text) {
  const sentences = text.match(/[^.!?…]+[.!?…]*/g) || [text];
  const out = [];
  let cur = "";
  for (const s of sentences) {
    if ((cur + s).length > 180 && cur) {
      out.push(cur.trim());
      cur = "";
    }
    cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export function speak(id, text) {
  if (!canSpeak) return;
  stop();
  const mine = token;
  const parts = chunks(toSpeech(text));
  if (!parts.length) return;
  emit(id);
  const done = () => {
    if (mine === token) emit(null);
  };
  parts.forEach((part, i) => {
    const u = new SpeechSynthesisUtterance(part);
    u.lang = "tr-TR";
    if (voice) u.voice = voice;
    u.rate = 0.95;
    if (i === parts.length - 1) u.onend = done;
    u.onerror = done;
    synth.speak(u);
  });
}
