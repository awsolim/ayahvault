"""Cache the supplied surah edition for import; raw books are never committed.

Usage: python scripts/fetch-shade.py
Uses native PDFs where text is available, OCR sidecars for scanned chapters.
Every download is checked against Archive.org's metadata MD5 before import.
"""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import time
import urllib.parse
import urllib.request

cache = Path(__file__).resolve().parents[1]/'.cache/study/shade'
cache.mkdir(parents=True,exist_ok=True)
item='tafsir-fi-zilal-al-quran'
metadata=json.load(urllib.request.urlopen('https://archive.org/metadata/'+item,timeout=30))
(cache/'metadata.json').write_text(json.dumps(metadata),encoding='utf-8')

def fetch(surah):
    suffix='_djvu.txt' if 40<=surah<=77 else '.pdf'
    candidates=[f for f in metadata['files'] if f['name'].startswith(f'surah-{surah:03}_') and f['name'].endswith(suffix) and not f['name'].endswith('_text.pdf')]
    assert len(candidates)==1, (surah,candidates)
    entry=candidates[0]
    target=cache/entry['name']
    for attempt in range(3):
        try:
            data=target.read_bytes() if target.exists() else urllib.request.urlopen('https://archive.org/download/'+item+'/'+urllib.parse.quote(entry['name']),timeout=60).read()
            assert hashlib.md5(data).hexdigest()==entry['md5'],entry['name']
            target.write_bytes(data)
            return
        except Exception:
            if attempt==2:raise
            time.sleep(1)

with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    for count,_ in enumerate(pool.map(fetch,range(1,115)),1):
        if count%10==0: print('Verified',count,'surah source files',flush=True)
print('Source cache:',cache)
