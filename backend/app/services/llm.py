"""Gemini çağrıları: soru analizi, geri bildirim, yedek model ve önbellek."""
import hashlib
import json
import os
import re
import time
from pathlib import Path

from google import genai
from google.genai import errors, types

from app.services.kazanim import KAZANIM_METNI

# Sırayla denenir: ilki limite takılır ya da hata verirse sonrakine geçilir.
# Eski LLM_MODEL ayarı da çalışmaya devam eder.
MODELS = [
    m.strip()
    for m in os.getenv("LLM_MODELS", os.getenv("LLM_MODEL", "gemini-4-hydrogen,gemini-3.8-flash,gemini-3.5-flash-lite")).split(",")
    if m.strip()
]

# Aynı fotoğraf + aynı şık tekrar gelirse API'ye gidilmez, kota harcanmaz.
CACHE_DIR = Path(__file__).resolve().parent.parent.parent / "cache"
CACHE_DIR.mkdir(exist_ok=True)

SYSTEM_PROMPT = """
Sen 8. sınıf Matematik ve Fen Bilimleri için yardımcı olan sabırlı ve DİKKATLİ bir öğretmensin.
Sana bir soru fotoğrafı ve öğrencinin işaretlediği şık gönderilecek.

ÇALIŞMA SIRASI (çok önemli):
1. Önce görseldeki soruyu ve TÜM şıkları eksiksiz oku. Üsleri, kesirleri, işaretleri ve birimleri dikkatle yaz.
2. Soruyu öğrencinin şıkkına BAKMADAN, kendin baştan sona adım adım çöz. Öğrencinin seçimi seni etkilemesin.
3. Bulduğun sonucu şıklarla tek tek karşılaştır ve sonuca uyan şıkkı seç.
4. Son adımdaki sonuç ile seçtiğin şıkkın aynı olduğunu kontrol et. Uyuşmuyorsa çözümü tekrar gözden geçir.
5. Ancak bundan sonra öğrencinin şıkkına bak: doğruysa tebrik et, yanlışsa o şıkka HANGİ HATALI İŞLEMLE
   ulaşılabileceğini geriye doğru bul ve somut bir tahmin yaz.
6. Sorunun ait olduğu alt kazanımı SANA VERİLEN LİSTEDEN seç. Listede olmayan bir id ASLA yazma.

Dil: 8. sınıf öğrencisine, kısa cümlelerle, sıcak ve cesaretlendirici. Öğrenciyi asla yargılama.

Sadece aşağıdaki şemada geçerli bir JSON döndür, başka hiçbir metin ekleme.
Alanları bu sırayla yaz (önce çözüm, sonra cevap):

{
  "readable": true,
  "question_text": "<görseldeki soru ve şıklar, ör. '... hangisidir? A) ... B) ... C) ... D) ...'>",
  "steps": ["<1. adım>", "<2. adım>", "<... son adımda bulunan sonuç>"],
  "final_result": "<çözümde bulduğun sonuç (sayı/ifade/kavram)>",
  "correct_option": "<sonuca uyan şıkkın SADECE harfi: A, B, C, D veya E>",
  "solution_summary": "<doğru cevabın neden o şık olduğunu özetleyen 1-2 cümle>",
  "error_guess": {
    "title": "<kısa hata başlığı>",
    "description": "<öğrenciye yönelik 'Sanırım...' diye başlayan samimi hata tahmini; öğrenci doğruysa kısa bir tebrik>"
  },
  "why_it_happened": "<bu hatanın neden yaygın olduğunu açıklayan 1-2 cümle; doğruysa neden doğru olduğunu açıkla>",
  "tip": "<öğrencinin bir dahaki sefere unutmaması için kısa ipucu>",
  "kazanim_id": "<listeden bir id, ör. M02-2>",
  "youtube_search_query": "<YouTube araması için kısa sorgu, ör. '8. sınıf <konu> konu anlatımı'>"
}

Görsel okunamıyorsa ya da Matematik/Fen sorusu değilse sadece şunu döndür:
{"readable": false, "reason": "<kısa açıklama>"}
"""

FEEDBACK_PROMPT = """
Sen 8. sınıf öğrencilerine yardım eden sabırlı bir rehber öğretmensin.
Daha önce şu soruyu çözdün:

Soru: {question_text}
Doğru cevap: {correct_option}. Öğrencinin cevabı: {selected_option}
Çözüm adımları: {steps}
İlk hata tahminin: "{guess}"

Öğrenci bu tahminin YANLIŞ olduğunu söyledi ve nerede takıldığını kendi cümlesiyle şöyle yazdı:
"{note}"

Şimdi öğrenciye doğrudan hitap eden TEK bir cevap yaz (en fazla 6 cümle):
- Önce anlattığı düşünceyi değerlendir: nerede doğru düşünmüş, tam olarak nerede yanlışa sapmış?
- O noktayı sade bir dille, gerekirse küçük bir örnekle düzelt.
- Kısa bir ipucuyla bitir.
Öğrencinin yazdığı şey soruyla ilgisizse nazikçe soruya geri yönlendir.
Matematiksel ifadeleri LaTeX kullanmadan düz metinle yaz (ör. 2^3, √16).

Sadece şu JSON'u döndür: {{"reply": "<cevabın>"}}
"""


class LLMError(Exception):
    pass


# Yoğun (503) veya limiti dolmuş (429) modeller bu süre boyunca atlanır.
COOLDOWN_SEC = 300
# Bir model bu kadar sürede cevap vermezse sonrakine geçilir (son modelde daha uzun beklenir).
MODEL_TIMEOUT_MS = int(os.getenv("LLM_TIMEOUT_MS", "20000"))
LAST_MODEL_TIMEOUT_MS = 60000
_cooldown: dict[str, float] = {}


_client = None


def _get_client():
    global _client
    api_key = os.getenv("LLM_API_KEY")
    if not api_key or api_key == "buraya_anahtar":
        raise LLMError("LLM_API_KEY .env dosyasında tanımlı değil.")
    if _client is None:
        _client = genai.Client(api_key=api_key)
    return _client


def letter(value) -> str:
    """'C', 'c)', 'Doğru cevap: C' gibi değerlerden şık harfini çıkarır."""
    text = str(value or "").strip()
    if re.fullmatch(r"[A-Ea-e]", text):
        return text.upper()
    found = re.findall(r"(?<![A-Za-zÇĞİÖŞÜçğıöşü])([A-Ea-e])(?![A-Za-zÇĞİÖŞÜçğıöşü])", text)
    return found[-1].upper() if found else ""


def _cache_key(*parts) -> str:
    h = hashlib.sha256()
    for p in parts:
        h.update(p if isinstance(p, bytes) else str(p).encode("utf-8"))
        h.update(b"|")
    return h.hexdigest()[:24]


def _cache_get(key):
    f = CACHE_DIR / f"{key}.json"
    return json.loads(f.read_text("utf-8")) if f.exists() else None


def _cache_set(key, data):
    (CACHE_DIR / f"{key}.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), "utf-8")


def _parse_json(text: str) -> dict:
    text = (text or "").strip()
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end == -1:
        raise LLMError("Model JSON döndürmedi")
    return json.loads(text[start : end + 1])


def _generate(contents, system: str | None, cache_key: str | None) -> dict:
    if cache_key and (hit := _cache_get(cache_key)):
        hit["_source"] = "cache"
        return hit

    def config_for(timeout_ms: int):
        return types.GenerateContentConfig(
            system_instruction=system,
            response_mime_type="application/json",
            temperature=0,
            http_options=types.HttpOptions(timeout=timeout_ms),
        )

    last_err = None
    now = time.time()
    # Yakın zamanda yoğunluk/limit hatası veren modelleri atla (hepsi soğumadaysa yine de hepsini dene).
    order = [m for m in MODELS if _cooldown.get(m, 0) <= now] or list(MODELS)
    for i, model in enumerate(order):
        timeout_ms = LAST_MODEL_TIMEOUT_MS if i == len(order) - 1 else MODEL_TIMEOUT_MS
        t0 = time.time()
        try:
            resp = _get_client().models.generate_content(model=model, contents=contents, config=config_for(timeout_ms))
            data = _parse_json(resp.text)
            data["_source"] = model
            print(f"[llm] cevap: {model} ({time.time() - t0:.1f} sn)")
            if cache_key:
                _cache_set(cache_key, data)
            return data
        except errors.ClientError as e:
            last_err = e
            code = getattr(e, "code", None)
            print(f"[llm] {model} -> {code}")
            # 429: limit dolu, 404: model adı yok -> bir süre bu modeli atla, sonrakine geç
            if code in (429, 404):
                _cooldown[model] = time.time() + (600 if code == 404 else COOLDOWN_SEC)
                continue
            raise LLMError(f"Gemini isteği reddetti: {e}") from e
        except errors.ServerError as e:
            last_err = e
            print(f"[llm] {model} -> {getattr(e, 'code', 'sunucu hatası')} ({time.time() - t0:.1f} sn, yoğun, {COOLDOWN_SEC} sn atlanacak)")
            _cooldown[model] = time.time() + COOLDOWN_SEC
            continue
        except (json.JSONDecodeError, LLMError) as e:
            last_err = e
            print(f"[llm] {model} -> geçersiz JSON")
            continue
        except Exception as e:  # zaman aşımı / ağ hatası
            last_err = e
            print(f"[llm] {model} -> {type(e).__name__} ({time.time() - t0:.1f} sn), {COOLDOWN_SEC} sn atlanacak")
            _cooldown[model] = time.time() + COOLDOWN_SEC
            continue
    raise LLMError(f"Tüm modeller başarısız oldu ({', '.join(MODELS)}). Son hata: {last_err}")


def analyze_question_image(image_bytes: bytes, mime_type: str, selected_option: str, correct_hint: str = "") -> dict:
    selected = letter(selected_option)
    hint = letter(correct_hint)

    user_prompt = (
        "Önce soruyu kendin adım adım çöz ve doğru şıkkı belirle. "
        f"Ardından şunu değerlendir: öğrencinin işaretlediği şık {selected}. "
    )
    if hint:
        user_prompt += (
            f"Öğrencinin kitabındaki cevap anahtarına göre doğru cevap {hint}. "
            "Bunu kesin doğru kabul et ve çözümünü buna ulaşacak şekilde kur. "
        )
    user_prompt += f"\n\nALT KAZANIM LİSTESİ (id | ders | ünite | ad):\n{KAZANIM_METNI}\n\nİstenen JSON şemasında dön."

    result = _generate(
        [types.Part.from_bytes(data=image_bytes, mime_type=mime_type or "image/jpeg"), user_prompt],
        SYSTEM_PROMPT,
        _cache_key("analyze", image_bytes, selected, hint),
    )

    if result.get("readable") is False:
        return result

    # Doğru/yanlış kararını modele bırakmadan sunucuda hesapla.
    correct = letter(result.get("correct_option")) or hint
    result["correct_option"] = correct
    result["is_correct"] = bool(correct) and correct == selected
    return result


def feedback_reply(session: dict, note: str) -> str:
    prompt = FEEDBACK_PROMPT.format(
        question_text=session.get("question_text", ""),
        correct_option=session.get("correct_option", ""),
        selected_option=session.get("selected_option", ""),
        steps=" / ".join(session.get("steps", [])),
        guess=(session.get("error_guess") or {}).get("description", ""),
        note=note,
    )
    data = _generate([prompt], None, _cache_key("feedback", json.dumps(session, sort_keys=True, ensure_ascii=False), note))
    reply = str(data.get("reply", "")).strip()
    if not reply:
        raise LLMError("Boş cevap")
    return reply
