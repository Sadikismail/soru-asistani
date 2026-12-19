"""Kazanıma uygun YouTube konu anlatım videosu bulur.
YOUTUBE_API_KEY yoksa veya arama başarısız olursa kazanımdaki yedek_video kullanılır.
O da yoksa None döner; arayüz bu durumda 'YouTube'da ara' butonu gösterir."""
import json
import os
import re
import urllib.parse
import urllib.request

_cache: dict[str, dict | None] = {}


def _video_id(url: str) -> str | None:
    m = re.search(r"(?:v=|youtu\.be/|embed/|shorts/)([\w-]{11})", url or "")
    return m.group(1) if m else None


def find_video(kazanim: dict | None, fallback_query: str = "") -> dict | None:
    key = (kazanim or {}).get("id") or fallback_query
    if not key:
        return None
    if key in _cache:
        return _cache[key]

    video = None
    api_key = os.getenv("YOUTUBE_API_KEY", "")
    if api_key and api_key != "buraya_anahtar":
        if kazanim:
            q = f"8. sınıf {kazanim['ders']} {kazanim['unite']} {kazanim['ad']} konu anlatımı LGS"
        else:
            q = fallback_query
        params = urllib.parse.urlencode({
            "part": "snippet", "q": q, "type": "video", "maxResults": 1,
            "relevanceLanguage": "tr", "regionCode": "TR", "videoEmbeddable": "true",
            "safeSearch": "strict", "key": api_key,
        })
        try:
            with urllib.request.urlopen(f"https://www.googleapis.com/youtube/v3/search?{params}", timeout=8) as r:
                items = json.load(r).get("items", [])
            if items:
                video = {"video_id": items[0]["id"]["videoId"], "title": items[0]["snippet"]["title"]}
        except Exception as e:  # ağ/kota hatası: yedeğe düş
            print(f"[youtube] arama başarısız: {e}")

    if not video and kazanim:
        vid = _video_id(kazanim.get("yedek_video", ""))
        if vid:
            video = {"video_id": vid, "title": kazanim["ad"]}

    _cache[key] = video
    return video
