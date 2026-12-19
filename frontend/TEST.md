# Test rehberi

Node.js 22.12 veya üstü gerekir. Windows'ta .bat dosyalarına çift tıklamanız yeterli.

## 1. Örnek mod (sunucu gerekmez)

`test-ornek-mod.bat` dosyasını çalıştırın ya da terminalde:

```sh
npm install
npm run dev
```

Tarayıcıda http://localhost:5173 adresini açın. Her fotoğrafta aynı örnek soru (2³ · 2⁴) kullanılır.

## 2. Canlı mod (gerçek backend + Gemini)

**a) Backend'i başlatın** (soru-asistani/backend klasöründe, backend/.env içinde LLM_API_KEY dolu olmalı):

```sh
.venv\Scripts\activate
uvicorn app.main:app --reload --port 8000
```

Kontrol için http://localhost:8000/health adresi `{"status":"ok"}` döndürmeli.

**b) Arayüzü başlatın:** `test-canli-mod.bat` dosyasını çalıştırın ya da `npm run dev:canli` komutunu kullanın.

Arayüz istekleri Vite üzerinden backend'e yönlendirir. Bu yüzden CORS veya IP ayarı gerekmez.

## 3. Tablet veya telefondan deneme

1. Bilgisayar ve tablet aynı Wi-Fi ağında olmalı.
2. Vite açılınca terminalde görünen `Network: http://192.168.x.x:5173` adresini tablette açın.
3. Windows güvenlik duvarı sorarsa Node.js için **Özel ağlar** iznini verin.

Not: Uygulamayı ana ekrana ekleme (PWA) yalnızca HTTPS'te çalışır. Bunu Vercel'e yayınladıktan sonra deneyin. Kamera ve galeri yerel ağda da çalışır.

## 4. Render'daki backend ile deneme

.env.canli içine `VITE_API_URL=https://<servis-adınız>.onrender.com` yazın. Render tarafındaki `ALLOWED_ORIGINS` değişkenine arayüzün adresini ekleyin.

## Kontrol listesi

- [ ] Fotoğraf çek / galeriden seç → önizleme ve "Fotoğraf hazır" rozeti görünüyor
- [ ] Şık seç → Soruyu Analiz Et → yükleniyor ekranı
- [ ] Doğru şık: konfeti ve "Tebrikler"; yanlış şık: hata tahmini kartı
- [ ] "Evet, buydu" ve "Hayır + açıklama" sunucudan yanıt alıyor
- [ ] Video yoksa "YouTube'da ara" butonu çalışıyor
- [ ] "Yeni soru yükle" ekranı sıfırlıyor
- [ ] Telefon, tablet (dikey/yatay) ve bilgisayarda görünüm düzgün
