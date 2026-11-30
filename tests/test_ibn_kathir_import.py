import sys
from pathlib import Path
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ibn_kathir_markup import reading_blocks,normalized_arabic

class MarkupTests(unittest.TestCase):
    def setUp(self):
        verse=normalized_arabic('وَكَذَلِكَ جَعَلْنَا لِكُلِّ نَبِيٍّ عَدُوًّا شَيَاطِينَ الْإِنْسِ وَالْجِنِّ')
        self.quran=(' '+verse+' ',{verse})

    def parse(self,markup):return reading_blocks(markup,self.quran)

    def test_headings_come_only_from_tags(self):
        blocks=self.parse('<h2>The Hypocrites\' Cunning and Deceit</h2><p>Allah said...</p><h2>Human and Jinn Devils</h2><p>Ibn Jarir said...</p><p>Normal sentence.Next sentence stays prose.</p>')
        self.assertEqual([b['text'] for b in blocks if b['type']=='heading'],["The Hypocrites' Cunning and Deceit",'Human and Jinn Devils'])
        self.assertEqual(blocks[-1]['type'],'paragraph')

    def test_only_balanced_translation_after_quran_is_emphasized(self):
        blocks=self.parse('<p>Allah said,</p><p>وَكَذَلِكَ جَعَلْنَا لِكُلِّ نَبِيٍّ عَدُوًّا شَيَاطِينَ الْإِنْسِ وَالْجِنِّ</p><p>(And so We appointed enemies (devils) among mankind and Jinn) (6:112). Ibn Jarir explained (another point).</p>')
        parts=blocks[-1]['parts']
        self.assertEqual(parts[0],{'text':'(And so We appointed enemies (devils) among mankind and Jinn)','emphasis':'verse-translation'})
        self.assertNotIn('emphasis',parts[1])
        self.assertEqual(''.join(p['text'] for p in parts),blocks[-1]['text'])

    def test_excludes_hadith_other_parentheses_and_unbalanced_text(self):
        arabic='وَكَذَلِكَ جَعَلْنَا لِكُلِّ نَبِيٍّ عَدُوًّا شَيَاطِينَ الْإِنْسِ وَالْجِنِّ'
        for source in [f'<p>«{arabic}»</p><p>(A hadith translation)</p>', '<p>Some English prose.</p><p>(An explanatory aside)</p>', f'<p>{arabic}</p><p>(An unfinished translation</p>', '<p>هذا كلام ليس من القرآن</p><p>(An Arabic statement)</p>', f'<p>{arabic}</p><h2>A different section</h2><p>(An aside)</p>']:
            self.assertTrue(all('parts' not in b for b in self.parse(source)))

    def test_html_is_never_rendered_or_executed(self):
        blocks=self.parse('<h2 onclick="bad()">A &amp; B</h2><script>bad()</script><p>A <strong>normal</strong> sentence.</p>')
        self.assertEqual(blocks,[{'type':'heading','text':'A & B'},{'type':'paragraph','text':'A normal sentence.'}])

if __name__=='__main__':unittest.main()
