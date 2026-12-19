# Yapay Rehberim

Node.js 22.12+ veya güncel LTS ile proje klasöründe çalıştırın.

```sh
npm ci
npm run dev
```

Windows PowerShell betik çalıştırmayı engelliyorsa npm yerine npm.cmd kullanın.

## Bağlantı

Varsayılan .env ayarında VITE_USE_MOCK=true. Bu modda fotoğraf sunucuya gönderilmez, sabit bir üslü ifadeler sorusu seçilen cevaba göre değerlendirilir.

### Canlı API'ye geçiş

1. Backend'i başlatın (soru-asistani/backend):

   ```sh
   uvicorn app.main:app --reload --port 8000
   ```

   backend/.env içinde `ALLOWED_ORIGINS` arayüzün adresini içermeli. Örnek: `http://localhost:5173,http://localhost:4173`. Yayında Vercel adresinizi de ekleyin.

2. Arayüz klasöründe .env.local dosyası oluşturun ve Vite'ı yeniden başlatın:

   ```ini
   VITE_API_URL=http://localhost:8000
   VITE_USE_MOCK=false
   ```

   Telefon veya tablette localhost o cihazı gösterir. Bilgisayarın yerel IP'sini (örn. http://192.168.1.20:8000) ya da Render adresini kullanın. VITE_ değişkenlerine gizli anahtar eklemeyin.

### API sözleşmesi

- `POST /api/analyze`: multipart `image` + `selected_option`. Yanıtta en az `question_text`, `steps[]`, `correct_option` olmalı. Diğer alanlar eksikse arayüz varsayılan değer kullanır. Şık harfleri büyük/küçük harf ve "C)" gibi biçimlerden temizlenir. Adımların başındaki "1." gibi numaralar silinir.
- `POST /api/feedback`: JSON `{"question_id": "...", "guess_correct": true|false, "user_note": "..."}` gönderilir, `{"reply": "..."}` beklenir. "Evet, buydu" butonu `guess_correct: true`, "Hayır" + açıklama `guess_correct: false` gönderir.
- `youtube_video.video_id` 11 karakterli YouTube kimliği olmalı. Boşsa `youtube_search_query` ile YouTube araması açan bir buton gösterilir.

## PWA

npm run build ile dist oluşturulur. npm run preview ile yerelde deneyin. Yayında dist içeriğini HTTPS üzerinden alan adının kökünde sunun. İlk başarılı yüklemeden sonra uygulama kabuğu çevrimdışı açılabilir. Gerçek API ve YouTube için bağlantı gerekir. Kamera seçimi tarayıcı ve cihaz desteğine bağlıdır.
