{
// ---------- configuration ----------
const SCRIPTS = {
  Devanagari:['Devanagari','Tiro Devanagari Sanskrit','Indian'],
  Telugu:['Telugu','Noto Serif Telugu','Indian'],
  Kannada:['Kannada','Noto Serif Kannada','Indian'],
  Tamil:['Tamil (with superscripts)','Noto Serif Tamil','Indian'],
  Malayalam:['Malayalam','Noto Serif Malayalam','Indian'],
  Grantha:['Grantha','Noto Serif Grantha','Indian'],
  Bengali:['Bengali','Noto Serif Bengali','Indian'],
  Assamese:['Assamese','Noto Serif Bengali','Indian'],
  Gujarati:['Gujarati','Noto Serif Gujarati','Indian'],
  Oriya:['Odia','Noto Serif Oriya','Indian'],
  Gurmukhi:['Gurmukhi','Noto Serif Gurmukhi','Indian'],
  Sinhala:['Sinhala','Noto Serif Sinhala','Indian'],
  IAST:['IAST (Roman)','Noto Serif','Roman'],
  ISO:['ISO 15919 (Roman)','Noto Serif','Roman'],
  Sharada:['Śāradā','Noto Sans Sharada','Historic'],
  Modi:['Modi','Noto Sans Modi','Historic'],
  Siddham:['Siddham','Noto Sans Siddham','Historic'],
  Brahmi:['Brāhmī','Noto Sans Brahmi','Historic'],
  Tirhuta:['Tirhuta','Noto Sans Tirhuta','Historic'],
  Newa:['Newa','Noto Sans Newa','Historic'],
  Nandinagari:['Nandināgarī','Noto Sans Nandinagari','Historic'],
  Takri:['Ṭākrī','Noto Sans Takri','Historic'],
  Thai:['Thai','Noto Serif Thai','Southeast Asian and Tibetan'],
  Burmese:['Burmese','Noto Serif Myanmar','Southeast Asian and Tibetan'],
  Khmer:['Khmer','Noto Serif Khmer','Southeast Asian and Tibetan'],
  Tibetan:['Tibetan','Noto Serif Tibetan','Southeast Asian and Tibetan'],
};
// Accent marks per script, in match order: [mark, class]
const STD = [['\u1CDA','g'],['\u0951','r'],['\u0952','b']];
const ARROWS = [['↑↑','g'],['↑','r'],['↓','b']];
const ACCENTS = {
  Grantha:[['\u1CF4','r'],['\u0951','g'],['\u0952','b']],
  IAST:[['\u030E','g'],['\u030D','r'],['\u0331','b']],
  ISO:[['\u030E','g'],['\u030D','r'],['\u0331','b']],
};
for (const s of ['Sinhala','Siddham','Modi','Nandinagari','Tirhuta','Newa','Brahmi','Thai','Burmese','Khmer','Tibetan','Takri']) ACCENTS[s]=ARROWS;
const NAMES = {r:'Svarita (raised)', b:'Anudātta (lowered)', g:'Dīrgha svarita'};
const SIZES = [20,24,28,32,36,42,48];

// ---------- state ----------
const store = {
  get(k,d){ try{ const v=localStorage.getItem('vc.'+k); return v==null?d:JSON.parse(v); }catch{ return d; } },
  set(k,v){ try{ localStorage.setItem('vc.'+k, JSON.stringify(v)); }catch{} },
};
const st = {
  script: store.get('script','Devanagari'),
  mode: store.get('mode','marks'),
  size: store.get('size',3),
  bg: store.get('bg','auto'),
};
try{ const q=new URLSearchParams(location.search).get('script'); if(q && SCRIPTS[q]) st.script=q; }catch{}
if (!SCRIPTS[st.script]) st.script='Devanagari';
let INDEX=null, current=null, cache={};

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const acc = () => ACCENTS[st.script] || STD;

// ---------- fonts ----------
function applyFont(){
  const fam = SCRIPTS[st.script][1];
  const link = $('scriptfont');
  const url = fam==='Tiro Devanagari Sanskrit' ? '' : 'https://fonts.googleapis.com/css2?family='+fam.replace(/ /g,'+')+'&display=swap';
  if (link.getAttribute('href')!==url) link.setAttribute('href', url);
  document.documentElement.style.setProperty('--sf', `'${fam}'`);
  document.documentElement.style.setProperty('--fs', SIZES[st.size]+'px');
  document.documentElement.style.setProperty('--k', (SIZES[st.size]/32).toFixed(3));
}

// ---------- accent rendering ----------
// Fonts rarely carry the Vedic accent signs for every script, and browsers paint a
// combining sign in its letter's color. So for combining signs we remove them from
// the text and draw them ourselves on the syllable: a tick above for svarita, a bar
// below for anudātta, a double tick for dīrgha svarita. Spacing signs (the arrows
// some scripts use) are ordinary glyphs and are colored directly.
let seg=null; try{ seg=new Intl.Segmenter(undefined,{granularity:'grapheme'}); }catch{}
// Place each drawn mark just clear of its own syllable's ink, measured with canvas
// in the font actually used, so ticks never sit on top of matras or headstrokes.
const cv = document.createElement('canvas').getContext('2d');
const mcache = {};
function markPos(g){
  const fam = SCRIPTS[st.script][1], key = fam+'|'+g;
  if (key in mcache) return mcache[key];
  let s='';
  try{
    cv.font = `100px '${fam}', 'Tiro Devanagari Sanskrit', serif`;
    const m = cv.measureText(g);
    if (m.fontBoundingBoxAscent!=null && m.actualBoundingBoxAscent!=null){
      const top = (m.fontBoundingBoxAscent - m.actualBoundingBoxAscent)/100 - 0.31;
      const bot = (m.fontBoundingBoxDescent - m.actualBoundingBoxDescent)/100 - 0.14;
      s = ` style="--mt:${top.toFixed(3)}em;--mb:${bot.toFixed(3)}em"`;
    }
  }catch{}
  return mcache[key]=s;
}
async function fontsReady(sample){
  const fam = SCRIPTS[st.script][1];
  try{ await Promise.race([document.fonts.load(`30px '${fam}'`, sample), new Promise(r=>setTimeout(r,4000))]); }catch{}
  for (const k in mcache) delete mcache[k];
}
const graphemes = t => seg ? [...seg.segment(t)].map(x=>x.segment) : [...t];
function render(text, mode=st.mode){
  const marks = acc();
  if (mode==='hide'){
    let t=text; for (const [m] of marks) t=t.split(m).join(''); return esc(t);
  }
  if (marks===ARROWS){
    const parts=graphemes(text).map(t=>({t,c:''}));
    parts.forEach((p,i)=>{
      const hit = marks.find(([m])=>p.t.startsWith(m));
      if (!hit) return;
      p.c='m '+hit[1];
      if (mode==='syll' && i>0 && !/\s/.test(parts[i-1].t)) parts[i-1].c='s '+hit[1];
    });
    return parts.map(p=>p.c?`<i class="${p.c}">${esc(p.t)}</i>`:esc(p.t)).join('');
  }
  let out='';
  for (const g of graphemes(text)){
    let bare=g, cls='';
    for (const [m,c] of marks){ if (bare.includes(m)){ bare=bare.split(m).join(''); if(!cls.includes(c)) cls+=' '+c; } }
    out += cls ? `<i class="k${cls}"${markPos(bare)}>${esc(bare)}</i>` : esc(g);
  }
  return out;
}

function legendHTML(){
  if (acc()!==ARROWS) return [["r","Svarita (raised)"],["b","Anudātta (lowered)"],["g","Dīrgha svarita"]].map(([c,n])=>`<span><b><i class="k ${c}">&nbsp;&nbsp;</i></b>${n}</span>`).join("");
  return acc().map(([m,c])=>`<span><b class="m ${c}">${/[↑↓]/.test(m)?m:'◌'+m}</b>${NAMES[c]}</span>`).join('');
}

// ---------- data ----------
// chant files carry the build version, so a cached copy from an older build is never mixed
// with a newer chant list
const dataURL = sc => `data/${sc}.json?v=${(INDEX&&INDEX.version)||'0'}`;
async function getJSON(url){
  if (cache[url]) return cache[url];
  const r = await fetch(url); if(!r.ok) throw new Error(r.status+' '+url);
  return cache[url] = await r.json();
}

// ---------- home ----------
function scriptOptions(){
  const groups={};
  for (const [k,[label,,g]] of Object.entries(SCRIPTS)) (groups[g]??=[]).push(`<option value="${k}">${esc(label)}</option>`);
  $('script').innerHTML = Object.entries(groups).map(([g,o])=>`<optgroup label="${esc(g)}">${o.join('')}</optgroup>`).join('');
  $('script').value = st.script;
}

async function showHome(){
  await fontsReady(INDEX.chants.map(c=>c.previews[st.script]).join(' '));
  $('reader').hidden=true; $('home').hidden=false; current=null;
  document.title='Vedic Chants';
  const roman = SCRIPTS[st.script][2]==='Roman';
  const rud = INDEX.chants.find(c=>c.slug==='rudram');
  $('sample').innerHTML = `<div class="cap">Śrī Rudram, opening line</div><div class="ln ${roman?'lt':''}">${render(rud.previews[st.script],'marks')}</div><div class="ln ${roman?'lt':''}" style="font-size:.8em">${render(INDEX.chants.find(c=>c.slug==='durgasuktam').previews[st.script],'marks')}</div>`;
  $('homelegend').innerHTML = legendHTML();
  const groups={};
  for (const c of INDEX.chants) (groups[c.group]??=[]).push(c);
  $('groups').innerHTML = Object.entries(groups).map(([g,cs])=>`<h2>${esc(g)}</h2><div class="grid">${cs.map(c=>`
    <a class="card" href="#${c.slug}">
      <span class="nt">${render(c.titles[st.script],'hide')}</span>
      <span class="en">${esc(c.name)}</span>
      <span class="bl">${esc(c.blurb)}</span>
      <span class="meta">${c.lines} lines${c.sections?` · ${c.sections} sections`:''}${c.accents?` · ${c.accents.toLocaleString()} accent marks`:''}</span>
    </a>`).join('')}</div>`).join('');
  const last = store.get('last',null);
  const lc = last && INDEX.chants.find(c=>c.slug===last.slug);
  $('resume').innerHTML = lc ? `<div class="resume">Continue where you left off: <a href="#${lc.slug}">${esc(lc.name)}</a></div>` : '';
  window.scrollTo(0,0);
}

// ---------- reader ----------
async function showChant(slug, keepPos){
  const meta = INDEX.chants.find(c=>c.slug===slug);
  if (!meta){ location.hash=''; return; }
  $('home').hidden=true; $('loading').hidden=false;
  let data;
  try{
    data = (await getJSON(dataURL(st.script)))[slug];
    if (!data){ // stale copy: fetch a fresh one once
      const u = dataURL(st.script)+'&t='+Date.now(); delete cache[dataURL(st.script)];
      data = (cache[dataURL(st.script)] = await getJSON(u))[slug];
    }
    if (!data) throw new Error('missing '+slug);
  }
  catch(e){ $('loading').textContent='Could not load this chant. Please check your connection and reload.'; return; }
  await fontsReady(data.title + data.rows.slice(0,40).map(r=>r[1]).join(' '));
  $('loading').hidden=true; $('reader').hidden=false;
  current = slug;
  document.title = meta.name+' · Vedic Chants';
  const roman = SCRIPTS[st.script][2]==='Roman';
  const text=$('text');
  text.classList.toggle('plain', st.mode==='plain');
  text.dataset.script = st.script;
  text.classList.toggle('syll', st.mode==='syll');
  let html=`<h1 class="ttl ${roman?'lt':''}">${render(data.title,'hide')}</h1><p class="sub">${esc(meta.name)} · ${esc(SCRIPTS[st.script][0])}</p>`;
  const toc=[];
  data.rows.forEach(([t,s,f],i)=>{
    if (t[0]==='h'){
      const lvl=Math.min(4,Math.max(2,+t[1]));
      toc.push([i,s]);
      html+=`<h${lvl} id="r${i}" class="${roman?'lt':''}"><span>${render(s,'hide')}</span><button data-copy="${i}" aria-label="Copy this section">Copy</button></h${lvl}>`;
    } else {
      html+=`<p id="r${i}" class="${f||''} ${roman&&f!=='n'?'lt':''}">${render(s)}</p>`;
    }
  });
  text.innerHTML = html;
  $('toc').innerHTML = toc.map(([i,s])=>`<a href="#${slug}" data-go="${i}">${render(s,'hide')}</a>`).join('');
  store.set('last',{slug});
  const pos = store.get('pos.'+slug, null);
  requestAnimationFrame(()=>{
    if (keepPos!=null && $('r'+keepPos)) jump(keepPos,false);
    else if (keepPos==null && pos && $('r'+pos)) jump(pos,false);
    else window.scrollTo(0,0);
  });
}

function jump(i, smooth=true){
  const el=$('r'+i); if(!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - document.querySelector('.bar').offsetHeight - 8;
  window.scrollTo({top:y, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth':'auto'});
}

function topRow(){
  const barH=document.querySelector('.bar').offsetHeight;
  for (const el of $('text').querySelectorAll('[id^=r]')){
    if (el.getBoundingClientRect().bottom > barH+4) return +el.id.slice(1);
  }
  return null;
}

let scrollT=null;
function onScroll(){
  if (!current) return;
  clearTimeout(scrollT);
  scrollT=setTimeout(()=>{
    const r=topRow(); if (r==null) return;
    store.set('pos.'+current, r);
    // highlight the current section chip
    let on=null;
    for (const a of $('toc').querySelectorAll('a')) if (+a.dataset.go<=r) on=a;
    for (const a of $('toc').querySelectorAll('a.on')) if (a!==on) a.classList.remove('on');
    if (on && !on.classList.contains('on')){ on.classList.add('on'); on.scrollIntoView({block:'nearest',inline:'center'}); }
  },120);
}

function toast(msg){
  const t=document.createElement('div'); t.className='toast'; t.textContent=msg; document.body.append(t);
  setTimeout(()=>t.remove(),1800);
}

async function copySection(i){
  const data = (await getJSON(dataURL(st.script)))[current];
  const rows=data.rows; const out=[rows[i][1]];
  for (let k=i+1;k<rows.length && rows[k][0][0]!=='h';k++) out.push(rows[k][1]);
  try{ await navigator.clipboard.writeText(out.join('\n')); toast('Section copied'); }
  catch{ toast('Copy is not allowed here'); }
}

// ---------- routing & events ----------
function route(){
  const h = decodeURIComponent(location.hash.slice(1));
  if (h && INDEX.chants.some(c=>c.slug===h)) showChant(h);
  else showHome();
}

function rerender(){
  applyFont();
  if (current) showChant(current, topRow()); else showHome();
}

$('script').addEventListener('change', e=>{ st.script=e.target.value; store.set('script',st.script); rerender(); });
function applyBg(){
  if (st.bg && st.bg!=='auto') document.documentElement.dataset.bg=st.bg; else delete document.documentElement.dataset.bg;
  $('bg').value=$('bg2').value=st.bg||'auto';
}
applyBg();
for (const id of ['bg','bg2']) $(id).addEventListener('change', e=>{ st.bg=e.target.value; store.set('bg',st.bg); applyBg(); });
$('mode').addEventListener('change', e=>{ st.mode=e.target.value; store.set('mode',st.mode); rerender(); });
// text size buttons on the home screen and in the reader
document.addEventListener('click', e=>{
  const b=e.target.closest('[data-size]'); if(!b) return;
  const n=Math.max(0,Math.min(SIZES.length-1,st.size+ +b.dataset.size)); if(n===st.size) return;
  const r=current && !$('reader').hidden ? topRow() : null;
  st.size=n; store.set('size',st.size); applyFont(); if(r!=null) jump(r,false);
});
$('toc').addEventListener('click', e=>{ const a=e.target.closest('[data-go]'); if(!a) return; e.preventDefault(); jump(+a.dataset.go); });
$('text').addEventListener('click', e=>{ const b=e.target.closest('[data-copy]'); if(b) copySection(+b.dataset.copy); });
addEventListener('scroll', onScroll, {passive:true});
addEventListener('hashchange', route);
addEventListener('keydown', e=>{
  if (!current || e.target.matches('select,input,textarea')) return;
  const links=[...$('toc').querySelectorAll('a')]; if(!links.length) return;
  const r=topRow()??0;
  if (e.key===']'){ const n=links.find(a=>+a.dataset.go>r); if(n) jump(+n.dataset.go); }
  if (e.key==='['){ const p=links.filter(a=>+a.dataset.go<r).pop(); if(p) jump(+p.dataset.go); }
});

scriptOptions();
$('mode').value = st.mode;
applyFont();
// shared with pdf.js
window.VC = { st, SCRIPTS, ARROWS, graphemes, getJSON, toast, acc: () => acc(),
  dataURL, get current(){ return current; }, get INDEX(){ return INDEX; } };

getJSON('data/index.json?t='+Date.now()).then(d=>{ INDEX=d; $('loading').hidden=true; route(); })
  .catch(()=>{ $('loading').textContent='Could not load the chant list. Please reload the page.'; });
}
