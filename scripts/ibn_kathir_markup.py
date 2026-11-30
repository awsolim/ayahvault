"""Convert publisher HTML into inert reading blocks; never guess headings."""
from html.parser import HTMLParser
import re
import unicodedata

class Blocks(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.blocks=[]
        self.current=None
        self.ignored=0

    def flush(self):
        if self.current:
            text=re.sub(r'\s+', ' ', ''.join(self.current['chunks'])).strip()
            if text:self.blocks.append(dict(type=self.current['type'],text=text))
        self.current=None

    def handle_starttag(self,tag,attrs):
        if tag in ('script','style','sup'):self.ignored+=1;return
        if self.ignored:return
        if tag in ('p','div','li','blockquote','h1','h2','h3','h4','h5','h6'):
            self.flush()
            self.current={'type':'heading' if tag.startswith('h') and tag[1:].isdigit() else 'paragraph','chunks':[]}
        elif tag=='br' and self.current:self.current['chunks'].append(' ')

    def handle_endtag(self,tag):
        if tag in ('script','style','sup'):
            self.ignored=max(0,self.ignored-1);return
        if not self.ignored and tag in ('p','div','li','blockquote','h1','h2','h3','h4','h5','h6'):self.flush()

    def handle_data(self,data):
        if self.ignored:return
        if not self.current:self.current={'type':'paragraph','chunks':[]}
        self.current['chunks'].append(data)

def normalized_arabic(text):
    text=unicodedata.normalize('NFKC',text).translate(str.maketrans({'ٱ':'ا','أ':'ا','إ':'ا','آ':'ا','ى':'ي','ئ':'ي','ؤ':'و','ة':'ه'}))
    text=''.join(c for c in text if not unicodedata.category(c).startswith('M') and c!='ـ')
    # The quoted edition and Uthmani Quran spell some long vowels differently.
    # Removing alifs is only used to confirm an Arabic quotation, never to edit it.
    return ' '.join(re.findall(r'[ء-غف-ي]+',text.replace('ا','')))

def leading_parenthesis(text):
    if not text.startswith('('):return None
    depth=0
    for i,c in enumerate(text):
        if c=='(':depth+=1
        elif c==')':
            depth-=1
            if depth==0:return i+1
    return None

def quran_quote(text,previous,corpus,complete_verses):
    if any(c in text for c in '«»ﷺ'):return False
    if re.search('[A-Za-z]',text):return False
    phrase=normalized_arabic(text)
    words=phrase.split()
    if not words or ' '+phrase+' ' not in corpus:return False
    # Single-word fragments need explicit Quran context or a complete ayah.
    return len(words)>=2 or (len(phrase)>=3 and (phrase in complete_verses or re.search(r'Allah|Ayah|verse',previous,re.I)))

def reading_blocks(markup,quran):
    parser=Blocks();parser.feed(markup);parser.close();parser.flush()
    blocks=parser.blocks
    corpus,complete_verses=quran
    for index,block in enumerate(blocks):
        if block['type']!='paragraph' or index==0:continue
        end=leading_parenthesis(block['text'])
        if end is None or not re.search('[A-Za-z]',block['text'][:end]):continue
        arabic=blocks[index-1]
        context=blocks[index-2]['text'] if index>=2 else ''
        if arabic['type']!='paragraph' or not quran_quote(arabic['text'],context,corpus,complete_verses):continue
        parts=[dict(text=block['text'][:end],emphasis='verse-translation')]
        if block['text'][end:]:parts.append(dict(text=block['text'][end:]))
        block['parts']=parts
    return blocks

def legacy_plain(markup):
    """Match legacy per-ayah assignments against the original HTML exactly."""
    text=re.sub(r'<sup[^>]*>[\s\S]*?</sup>','',markup,flags=re.I)
    text=re.sub(r'<br\s*/?>','\n',text,flags=re.I)
    text=re.sub(r'</p>\s*<p[^>]*>','\n\n',text,flags=re.I)
    text=re.sub(r'<[^>]+>','',text)
    for old,new in [('&quot;','"'),('&#39;',"'"),('&amp;','&'),('&lt;','<'),('&gt;','>')]:text=text.replace(old,new)
    text=re.sub(r'\s+\n','\n',text)
    text=re.sub(r'\n\s+','\n',text)
    return re.sub(r'[ \t]{2,}',' ',text).strip()
