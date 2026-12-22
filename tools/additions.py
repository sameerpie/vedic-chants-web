"""Passages added to pages that the source site leaves out.

Each entry: (slug, anchor, blocks). The blocks go right after the first row whose
text equals `anchor` (None = end of the page). The build stops if an anchor is
not found. Wording follows Vaidika Vignanam's puja vidhanams (Śrī Satyanārāyaṇa
vratam, Gaṇapati / Śiva nitya pūjā).
"""

def h(t): return {'type': 'h', 'level': 3, 'text': t}
def p(t): return {'type': 'p', 'level': 0, 'text': t}

PRADAKSHINA = 'तानि सर्वाणि नश्यन्ति प्रदक्षिणां पदे पदे॥'

def ganapati_close(before_main_puja):
    out = [
        h('॥ क्षमाप्रार्थना ॥'),
        p('यस्य स्मृत्या च नामोक्त्या तपः पूजा क्रियादिषु ।'),
        p('न्यूनं सम्पूर्णतां याति सद्यो वन्दे गजाननम् ॥'),
        p('मन्त्रहीनं क्रियाहीनं भक्तिहीनं गणाधिप ।'),
        p('यत्पूजितं मया देव परिपूर्णं तदस्तु ते ॥'),
        p('अनया ध्यान-आवाहनादि-षोडशोपचार-पूजया भगवान् सर्वात्मकः श्रीमहागणपतिः सुप्रीतः सुप्रसन्नो वरदो भवतु ॥'),
    ]
    if before_main_puja:
        out.append(p('उत्तरे शुभकर्मण्यविघ्नमस्तु इति भवन्तो ब्रुवन्तु । उत्तरे शुभकर्मणि अविघ्नमस्तु ॥'))
    out += [
        h('॥ प्रसाद ग्रहणम् ॥'),
        p('अकालमृत्युहरणं सर्वव्याधिनिवारणम् ।'),
        p('समस्तपापक्षयकरं श्रीमहागणपति पादोदकं पावनं शुभम् ॥'),
        p('श्रीमहागणपति प्रसादं शिरसा गृह्णामि ॥'),
        h('॥ गणपति उद्वासनम् ॥'),
        p('य॒ज्ञेन॑ य॒ज्ञम॑यजन्त दे॒वाः । तानि॒ धर्मा॑णि प्रथ॒मान्या॑सन् ।'),
        p('ते ह॒ नाकं॑ महि॒मानः॑ सचन्ते । यत्र॒ पूर्वे॑ सा॒ध्याः सन्ति॑ दे॒वाः ॥'),
        p('श्रीमहागणपतिं यथास्थानम् उद्वासयामि । शोभनार्थे क्षेमाय पुनरागमनाय च ॥'),
    ]
    if not before_main_puja:
        out.append(p('ॐ शान्तिः शान्तिः शान्तिः ॥'))
    return out

SHIVA_CLOSE = [
    h('॥ प्रसाद ग्रहणम् ॥'),
    p('अकालमृत्युहरणं सर्वव्याधिनिवारणम् ।'),
    p('समस्तपापक्षयकरं श्रीपरमेश्वर पादोदकं पावनं शुभम् ॥'),
    p('श्रीपरमेश्वर प्रसादं शिरसा गृह्णामि ॥'),
    h('॥ उद्वासनम् ॥'),
    p('य॒ज्ञेन॑ य॒ज्ञम॑यजन्त दे॒वाः । तानि॒ धर्मा॑णि प्रथ॒मान्या॑सन् ।'),
    p('ते ह॒ नाकं॑ महि॒मानः॑ सचन्ते । यत्र॒ पूर्वे॑ सा॒ध्याः सन्ति॑ दे॒वाः ॥'),
    p('ॐ नमः शिवाय । यथास्थानम् उद्वासयामि । शोभनार्थे क्षेमाय पुनरागमनाय च ॥'),
    p('ॐ शान्तिः शान्तिः शान्तिः ॥'),
]

ADDITIONS = [
    ('rudrabhishekam', PRADAKSHINA, ganapati_close(True)),
    ('rudrabhishekam', None, SHIVA_CLOSE),
    ('ganapati-puja-vidhi', PRADAKSHINA, ganapati_close(False)),
]

# (slug, heading the rows follow, exact rows to replace, replacement blocks)
REPLACEMENTS = [
    # After a full Gaṇapati pūjā the second saṅkalpa is a short punaḥ saṅkalpa
    # (Satyanārāyaṇa vratam; Telugu Śiva pūjā vidhānam), not a repeat of kāla-deśa.
    ('rudrabhishekam', '२. रुद्राभिषेक सङ्कल्पः',
     ['शुभे शोभने मुहूर्ते अद्य ब्रह्मणः द्वितीयपरार्धे श्वेतवराहकल्पे वैवस्वतमन्वन्तरे कलियुगे प्रथमेपादे ……..',
      'शुभ योग शुभ करण एवंगुण विशेषण विशिष्टायां शुभतिथौ'],
     [p('पुनः सङ्कल्पम् – पूर्वोक्त एवङ्गुण विशेषण विशिष्टायां शुभतिथौ')]),
]

def apply(slug, blocks):
    for s, head, old, new in REPLACEMENTS:
        if s != slug: continue
        i = next((k for k, b in enumerate(blocks) if b['text'].strip() == head), None)
        assert i is not None and [b['text'].strip() for b in blocks[i + 1:i + 1 + len(old)]] == old, \
            f'{slug}: rows to replace not found after {head}'
        blocks = blocks[:i + 1] + [dict(b) for b in new] + blocks[i + 1 + len(old):]
    for s, anchor, add in ADDITIONS:
        if s != slug: continue
        if anchor is None:
            blocks = blocks + [dict(b) for b in add]; continue
        i = next((k for k, b in enumerate(blocks) if b['text'].strip() == anchor), None)
        assert i is not None, f'{slug}: anchor not found: {anchor}'
        blocks = blocks[:i + 1] + [dict(b) for b in add] + blocks[i + 1:]
    return blocks
