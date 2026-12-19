import os
from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Soru Asistanı API")

origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in origins if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class FeedbackRequest(BaseModel):
    question_id: str
    guess_correct: bool
    user_note: str = ""


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/api/analyze")
async def analyze_question(
    image: UploadFile = File(...),
    selected_option: str = Form(...),
):
    # Geçici örnek yanıt (bir sonraki adımda gerçek LLM bağlanacak)
    return {
        "question_id": "q-001",
        "selected_option": selected_option.upper(),
        "correct_option": "C",
        "is_correct": selected_option.upper() == "C",
        "steps": [
            "1. Adım: Verilenleri ve isteneni belirle.",
            "2. Adım: Denklemde işaret dönüşümüne dikkat et.",
            "3. Adım: Sadeleştirme sonrası sonuç C şıkkı çıkar.",
        ],
        "error_guess": {
            "title": "İşaret hatası",
            "description": "Parantezi açarken eksi işaretini ikinci terime dağıtmamış olabilirsin.",
        },
        "subtopic": {
            "subject": "Matematik",
            "grade": 8,
            "code": "M.8.2.2",
            "name": "Doğrusal Denklemler",
        },
        "youtube_video": {
            "video_id": "ORNEK_VIDEO_ID",
            "title": "8. Sınıf Doğrusal Denklemler Soru Çözümü",
        },
    }


@app.post("/api/feedback")
def submit_feedback(payload: FeedbackRequest):
    if payload.guess_correct:
        reply = "Hata tespitini doğruladığın için teşekkürler! Bu konuya odaklanabiliriz."
    else:
        reply = f"Teşekkürler, notun alındı: '{payload.user_note}'. Açıklamayı buna göre güncelleyebiliriz."

    return {
        "status": "ok",
        "reply": reply,
    }