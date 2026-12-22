"""Convert a stotrasamhita/vedamantra-book mantras/*.tex file into the app's page JSON.

Handles the plain accented prose those files use (one paragraph per blank-line
block, `\\\\` for line breaks), \\chapt / \\sect headings, the shloka macros, and
the custom macros of shiva-puja-with-basic-mahanyasa.tex (\\samputa, \\raudri,
\\ssankalpa), which are expanded the way their \\newcommand definitions read.
Sections that have no text under them are dropped.

Usage: python3 -I tex_vedamantra.py <in.tex> <out.json>"""
import re, sys, json

DIG = '०१२३४५६७८९'
def num(n): return ''.join(DIG[int(c)] for c in str(n))


def group(s, i):
    """Return (content, end) of the {...} group starting at or after i."""
    while s[i] != '{': i += 1
    depth, j = 0, i
    while True:
        if s[j] == '{': depth += 1
        elif s[j] == '}':
            depth -= 1
            if depth == 0: return s[i + 1:j], j + 1
        j += 1


def groups(s, i, n):
    out = []
    for _ in range(n):
        g, i = group(s, i); out.append(g)
    return out, i


def next_is_group(s, i):
    m = re.match(r'[ \t]*\n?[ \t]*\{', s[i:])
    return bool(m)


BR = '\x01'   # an explicit line break, kept until the final split


def expand(src):
    out, i = [], 0
    counters = {'samputa': 0, 'raudri': 0, 'ssankalpa': 0, 'shloka': 0}
    rx = re.compile(r'\\(chapt|sect|centerline|samputa|raudri|ssankalpa|resetShloka|'
                    r'twolineshloka\*?|fourlineindentedshloka\*?|threelineshloka\*?|onelineshloka\*?)(?![a-zA-Z])')
    while True:
        m = rx.search(src, i)
        if not m:
            out.append(src[i:]); break
        out.append(src[i:m.start()])
        k = m.group(1); star = k.endswith('*'); k = k.rstrip('*')
        j = m.end()
        if k in ('chapt', 'sect'):
            (t,), j = groups(src, j, 1)
            out.append(f'\n\n@H{1 if k == "chapt" else 2}@{t}\n\n')
        elif k == 'centerline':
            (t,), j = groups(src, j, 1)
            out.append(f'\n\n{t}\n\n')
        elif k == 'resetShloka':
            counters['shloka'] = 0
        elif k == 'samputa':
            (a1, a2, a3, a4, a5, a6, a7), j = groups(src, j, 7)
            counters['samputa'] += 1
            n = num(counters['samputa'])
            out.append('\n\n' + BR.join([
                f'ॐ भूर्भुवः॒ सुव॒रोम्। {a1} {a2}।', f'{a3}।', f'{a4}॥',
                f'{a1} {a2} भूर्भुवः॒ सुवः॑।', f'{a5} {a7} नमः। {a6} {a7} नमः॥ {n} ॥']) + '\n\n')
        elif k == 'raudri':
            (a1, a2), j = groups(src, j, 2)
            counters['raudri'] += 1
            out.append('\n\n' + BR.join([
                f'ॐ {a1} रौद्रे॒णानी॑केन पा॒हि मा᳚ऽग्ने पिपृ॒हि मा॒ मा मा॑ हिꣳसीः॥',
                f'{a2} रुद्राय नमः॥ {num(counters["raudri"])} ॥']) + '\n\n')
        elif k == 'ssankalpa':
            (a1,), j = groups(src, j, 1)
            # The source once follows the macro with a stray second group that
            # belongs before the refrain (the fourth mantra); fold it in.
            if next_is_group(src, j):
                a2, j = group(src, j)
                a1 = a1.rstrip() + '। ' + a2
            counters['ssankalpa'] += 1
            out.append(f'\n\n{a1} तन्मे॒ मनः॑ शि॒वस॑ङ्क॒ल्पम॑स्तु॥ {num(counters["ssankalpa"])} ॥\n\n')
        else:
            n = {'twolineshloka': 2, 'threelineshloka': 3, 'fourlineindentedshloka': 4, 'onelineshloka': 1}[k]
            ls, j = groups(src, j, n)
            ls = [l.strip() for l in ls]
            if not star: counters['shloka'] += 1
            lines = []
            for x, l in enumerate(ls):
                last = x == n - 1
                if last: end = f' ॥ {num(counters["shloka"])} ॥' if not star else ' ॥'
                else: end = ' ।' if (n == 4 and x == 1) or (n == 2 and x == 0) else ''
                lines.append(l + end)
            out.append('\n\n' + BR.join(lines) + '\n\n')
        i = j
    return ''.join(out)


def convert(path):
    s = open(path, encoding='utf-8').read()
    s = re.sub(r'(?<!\\)%[^\n]*(\n[ \t]*|$)', '', s)             # TeX comments join lines
    s = re.sub(r'\\(re)?newcommand\{\\\w+\}(\[\d\])?', lambda m: '\0DEF', s)
    while '\0DEF' in s:                                          # drop macro definitions
        i = s.index('\0DEF'); _, j = group(s, i)
        s = s[:i] + s[j:]
    s = re.sub(r'\\(definecolor|setlength)\{[^{}]*\}\{[^{}]*\}(\{[^{}]*\})?', '', s)
    s = re.sub(r'\\(pagecolor|color|newcounter|setcounter|begin|end)\{[^{}]*\}(\{[^{}]*\})?', '', s)
    s = re.sub(r'\{\\small\s*\\closesection\}|\\closesection', '\n\n', s)
    s = re.sub(r'\\(pagebreak|newpage|clearpage|vfill|hfill|allowbreak)(\[\d\])?', '', s)
    s = expand(s)
    s = s.replace('\\dot{}', '').replace('\\dot', '').replace('·', '')
    s = s.replace('\\mbox{}', '').replace('\\-', '').replace('~', ' ')
    s = re.sub(r'\\\\(\[[^\]]*\])?', BR, s)
    s = re.sub(r'([।॥])[ \t]*\n(?=[ \t]*\S)', r'\1' + BR, s)   # a source line ending in a danda stays a line
    blocks = []
    for para in re.split(r'\n[ \t]*\n', s):
        for line in para.split(BR):
            t = re.sub(r'\s+', ' ', line).strip()
            t = re.sub(r'\\[a-zA-Z]+\*?', '', t)
            t = re.sub(r'^\{(.*)\}$', r'\1', t.strip()).strip()
            if not t: continue
            m = re.match(r'@H(\d)@(.*)', t)
            if m:
                blocks.append({'type': 'h', 'level': int(m.group(1)), 'text': m.group(2).strip()})
            else:
                blocks.append({'type': 'p', 'level': 0, 'text': t})
    # drop section headings with nothing under them
    keep = []
    for x, b in enumerate(blocks):
        if b['type'] == 'h' and b['level'] == 2:
            nxt = blocks[x + 1] if x + 1 < len(blocks) else None
            if nxt is None or nxt['type'] == 'h': continue
        keep.append(b)
    return keep


if __name__ == '__main__':
    blocks = convert(sys.argv[1])
    json.dump({'file': sys.argv[1].split('/')[-1], 'blocks': blocks, 'other': []},
              open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(sys.argv[2], len(blocks), 'blocks', sum(b['type'] == 'h' for b in blocks), 'headings')
