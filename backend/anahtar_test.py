"""Gemini anahtarını kota harcamadan test eder (sadece model listesini çeker).
Çalıştırma (backend klasöründe, venv açıkken):  python anahtar_test.py
Anahtar ekrana YAZDIRILMAZ."""
import os

from dotenv import dotenv_values
from google import genai

env = dotenv_values(".env")
key = (env.get("LLM_API_KEY") or "").strip()

print("== .env'deki anahtar")
print(f"   tür: {'YENİ (AQ.)' if key.startswith('AQ.') else 'KLASİK (AIza)' if key.startswith('AIza') else 'BİLİNMİYOR'}, uzunluk: {len(key)}")

for name in ("GOOGLE_API_KEY", "GEMINI_API_KEY"):
    if os.environ.get(name):
        print(f"   UYARI: Windows'ta {name} ortam değişkeni tanımlı (başka bir anahtar olabilir)")

print("== Google'a bağlantı testi (kota harcamaz)")
try:
    client = genai.Client(api_key=key)
    models = [m.name.removeprefix("models/") for m in client.models.list()]
    print("   BAŞARILI: anahtar çalışıyor.")
    wanted = [m.strip() for m in (env.get("LLM_MODELS") or "").split(",") if m.strip()]
    for m in wanted:
        print(f"   {m}: {'erişilebilir' if m in models else 'BU ANAHTARLA YOK'}")
    if not all(m in models for m in wanted):
        print("   Erişilebilen gemini modelleri:", ", ".join(sorted(x for x in models if x.startswith("gemini"))[:15]))
except Exception as e:
    print("   BAŞARISIZ:", str(e)[:300])
