// Boşsa istekler aynı adrese gider; Vite bunları backend'e (localhost:8000) yönlendirir.
const base = (import.meta.env.VITE_API_URL || "").replace(
  /\/+$/,
  "",
);
export const mock = import.meta.env.VITE_USE_MOCK === "true";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function post(path, options) {
  const res = await fetch(base + "/api/" + path, {
    method: "POST",
    signal: AbortSignal.timeout(150000),
    ...options,
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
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
    selected_option: letter(data.selected_option) || option,
    correct_option: letter(data.correct_option),
    steps: data.steps
      .map((s) => String(s).replace(/^\s*\d+\s*[.)-]\s*(adım\s*[:.-]?\s*)?/i, ""))
      .filter(Boolean),
    error_guess:
      g && typeof g === "object" && g.description
        ? { title: g.title || "", description: g.description }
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
  return reply;
}
