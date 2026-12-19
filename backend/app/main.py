import os
import uuid
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

from app.services.llm import analyze_question_image

app = FastAPI(title="Pusula Soru Asistanı API")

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
    image_bytes = await image.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Görsel dosyası boş.")

    try:
        ai_result = analyze_question_image(
            image_bytes=image_bytes,
            mime_type=image.content_type or "image/jpeg",
            selected_option=selected_option,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Analiz hatası: {exc}")

    return {
        "question_id": f"q-{uuid.uuid4().hex[:8]}",
        "selected_option": selected_option.upper(),
        "question_text": ai_result.get("question_text", ""),
        "correct_option": ai_result.get("correct_option", ""),
        "is_correct": ai_result.get("is_correct", False),
        "steps": ai_result.get("steps", []),
        "solution_summary": ai_result.get("solution_summary", ""),
        "error_guess": ai_result.get("error_guess", {"title": "", "description": ""}),
        "why_it_happened": ai_result.get("why_it_happened", ""),
        "tip": ai_result.get("tip", ""),
        "subtopic": ai_result.get("subtopic", {}),
        "youtube_search_query": ai_result.get("youtube_search_query", ""),
        "youtube_video": None,  # Bir sonraki adımda YouTube API bağlanacak
    }


@app.post("/api/feedback")
def submit_feedback(payload: FeedbackRequest):
    if payload.guess_correct:
        reply = "Harika, hatayı doğru yakalamışız! İstersen alt kazanım videosuna göz atabilirsin."
    else:
        reply = f"Geri bildirimin alındı: '{payload.user_note}'. Açıklamayı buna göre geliştireceğiz."

    return {
        "status": "ok",
        "reply": reply,
    }