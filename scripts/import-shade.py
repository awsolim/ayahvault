"""Import supplied Archive.org surah files without generating commentary.

Usage: python scripts/import-shade.py path/to/downloaded/files
Requires PyMuPDF. Keeps original wording and source page references. Native
PDF font runs separate English paragraphs from the non-Unicode Arabic font.
Scanned chapters retain their transcription label and whole-surah scope: no
verse mapping is guessed from quotations within the author's discussion.
"""
import json
import re
from pathlib import Path
import sys
import pymupdf

root = Path(__file__).resolve().parents[1]
cache = Path(sys.argv[1])
chapters = json.loads((root/'src/assets/chapters.json').read_text(encoding='utf-8'))
catalog_path = root/'public/study/catalog.json'
catalog = [s for s in json.loads(catalog_path.read_text(encoding='utf-8')) if s['id'] != 'shade']
source = dict(id='shade', name='In the Shade of the Qur’an', language='en', provider='Sayyid Qutb · translated by Adil Salahi', url='https://archive.org/details/tafsir-fi-zilal-al-quran', passages=[], overviews=[])
output = root/'public/study/shade'
output.mkdir(parents=True, exist_ok=True)
audit = []
for chapter in chapters:
    number = chapter['id']
    original = next(cache.glob(f'surah-{number:03}_*.pdf'), None)
    filename = original.name if original else next(cache.glob(f'surah-{number:03}_*_djvu.txt')).name.replace('_djvu.txt', '.pdf')
    url = 'https://archive.org/download/tafsir-fi-zilal-al-quran/'+filename
    scanned = 40 <= number <= 77
    blocks = []
    if scanned:
        raw = next(cache.glob(f'surah-{number:03}_*_djvu.txt')).read_text(encoding='utf-8')
        raw = raw[raw.find('Prologue'):] if 'Prologue' in raw else raw
        parts = re.split(r'\n\s*\n', raw)
        for part in parts:
            text = ' '.join(part.split())
            if not text or text.isdigit() or text == 'In the Shade of the Qur\'an': continue
            blocks.append(dict(type='paragraph', text=text))
        # Prologues precede the first displayed translation. OCR chapter numbers
        # are unreliable; never use incidental quoted verse numbers as boundaries.
        boundary = re.search(r'In the Name of God', raw, re.I)
        overview_text = raw[:boundary.start()] if boundary and raw.startswith('Prologue') else ''
        overview = [dict(type='paragraph', text=' '.join(p.split())) for p in re.split(r'\n\s*\n', overview_text) if len(p.split()) > 6]
        # Keep the image-only chapters in their original form. Their OCR also
        # misreads Arabic into Latin gibberish, which must not be shown as tafsir.
        blocks = []
    else:
        document = pymupdf.open(original)
        for page_index, page in enumerate(document):
            for block in page.get_text('dict')['blocks']:
                if block['bbox'][1] < 70: continue
                spans = [s for line in block.get('lines', []) for s in line['spans'] if ('BookAntiqua' in s['font'] or 'Garamond' in s['font']) and s['text'].strip()]
                if not spans: continue
                # Some PDFs concatenate font runs without spaces, but lines
                # already contain the publisher's own spaces between words.
                text = ' '.join(''.join(s['text'] for s in line['spans'] if 'BookAntiqua' in s['font'] or 'Garamond' in s['font']).strip() for line in block.get('lines', []))
                text = re.sub(r'\s+', ' ', text).strip()
                if not text or text.isdigit(): continue
                heading = all('Bold' in s['font'] or s['size'] >= 17 for s in spans)
                quote = all('Garamond' in s['font'] for s in spans)
                blocks.append(dict(type='heading' if heading else 'quote' if quote else 'paragraph', text=text, page=page_index+1, major=any(s['size']>=17 for s in spans)))
        merged = []
        for block in blocks:
            if merged and block.get('major') and merged[-1].get('major') and block['page']==merged[-1]['page'] and block['text'].lower()!='prologue' and merged[-1]['text'].lower()!='prologue':
                merged[-1]['text'] += ' '+block['text']
            else: merged.append(block)
        blocks = merged
        # Prefer the full original prologue. For shorter surahs the Overview
        # flows into verse commentary; stop before its first quoted verse.
        prologue = next((i for i,b in enumerate(blocks) if b['text'].lower() == 'prologue'), None)
        if prologue is not None:
            blocks = blocks[prologue:]
            end = next((i for i,b in enumerate(blocks[1:],1) if b['type']=='quote'), len(blocks))
            # A section heading precedes its translated passage.
            if end and blocks[end-1]['type']=='heading': end-=1
            overview = blocks[:end]
        else:
            index = next((i for i,b in enumerate(blocks) if b['text'].lower()=='overview'), None)
            if index is not None:
                blocks = blocks[index:]
                end = next((i for i,b in enumerate(blocks[1:],1) if re.search(r'\(Verses?\s+\d', b['text'], re.I)), len(blocks))
                overview = blocks[:end]
                # A short lead-in belongs with the following verse quotation.
                if overview and len(overview[-1]['text'].split()) < 12: overview=overview[:-1]
            else: overview=[]
    assert scanned or (len(blocks) and sum(len(b['text']) for b in blocks)>200), number
    sections=[]
    if overview and sum(len(b['text']) for b in overview)>150:
        sections.append(dict(id='introduction', kind='overview', title='Surah introduction', blocks=overview))
        source['overviews'].append(number)
    # A full-surah reading is an honest fallback until finer section boundaries
    # have been verified. It preserves all subsections and thematic context.
    sections.append(dict(id='commentary', kind='passage', title='Complete surah commentary', start=1, end=chapter['verses'], blocks=blocks))
    if not scanned:
        # Major publisher headings delimit passages. Infer coverage only from
        # the displayed translation, not references inside commentary prose.
        starts = [i for i,b in enumerate(blocks) if b.get('major') and b['type']=='heading' and b['text'].lower()!='prologue']
        for group_index, start in enumerate(starts):
            end = starts[group_index+1] if group_index+1<len(starts) else len(blocks)
            group = blocks[start:end]
            numbers = [int(a) for b in group if b['type']=='quote' for a in re.findall(r'\((\d{1,3})\)',b['text'])]
            if numbers and min(numbers)>=1 and max(numbers)<=chapter['verses'] and numbers==list(range(min(numbers),max(numbers)+1)):
                sections.append(dict(id=f'passage-{min(numbers)}',kind='passage',title=group[0]['text'],start=min(numbers),end=max(numbers),blocks=group))
    source['passages'].append(number)
    payload=dict(source='shade', surah=number, original=url, originalOnly=scanned, transcription=scanned, sections=sections)
    (output/f'{number}.json').write_text(json.dumps(payload,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    audit.append(dict(surah=number, overview=number in source['overviews'], transcription=scanned, characters=sum(len(b['text']) for b in blocks)))
catalog.append(source)
catalog_path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2),encoding='utf-8')
(output/'audit.json').write_text(json.dumps(audit,indent=2),encoding='utf-8')
print('Imported',len(source['passages']),'surah readings and',len(source['overviews']),'introductions; scanned chapters explicitly labelled.')
