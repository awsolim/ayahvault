"""Import the four existing Mutqin datasets as explicit, deduplicated passages.

Usage: python scripts/import-tafsir.py ../mutqin/lib/study/generated/tafsirs
Original commentary is retained verbatim. Only consecutive identical entries are
grouped: references quoted inside commentary never determine its coverage.
"""
import json
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
origin = Path(sys.argv[1])
configs = [
    ('qf-tafsir-169-ibn-kathir-abridged', 'ibn-kathir', 'Ibn Kathir (abridged)', 'en', 'https://quran.com', 'Quran Foundation'),
    ('quran-database-saadi', 'saadi', 'As-Sa‘di', 'ar', 'https://github.com/Abdallah-Mekky/Quran-Database', 'Quran-Database'),
    ('quran-database-muyassar', 'muyassar', 'Al-Muyassar', 'ar', 'https://github.com/Abdallah-Mekky/Quran-Database', 'Quran-Database'),
    ('quran-database-baghawi', 'baghawi', 'Al-Baghawi', 'ar', 'https://github.com/Abdallah-Mekky/Quran-Database', 'Quran-Database'),
]
chapters = json.loads((root/'src/assets/chapters.json').read_text(encoding='utf-8'))
catalog_path = root/'public/study/catalog.json'
additional_sources = [s for s in json.loads(catalog_path.read_text(encoding='utf-8')) if s['id'] not in {c[1] for c in configs}] if catalog_path.exists() else []
catalog = []
for directory, source, name, language, url, provider in configs:
    available = []
    for chapter in chapters:
        number = chapter['id']
        payload = json.loads((origin/directory/'by-surah'/f'{number:03}.json').read_text(encoding='utf-8'))
        entries = sorted(payload['entries'], key=lambda e: e['ayahNumber'])
        assert len({e['ayahNumber'] for e in entries}) == len(entries), (source, number)
        assert all(1 <= e['ayahNumber'] <= chapter['verses'] for e in entries), (source, number)
        sections = []
        for entry in entries:
            text = entry['text'].strip()
            assert text, (source, number, entry['ayahNumber'])
            if sections and sections[-1]['text'] == text and sections[-1]['end']+1 == entry['ayahNumber']:
                sections[-1]['end'] = entry['ayahNumber']
            else:
                sections.append(dict(id=f'ayah-{entry["ayahNumber"]}', kind='passage', title='', start=entry['ayahNumber'], end=entry['ayahNumber'], text=text))
        output = root/'public/study'/source
        output.mkdir(parents=True, exist_ok=True)
        (output/f'{number}.json').write_text(json.dumps(dict(source=source, surah=number, sections=sections), ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
        available.append(number)
    catalog.append(dict(id=source, name=name, language=language, provider=provider, url=url, passages=available, overviews=[]))
(root/'public/study/catalog.json').write_text(json.dumps(catalog+additional_sources, ensure_ascii=False, indent=2), encoding='utf-8')
print('Imported four sources, 456 surah files; validated references without inventing coverage for missing entries.')
