# Tafsir and surah introductions

Ayah Information → Tafsir provides five named sources. Arabic commentary uses RTL
text; source preferences persist on the device, independently for tafsir and
introductions. Neither reading route requires an account. A missing entry is
reported explicitly, never substituted with an adjacent verse's commentary.

The Translation tab has fixed tap controls above its scrollable text: previous
ayah on the left, next ayah on the right. Horizontal swipe recognition is removed
so vertical and diagonal text scrolling cannot accidentally change the ayah.
Changing ayahs resets the text scroll position while keeping the drawer fixed.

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
| Ibn Kathir, abridged | English | 114 surah files, 205 missing ayah entries |
| As-Sa‘di | Arabic | 114 surah files, missing 26:1, 35:23, 68:41 |
| Al-Muyassar | Arabic | All 6,236 ayahs |
| Al-Baghawi | Arabic | All 6,236 ayahs |

These are dataset availability limits, not claims that the original works lack
commentary. Consecutive identical entries are grouped using their actual verse
keys. References quoted inside commentary never expand the imported coverage.
The Arabic source database is Abdallah-Mekky/Quran-Database; the English dataset
was imported in Mutqin from Quran Foundation resource 169. The original Mutqin
English import had already flattened HTML headings; this release preserves that
text, rather than inventing heading boundaries.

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
python scripts/fetch-shade.py
python scripts/import-shade.py .cache/study/shade
```

The Shade importer requires PyMuPDF. Downloads are checked against the archive's
MD5 metadata and kept under ignored `.cache/study/`; they are never bundled into
the app. Only generated reading documents are committed.

Study JSON is fetched per source and surah. It is excluded from app-shell
precaching, and cached on demand with stale-while-revalidate and bounded eviction.
It has no dependency on the Library database or Supabase credentials.

## Verification

`tests/study.test.mjs` validates the corpus references, source gaps, introductions,
and specific-passage lookup. `tests/browser/study.spec.ts` exercises overview
entry, source switching, RTL text, contents, passage navigation, return to the
mushaf, failures/retry, invalid surahs, and original-only scanned chapters.
