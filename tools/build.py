"""Build data files for the Vedic Chants web app from the parsed Google Site pages.
Usage: python3 -I build.py <parsed_json_dir> <out_site_dir>"""
import sys, os, json, re, warnings
warnings.filterwarnings('ignore')
from aksharamukha import transliterate as T
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import corrections, additions

SRC, OUT = sys.argv[1], sys.argv[2]

CHANTS = [  # slug, name, group, blurb  (site navigation order within groups)
 ('rudram','Śrī Rudram','Rudra','Namakam and Chamakam, 11 anuvākas each, with the closing śānti mantras.'),
 ('laghunyasam','Laghunyāsam','Rudra','The short nyāsa recited before Rudram.'),
 ('mahanyasam','Mahānyāsam','Rudra','The full preparatory nyāsa for Rudra worship.'),
 ('rudrabhishekam','Rudrābhiṣekam','Rudra','Complete abhiṣeka procedure, from Gaṇapati pūjā to kṣamā prārthanā.'),
 ('purushasuktam','Puruṣa Sūktam','Sūktas','The hymn of the cosmic Puruṣa.'),
 ('sreesuktam','Śrī Sūktam','Sūktas','Hymn to Śrī Lakṣmī.'),
 ('durgasuktam','Durgā Sūktam','Sūktas','Seven mantras to Agni and Durgā for protection.'),
 ('mantrapushpam','Mantrapuṣpam','Sūktas','Mahā Mantrapuṣpam with Nārāyaṇa and Durgā Sūktams.'),
 ('ganapathi-atharvashirsham','Gaṇapati Atharvaśīrṣam','Sūktas','The Gaṇapati Upaniṣad.'),
 ('shiva-puja','Śiva Pūjā with Mahānyāsa','Rudra','Śiva pūjā and abhiṣeka, preceded by the basic Mahānyāsa (vedamantra-book).'),
 ('k-y-sandhyavandanamt','Sandhyāvandanam','Daily practice','Nitya sandhyāvandanam of the Kṛṣṇa Yajurveda, step by step.'),
 ('ganapati-puja-vidhi','Gaṇapati Pūjā Vidhi','Daily practice','Procedure for Gaṇapati pūjā.'),
 ('yajur-upakarma','Yajur Upākarma','Daily practice','The mahā-saṅkalpa for the annual Yajurveda upākarma (vedamantra-book).'),
 ('ashirvada-mantrah','Āśīrvāda Mantras','Daily practice','Vedic blessing mantras from the Taittirīya Brāhmaṇa and Kāṭhaka (vedamantra-book).'),
 ('lingashtakam','Liṅgāṣṭakam','Stotras','Eight verses in praise of the Śiva liṅga.'),
 ('bilvashtakam','Bilvāṣṭakam','Stotras','Offering the bilva leaf to Śiva.'),
 ('shivashtakam','Śivāṣṭakam','Stotras','“Prabhuṁ prāṇanāthaṁ”, eight verses to Śiva.'),
 ('shiva-panchakshari','Śiva Pañcākṣara Stotram','Stotras','Śaṅkara’s hymn on the five syllables na-maḥ-śi-vā-ya.'),
 ('krishnashtakam','Kṛṣṇāṣṭakam','Stotras','“Vasudevasutaṁ devaṁ”, salutations to Kṛṣṇa, the world teacher.'),
 ('ganesha-pancharatnam','Mahāgaṇeśa Pañcaratnam','Stotras','Śaṅkara’s five jewels for Gaṇeśa, “Mudākarātta modakam”.'),
 ('kalabhairavashtakam','Kālabhairavāṣṭakam','Stotras','Śaṅkara’s eight verses to Kālabhairava, lord of Kāśī.'),
 ('soundarya-lahari','Saundarya Laharī','Stotras','Śaṅkara’s hundred verses to the Devī: Ānanda Laharī and Saundarya Laharī.'),
 ('sivananda-lahari','Śivānanda Laharī','Stotras','Śaṅkara’s hundred verses of devotion to Śiva.'),
]
VEDAMANTRA = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'sources', 'vedamantra')
STOTRAS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'sources', 'stotras')

# Native titles for pages whose Google Site heading is only in English
NATIVE = {'rudrabhishekam':'रुद्राभिषेकम्', 'ganapati-puja-vidhi':'गणपति पूजा विधिः'}

SCRIPTS = ['Devanagari','Telugu','Kannada','Tamil','Malayalam','Grantha','Bengali','Assamese','Gujarati','Oriya',
           'Gurmukhi','Sinhala','Sharada','Modi','Siddham','Brahmi','Tirhuta','Newa','Nandinagari','Takri',
           'IAST','ISO','Thai','Burmese','Khmer','Tibetan']

DEV_DIG = '०१२३४५६७८९'
def num(n): return ''.join(DEV_DIG[int(c)] for c in str(n))
LATIN = re.compile(r'^[\x00-\x7f]+$')

def rudram_sections(blocks):
    """Rudram page has no sub-headings: insert anuvāka headings from the ॥ n ॥ verse ends."""
    out=[]; part='नमकम्'; n=1; pending=True
    for b in blocks:
        t=b['text']
        if part=='नमकम्' and 'अग्ना॑विष्णू' in t: part='चमकम्'; n=1; pending=True
        if part=='चमकम्' and n==12 and t.strip().startswith('ॐ इडा'):
            out.append({'type':'h','level':2,'text':'शान्ति मन्त्राः'}); n=13
        if pending:
            if part=='नमकम्' and n==12: out.append({'type':'h','level':2,'text':'रुद्र मन्त्राः'})
            elif n<=11: out.append({'type':'h','level':2,'text':f'{part} – अनुवाकः {num(n)}'})
            pending=False
        out.append(b)
        if n<=11 and re.search(r'॥\s*'+num(n)+r'\s*॥\s*$', t): n+=1; pending=True
    return out

def clean(t):
    t=t.replace('\u200b','').replace('\ufeff','')
    t=re.sub(r'[ \t]+',' ',t)
    return t.strip()

index=[]; bundles={}; used_fixes=set()
os.makedirs(os.path.join(OUT,'data'), exist_ok=True)
for slug,name,group,blurb in CHANTS:
    path=os.path.join(SRC,slug+'.json')
    if not os.path.exists(path): path=os.path.join(STOTRAS,slug+'.json')
    if not os.path.exists(path): path=os.path.join(VEDAMANTRA,slug+'.json')
    d=json.load(open(path,encoding='utf-8'))
    blocks=[dict(b,text=clean(b['text'])) for b in d['blocks']]
    blocks=[b for b in blocks if b['text']]
    # leading h1s: drop the English page title, keep the native one as the title line
    native=None
    while blocks and blocks[0]['type']=='h' and blocks[0]['level']==1:
        b=blocks.pop(0)
        if not LATIN.match(b['text']) and native is None: native=b['text']
    native = native or NATIVE.get(slug)
    alltext=''.join(b['text'] for b in blocks)
    src='Telugu' if sum('\u0c00'<=c<='\u0c7f' for c in alltext) > sum('\u0900'<=c<='\u097f' for c in alltext) else 'Devanagari'
    blocks=additions.apply(slug, blocks)
    blocks=corrections.apply(slug, blocks, src, used_fixes)
    if slug=='rudram': blocks=rudram_sections(blocks)
    def flag(b):
        t=b['text']
        if b['type']=='h': return ''
        if re.match(r'^\(.*\)$',t,re.S): return 'n'
        if re.search(r'॥\s*[0-9०-९౦-౯]+\s*॥\s*$',t) or re.search(r'॥\s*$',t): return 'e'
        return ''
    rows=[[ 'h'+str(b['level']) if b['type']=='h' else 'p', b['text'], flag(b)] for b in blocks]
    texts=[native or name]+[r[1] for r in rows]
    prev_i=next((i for i,r in enumerate(rows) if r[0]=='p' and re.search('[\u0951\u0952]',r[1])), 0)
    titles={}; previews={}
    SEP='\n~~~\n'
    joined=SEP.join(texts)
    for sc in SCRIPTS:
        # keep dandas: Aksharamukha turns them into '.' for several scripts
        keep = sc not in ('Thai','Burmese','Khmer','Tibetan')
        j = joined.replace('॥','\ue011').replace('।','\ue010') if keep else joined
        # Aksharamukha's 'nativize' turns matching nasals back into anusvara (and final म् into ం)
        # for these scripts; keep the text's own spelling instead.
        o = j if sc==src else T.process(src,sc,j,nativize=sc not in ('Telugu','Kannada','Malayalam'))
        if keep:
            dd,d = ('||','|') if sc in ('IAST','ISO') else ('॥','।')
            o = o.replace('\ue011',dd).replace('\ue010',d)
        parts=o.split(SEP)
        assert len(parts)==len(texts),(slug,sc,len(parts),len(texts))
        titles[sc]=parts[0]; previews[sc]=parts[1+prev_i]
        bundles.setdefault(sc,{})[slug]={'title':parts[0],'rows':[[r[0],p,r[2]] if r[2] else [r[0],p] for r,p in zip(rows,parts[1:])]}
    secs=[i for i,r in enumerate(rows) if r[0] in ('h2','h3')]
    lines=sum(1 for r in rows if r[0]=='p')
    first=next((r[1] for r in rows if r[0]=='p' and re.search('[\u0951\u0952]',r[1])), rows[0][1])
    index.append({'slug':slug,'name':name,'group':group,'blurb':blurb,'source':src,'lines':lines,
                  'sections':len(secs),'accents':sum(r[1].count('\u0951')+r[1].count('\u0952')+r[1].count('\u1cda') for r in rows),
                  'titles':titles,'previews':previews})
    print(slug, src, len(rows),'rows', len(secs),'sections', 'native=',native)
corrections.check(used_fixes)
for sc,b in bundles.items():
    with open(os.path.join(OUT,'data',sc+'.json'),'w',encoding='utf-8') as f:
        json.dump(b,f,ensure_ascii=False,separators=(',',':'))
import hashlib
version=hashlib.sha1(json.dumps(bundles,ensure_ascii=False,sort_keys=True).encode()).hexdigest()[:10]
json.dump({'version':version,'scripts':SCRIPTS,'chants':index},open(os.path.join(OUT,'data','index.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
