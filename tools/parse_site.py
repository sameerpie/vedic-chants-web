import sys, json, re, html
from html.parser import HTMLParser

class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.blocks=[]; s.cur=None; s.on=False; s.done=False; s.other=[]
    def handle_starttag(s,tag,a):
        a=dict(a)
        if tag=='header': s.on=False
        if s.done or not s.on: return
        if tag in ('h1','h2','h3','h4','h5','h6','p','li'):
            s.cur={'t':tag,'x':''}
        elif tag=='br' and s.cur is not None: s.cur['x']+='\n'
        elif tag in ('img','iframe'): s.other.append((tag,a.get('src')))
    def handle_endtag(s,tag):
        if tag=='header': s.on=True; return
        if s.cur is not None and tag==s.cur['t']:
            s.blocks.append(s.cur); s.cur=None
    def handle_data(s,d):
        if 'Report abuse' in d or d.strip()=='Google Sites': s.done=True
        if s.cur is not None and not s.done: s.cur['x']+=d

for f in sys.argv[1:]:
    p=P(); p.feed(open(f,encoding='utf-8').read())
    out=[]
    for b in p.blocks:
        x=b['x'].replace('\xa0',' ')
        out.append({'type':'h' if b['t'][0]=='h' else 'p','level':int(b['t'][1]) if b['t'][0]=='h' else 0,'text':x.rstrip()})
    json.dump({'file':f,'blocks':out,'other':p.other},open(f.replace('.html','.json'),'w'),ensure_ascii=False,indent=0)
    nh=sum(1 for b in out if b['type']=='h'); ne=sum(1 for b in out if b['type']=='p' and not b['text'].strip())
    print(f, len(out),'blocks', nh,'headings', ne,'empty', len(p.other),'media')
