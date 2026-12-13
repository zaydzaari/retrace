"""Search Openverse for openly licensed old family snapshots, download them, record licenses.

Output: data/raw/<id>.jpg, data/candidates.csv
"""
import csv
import time
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path

import requests
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "candidates.csv"
API = "https://api.openverse.org/v1/images/"
UA = {"User-Agent": "retrace-hackathon/0.1"}
LICENSES = "cc0,pdm,by,by-sa"
MAX_CANDIDATES = int(__import__("os").environ.get("MAX", 2600))  # ~1 in 4 pass 02_filter.py

DECADES = ["1960s", "1970s", "1980s", "1990s"]
SCENES = [
    "family photo", "family snapshot", "family picnic", "family vacation", "family portrait outdoors",
    "children playing", "birthday party", "wedding photo", "grandmother and child", "mother and daughter",
    "father and son", "kids at the beach", "family in the garden", "school children", "family trip mountains",
    "friends snapshot", "family at the lake", "family by the car", "children in front of house", "christmas family",
]
ROUND2 = [
    "snapshot family garden", "family beach holiday", "picnic family snapshot", "kids birthday party snapshot",
    "family camping trip", "grandparents grandchildren garden", "family in front of house", "kids playing in yard",
    "family holiday mountains", "family boat trip lake", "family photo park", "children playing beach",
    "mother and baby garden", "father and kids park", "family at the seaside", "family reunion photo",
    "summer vacation snapshot", "kids on bicycles street", "school trip children", "family walk countryside",
    "japanese family snapshot", "japan children playing", "japan family picnic", "family in snow",
    "friends picnic snapshot", "kodak family snapshot", "found slide family", "vintage kodachrome slide people",
    "old slide people beach", "kodachrome children", "family vacation 1980s snapshot", "family garden 1990s",
]
ROUND3 = [f"{s} {w}" for s in [
    "family snapshot", "family photo", "kids playing", "family holiday", "children outdoors"] for w in [
    "1950s", "2000s", "summer", "countryside", "village", "garden party", "backyard", "farm", "harbor", "river"]] + [
    "japan family photo", "japanese children playing", "japanese family garden", "japan countryside children",
    "japanese festival children", "japanese school children photo", "kimono family photo", "japanese grandmother",
    "japan beach family", "japan village people", "japan fishing village", "japanese family 1970s", "showa era photo",
    "japanese wedding photo", "japanese family snow", "japan family picnic cherry blossom", "japan harbor people",
    "wedding party outdoors", "graduation family photo", "school sports day", "family barbecue", "family hiking",
    "family on the porch", "kids on the swing", "children with dog garden", "mother and children beach",
    "family road trip", "family at the zoo", "family at the park bench", "children in the snow", "family boat",
    "grandfather and grandchild", "siblings photo", "cousins playing", "family by the lake", "kids in the pool",
    "family christmas morning", "family dinner table", "birthday cake kids", "first day of school photo",
    "family photo in front of car", "family in front of church", "fishermen village people", "farmers family field",
    "kids on bicycles", "friends at the beach", "couple on the beach", "couple in the park", "teenagers 1980s",
    "family portrait garden", "picnic in the park", "holiday snapshot beach", "slide film snapshot", "35mm film family",
]
ROUND4 = [  # Japan only: Japanese-language terms, Japanese life events, Tohoku towns with people
    "家族写真", "家族", "子供", "子ども", "親子", "母と子", "父と子", "おばあちゃん", "おじいちゃん", "孫", "兄弟", "姉妹", "友達",
    "昭和", "昭和の写真", "昭和の子供", "昭和レトロ", "平成", "思い出", "アルバム", "記念写真", "集合写真",
    "運動会", "七五三", "お祭り", "夏祭り", "盆踊り", "花見", "お花見", "入学式", "卒業式", "成人式", "結婚式", "神前式",
    "海水浴", "海", "浜辺", "川遊び", "ピクニック", "遠足", "公園", "キャンプ", "雪遊び", "旅行", "家族旅行", "誕生日", "お正月",
    "浴衣", "着物", "漁師", "港", "田舎", "田んぼ", "農家", "商店街", "保育園", "小学校", "中学校", "部活", "修学旅行",
    "japanese family", "japan family", "japanese family photo", "japanese mother and child", "japanese father and son",
    "japanese grandmother", "japanese grandfather", "japanese grandparents", "japanese kids", "japanese children",
    "japanese baby", "japanese boy", "japanese girl", "japanese couple", "japanese friends", "japanese students",
    "japanese teenagers", "japanese school kids", "japanese schoolgirls", "japanese wedding", "japanese bride",
    "shichi-go-san", "japanese festival", "matsuri", "bon odori", "hanami", "hanami picnic", "cherry blossom family",
    "japanese sports day", "undokai", "japan beach people", "japan summer kids", "japanese kids playing",
    "yukata", "yukata girls", "kimono family", "japanese new year family", "japan snow kids", "japan park family",
    "japan family trip", "japan camping family", "japanese fishermen", "japanese fishing village", "japanese farmer",
    "japanese village people", "japan countryside people", "japanese rice field people", "japan harbor people",
    "japanese elderly", "japanese old man", "japanese old woman", "japanese street portrait", "japanese people portrait",
    "showa era", "showa era photo", "showa family", "1970s japan", "1980s japan", "1990s japan", "japan 1960s",
    "rikuzentakata", "rikuzentakata people", "kesennuma", "kesennuma people", "ishinomaki", "ishinomaki people",
    "ofunato", "kamaishi", "miyako iwate", "minamisanriku", "onagawa", "soma fukushima", "iwaki", "natori",
    "iwate", "iwate people", "miyagi", "miyagi people", "tohoku", "tohoku people", "tohoku festival", "sendai people",
    "sendai tanabata", "fukushima people", "aomori nebuta", "akita kanto festival", "yamagata people", "morioka",
    "tokyo family", "tokyo kids", "tokyo park people", "kyoto people", "kyoto kimono", "osaka people", "nara people",
    "hokkaido family", "okinawa family", "okinawa beach people", "kamakura beach", "enoshima people", "nagoya people",
    "hiroshima people", "fukuoka people", "kobe people", "yokohama people", "japan wedding couple", "japanese mom",
]
QUERIES = ROUND4 if __import__("os").environ.get("ROUND") == "4" else ROUND3 if __import__("os").environ.get("ROUND") == "3" else ROUND2 if __import__("os").environ.get("ROUND") == "2" else [f"{s} {d}" for d in DECADES for s in SCENES] + [
    "vintage snapshot", "old family photograph", "found photo family", "kodachrome family", "vintage polaroid people",
    "old photo album", "slide film family", "1980s snapshot", "1970s snapshot", "japan family 1980s",
]


def search(q: str) -> list[dict]:
    out = []
    for page in range(1, 13):  # anonymous API stops at 240 results
        try:
            r = requests.get(API, params={"q": q, "license": LICENSES, "page_size": 20, "page": page},
                             headers=UA, timeout=30)
        except requests.RequestException:
            break
        if r.status_code == 429:
            time.sleep(30)
            continue
        if r.status_code != 200:
            break
        res = r.json().get("results", [])
        out += res
        if len(res) < 20:
            break
        time.sleep(0.7)
    return out


def fetch(rec: dict) -> dict | None:
    path = RAW / f"{rec['id']}.jpg"
    if path.exists():
        return rec
    try:
        r = requests.get(rec["url"], headers=UA, timeout=30)
        r.raise_for_status()
        im = Image.open(BytesIO(r.content)).convert("RGB")
    except Exception:
        return None
    if max(im.size) < 500 or min(im.size) < 300:
        return None
    im.thumbnail((1024, 1024))
    im.save(path, quality=90)
    return rec


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    old = list(csv.DictReader(OUT.open(encoding="utf-8"))) if OUT.exists() else []
    seen, recs = {r["id"] for r in old}, []
    for i, q in enumerate(QUERIES):
        for x in search(q):
            if x["id"][:12] in seen or (x.get("width") or 1000) < 500:
                continue
            seen.add(x["id"][:12])
            recs.append({
                "id": x["id"][:12], "url": x["url"], "title": (x.get("title") or "")[:120],
                "author": x.get("creator") or "Unknown", "license": f"CC {x['license'].upper()} {x.get('license_version') or ''}".strip(),
                "source_url": x.get("foreign_landing_url") or "", "source": x.get("source") or "", "query": q,
            })
        print(f"[{i + 1}/{len(QUERIES)}] {q!r}: {len(recs)} unique", flush=True)
        if len(recs) >= MAX_CANDIDATES:
            break
    recs = recs[:MAX_CANDIDATES]
    with ThreadPoolExecutor(8) as ex:
        ok = [r for r in ex.map(fetch, recs) if r]
    with OUT.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list((old + ok)[0]))
        w.writeheader()
        w.writerows(old + ok)
    print(f"downloaded {len(ok)} / {len(recs)}")


if __name__ == "__main__":
    main()
