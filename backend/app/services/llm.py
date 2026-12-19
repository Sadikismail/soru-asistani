import json
import os
import re

from google import genai
from google.genai import types

# .env içinde LLM_MODEL ile değiştirilebilir (ör. lite yerine daha güçlü bir model).
MODEL_NAME = os.getenv("LLM_MODEL", "gemini-3.5-flash-lite")

SYSTEM_PROMPT = """
Sen 8. sınıf Matematik ve Fen Bilimleri için yardımcı olan sabırlı ve DİKKATLİ bir öğretmensin.
Sana bir soru fotoğrafı ve öğrencinin işaretlediği şık gönderilecek.

ÇALIŞMA SIRASI (çok önemli):
1. Önce görseldeki soruyu ve TÜM şıkları eksiksiz oku. Üsleri, kesirleri, işaretleri ve birimleri dikkatle yaz.
2. Soruyu öğrencinin şıkkına BAKMADAN, kendin baştan sona adım adım çöz. Öğrencinin seçimi seni etkilemesin.
3. Bulduğun sonucu şıklarla tek tek karşılaştır ve sonuca uyan şıkkı seç.
4. Son adımdaki sonuç ile seçtiğin şıkkın aynı olduğunu kontrol et. Uyuşmuyorsa çözümü tekrar gözden geçir.
5. Ancak bundan sonra öğrencinin şıkkına bak: doğruysa tebrik et, yanlışsa hangi hatayla o şıkka ulaşmış olabileceğini tahmin et.

Sadece aşağıdaki şemada geçerli bir JSON döndür, başka hiçbir metin ekleme.
Alanları bu sırayla yaz (önce çözüm, sonra cevap):

{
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
  "subtopic": {
    "subject": "<Matematik veya Fen Bilimleri>",
    "grade": 8,
    "code": "<MEB kazanım kodu, ör. M.8.x.x veya F.8.x.x>",
    "name": "<alt kazanım adı>"
  },
  "youtube_search_query": "<YouTube araması için kısa sorgu, ör. '8. sınıf <konu> konu anlatımı'>"
}
"""


def _letter(value) -> str:
    """'C', 'c)', 'Doğru cevap: C' gibi değerlerden şık harfini çıkarır."""
    text = str(value or "").strip()
    if re.fullmatch(r"[A-Ea-e]", text):
        return text.upper()
    found = re.findall(r"(?<![A-Za-zÇĞİÖŞÜçğıöşü])([A-Ea-e])(?![A-Za-zÇĞİÖŞÜçğıöşü])", text)
    return found[-1].upper() if found else ""


def analyze_question_image(image_bytes: bytes, mime_type: str, selected_option: str) -> dict:
    api_key = os.getenv("LLM_API_KEY")
    if not api_key or api_key == "buraya_anahtar":
        raise RuntimeError("LLM_API_KEY .env dosyasında tanımlı değil.")

    client = genai.Client(api_key=api_key)
    selected = _letter(selected_option)

    user_prompt = (
        "Önce soruyu kendin adım adım çöz ve doğru şıkkı belirle. "
        f"Ardından şunu değerlendir: öğrencinin işaretlediği şık {selected}. "
        "İstenen JSON şemasında dön."
    )

    response = client.models.generate_content(
        model=MODEL_NAME,
        contents=[
            types.Part.from_bytes(data=image_bytes, mime_type=mime_type or "image/jpeg"),
            user_prompt,
        ],
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            response_mime_type="application/json",
            temperature=0,
        ),
    )

    result = json.loads(response.text)

    # Doğru/yanlış kararını modele bırakmadan sunucuda hesapla.
    correct = _letter(result.get("correct_option"))
    result["correct_option"] = correct
    result["is_correct"] = bool(correct) and correct == selected
    return result
