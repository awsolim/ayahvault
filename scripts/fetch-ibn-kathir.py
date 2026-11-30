"""Cache resource 169 with its original headings and passage metadata.

Usage: python scripts/fetch-ibn-kathir.py
Uses Quran.com's public content endpoint; no credentials are bundled in the app.
"""
import concurrent.futures
import json
from pathlib import Path
import time
import urllib.request

root=Path(__file__).resolve().parents[1]
cache=root/'.cache/study/ibn-kathir/chapters'
cache.mkdir(parents=True,exist_ok=True)
chapters=json.loads((root/'src/assets/chapters.json').read_text(encoding='utf-8'))

def fetch(chapter):
    target=cache/f'{chapter["id"]}.json'
    if target.exists(): return
    records=[]
    page=1
    while page:
        url=f'https://api.qurancdn.com/api/v4/tafsirs/169/by_chapter/{chapter["id"]}?per_page=300&page={page}'
        for attempt in range(4):
            try:
                request=urllib.request.Request(url,headers={'User-Agent':'AyahVault source importer','Accept':'application/json'})
                payload=json.load(urllib.request.urlopen(request,timeout=45))
                break
            except Exception:
                if attempt==3: raise
                time.sleep(2**attempt)
        records.extend(payload['tafsirs'])
        page=payload['pagination']['next_page']
    assert len(records)==chapter['verses'],chapter['id']
    assert {r['verse_key'] for r in records}=={f'{chapter["id"]}:{a}' for a in range(1,chapter['verses']+1)}
    assert all(r['resource_id']==169 for r in records)
    target.write_text(json.dumps({'tafsirs':records},ensure_ascii=False),encoding='utf-8')

with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    for count,_ in enumerate(pool.map(fetch,chapters),1):
        if count%10==0:print('Cached',count,'surahs with original HTML',flush=True)
