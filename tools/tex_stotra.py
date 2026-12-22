"""Convert a stotrasamhita/stotra-sangrahah .tex file into the app's page JSON.
Usage: python3 -I tex_stotra.py <in.tex> <out.json>"""
import re, sys, json

DIG = '०१२३४५६७८९'
def num(n): return ''.join(DIG[int(c)] for c in str(n))

def args(s, i, n):
    out = []
    for _ in range(n):
        while s[i] != '{': i += 1
        depth, j = 0, i
        while True:
            if s[j] == '{': depth += 1
            elif s[j] == '}':
                depth -= 1
                if depth == 0: break
            j += 1
        out.append(s[i+1:j]); i = j + 1
    return out, i

def clean(t):
    t = t.replace('-', '').replace('~', ' ')
    t = re.sub(r'\\[a-zA-Z]+\*?', '', t)
    return re.sub(r'\s+', ' ', t).strip()

src = open(sys.argv[1], encoding='utf-8').read()
src = '\n'.join(l for l in src.split('\n') if not l.lstrip().startswith('%'))
blocks, v, i, extra = [], 0, 0, False
rx = re.compile(r'\\(sect|dnsub|twolineshloka\*?|threelineshloka\*?|fourlineindentedshloka\*?|onelineshloka\*?)')
DECADE = '--decades' in sys.argv
while True:
    m = rx.search(src, i)
    if not m: break
    kind = m.group(1).rstrip('*'); star = m.group(1).endswith('*')
    if kind == 'dnsub':
        (t,), i = args(src, m.end(), 1)
        blocks.append({'type': 'h', 'level': 2, 'text': clean(t)}); continue
    if kind == 'sect':
        (t,), i = args(src, m.end(), 1)
        blocks.append({'type': 'h', 'level': 1, 'text': re.sub(r'\s*[०-९]+$', '', clean(t))}); continue
    n = {'twolineshloka': 2, 'threelineshloka': 3, 'fourlineindentedshloka': 4, 'onelineshloka': 1}[kind]
    ls, i = args(src, m.end(), n)
    ls = [clean(x) for x in ls]
    v += 1
    if DECADE and star and not extra:
        extra = True; blocks.append({'type': 'h', 'level': 3, 'text': 'अधिकश्लोकाः'})
    elif DECADE and not star and v % 10 == 1:
        blocks.append({'type': 'h', 'level': 3, 'text': f'श्लोकाः {num(v)}–{num(v + 9)}'})
    for k, l in enumerate(ls):
        last = k == len(ls) - 1
        end = f' ॥ {num(v)} ॥' if last else (' ।' if (n == 4 and k == 1) or (n == 2 and k == 0) else '')
        blocks.append({'type': 'p', 'level': 0, 'text': l + end})
tail = src[i:]
m = re.search(r'॥\s*(इति[^॥]*)॥', tail)
if m: blocks.append({'type': 'p', 'level': 0, 'text': '॥ ' + clean(m.group(1)) + ' ॥'})
json.dump({'file': sys.argv[1].split('/')[-1], 'blocks': blocks, 'other': []}, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(sys.argv[2], len(blocks), 'blocks', v, 'verses')
