# 🧭 Yapay Rehberim

**Takıldığın soruyu yükle; yapay zeka çözsün, hatanı bulsun, seni dinlesin ve doğru konuya yönlendirsin.**
*Upload the question you got stuck on; AI solves it, finds your mistake, listens to you and points you to the right topic.*

> Doğu Anadolu Hackathon'26 · Tema: **Eğitim Eşitliğinde Yapay Zeka**
> East Anatolia Hackathon'26 · Theme: **AI for Equity in Education**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-PWA-646CFF?logo=vite&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white)
![Gemini](https://img.shields.io/badge/Google-Gemini-4285F4?logo=google&logoColor=white)
![YouTube](https://img.shields.io/badge/YouTube-Data%20API%20v3-FF0000?logo=youtube&logoColor=white)

**🇹🇷 [Türkçe](#-türkçe) · 🇬🇧 [English](#-english)**

---

## 🇹🇷 Türkçe

### Problem

LGS'ye hazırlanan 8. sınıf öğrencilerinin önemli bir kısmı özel ders, dershane veya birebir rehberliğe **maddi ya da manevi nedenlerle** ulaşamıyor: ekonomik durum, bölgede öğretmen ve rehber eksikliği, soru sormaktan çekinmek. Evde soru çözen bir öğrenci yanlış yaptığında soracak kimsesi olmuyor. Yanlışının **nedenini** öğrenemiyor ve hangi konuya dönmesi gerektiğini bilmiyor.

### Çözüm

**Yapay Rehberim**, öğrencinin kendi takıldığı Matematik veya Fen sorusunu yükleyip birebir destek aldığı, **ücretsiz** ve **kurulum gerektirmeyen** bir web uygulaması. Her telefonda, tablette ve bilgisayarda tarayıcıdan açılır.

### Nasıl çalışır?

1. 📷 **Yükle:** Öğrenci sorunun fotoğrafını çeker ve kendi işaretlediği şıkkı seçer.
2. 🧩 **Çöz:** Yapay zeka soruyu okur, adım adım çözer ve doğru cevabı bulur.
3. 🔍 **Hatayı tahmin et:** Öğrencinin şıkkından geriye doğru giderek hangi hatalı işlemle o cevaba ulaştığını **sayılarla** tahmin eder.
   > *"Sanırım 1000 TL koşulunu atlayıp 220 kg üzerinden hesapladın: 1600 − 1540 = 60 TL."*
4. 💬 **Dinle:** Tahmin tutarsa hataya özel açıklama ve ipucu gelir. Tutmazsa öğrenci nerede takıldığını kendi cümlesiyle yazar, yapay zeka bunu değerlendirip **kişisel** bir cevap verir.
5. 🎯 **Yönlendir:** Sorunun ait olduğu **alt kazanım** gösterilir ve o konuya uygun bir **YouTube konu anlatım videosu** açılır.

### Öne çıkan özellikler

| Özellik | Açıklama |
|---|---|
| **Önce çöz, sonra cevapla** | Model cevabı çözümden önce yazmıyor, adımları bitirip sonucu şıklarla tekrar kontrol ediyor. Testte, Gemini sohbetinin yanlış cevap verdiği bir soruyu doğru çözdü. |
| **Hata dedektifi** | Model 8. sınıfın tipik hatalarını (EBOB-EKOK karışması, koşulu atlamak, oranı ters kurmak…) deneyip öğrencinin cevabını **tam olarak** veren yolu buluyor. Bulamazsa uydurmuyor, "emin olamadım, nasıl düşündün?" diye soruyor. |
| **Öğrenciyi dinleyen geri bildirim** | Öğrencinin söylemediği bir şeyi varsaymıyor. Açıklama belirsizse kontrol sorusu soruyor. |
| **Kapalı kazanım listesi** | 8. sınıf Matematik ve Fen'den 46 alt kazanım. Model listede olmayan bir kazanım uyduramıyor. |
| **Otomatik video** | Kazanıma göre YouTube'da konu anlatımı arıyor. API yoksa yedek videoya ya da "YouTube'da ara" butonuna düşüyor. |
| **Kesintisiz çalışma** | Üç model sırayla deneniyor. Yoğun ya da yavaş bir model 5 dakika boyunca atlanıyor, öğrenci beklemiyor. |
| **Kota dostu** | Aynı fotoğraf + şık önbellekten anında geliyor. "Evet, buydu" butonu API'ye hiç gitmiyor. |
| **PWA** | Ana ekrana eklenebiliyor, uygulama gibi tam ekran açılıyor. |

### Mimari

```mermaid
flowchart LR
    U["📱 Tablet / telefon<br/>React PWA (Vite)"] <-->|HTTPS / JSON| B["⚙️ FastAPI backend<br/>/api/analyze · /api/feedback"]
    B --> C["🗄️ Önbellek<br/>aynı foto + şık"]
    B --> G["🤖 Gemini (sırayla)<br/>3.5 Flash-Lite → 3.8 Flash → 4 Hydrogen"]
    B --> K["📚 Kazanım listesi<br/>46 alt kazanım (JSON)"]
    B --> Y["🎬 YouTube Data API v3"]
```

| Katman | Teknoloji | Yayın |
|---|---|---|
| Arayüz | React 19, Vite, Tailwind CSS, vite-plugin-pwa | Vercel |
| Backend | Python, FastAPI, Uvicorn | Render |
| Yapay zeka | Google Gemini (`google-genai`), görsel + metin | – |
| Video | YouTube Data API v3 | – |

### Kurulum

**Gereksinimler:** Python 3.11+, Node.js 22.12+ (veya güncel LTS), Gemini API anahtarı ([Google AI Studio](https://aistudio.google.com)), isteğe bağlı YouTube Data API v3 anahtarı.

**1. Backend**

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env              # Windows: copy .env.example .env
# .env dosyasını açıp LLM_API_KEY (ve isteğe bağlı YOUTUBE_API_KEY) değerlerini yazın
uvicorn app.main:app --reload --port 8000
```

Kontrol: http://localhost:8000/health → `"status": "ok"`

**2. Arayüz**

```bash
cd frontend
npm install
npm run dev:canli     # gerçek backend'e bağlanır
# npm run dev         # örnek mod: backend'e hiç gitmez, kota harcamaz
```

http://localhost:5173 adresini açın. Aynı ağdaki telefon veya tablette terminalde yazan `Network:` adresini kullanın.

> 💡 **Windows ipuçları:** PowerShell `npm` betiğini engellerse `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` çalıştırın. `python` bulunamazsa `py` kullanın. Etkinlik Wi-Fi'ı cihazları birbirinden yalıtıyorsa telefon hotspot'u kullanın.

### Ortam değişkenleri

**`backend/.env`** (GitHub'a gitmez)

| Değişken | Açıklama | Örnek |
|---|---|---|
| `LLM_API_KEY` | Gemini API anahtarı | `AIza…` |
| `LLM_MODELS` | Sırayla denenecek modeller | `gemini-3.5-flash-lite,gemini-3.8-flash,gemini-4-hydrogen` |
| `YOUTUBE_API_KEY` | YouTube Data API v3 anahtarı (isteğe bağlı) | `AIza…` |
| `ALLOWED_ORIGINS` | İzin verilen arayüz adresleri (virgülle) | `https://….vercel.app,http://localhost:5173` |
| `MOCK_MODE` | `true` ise Gemini'ye gitmez | `false` |
| `LLM_THINKING` | Düşünme seviyesi | `medium` |

**Arayüz (Vercel)**

| Değişken | Açıklama |
|---|---|
| `VITE_USE_MOCK` | `false` → gerçek backend |
| `VITE_API_URL` | Render adresi (sonunda `/` olmadan) |

### Yayına alma

- **Render (backend):** Root Directory `backend` · Build `pip install -r requirements.txt` · Start `uvicorn app.main:app --host 0.0.0.0 --port $PORT` · Health Check `/health` · ortam değişkenleri yukarıdaki tablodan.
- **Vercel (arayüz):** Root Directory `frontend` · Framework Vite · `VITE_USE_MOCK=false`, `VITE_API_URL=<Render adresi>`.
- Render'daki `ALLOWED_ORIGINS` değerine Vercel adresini ekleyin.
- Render'ın ücretsiz sürümü boşta kalınca uyuyor. Sunumdan önce `/health` adresini açarak uyandırın.

### API

| Uç | Girdi | Çıktı |
|---|---|---|
| `POST /api/analyze` | multipart: `image`, `selected_option`, isteğe bağlı `correct_option_hint` | `question_text`, `steps[]`, `correct_option`, `is_correct`, `error_guess`, `why_it_happened`, `tip`, `subtopic`, `youtube_video` |
| `POST /api/feedback` | JSON: `question_id`, `guess_correct`, `user_note` | `{ "reply": "…" }` |
| `GET /health` | – | durum, model sırası, kazanım sayısı |

### Proje yapısı

```
backend/
  app/main.py                 API uçları, oturumlar, örnek mod
  app/services/llm.py         Gemini, promptlar, yedek model, önbellek
  app/services/kazanim.py     Kapalı kazanım listesi
  app/services/youtube.py     Video arama
  app/data/kazanimlar.json    46 alt kazanım (Matematik + Fen)
frontend/
  src/main.jsx                Tüm ekranlar
  src/api.js                  Backend çağrıları
  vercel.json                 Vercel ayarları
```

### Güvenlik ve gizlilik

- API anahtarları yalnızca `backend/.env` dosyasında ve sunucunun ortam değişkenlerinde tutulur. Arayüzde ve repoda anahtar yoktur.
- Repo ve Git geçmişi anahtar sızıntısı için tarandı.
- Öğrenciden isim, e-posta veya hesap istenmez. Yüklenen sorular yalnızca önbellekte durur ve repoya girmez.
- YouTube aramasında `safeSearch=strict` kullanılır.

### Müfredat notu

2026-2027 eğitim-öğretim yılında Türkiye Yüzyılı Maarif Modeli 8. sınıfa henüz gelmedi. LGS'ye girecek öğrenciler önceki programdan sorumlu olduğu için kazanım listesi bu programa göre hazırlandı. Liste tek bir JSON dosyası olduğundan Maarif Modeli'ne geçişte sadece bu dosya değişecek.

### Yol haritası

- [ ] Kazanımlara resmi MEB kodları ve her biri için seçilmiş yedek videolar
- [ ] Arayüzde isteğe bağlı "cevap anahtarını biliyor musun?" alanı (backend hazır)
- [ ] Öğrencinin zayıf kazanımlarını gösteren kişisel karne
- [ ] Çözümü sesli okuma
- [ ] Türkçe ve Fen dışındaki dersler, Maarif Modeli kazanımları
- [ ] Capacitor ile App Store ve Play Store sürümü

### Ekip

| | Rol |
|---|---|
| **Sadık İsmail** ([@Sadikismail](https://github.com/Sadikismail)) | Arayüz, kullanıcı deneyimi, PWA, Vercel |
| **Efe** ([@efe12200](https://github.com/efe12200)) | Backend, yapay zeka entegrasyonu, kazanım listesi, YouTube |

Geliştirme sürecinde yapay zeka asistanlarından yararlanıldı (etkinlik kurallarına uygun olarak).

---

## 🇬🇧 English

### The problem

Many 8th-grade students preparing for Turkey's high-school entrance exam (LGS) cannot access private tutoring, prep schools or one-on-one guidance, for **financial or personal reasons**: family income, a shortage of teachers and counselors in their region, or being too shy to ask. When a student studying at home gets a question wrong, there is no one to ask. They never learn **why** it was wrong or which topic to revisit.

### The solution

**Yapay Rehberim** ("My AI Guide") is a **free**, **install-free** web app where students upload the Math or Science question they got stuck on and get one-on-one support. It runs in the browser on any phone, tablet or computer.

### How it works

1. 📷 **Upload:** The student takes a photo of the question and picks the option they chose.
2. 🧩 **Solve:** The AI reads the question, solves it step by step and finds the correct answer.
3. 🔍 **Guess the mistake:** Working backwards from the student's option, it identifies the faulty calculation that leads to that answer, **with the actual numbers**.
   > *"I think you skipped the 'under 1000 TL' condition and used 220 kg: 1600 − 1540 = 60 TL."*
4. 💬 **Listen:** If the guess is right, the student gets an explanation and a tip for that exact mistake. If not, the student writes where they got stuck in their own words, and the AI replies **personally**.
5. 🎯 **Point the way:** The app shows the curriculum **learning outcome** the question belongs to and opens a matching **YouTube lesson video**.

### Key features

| Feature | Description |
|---|---|
| **Solve first, answer last** | The model never writes the answer before the solution; it finishes the steps and re-checks the result against the options. In testing it correctly solved a question that the Gemini chat app got wrong. |
| **Mistake detective** | The model tries the typical 8th-grade mistakes (mixing up GCD and LCM, skipping a condition, inverting a ratio…) and picks the path that gives **exactly** the student's answer. If none does, it doesn't make one up; it asks the student how they thought. |
| **Feedback that listens** | It never assumes what the student didn't say. If the note is vague, it asks a follow-up question. |
| **Closed list of outcomes** | 46 learning outcomes from 8th-grade Math and Science. The model cannot invent an outcome that isn't on the list. |
| **Automatic video** | Searches YouTube for a lesson on that outcome, falling back to a curated video or a "search on YouTube" button. |
| **Always on** | Three models are tried in order; a busy or slow model is skipped for 5 minutes, so the student doesn't wait. |
| **Quota-friendly** | The same photo + option is served instantly from cache; the "Yes, that's it" button never calls the API. |
| **PWA** | Can be added to the home screen and opens full-screen like a native app. |

### Architecture

```mermaid
flowchart LR
    U["📱 Tablet / phone<br/>React PWA (Vite)"] <-->|HTTPS / JSON| B["⚙️ FastAPI backend<br/>/api/analyze · /api/feedback"]
    B --> C["🗄️ Cache<br/>same photo + option"]
    B --> G["🤖 Gemini (in order)<br/>3.5 Flash-Lite → 3.8 Flash → 4 Hydrogen"]
    B --> K["📚 Learning outcomes<br/>46 entries (JSON)"]
    B --> Y["🎬 YouTube Data API v3"]
```

| Layer | Technology | Hosting |
|---|---|---|
| Frontend | React 19, Vite, Tailwind CSS, vite-plugin-pwa | Vercel |
| Backend | Python, FastAPI, Uvicorn | Render |
| AI | Google Gemini (`google-genai`), image + text | – |
| Video | YouTube Data API v3 | – |

### Getting started

**Requirements:** Python 3.11+, Node.js 22.12+ (or current LTS), a Gemini API key ([Google AI Studio](https://aistudio.google.com)), optionally a YouTube Data API v3 key.

**1. Backend**

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env              # Windows: copy .env.example .env
# open .env and set LLM_API_KEY (and optionally YOUTUBE_API_KEY)
uvicorn app.main:app --reload --port 8000
```

Check: http://localhost:8000/health → `"status": "ok"`

**2. Frontend**

```bash
cd frontend
npm install
npm run dev:canli     # connects to the real backend
# npm run dev         # demo mode: never calls the backend, uses no quota
```

Open http://localhost:5173. On a phone or tablet on the same network, use the `Network:` address shown in the terminal.

### Environment variables

**`backend/.env`** (never committed)

| Variable | Description | Example |
|---|---|---|
| `LLM_API_KEY` | Gemini API key | `AIza…` |
| `LLM_MODELS` | Models to try, in order | `gemini-3.5-flash-lite,gemini-3.8-flash,gemini-4-hydrogen` |
| `YOUTUBE_API_KEY` | YouTube Data API v3 key (optional) | `AIza…` |
| `ALLOWED_ORIGINS` | Allowed frontend origins (comma-separated) | `https://….vercel.app,http://localhost:5173` |
| `MOCK_MODE` | `true` skips Gemini entirely | `false` |
| `LLM_THINKING` | Thinking level | `medium` |

**Frontend (Vercel)**

| Variable | Description |
|---|---|
| `VITE_USE_MOCK` | `false` → real backend |
| `VITE_API_URL` | Render URL (no trailing `/`) |

### Deployment

- **Render (backend):** Root Directory `backend` · Build `pip install -r requirements.txt` · Start `uvicorn app.main:app --host 0.0.0.0 --port $PORT` · Health Check `/health` · environment variables as above.
- **Vercel (frontend):** Root Directory `frontend` · Framework Vite · `VITE_USE_MOCK=false`, `VITE_API_URL=<Render URL>`.
- Add the Vercel URL to `ALLOWED_ORIGINS` on Render.
- Render's free tier sleeps when idle; open `/health` before a demo to wake it up.

### API

| Endpoint | Input | Output |
|---|---|---|
| `POST /api/analyze` | multipart: `image`, `selected_option`, optional `correct_option_hint` | `question_text`, `steps[]`, `correct_option`, `is_correct`, `error_guess`, `why_it_happened`, `tip`, `subtopic`, `youtube_video` |
| `POST /api/feedback` | JSON: `question_id`, `guess_correct`, `user_note` | `{ "reply": "…" }` |
| `GET /health` | – | status, model order, outcome count |

### Security and privacy

- API keys live only in `backend/.env` and the server's environment variables, never in the frontend or the repo.
- The repo and its full Git history were scanned for leaked keys.
- No name, email or account is asked of the student. Uploaded questions stay only in the server cache and never enter the repo.
- YouTube searches use `safeSearch=strict`.

### Curriculum note

In the 2026–2027 school year, Turkey's new "Maarif Model" curriculum has not yet reached 8th grade, and LGS candidates are tested on the previous program, so the outcome list follows that program. Because the list is a single JSON file, switching to the new curriculum means replacing one file.

### Roadmap

- [ ] Official Ministry of Education codes and a curated backup video for every outcome
- [ ] Optional "do you know the answer key?" field in the UI (backend ready)
- [ ] A personal report card showing the student's weak outcomes
- [ ] Read-aloud solutions
- [ ] More subjects and the new curriculum's outcomes
- [ ] App Store and Play Store builds via Capacitor

### Team

| | Role |
|---|---|
| **Sadık İsmail** ([@Sadikismail](https://github.com/Sadikismail)) | Frontend, UX, PWA, Vercel |
| **Efe** ([@efe12200](https://github.com/efe12200)) | Backend, AI integration, learning outcomes, YouTube |

AI assistants were used during development, as permitted by the event rules.
