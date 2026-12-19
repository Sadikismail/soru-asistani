"""8. sınıf Matematik ve Fen alt kazanım listesi (kapalı liste: model sadece buradan seçer)."""
import json
from pathlib import Path

_PATH = Path(__file__).resolve().parent.parent / "data" / "kazanimlar.json"

KAZANIMLAR: list[dict] = json.loads(_PATH.read_text("utf-8"))
KAZANIM_BY_ID = {k["id"]: k for k in KAZANIMLAR}
KAZANIM_METNI = "\n".join(f"{k['id']} | {k['ders']} | {k['unite']} | {k['ad']}" for k in KAZANIMLAR)


def subtopic_for(kazanim_id: str | None) -> dict | None:
    """Arayüzün beklediği subtopic biçimine çevirir."""
    k = KAZANIM_BY_ID.get((kazanim_id or "").strip())
    if not k:
        return None
    return {
        "subject": "Fen Bilimleri" if k["ders"] == "Fen" else k["ders"],
        "grade": 8,
        "code": k.get("meb_kodu") or k["id"],
        "name": f"{k['unite']}: {k['ad']}",
        "_kazanim": k,
    }
