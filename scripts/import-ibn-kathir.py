"""Restore resource 169's original headings and conservative verse emphasis.

Run fetch-ibn-kathir.py first. Optional argument: legacy Mutqin by-surah folder.
Existing per-ayah assignments are reused only when the complete flattened text
matches the publisher HTML. Otherwise the specific-ayah API's explicit verse
membership is fetched and cached. No capital-letter or punctuation split guesses.
"""
import concurrent.futures
import json
import re
from pathlib import Path
import sys
import time
import urllib.request
from ibn_kathir_markup import legacy_plain,normalized_arabic,reading_blocks

root=Path(__file__).resolve().parents[1]
cache=root/'.cache/study/ibn-kathir'
legacy=Path(sys.argv[1]) if len(sys.argv)>1 else root.parent/'mutqin/lib/study/generated/tafsirs/qf-tafsir-169-ibn-kathir-abridged/by-surah'
(cache/'ayahs').mkdir(parents=True,exist_ok=True)
chapters=json.loads((root/'src/assets/chapters.json').read_text(encoding='utf-8'))
verses=json.loads((root/'src/assets/quran.json').read_text(encoding='utf-8'))
complete={normalized_arabic(v['text']) for v in verses}
quran=(' '+' '.join(normalized_arabic(v['text']) for v in verses)+' ',complete)

def specific(surah,ayah):
    path=cache/'ayahs'/f'{surah}-{ayah}.json'
    if path.exists():
        existing=json.loads(path.read_text(encoding='utf-8'))['tafsir']
        if f'{surah}:{ayah}' in existing['verses']:return existing
    for attempt in range(4):
        try:
            url=f'https://api.qurancdn.com/api/v4/tafsirs/169/by_ayah/{surah}:{ayah}'
            request=urllib.request.Request(url,headers={'User-Agent':'AyahVault source importer','Accept':'application/json'})
            payload=json.load(urllib.request.urlopen(request,timeout=45))
            if f'{surah}:{ayah}' not in payload['tafsir']['verses']:
                # Some older CDN responses truncate or misassign group metadata.
                # Quran.com's server-rendered page embeds the current structured
                # payload. Accept it only when it explicitly includes this ayah.
                url=f'https://quran.com/{surah}:{ayah}/tafsirs/en-tafisr-ibn-kathir'
                request=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'})
                page=urllib.request.urlopen(request,timeout=45).read().decode('utf-8')
                match=re.search(r'<script[^>]*id="__NEXT_DATA__"[^>]*>(.*?)</script>',page,re.S)
                payload=json.loads(match.group(1))['props']['pageProps']['tafsirData']
                assert f'{surah}:{ayah}' in payload['tafsir']['verses']
            assert payload['tafsir'].get('resource_id',payload['tafsir'].get('resourceId'))==169
            path.write_text(json.dumps(payload,ensure_ascii=False),encoding='utf-8')
            return payload['tafsir']
        except Exception:
            if attempt==3:raise
            time.sleep(2**attempt)

def build(chapter):
    surah=chapter['id']
    records=json.loads((cache/'chapters'/f'{surah}.json').read_text(encoding='utf-8'))['tafsirs']
    mapped={int(r['verse_key'].split(':')[1]):r['text'] for r in records if r['text']}
    by_text={legacy_plain(r['text']):r['text'] for r in records if r['text']}
    original=legacy/f'{surah:03}.json'
    if original.exists():
        for entry in json.loads(original.read_text(encoding='utf-8'))['entries']:
            if entry['text'].strip() in by_text:
                mapped.setdefault(entry['ayahNumber'],by_text[entry['text'].strip()])
    for ayah in range(1,chapter['verses']+1):
        if ayah in mapped:continue
        payload=specific(surah,ayah)
        assert payload['text'].strip(),(surah,ayah)
        for key in payload['verses']:
            s,a=map(int,key.split(':'))
            if s!=surah:continue
            assert 1<=a<=chapter['verses'],key
            mapped[a]=payload['text']
    sections=[]
    previous=None
    for ayah in range(1,chapter['verses']+1):
        if ayah not in mapped:continue
        markup=mapped[ayah]
        if sections and markup==previous and sections[-1]['end']+1==ayah:sections[-1]['end']=ayah
        else:
            blocks=reading_blocks(markup,quran)
            assert blocks,(surah,ayah)
            sections.append(dict(id=f'ayah-{ayah}',kind='passage',title='',start=ayah,end=ayah,blocks=blocks))
        previous=markup
    return surah,sections

documents=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    for count,document in enumerate(pool.map(build,chapters),1):
        documents.append(document)
        if count%10==0:print('Prepared structured commentary for',count,'surahs',flush=True)
# Finish validation before replacing any published reading file.
output=root/'public/study/ibn-kathir'
for surah,sections in documents:
    (output/f'{surah}.json').write_text(json.dumps(dict(source='ibn-kathir',surah=surah,format=2,sections=sections),ensure_ascii=False,separators=(',',':')),encoding='utf-8')
missing=[f'{surah}:{ayah}' for surah,sections in documents for ayah in range(1,chapters[surah-1]['verses']+1) if not any(s['start']<=ayah<=s['end'] for s in sections)]
(output/'audit.json').write_text(json.dumps(dict(resource=169,format=2,missing=missing,headings=sum(b['type']=='heading' for _,sections in documents for s in sections for b in s['blocks']),translations=sum(bool(b.get('parts')) for _,sections in documents for s in sections for b in s['blocks'])),indent=2),encoding='utf-8')
print('Restored original headings; uncovered source references remain explicit:',len(missing))
