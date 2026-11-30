# Tafsir and surah introductions

Ayah Information → Tafsir provides five named sources. Arabic commentary uses RTL
text; source preferences persist on the device, independently for tafsir and
introductions. Neither reading route requires an account. A missing entry is
reported explicitly, never substituted with an adjacent verse's commentary.

The larger Ayah Information drawer leaves a narrow strip of the mushaf visible.
Both reading tabs accept a short tap anywhere in the left half for the previous
ayah or the right half for the next. The Translation tab also keeps explicit
navigation controls above its scrollable text. Drags, scrolls, long presses,
selections and interactive controls are excluded from area navigation. Arrow
keys also navigate while the reading area is focused. Changing ayahs resets the
text scroll position while keeping the drawer fixed.

In the tafsir drawer the source label and selector share a compact row and scroll
with the commentary. One expandable passage reference replaces the separate
range and selected-ayah labels. **Read in full page** opens continuous reading;
the Surah Overview entry points remain in the surah index and mushaf header.

The information button beside each surah and in the mushaf toolbar opens
`/surah/:surah/overview`. The source picker includes only sources with an actual
standalone introduction for that surah. At present these are extracted from
*In the Shade of the Qur’an*. Other tafsirs are not given invented introductions.
The overview preserves the author's headings and prose, rather than generating
dates, reasons for revelation, or a blended interpretation. General Makkan/Madinan
classification comes from the existing Quran chapter metadata.

`/surah/:surah/study` offers continuous reading, a passage selector and previous/
next passage navigation. The same document supplies the ayah drawer. Explicit
passages take priority over a whole-surah reading. Where fine mapping is not
available, the label says **Complete surah commentary**. Commentary and surah
introductions remain linked, without duplicating the introduction under each ayah.

## Source provenance and limits

The four Mutqin imports are the existing `lib/study/generated/tafsirs` files:

| Source | Language | Coverage in this import |
|---|---|---|
| Ibn Kathir, abridged | English | All 6,236 ayahs, original structured headings |
| As-Sa‘di | Arabic | 114 surah files, missing 26:1, 35:23, 68:41 |
| Al-Muyassar | Arabic | All 6,236 ayahs |
| Al-Baghawi | Arabic | All 6,236 ayahs |

These are dataset availability limits, not claims that the original works lack
commentary. Consecutive identical entries are grouped using their actual verse
keys. References quoted inside commentary never expand the imported coverage.
The Arabic source database is Abdallah-Mekky/Quran-Database.

Ibn Kathir now uses resource 169's original publisher HTML rather than Mutqin's
flattened text. Headings are derived exclusively from real heading tags. It is
converted to inert paragraph/heading blocks and rendered as React text; original
HTML and attributes are never injected into the application.

Legacy per-ayah assignments are retained only when their complete text exactly
matches the source HTML. Other references are resolved using explicit verse
membership from the specific-ayah endpoint. Older CDN responses sometimes omit
the requested verse from a group, so the importer can use Quran.com's current
server-rendered public tafsir payload, checking the resource and requested key.
This also recovers the 205 missing entries in the original English import.

The parenthesized English translation immediately following a recognized Quran
quotation is bold and blue. Recognition checks the Arabic against the bundled
Quran, excludes hadith quotation delimiters, and requires a balanced opening
parenthetical in the next prose block. Nested parentheses stay in that span;
following commentary and verse citations do not. Ambiguous cases remain plain.
`public/study/ibn-kathir/audit.json` records coverage and formatting counts.

*In the Shade* comes from the user-supplied item:
https://archive.org/details/tafsir-fi-zilal-al-quran

All 114 surah files were retrieved. Native PDF font runs supply the English prose
and original paragraph/heading structure for surahs 1–39 and 78–114. Running page
headers are omitted. Non-Unicode Arabic font runs are not presented as corrupted
text; the selected ayah uses AyahVault's existing Quran text. Original PDF links
are provided for comparison.

Surahs 40–77 are image-only originals. Their OCR misrecognizes Arabic as Latin
gibberish, so those chapters link to the original PDFs instead of publishing that
transcription as tafsir. The original PDF route requires network access. Even
where a prologue can be identified, the scanned source remains an original-page
reading, not a claim of a checked native transcription.

Native sections are bounded by the publisher's major headings; verse mappings
use the displayed translation's consecutive verse numbers only. Where such a
mapping cannot be established, a whole-surah reading remains available. These
automated mappings still merit editorial review against the originals; they are
not a scholarly verification of the text. `public/study/shade/audit.json` records
introduction availability and source type per surah.

Source licensing is separate from the application's code. The licence attached
to the earlier, different Archive.org volume collection is not automatically
inherited by this surah collection. The import records provenance, not a verified
licence grant by the English edition's rights holder.

## Rebuilding data

```powershell
python scripts/import-tafsir.py ../mutqin/lib/study/generated/tafsirs
python scripts/fetch-ibn-kathir.py
python scripts/import-ibn-kathir.py
python scripts/fetch-shade.py
python scripts/import-shade.py .cache/study/shade
```

The Shade importer requires PyMuPDF. Downloads are checked against the archive's
MD5 metadata and kept under ignored `.cache/study/`; they are never bundled into
the app. Only generated reading documents are committed.

Study JSON is fetched per source and surah. It is excluded from app-shell
precaching, and cached on demand with stale-while-revalidate and bounded eviction.
It has no dependency on the Library database or Supabase credentials.
The structured Ibn Kathir documents use `?format=2` so installed PWAs fetch them
without first serving their old flattened commentary from the runtime cache.

## Verification

`tests/study.test.mjs` validates the corpus references, source gaps, introductions,
and specific-passage lookup. `tests/browser/study.spec.ts` exercises overview
entry, source switching, RTL text, contents, passage navigation, return to the
mushaf, failures/retry, invalid surahs, and original-only scanned chapters.
`python -m unittest discover -s tests -p test_ibn_kathir_import.py` checks heading
extraction, nested translation parentheses, exclusions, and safe text conversion.
