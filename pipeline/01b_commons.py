"""Collect openly licensed Japanese people/family photos straight from Wikimedia Commons.

Openverse's anonymous limit (1,000 requests/day) ran out, so this asks Commons directly.
Appends to data/candidates.csv in the same format as 01_collect.py (query starts with "commons japan:").
Self-check: python 01b_commons.py --test
"""
import csv
import html
import os
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

import requests

_sp = spec_from_file_location("collect", Path(__file__).parent / "01_collect.py")
collect = module_from_spec(_sp)
_sp.loader.exec_module(collect)
UA = {"User-Agent": "retrace-hackathon/0.2 (educational, non-commercial; photo-search research demo)"}
collect.UA = UA  # fetch() reads this
API = "https://commons.wikimedia.org/w/api.php"
MAX = int(os.environ.get("MAX", 6000))
PER_QUERY = int(os.environ.get("PER_QUERY", 400))

QUERIES = [
    "Japanese family", "Japanese family photo", "family in Japan", "Japanese children playing", "Japanese kids",
    "Japanese mother and child", "Japanese mother and daughter", "Japanese father and son", "Japanese grandmother",
    "Japanese grandfather", "Japanese elderly people", "Japanese couple", "Japanese wedding", "Japanese baby",
    "Japanese toddler", "Japanese girl smiling", "Japanese boy", "Japanese friends", "Japanese students",
    "Japanese school children", "Japanese high school students", "Japanese family trip", "Japanese family dinner",
    "Japanese family picnic", "Japanese people park", "Japanese people beach", "Japanese festival people",
    "matsuri children", "matsuri yukata", "yukata girls", "kimono women", "kimono family", "shichi-go-san",
    "hanami people", "hanami picnic", "undokai sports day", "Japanese graduation ceremony", "coming of age day Japan",
    "Japanese fishing village people", "Japanese farmers", "rice planting Japan people", "Tohoku people",
    "Iwate people", "Miyagi people", "Sendai people", "Fukushima people", "Rikuzentakata", "Ofunato", "Kesennuma",
    "Ishinomaki", "Kamaishi", "Miyako Iwate", "Japan 1960s people", "Japan 1970s people", "Japan 1980s people",
    "Showa era people", "Showa family", "Tokyo family", "Kyoto people kimono", "Osaka people", "Okinawa family",
    "Hokkaido family", "Japanese summer festival", "Japanese New Year family", "Japanese temple visit family",
    "家族", "家族写真", "子供", "子ども", "親子", "祖母", "祖父", "七五三", "花見", "運動会", "卒業式", "入学式",
    "成人式", "浴衣", "着物 女性", "夏祭り", "海水浴", "結婚式", "昭和 家族", "昭和 子供", "孫", "兄弟", "友達",
]
OK_LICENSE = re.compile(r"^(cc0|public domain|pd|cc by(-sa)? [0-9.]+)", re.I)


def license_ok(name: str) -> bool:
    return bool(OK_LICENSE.match(name.strip())) and "nc" not in name.lower() and "nd" not in name.lower()


def strip_html(s: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


def dedupe(s: str) -> str:
    h = len(s) // 2  # Commons sometimes repeats the author text twice
    return s[:h] if len(s) % 2 == 0 and s[:h] == s[h:] else s


def search(q: str) -> list[dict]:
    out, cont = [], {}
    while len(out) < PER_QUERY:
        params = {"action": "query", "format": "json", "generator": "search", "gsrnamespace": 6,
                  "gsrsearch": f"{q} filetype:bitmap", "gsrlimit": 50, "prop": "imageinfo",
                  "iiprop": "url|extmetadata|size|mime", "iiurlwidth": 1024, "maxlag": 5, **cont}
        try:
            r = requests.get(API, params=params, headers=UA, timeout=30)
        except requests.RequestException:
            break
        if r.status_code == 429 or "maxlag" in r.text[:200]:
            time.sleep(10)
            continue
        if r.status_code != 200:
            break
        d = r.json()
        out += list(d.get("query", {}).get("pages", {}).values())
        if "continue" not in d:
            break
        cont = d["continue"]
        time.sleep(0.5)
    return out


def to_rec(page: dict, q: str) -> dict | None:
    ii = (page.get("imageinfo") or [{}])[0]
    meta = ii.get("extmetadata", {})
    lic = strip_html(meta.get("LicenseShortName", {}).get("value", ""))
    if ii.get("mime") not in ("image/jpeg", "image/png") or not license_ok(lic):
        return None
    if min(ii.get("width", 0), ii.get("height", 0)) < 300 or not ii.get("thumburl"):
        return None
    title = strip_html(meta.get("ObjectName", {}).get("value", "")) or page.get("title", "")[5:]
    return {"id": f"wc{page['pageid']:010d}", "url": ii["thumburl"], "title": title[:120],
            "author": dedupe(strip_html(meta.get("Artist", {}).get("value", "")))[:80] or "Unknown",
            "license": lic, "source_url": ii.get("descriptionurl", ""), "source": "wikimedia_commons",
            "query": f"commons japan: {q}"}


RECS = collect.ROOT / "data" / "commons_recs.json"


def fetch_slow(rec: dict) -> dict | None:
    """One at a time, waiting when upload.wikimedia.org says 429 (4 parallel downloads got rate-limited)."""
    from io import BytesIO
    from PIL import Image
    path = collect.RAW / f"{rec['id']}.jpg"
    if path.exists():
        return rec
    for attempt in range(4):
        try:
            r = requests.get(rec["url"], headers=UA, timeout=30)
        except requests.RequestException:
            return None
        if r.status_code == 429:
            time.sleep(min(int(r.headers.get("retry-after") or 60), 90) * (attempt + 1))
            continue
        if r.status_code != 200:
            return None
        try:
            im = Image.open(BytesIO(r.content)).convert("RGB")
        except Exception:
            return None
        if max(im.size) < 500 or min(im.size) < 300:
            return None
        im.thumbnail((1024, 1024))
        im.save(path, quality=90)
        time.sleep(float(os.environ.get("DELAY", 1.0)))
        return rec
    return None


def main():
    import json
    out = collect.OUT
    old = list(csv.DictReader(out.open(encoding="utf-8")))
    seen, recs = {r["id"] for r in old}, []
    if RECS.exists():  # reuse the earlier search results; only download what is missing
        recs = [r for r in json.loads(RECS.read_text(encoding="utf-8")) if r["id"] not in seen][: int(os.environ.get("RETRY_MAX", 99999))]
        print(f"retrying {len(recs)} saved records", flush=True)
        ok = []
        for i, r in enumerate(recs):
            if fetch_slow(r):
                ok.append(r)
            if i % 100 == 0:
                print(f"{i}/{len(recs)} ok {len(ok)}", flush=True)
        with out.open("w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=list(old[0]))
            w.writeheader()
            w.writerows(old + ok)
        print(f"downloaded {len(ok)} / {len(recs)}")
        return
    for i, q in enumerate(QUERIES):
        for p in search(q):
            rec = to_rec(p, q)
            if rec and rec["id"] not in seen:
                seen.add(rec["id"])
                recs.append(rec)
        print(f"[{i + 1}/{len(QUERIES)}] {q!r}: {len(recs)} unique", flush=True)
        if len(recs) >= MAX:
            break
    recs = recs[:MAX]
    RECS.write_text(json.dumps(recs, ensure_ascii=False), encoding="utf-8")
    return main()  # download one at a time from the saved list
    with ThreadPoolExecutor(4) as ex:  # gentle on upload.wikimedia.org
        ok = [r for r in ex.map(collect.fetch, recs) if r]
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(old[0]))
        w.writeheader()
        w.writerows(old + ok)
    print(f"downloaded {len(ok)} / {len(recs)}")


if __name__ == "__main__":
    if "--test" in sys.argv:
        assert license_ok("CC BY-SA 4.0") and license_ok("CC BY 2.0") and license_ok("Public domain") and license_ok("CC0")
        assert not license_ok("CC BY-NC 2.0") and not license_ok("CC BY-ND 2.0") and not license_ok("Fair use")
        rs = search("Japanese family")
        recs = [r for r in (to_rec(p, "Japanese family") for p in rs) if r]
        print("self-check ok;", len(rs), "results,", len(recs), "usable; e.g.", recs[0] if recs else None)
    else:
        main()
