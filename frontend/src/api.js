// Boşsa istekler aynı adrese gider; Vite bunları backend'e (localhost:8000) yönlendirir.
const base = (import.meta.env.VITE_API_URL || "").replace(
  /\/+$/,
  "",
);
export const mock = import.meta.env.VITE_USE_MOCK === "true";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Sunucunun gönderdiği açıklamayı taşıyan hata: arayüz öğrenciye anlamlı mesaj gösterir.
export class ApiError extends Error {
  constructor(status, detail) {
    super(detail || String(status));
    this.status = status;
    this.detail = detail || "";
  }
}

async function post(path, options) {
  let res;
  try {
    res = await fetch(base + "/api/" + path, {
      method: "POST",
      signal: AbortSignal.timeout(150000),
      ...options,
    });
  } catch (e) {
    throw new ApiError(e?.name === "TimeoutError" ? "timeout" : "network");
  }
  if (!res.ok) {
    let detail = "";
    try {
      const j = await res.json();
      detail = typeof j.detail === "string" ? j.detail : "";
    } catch {}
    throw new ApiError(res.status, detail);
  }
  return res.json();
}

// Öğrenciye gösterilecek hata metni (teknik ayrıntı olmadan).
export function errorMessage(e) {
  const s = e?.status;
  if (s === 422)
    return (
      (e.detail || "Soru okunamadı.") +
      " Sorunun ve şıkların tamamı görünecek şekilde, ışıklı bir yerde yeniden çek."
    );
  if (s === 413) return "Fotoğraf çok büyük. Daha küçük bir görsel seç.";
  if (s === 400) return e.detail || "Gönderilen bilgi eksik. Şıkkını seçip tekrar dene.";
  if (s === 503 || s === 429)
    return "Yapay zekâ şu an çok yoğun. Birkaç saniye bekleyip tekrar dene.";
  if (s === "timeout")
    return "Yanıt çok uzun sürdü. Sunucu uyanıyor olabilir, bir kez daha dene.";
  if (s === "network")
    return "Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.";
  return "Analiz tamamlanamadı. Birkaç saniye sonra tekrar dene.";
}

// Ücretsiz sunucu uykudaysa uyandırır: sayfa açılınca sessizce çağrılır,
// böylece öğrenci fotoğraf çekerken sunucu hazır hale gelir.
export function warmUp() {
  if (mock) return;
  try {
    fetch(base + "/health", { cache: "no-store" }).catch(() => {});
  } catch {}
}
export async function analyze(image, option) {
  if (mock) {
    await wait(4200);
    const guesses = {
      A: "Üsleri çarpıp 3 × 4 = 12 bulmuş olabilir misin?",
      B: "Tabanları da çarpıp 4⁷ elde etmiş olabilir misin?",
      D: "Üsleri birbirinden çıkarıp 4 − 3 = 1 bulmuş olabilir misin?",
    };
    return {
      question_id: "q-1234abcd",
      selected_option: option,
      correct_option: "C",
      is_correct: option === "C",
      question_text:
        "(2³) · (2⁴) işleminin sonucu aşağıdakilerden hangisidir? A) 2¹² B) 4⁷ C) 2⁷ D) 2¹",
      steps: [
        "İki ifadenin tabanı da 2. Çarpımda bu tabanı koruruz.",
        "Üsleri toplarız. 3 + 4 = 7.",
        "Sonuç 2⁷, yani 128 olur.",
      ],
      solution_summary:
        "Doğru cevap C. Tabanları aynı olan üslü ifadeleri çarparken üsleri toplarız.",
      error_guess: guesses[option] ? { description: guesses[option] } : null,
      why_it_happened:
        option === "C"
          ? "İlk çarpanda üç, ikincide dört tane 2 var. Toplam yedi tane 2’yi çarpıyoruz."
          : "Çarpma işareti, üsleri de çarpman gerektiğini düşündürebilir. Oysa üsler, aynı tabanın kaç kez çarpan olarak yazıldığını gösterir.",
      tip: "2³ · 2⁴ için üsleri topla. (2³)⁴ gibi bir üssün üssünü alırken üsleri çarp.",
      subtopic: {
        subject: "Matematik",
        grade: 8,
        code: "M.8.1.2",
        name: "Üslü İfadeler",
      },
      youtube_video: null,
    };
  }
  const body = new FormData();
  body.append("image", await shrink(image));
  body.append("selected_option", option);
  return normalize(await post("analyze", { body }), option);
}

// Büyük fotoğrafları gönderim öncesi küçültür (uzun kenar en fazla 1600 px).
// Metin okunaklı kalır; yükleme ve modelin işlem süresi kısalır.
// Herhangi bir sorunda orijinal dosya gönderilir.
async function shrink(file, max = 1600) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 1.5e6) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close?.();
    const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.88));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], "soru.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

// Modelin bazen kullandığı LaTeX gösterimini düz metne çevirir ($\\frac{3}{4}$ → 3/4).
const SUPS = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻" };
export function plain(text) {
  let t = String(text ?? "");
  if (!/[\\$]/.test(t)) return t;
  t = t.replace(/\\(text|mathrm|mathbf)\s*\{([^{}]*)\}/g, "$2");
  for (let i = 0; i < 3; i++)
    t = t.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, "$1/$2");
  t = t
    .replace(/\\sqrt\s*\{([^{}]*)\}/g, "√($1)")
    .replace(/\^\{?(-?\d+)\}?/g, (_, d) => [...d].map((c) => SUPS[c] || c).join(""))
    .replace(/\\(cdot|times)/g, (_, k) => (k === "cdot" ? "·" : "×"))
    .replace(/\\div/g, "÷")
    .replace(/\\(leq?|le)\b/g, "≤")
    .replace(/\\(geq?|ge)\b/g, "≥")
    .replace(/\\neq?\b/g, "≠")
    .replace(/\\pi\b/g, "π")
    .replace(/\\(left|right|,|;|!|quad)/g, "")
    .replace(/\$+/g, "")
    .replace(/[{}]/g, "")
    .replace(/\\/g, "")
    .replace(/[ \t]{2,}/g, " ");
  return t.trim();
}

// Canlı yanıtın arayüzün beklediği biçime getirir; eksik alanlarda çökmez.
// Tek başına duran A–E harfini bulur ("C", "c)", "Doğru cevap: C" → C).
const letter = (x) => {
  const t = String(x || "").trim();
  if (/^[a-e]$/i.test(t)) return t.toUpperCase();
  const m = t.match(/(?:^|[^A-Za-zÇĞİÖŞÜçğıöşü])([A-Ea-e])(?=$|[^A-Za-zÇĞİÖŞÜçğıöşü])/g);
  return m ? m[m.length - 1].slice(-1).toUpperCase() : "";
};
function normalize(data, option) {
  if (
    !data ||
    typeof data.question_text !== "string" ||
    !Array.isArray(data.steps) ||
    !letter(data.correct_option)
  )
    throw new Error("Invalid response");
  const t = data.subtopic || {};
  const g = data.error_guess;
  return {
    ...data,
    question_text: plain(data.question_text),
    solution_summary: plain(data.solution_summary),
    why_it_happened: plain(data.why_it_happened),
    tip: plain(data.tip),
    selected_option: letter(data.selected_option) || option,
    correct_option: letter(data.correct_option),
    steps: data.steps
      .map((s) => plain(s).replace(/^\s*\d+\s*[.)-]\s*(adım\s*[:.-]?\s*)?/i, ""))
      .filter(Boolean),
    error_guess:
      g && typeof g === "object" && g.description
        ? { title: plain(g.title || ""), description: plain(g.description) }
        : null,
    subtopic: {
      subject: t.subject || "Matematik",
      grade: t.grade || 8,
      code: t.code || "",
      name: t.name || "Konu",
    },
  };
}

// Backend sözleşmesi: { question_id, guess_correct, user_note } → { reply }
export async function feedback(question_id, guess_correct, user_note = "") {
  if (mock) {
    await wait(500);
    return guess_correct
      ? "Harika, hatayı doğru yakalamışız! İstersen alt kazanım videosuna göz atabilirsin."
      : "Teşekkürler! Bu bir örnek yanıttır. Geri bildirimin sunucuya gönderilmedi.";
  }
  const { reply } = await post("feedback", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question_id, guess_correct, user_note }),
  });
  if (typeof reply !== "string" || !reply.trim())
    throw new Error("Empty reply");
  return plain(reply);
}
