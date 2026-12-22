"""Proofreading fixes and spelling conventions applied on top of the site text.

FIXES come from the proofreading report (two accented editions compared:
stotrasamhita/vedamantra-book and Vaidika Vignanam). Each entry is
(pages, wrong, right); pages is a tuple of slugs or '*' for every page.
Every entry must match at least once, or the build stops.
"""
import re

ALL = '*'
FIXES = [
    # Rudram / Chamakam
    (ALL, 'धनु॒स्तवꣳ', 'धनु॒स्त्वꣳ'),
    (ALL, 'आव्य॒धिनी᳚भ्यो', 'आव्या॒धिनी᳚भ्यो'),
    (ALL, 'आख्खिद॒ते च॑ प्रख्खिद॒ते', 'आक्खिद॒ते च॑ प्रक्खिद॒ते'),
    (ALL, 'श्या॒मका᳚श्च', 'श्या॒माका᳚श्च'),
    (ALL, 'वि॒त्तं च मे॒', 'वि॒त्तं च॑ मे॒'),
    (ALL, 'शक्क्व॑री', 'शक्व॑री'),
    (ALL, 'चत्वरि॒ꣳ॒शच्च॑', 'चत्वारि॒ꣳ॒शच्च॑'),
    (ALL, 'पृथि॑वीमात॒र्', 'पृथि॑वि मात॒र्'),
    # Purusha Suktam
    (ALL, 'अब॑ध्न॒न्पु॑रुषं', 'अब॑ध्न॒न्पुरु॑षं'),
    (ALL, 'तम॑सस्तु॒ पा॒रे', 'तम॑स॒स्तु पा॒रे'),
    # Durga Suktam
    (ALL, 'विष्णो॒रनुसंच॑रेम', 'विष्णो॒रनु॒सञ्च॑रेम'),
    (ALL, 'कन्याकु॒मारि॑', 'कन्यकु॒मारि॑'),
    # Mantrapushpam / Narayana Suktam
    (ALL, 'का॒त्या॒य॒॒नाय॑', 'का॒त्या॒य॒नाय॑'),
    (ALL, 'ज्वा॒ल॒मा॒लाकु॑लं भा॒ति॒', 'ज्वा॒ल॒मा॒लाकु॑लं भा॒ती॒'),
    (ALL, 'म॒हान॑गग्निर्', 'म॒हान॑ग्निर्'),
    (ALL, 'वा॒सु॒दे॒वाय॑', 'वासुदे॒वाय॑'),
    (ALL, 'पुरु॑ष॒स्तद्वि॒श्वमुप॑', 'पुरु॑ष॒स्तद्विश्व॒मुप॑'),
    # Sri Suktam
    (ALL, 'ह॒स्तिना᳚द', 'ह॒स्तिना॑द'),
    (ALL, 'श्रीर्मा᳚दे॒वीर्', 'श्रीर्मा॑दे॒वीर्'),
    (ALL, 'फला᳚नि', 'फला॑नि'),
    (ALL, 'मे॒ गृहा᳚त्', 'मे॒ गृहात्'),
    (ALL, 'काम॒माकू᳚तिं', 'काम॒माकू॑तिं'),
    (ALL, 'यस्यां॒ हि॑रण्यं॒', 'यस्यां॒ हिर॑ण्यं॒'),
    (ALL, 'विष्णुप॒त्नी च॑ धीमही', 'विष्णुप॒त्नी च॑ धीमहि'),
    # Laghunyasam (also inside Rudrabhishekam / Mahanyasam)
    (ALL, 'शिखामुद्द्योतधारिणम्', 'शिखामुद्योतधारिणम्'),
    (ALL, 'कपर्दाः कलित', 'कपर्दाकलित'),
    # Ganapati Atharvashirsham
    (ALL, 'त्वयि ल॑यमेष्य॒ति', 'त्वयि लय॑मेष्य॒ति'),
    (ALL, 'व॒र्णादिं᳚स्', 'व॒र्णादीं᳚स्'),
    # Mrityunjaya mantra
    (ALL, 'उ॒र्वा॒रु॒कमि॑व बन्ध॑नान् मृत्योर्मु॑क्षीय माऽमृता᳚त्',
          'उ॒र्वा॒रु॒कमि॑व॒ बन्ध॑नान्मृ॒त्योर्मु॑क्षीय॒ माऽमृता᳚त्'),
    (ALL, 'त्र्य॑बङ्कं', 'त्र्य॑म्बकं'),
    # Chamakam copy in Mahanyasam
    (('mahanyasam',), 'य॒न्ता च मे ध॒र्ता', 'य॒न्ता च॑ मे ध॒र्ता'),
    (('mahanyasam',), 'जी॒वातुश्च मे', 'जी॒वातु॑श्च मे'),
    # Mahanyasam (one full edition: vedamantra-book)
    (('mahanyasam',), 'वासुकी कण्ठभूषणम्', 'वासुकिः कण्ठभूषणम्'),
    (('mahanyasam',), 'तस्मादुत्तम-तत्वमक्षरमिदं', 'तस्मादुत्तर-तत्त्वमक्षरमिति'),
    (('mahanyasam',), 'अगुंष्ठाभ्यां', 'अङ्गुष्ठाभ्यां'),
    (('mahanyasam',), 'स॑ह॒स्रणी॑भि॒', 'स॒ह॒स्रिणी॑भि॒'),
    (('mahanyasam',), 'य॒ज्ञे शृ॑ण्वन्ति वि॒दधे॑षु॒', 'य॒ज्ञे कृ॒ण्वन्ति॑ वि॒दथे॑षु॒'),
    (('mahanyasam',), 'दू॒रमु॒दैति॒ सर्वं॒तत्सु॒प्तस्य॑ तथै॒वेति॑',
                      'दू॒रमु॒दैति॒ दैवं॒ तदु॑ सु॒प्तस्य॒ तथै॒वैति॑'),
    (('mahanyasam',), 'चै॒व त॒त्परा᳚च्चैव॒', 'चै॒व॒ य॒त्परा᳚च्चैव॒'),
    # Sandhyavandanam (Telugu page)
    (('k-y-sandhyavandanamt',), 'భువ॑నా ని॒పశ్యన్॑', 'భువ॑నా వి॒పశ్యన్॑'),
    (('k-y-sandhyavandanamt',), 'నివే॒శ॑య న్న॒మృతం॒', 'నివే॒శయ॑న్న॒మృతం॒'),
    (('k-y-sandhyavandanamt',), 'అప్రా॒ ద్యావా॑', 'ఆప్రా॒ ద్యావా॑'),
    (('k-y-sandhyavandanamt',), 'పు॒రస్తా᳚చ్చు॒క్ర', 'పు॒రస్తా᳚చ్ఛు॒క్ర'),
    (('k-y-sandhyavandanamt',), 'పబ్ర॑వామ', 'ప్రబ్ర॑వామ'),
    (('k-y-sandhyavandanamt',), 'జోక్చ॒', 'జ్యోక్చ॒'),
    (('k-y-sandhyavandanamt',), 'వరుణ శృధీ॒', 'వరుణ శ్రుధీ॒'),
    (('k-y-sandhyavandanamt',), 'శిధి॒రేవ॑', 'శిథి॒రేవ॑'),
    (('k-y-sandhyavandanamt',), 'మి॒త్రస్య॑ చ॒ర్షణీ॒', 'మి॒త్రస్య॑ చర్షణీ॒'),
    (('k-y-sandhyavandanamt',), 'మర్త్యో॑ అస్తు॒', 'మర్తో॑ అస్తు॒'),
    # vedamantra-book additions (checked against the Taittirīya Saṃhitā text and Vaidika Vignanam)
    (('shiva-puja',), 'बा॑हुश॒ध्यू᳚र्ध्वध॑न्वा', 'बा॑हुश॒र्ध्यू᳚र्ध्वध॑न्वा'),
    (('shiva-puja',), 'स॒द्यो जा॒तं प्र॑पद्यामि', 'स॒द्यो जा॒तं प्र॑पद्या॒मि'),
    (('shiva-puja',), 'शूल-/पाणिनम्', 'शूलपाणिनम्'),
    (('yajur-upakarma',), 'सौर-चान्द्रमाण-द्वयेन', 'सौर-चान्द्रमान-द्वयेन'),
    # Rudrābhiṣekam saṅkalpa names the deity (user request)
    (('rudrabhishekam',), 'श्री … महागणपति / उमामहेश्वर / सीतारामचन्द्र …… देवतामुद्दिश्य श्री … महागणपति / उमामहेश्वर / सीतारामचन्द्र …… देवताप्रीत्यर्थं', 'श्री उमामहेश्वर देवतामुद्दिश्य श्री उमामहेश्वर देवताप्रीत्यर्थं'),
]

ACCENT = re.compile('[\u0951\u0952\u1cda]')
_R = [(0x15, 0x19), (0x1A, 0x1E), (0x1F, 0x23), (0x24, 0x28), (0x2A, 0x2E)]  # stop rows -> nasal

def _nasal_rule(base, anus, virama):
    nas = {chr(base + s + k): chr(base + n) for s, n in _R for k in range(4)}
    rx = re.compile('(?<=[%s-%s])%s([\u0951\u0952\u1cda]*)([%s])' % (
        chr(base), chr(base + 0x7f), anus, ''.join(nas)))
    return lambda t: rx.sub(lambda m: m.group(1) + nas[m.group(2)] + virama + m.group(2), t)

_deva = _nasal_rule(0x900, '\u0902', '\u094d')
_telu = _nasal_rule(0xC00, '\u0C02', '\u0C4D')

def conventions(text, src):
    """Matching nasal for an anusvara inside a word before a stop (संच -> सञ्च, त्र्यं॑बकं -> त्र्य॑म्बकं),
    and ꣳ for the Telugu page's గ్ం. On the Telugu page only Vedic (accented) lines are touched,
    so Telugu-language instructions keep their own spelling."""
    if src == 'Telugu':
        if not ACCENT.search(text):
            return text
        text = re.sub('గ్(?:గ్)?ం', 'ꣳ', text)
        return _telu(text)
    return _deva(text)

def apply(slug, blocks, src, used):
    for b in blocks:
        t = b['text']
        for i, (pages, wrong, right) in enumerate(FIXES):
            if (pages == ALL or slug in pages) and wrong in t:
                t = t.replace(wrong, right); used.add(i)
        b['text'] = conventions(t, src)
    return blocks

def check(used):
    missing = [FIXES[i][1] for i in range(len(FIXES)) if i not in used]
    assert not missing, 'fixes that matched nothing: %r' % missing
