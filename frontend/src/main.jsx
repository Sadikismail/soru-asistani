import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Camera,
  Images,
  CloudUpload,
  CircleHelp,
  Sparkles,
  RefreshCw,
  Check,
  X,
  Lightbulb,
  BookOpen,
  ListChecks,
  MessageCircleQuestion,
  GraduationCap,
  FlaskConical,
  Calculator,
  PartyPopper,
  PlayCircle,
  Search,
  HeartHandshake,
  Volume2,
  Square,
} from "lucide-react";
import "@fontsource-variable/nunito-sans/index.css";
import "@fontsource-variable/fredoka/index.css";
import "./style.css";
import { analyze, feedback, mock, errorMessage, warmUp } from "./api";
import { canSpeak, speak, stop, subscribe } from "./speech";

const statuses = [
  "Soru okunuyor",
  "Çözüm hazırlanıyor",
  "Hata analizi yapılıyor",
];
const tips = [
  "Aynı tabanlı üslü ifadeleri çarparken üsler toplanır: 2³ · 2⁴ = 2⁷",
  "Işık boşlukta saniyede yaklaşık 300.000 km yol alır.",
  "Bilimsel gösterimde 4.500.000 sayısı 4,5 × 10⁶ diye yazılır.",
  "Basınç = Kuvvet ÷ Yüzey alanı. Sivri çivi bu yüzden kolay batar.",
  "Mevsimler, Dünya'nın eksen eğikliği yüzünden oluşur.",
  "√49 = 7, çünkü 7 · 7 = 49.",
  "DNA'nın yapısında dört çeşit nükleotit bulunur: A, T, G ve C.",
];
function Loading() {
  const [index, set] = useState(0),
    [tip, setTip] = useState(() => Math.floor(Math.random() * tips.length)),
    [secs, setSecs] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    // Aşamalar gerçek süreye yayılır; son aşama yanıt gelene kadar sürer.
    const steps = setInterval(() => set((i) => Math.min(i + 1, 2)), 3500);
    const clock = setInterval(() => setSecs(Math.floor((Date.now() - t0) / 1000)), 1000);
    const facts = setInterval(
      () => setTip((t) => (t + 1) % tips.length),
      4500,
    );
    return () => {
      clearInterval(steps);
      clearInterval(clock);
      clearInterval(facts);
    };
  }, []);
  const note =
    secs >= 45
      ? "Neredeyse bitti. Yapay zekâ çözümünü son kez kontrol ediyor."
      : secs >= 15
        ? "Sunucu uyanıyor olabilir; ilk soru biraz daha uzun sürer."
        : "Genellikle 10–20 saniye sürer.";
  return (
    <section className="card loading mt-10 text-center">
      <div className="scanner">
        <img src="/guide.svg" alt="" />
      </div>
      <h1 className="text-2xl" role="status">
        {statuses[index]}…
      </h1>
      <p className="mb-6 wait-note">
        <span className="secs" aria-hidden="true">{secs} sn</span>
        {note}
      </p>
      <ol className="stages">
        {statuses.map((s, i) => (
          <li
            key={s}
            className={i < index ? "done" : i === index ? "active" : ""}
          >
            <span className="dot">{i < index ? <Check /> : i + 1}</span>
            {s}
          </li>
        ))}
      </ol>
      <div className="fact" aria-hidden="true">
        <Lightbulb />
        <p key={tip}>
          <strong>Biliyor muydun?</strong> {tips[tip]}
        </p>
      </div>
    </section>
  );
}
function Help() {
  const dialog = useRef();
  return (
    <>
      <button className="help" onClick={() => dialog.current.showModal()}>
        <CircleHelp size={19} /> Nasıl çalışır?
      </button>
      <dialog
        ref={dialog}
        className="card m-auto max-w-sm w-[90%]"
        aria-label="Nasıl çalışır?"
      >
        <h2>Nasıl çalışır?</h2>
        <ol className="list-decimal pl-5 space-y-3 my-5">
          <li>
            Soru ve tüm şıklar görünecek şekilde fotoğraf çek veya bir görsel
            seç. Kişisel bilgilerini kadraj dışında bırak.
          </li>
          <li>
            İşaretlediğin şıkkı seç ve “Soruyu Analiz Et” düğmesine dokun.
          </li>
          <li>
            Çözümü incele. Hata tahmini sana uymuyorsa nerede takıldığını yaz.
          </li>
        </ol>
        <p className="info mb-4">
          {mock
            ? "Örnek mod açık. Her görsel için aynı matematik sorusu kullanılır. Görsel cihazında kalır."
            : "Analiz için fotoğrafın ve cevabın sunucuya gönderilir. Yapay zekâ hata yapabilir."}
        </p>
        <button
          className="primary w-full"
          onClick={() => dialog.current.close()}
        >
          Anladım
        </button>
      </dialog>
    </>
  );
}
function Upload({ start, error, setError }) {
  const [photo, setPhoto] = useState(null),
    [option, choose] = useState(""),
    [drag, setDrag] = useState(false),
    [changing, change] = useState(false);
  const camera = useRef(),
    gallery = useRef(),
    version = useRef(0);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url);
    },
    [photo],
  );
  async function select(file) {
    if (!file) return;
    setDrag(false);
    const id = ++version.current;
    const url = URL.createObjectURL(file);
    try {
      if (!file.type.startsWith("image/")) throw Error();
      const img = new Image();
      img.src = url;
      await img.decode();
      if (id !== version.current) {
        URL.revokeObjectURL(url);
        return;
      }
      setPhoto({ file, url });
      change(false);
      setError("");
    } catch {
      URL.revokeObjectURL(url);
      if (id === version.current)
        setError("Görsel açılamadı. JPG veya PNG biçiminde bir fotoğraf seç.");
    }
  }
  function pick(e) {
    select(e.target.files[0]);
    e.target.value = "";
  }
  return (
    <>
      <div className="hero">
        <div>
          <div className="subjects">
            <span>
              <Calculator /> Matematik
            </span>
            <span>
              <FlaskConical /> Fen Bilimleri
            </span>
          </div>
          <h1>Sorunu yükle</h1>
          <p>Fotoğrafını ekle, cevabını seç ve çözümü öğren.</p>
        </div>
        <img src="/guide.svg" alt="" />
      </div>
      <div className="upload-grid">
      <section className="card step-1">
        <h2>
          <b>1</b>Soru fotoğrafı
        </h2>
        <input
          hidden
          ref={camera}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={pick}
        />
        <input
          hidden
          ref={gallery}
          type="file"
          accept="image/*"
          onChange={pick}
        />
        <div
          className={"drop " + (drag ? "drag" : "")}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setDrag(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            select(e.dataTransfer.files[0]);
            setDrag(false);
          }}
        >
          {photo && !changing ? (
            <>
              <div className="preview" key={photo.url}>
                <img src={photo.url} alt="Seçilen soru" />
                <span className="ready">
                  <Check /> Fotoğraf hazır
                </span>
              </div>
              <button className="secondary" onClick={() => change(true)}>
                <RefreshCw /> Görseli Değiştir
              </button>
            </>
          ) : (
            <>
              <div className="cloud">
                <CloudUpload size={33} />
              </div>
              <div>
                <strong className="text-lg">
                  <span className="only-mouse">Soru fotoğrafını buraya bırak</span>
                  <span className="only-touch">Sorunun fotoğrafını ekle</span>
                </strong>
                <p className="text-sm mt-1">
                  <span className="only-mouse">veya aşağıdan bir yöntem seç</span>
                  <span className="only-touch">Soru ve tüm şıklar görünsün</span>
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 w-full max-w-[400px]">
                <button
                  className="primary"
                  onClick={() => camera.current.click()}
                >
                  <Camera />
                  Fotoğraf Çek
                </button>
                <button
                  className="secondary"
                  onClick={() => gallery.current.click()}
                >
                  <Images />
                  Galeriden Seç
                </button>
              </div>
              {photo && <button onClick={() => change(false)}>Vazgeç</button>}
            </>
          )}
        </div>
      </section>
      <div className="side">
      <section className="card step-2">
        <h2 id="answer">
          <b>2</b>Senin cevabın
        </h2>
        <div
          className="grid grid-cols-4 gap-3 sm:gap-4"
          role="group"
          aria-labelledby="answer"
        >
          {["A", "B", "C", "D"].map((o) => (
            <button
              className="option"
              data-o={o}
              key={o}
              aria-pressed={o === option}
              onClick={() => choose(o)}
            >
              {o}
            </button>
          ))}
        </div>
      </section>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button
        className="primary action"
        disabled={!photo || !option || changing}
        onClick={() => start(photo.file, option)}
      >
        <Sparkles /> Soruyu Analiz Et
      </button>
      {(!photo || !option) && (
        <p className="next-hint" aria-live="polite">
          {!photo && !option
            ? "Önce sorunun fotoğrafını ekle, sonra işaretlediğin şıkkı seç."
            : !photo
              ? "Şimdi sorunun fotoğrafını ekle."
              : "Şimdi işaretlediğin şıkkı seç."}
        </p>
      )}
      {mock && (
        <p className="text-center text-sm mt-4">
          Örnek mod · Yüklediğin görsel cihazında kalır.
        </p>
      )}
      </div>
      </div>
    </>
  );
}
// Sesli anlatım düğmesi: aynı anda tek kart okunur, tekrar basınca durur.
function Listen({ id, text }) {
  const [on, setOn] = useState(false);
  useEffect(() => subscribe((current) => setOn(current === id)), [id]);
  if (!canSpeak || !text) return null;
  return (
    <button
      type="button"
      className={"listen" + (on ? " on" : "")}
      aria-label={on ? "Okumayı durdur" : "Sesli dinle"}
      onClick={() => (on ? stop() : speak(id, text))}
    >
      {on ? <Square /> : <Volume2 />}
      <span>{on ? "Durdur" : "Dinle"}</span>
    </button>
  );
}

function Guess({ data }) {
  const [choice, set] = useState(""),
    [reply, respond] = useState(""),
    [busy, wait] = useState(false),
    [message, write] = useState(""),
    [failed, fail] = useState(false);
  async function send(correct, note = "") {
    wait(true);
    fail(false);
    try {
      respond(await feedback(data.question_id, correct, note));
    } catch {
      if (correct)
        respond("Harika, hatayı buldun! Şimdi ipucuyla tekrar dene.");
      else fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="card guess">
      <h2>
        <MessageCircleQuestion />
        Nerede takıldın?
        <span className="detective">
          <Search /> Hata dedektifi
        </span>
        <Listen
          id="guess"
          text={[data.error_guess.description, reply].filter(Boolean).join(" ")}
        />
      </h2>
      {data.error_guess.title && (
        <span className="guess-title">{data.error_guess.title}</span>
      )}
      <p className="guess-text">{data.error_guess.description}</p>
      {reply ? (
        <p role="status" className="success">
          {reply}
        </p>
      ) : (
        <>
          <p className="text-sm mt-3">Bu tahmin doğru mu?</p>
          <div className="flex gap-3 mt-2">
            {["Evet", "Hayır"].map((s) => (
              <button
                key={s}
                disabled={busy}
                aria-pressed={choice === s}
                onClick={() => {
                  set(s);
                  if (s === "Evet") send(true);
                }}
                className={"secondary yesno flex-1 " + (s === "Evet" ? "yes" : "no")}
              >
                {s === "Evet" ? <Check /> : <X />}
                {s === "Evet" ? (busy && choice === "Evet" ? "Gönderiliyor…" : "Evet, buydu") : "Hayır"}
              </button>
            ))}
          </div>
          {choice === "Hayır" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(false, message.trim());
              }}
            >
              <textarea
                className="w-full my-3 p-3"
                aria-label="Nerede takıldın?"
                placeholder="Nerede takıldığını kısaca anlat…"
                rows={3}
                maxLength={600}
                value={message}
                onChange={(e) => write(e.target.value)}
                disabled={busy}
              />
              {failed && (
                <p role="alert" className="error">
                  Gönderilemedi. Tekrar dene.
                </p>
              )}
              <button
                className="primary w-full"
                disabled={busy || !message.trim()}
              >
                {busy ? "Gönderiliyor…" : "Gönder"}
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
function Confetti() {
  const colors = ["#3d5cff", "#8b5cf6", "#19c39a", "#ff6b6b", "#ffc93c", "#3bb7ff"];
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <i
          key={i}
          style={{
            left: (i * 37) % 100 + "%",
            background: colors[i % colors.length],
            animationDelay: (i % 7) * 0.08 + "s",
            animationDuration: 1.4 + (i % 5) * 0.2 + "s",
            transform: "rotate(" + i * 47 + "deg)",
          }}
        />
      ))}
    </div>
  );
}
function Letter({ value, wrong }) {
  return (
    <span className={"letter L-" + value + (wrong ? " wrong" : "")}>
      {value}
      <em>{wrong ? <X /> : <Check />}</em>
    </span>
  );
}
function Outcome({ topic: t, video: v, query }) {
  const fen = /fen/i.test(t.subject || ""),
    valid = typeof v === "string" && /^[\w-]{11}$/.test(v),
    search =
      "https://www.youtube.com/results?search_query=" +
      encodeURIComponent(query || t.name + " 8. sınıf " + (t.subject || ""));
  return (
    <section className={"card outcome " + (fen ? "fen" : "mat")}>
      <h2>
        <GraduationCap />
        Kazanım ve video
      </h2>
      <div className="kazanim">
        <span className="kazanim-icon">{fen ? <FlaskConical /> : <Calculator />}</span>
        <div>
          <small>
            {t.grade}. Sınıf · {t.subject}
          </small>
          <strong>{t.name}</strong>
        </div>
      </div>
      {valid ? (
        <div className="video">
          <div className="video-bar">
            <PlayCircle />
            Konu anlatımı videosu
          </div>
          <iframe
            className="aspect-video w-full"
            title={t.name + " konu anlatımı"}
            src={"https://www.youtube-nocookie.com/embed/" + v}
            loading="lazy"
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="no-video">
          <img src="/guide.svg" alt="" />
          <div>
            <strong>Bu kazanım için video henüz hazır değil.</strong>
            <a href={search} target="_blank" rel="noopener noreferrer">
              <Search /> YouTube'da ara
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
function Result({ data: d, reset }) {
  const t = d.subtopic,
    v = d.youtube_video?.video_id,
    correct = d.selected_option === d.correct_option;
  useEffect(() => () => stop(), []);
  return (
    <div className="result">
      <div className="result-head">
        <h1>Analiz sonucu</h1>
        <strong className="tag">{t.subject}</strong>
      </div>
      {mock && (
        <p className="text-sm">Örnek çözüm · Yüklenen fotoğraf analiz edilmedi.</p>
      )}
      <section className={"card verdict " + (correct ? "is-good" : "is-bad")}>
        {correct && <Confetti />}
        <div className="verdict-msg">
          <span className="verdict-icon">
            {correct ? <PartyPopper /> : <HeartHandshake />}
          </span>
          <div>
            <h2>{correct ? "Tebrikler, doğru cevap!" : "Az kaldı, birlikte bakalım!"}</h2>
            <p>
              {correct
                ? "Harika iş çıkardın. Aşağıda neden doğru olduğunu görebilirsin."
                : "Yanlış yapmak öğrenmenin parçası. Çözümü adım adım inceleyelim."}
            </p>
          </div>
        </div>
        <div className="answers">
          <div>
            <small>Senin cevabın</small>
            <Letter value={d.selected_option} wrong={!correct} />
          </div>
          {!correct && (
            <div>
              <small>Doğru cevap</small>
              <Letter value={d.correct_option} />
            </div>
          )}
        </div>
      </section>
      {!correct && d.error_guess?.description && <Guess data={d} />}
      <div className="result-grid">
        <div className="col">
          <section className="card">
            <h2>
              <BookOpen />
              Soru
              <Listen id="question" text={d.question_text} />
            </h2>
            <p className="question">
              {d.question_text.replace(/\s+(?=[A-D]\))/g, "\n")}
            </p>
          </section>
          <section className="card">
            <h2>
              <ListChecks />
              Adım adım çözüm
              <Listen
                id="steps"
                text={[
                  ...d.steps.map((s, i) => `${i + 1}. adım. ${s}`),
                  d.solution_summary,
                ].join(" ")}
              />
            </h2>
            <ol className="steps">
              {d.steps.map((s, i) => (
                <li key={i} style={{ animationDelay: 0.15 + i * 0.18 + "s" }}>
                  <b>{i + 1}</b>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <p className="success summary">
              <Check />
              <span>{d.solution_summary}</span>
            </p>
          </section>
        </div>
        <div className="col">
          <section className="card why">
            <h2>
              <Lightbulb />
              {correct ? "Neden doğru?" : "Neden böyle oldu?"}
              <Listen
                id="why"
                text={[d.why_it_happened, d.tip && "İpucu. " + d.tip]
                  .filter(Boolean)
                  .join(" ")}
              />
            </h2>
            <p>{d.why_it_happened}</p>
            <div className="info mt-4">
              <strong className="block">💡 İpucu</strong>
              {d.tip}
            </div>
          </section>
          <Outcome topic={t} video={v} query={d.youtube_search_query} />
        </div>
      </div>
      <button className="primary action" onClick={reset}>
        <RefreshCw />
        Yeni soru yükle
      </button>
    </div>
  );
}
function App() {
  const [screen, set] = useState("upload"),
    [result, save] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    if (screen !== "upload") window.scrollTo(0, 0);
  }, [screen]);
  useEffect(() => warmUp(), []);
  async function start(file, option) {
    set("loading");
    setError("");
    try {
      save(await analyze(file, option));
      set("result");
    } catch (e) {
      setError(errorMessage(e));
      set("upload");
    }
  }
  return (
    <>
      <header>
        <div className="header-inner">
          <div className="brand">
            <img src="/icon.svg" alt="" />
            YAPAY<span>REHBERİM</span>
            <small>8. Sınıf</small>
          </div>
          <Help />
        </div>
      </header>
      <main className="max-w-[1080px] mx-auto px-4 sm:px-6 pb-14">
        {!result && (
          <div className="upload" hidden={screen !== "upload"}>
            <Upload {...{ start, error, setError }} />
          </div>
        )}
        {screen === "loading" && <Loading />}
        {screen === "result" && (
          <Result
            data={result}
            reset={() => {
              const go = () => {
                save(null);
                set("upload");
              };
              if (window.scrollY > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
                window.scrollTo({ top: 0, behavior: "smooth" });
                setTimeout(go, 380);
              } else go();
            }}
          />
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
