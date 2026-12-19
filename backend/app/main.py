import os
import uuid

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, File, Form, HTTPException, UploadFile  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from pydantic import BaseModel  # noqa: E402

from app.services.kazanim import KAZANIMLAR, subtopic_for  # noqa: E402
from app.services.youtube import find_video  # noqa: E402

MOCK = os.getenv("MOCK_MODE", "false").lower() == "true"
MAX_IMAGE_MB = 8

app = FastAPI(title="Pusula Soru Asistanı API")

origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in origins if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Analiz sonuçları geri bildirim için bellekte tutulur (sunucu yeniden başlarsa silinir).
SESSIONS: dict[str, dict] = {}


class FeedbackRequest(BaseModel):
    question_id: str
    guess_correct: bool
    user_note: str = ""


@app.get("/health")
def health_check():
    from app.services.llm import MODELS

    return {"status": "ok", "mock": MOCK, "models": MODELS, "kazanim_sayisi": len(KAZANIMLAR)}


def _mock_result(selected: str) -> dict:
    return {
        "question_text": "(2³) · (2⁴) işleminin sonucu aşağıdakilerden hangisidir? A) 2¹² B) 4⁷ C) 2⁷ D) 2¹",
        "steps": ["İki ifadenin tabanı da 2.", "Üsleri toplarız: 3 + 4 = 7.", "Sonuç 2⁷ olur."],
        "correct_option": "C",
        "is_correct": selected == "C",
        "solution_summary": "Doğru cevap C. Tabanları aynı olan üslü ifadeleri çarparken üsleri toplarız.",
        "error_guess": {"title": "Üsleri çarpma", "description": "Sanırım üsleri toplamak yerine çarptın."},
        "why_it_happened": "Çarpma işareti, üsleri de çarpman gerektiğini düşündürebilir.",
        "tip": "Aynı tabanlı çarpımda üsleri topla, üssün üssünde çarp.",
        "kazanim_id": "M02-2",
        "youtube_search_query": "8. sınıf üslü ifadeler konu anlatımı",
        "_source": "mock",
    }


@app.post("/api/analyze")
async def analyze_question(
    image: UploadFile = File(...),
    selected_option: str = Form(...),
    correct_option_hint: str = Form(""),  # isteğe bağlı: öğrencinin bildiği doğru cevap
):
    from app.services.llm import LLMError, analyze_question_image, letter

    selected = letter(selected_option)
    if not selected:
        raise HTTPException(status_code=400, detail="Geçersiz şık.")

    image_bytes = await image.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Görsel dosyası boş.")
    if len(image_bytes) > MAX_IMAGE_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"Görsel {MAX_IMAGE_MB} MB'tan büyük olamaz.")

    if MOCK:
        ai = _mock_result(selected)
    else:
        try:
            ai = analyze_question_image(
                image_bytes=image_bytes,
                mime_type=image.content_type or "image/jpeg",
                selected_option=selected,
                correct_hint=correct_option_hint,
            )
        except LLMError as exc:
            print(f"[analyze] {exc}")
            raise HTTPException(status_code=503, detail=f"Yapay zeka şu an yanıt veremiyor: {exc}")
        except Exception as exc:
            print(f"[analyze] beklenmeyen hata: {exc!r}")
            raise HTTPException(status_code=500, detail=f"Analiz hatası: {exc}")

    if ai.get("readable") is False:
        raise HTTPException(status_code=422, detail=ai.get("reason") or "Soru okunamadı, daha net bir fotoğraf dene.")

    subtopic = subtopic_for(ai.get("kazanim_id"))
    kazanim = subtopic.pop("_kazanim") if subtopic else None
    video = find_video(kazanim, ai.get("youtube_search_query", ""))

    question_id = f"q-{uuid.uuid4().hex[:8]}"
    response = {
        "question_id": question_id,
        "selected_option": selected,
        "question_text": ai.get("question_text", ""),
        "correct_option": ai.get("correct_option", ""),
        "is_correct": ai.get("is_correct", False),
        "steps": ai.get("steps", []),
        "solution_summary": ai.get("solution_summary", ""),
        "error_guess": ai.get("error_guess") or {"title": "", "description": ""},
        "why_it_happened": ai.get("why_it_happened", ""),
        "tip": ai.get("tip", ""),
        "subtopic": subtopic or {"subject": "", "grade": 8, "code": "", "name": ""},
        "youtube_search_query": ai.get("youtube_search_query", ""),
        "youtube_video": video,
        "source": ai.get("_source", ""),
    }
    SESSIONS[question_id] = response
    return response


@app.post("/api/feedback")
def submit_feedback(payload: FeedbackRequest):
    # Tahmin doğruysa açıklama (why_it_happened + tip) zaten ekranda: API kotası harcamıyoruz.
    if payload.guess_correct:
        return {"status": "ok", "reply": "Harika, hatayı doğru yakalamışız! Aşağıdaki açıklama ve ipucu tam bu hata için."}

    note = payload.user_note.strip()[:1000]
    if len(note) < 3:
        raise HTTPException(status_code=400, detail="Biraz daha açıklar mısın?")

    session = SESSIONS.get(payload.question_id)
    if not session:
        raise HTTPException(status_code=404, detail="Soru oturumu bulunamadı, soruyu yeniden yükle.")

    if MOCK:
        return {"status": "ok", "reply": f"(Örnek cevap) '{note}' dediğin noktayı anladım. Tabanlar aynı kalır, sadece üsler toplanır."}

    from app.services.llm import LLMError, feedback_reply

    try:
        reply = feedback_reply(session, note)
    except LLMError as exc:
        print(f"[feedback] {exc}")
        raise HTTPException(status_code=503, detail=f"Yapay zeka şu an yanıt veremiyor: {exc}")
    return {"status": "ok", "reply": reply}
