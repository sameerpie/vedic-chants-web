{
// Builds a PDF of the open chant in the chosen script. Each A4 page is drawn on a
// canvas with the browser's own text shaping (so every Indic script renders
// correctly), the svara marks drawn in their colors, and a "Mamillasoft Tech"
// signature in the footer of every page. The canvases go into a PDF with jsPDF.
const JSPDF = 'lib/jspdf.umd.min.js';
const SIGN = 'Mamillasoft Tech';
const W = 1240, H = 1754;            // A4 at 150 dpi
const M = 112, TOP = 120, FOOT = 120; // margins
const CW = W - 2*M;
const COL = { r:'#d1261f', b:'#1c4fd6', g:'#3a9a0f', ink:'#1d1a2e', mute:'#5d5873', band:'#221d45', gold:'#f4a51c', line:'#e6e3ee' };
const UI = "Outfit, system-ui, sans-serif";

let libP = null;
function loadLib(){
  if (window.jspdf) return Promise.resolve();
  return libP ||= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = JSPDF; s.onload = ok; s.onerror = () => { libP = null; no(new Error('lib')); };
    document.head.appendChild(s);
  });
}

let dl = null;
try { window.claude?.use?.('downloads').then(d => { dl = d; }).catch(() => {}); } catch {}

async function save(name, blob){
  if (dl){
    try { await dl.save({ filename: name, data: blob }); return 'saved'; }
    catch (e) { if (e && e.code === 'declined') return 'declined'; if (e && e.code === 'rate_limited') return 'busy'; }
  }
  // Outside Claude (the GitHub copy) a normal download link works.
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'saved';
}

// Split a line of text into words; each word becomes {text, marks:[{pre, g, c}]}
// where marks give the bare prefix before the syllable, the syllable, and the color.
function words(s, mode){
  const VC = window.VC, marks = VC.acc(), arrows = marks === VC.ARROWS;
  return s.split(/ +/).filter(Boolean).map(w => {
    if (mode === 'hide'){ let t = w; for (const [m] of marks) t = t.split(m).join(''); return { text: t, marks: [], runs: null }; }
    if (arrows){
      // arrows are spacing glyphs: draw them as colored runs
      const runs = []; let rest = w;
      while (rest){
        const hit = marks.map(([m, c]) => [rest.indexOf(m), m, c]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0] || b[1].length - a[1].length)[0];
        if (!hit){ runs.push([rest, '']); break; }
        if (hit[0]) runs.push([rest.slice(0, hit[0]), '']);
        if (mode === 'syll' && runs.length && !runs[runs.length - 1][1]){
          // color the syllable the arrow belongs to, like the screen does
          const prev = runs.pop(), gs = VC.graphemes(prev[0]), last = gs.pop();
          if (gs.length) runs.push([gs.join(''), '']);
          runs.push([last, hit[2]]);
        }
        runs.push([hit[1], hit[2]]); rest = rest.slice(hit[0] + hit[1].length);
      }
      return { text: runs.map(r => r[0]).join(''), marks: [], runs };
    }
    let bare = '', ms = [];
    for (const g of VC.graphemes(w)){
      let b = g, cs = [];
      for (const [m, c] of marks) if (b.includes(m)){ b = b.split(m).join(''); cs.push(c); }
      for (const c of cs) ms.push({ pre: bare, g: b, c });
      bare += b;
    }
    return { text: bare, marks: ms, runs: null };
  });
}

function wrap(ctx, ws, width){
  const sp = ctx.measureText(' ').width, lines = []; let cur = [], x = 0;
  for (const w of ws){
    w.w = ctx.measureText(w.text).width;
    if (cur.length && x + sp + w.w > width){ lines.push(cur); cur = []; x = 0; }
    x += (cur.length ? sp : 0) + w.w; cur.push(w);
  }
  if (cur.length) lines.push(cur);
  return { lines, sp };
}

function drawWords(ctx, line, x, y, sp, size, mode){
  for (const w of line){
    if (w.runs){
      let xx = x;
      for (const [t, c] of w.runs){ ctx.fillStyle = c && mode !== 'plain' ? COL[c] : COL.ink; ctx.fillText(t, xx, y); xx += ctx.measureText(t).width; }
    } else {
      ctx.fillStyle = COL.ink; ctx.fillText(w.text, x, y);
      if (mode === 'syll'){
        // repaint the whole word in color, clipped to the accented syllable,
        // so conjuncts keep their shaping
        const done = new Set();
        for (const m of w.marks){
          if (done.has(m.pre)) continue; done.add(m.pre);
          const a = ctx.measureText(m.pre).width, b = ctx.measureText(m.pre + m.g).width;
          ctx.save(); ctx.beginPath(); ctx.rect(x + a, y - size * 2, b - a, size * 3); ctx.clip();
          ctx.fillStyle = COL[m.c]; ctx.fillText(w.text, x, y); ctx.restore();
        }
      }
      for (const m of w.marks){
        const a = ctx.measureText(m.pre).width, gm = ctx.measureText(m.pre + m.g), b = gm.width;
        const solo = ctx.measureText(m.g);
        const cx = x + (a + b) / 2, gw = Math.max(b - a, size * .3);
        ctx.fillStyle = mode === 'plain' ? COL.ink : COL[m.c];
        const t = size * .07, h = size * .26;
        if (m.c === 'b'){
          const yb = y + (solo.actualBoundingBoxDescent || 0) + size * .1;
          ctx.fillRect(cx - gw * .4, yb, gw * .8, t);
        } else {
          const yt = y - (solo.actualBoundingBoxAscent || size * .7) - size * .22 - h;
          if (m.c === 'r') ctx.fillRect(cx - t / 2, yt, t, h);
          else { ctx.fillRect(cx - size * .12, yt, t, h); ctx.fillRect(cx + size * .12 - t, yt, t, h); }
        }
      }
    }
    x += w.w + sp;
  }
}

async function build(){
  const VC = window.VC, st = VC.st, slug = VC.current;
  const meta = VC.INDEX.chants.find(c => c.slug === slug);
  const data = (await VC.getJSON(`data/${st.script}.json`))[slug];
  const fam = VC.SCRIPTS[st.script][1], roman = VC.SCRIPTS[st.script][2] === 'Roman';
  const mode = st.mode;
  const F = (px, w = '') => `${w} ${px}px '${fam}', 'Tiro Devanagari Sanskrit', serif`.trim();
  const BODY = roman ? 27 : 30, LH = roman ? 1.7 : 1.85, HS = roman ? 34 : 38;
  const all = data.title + ' ' + data.rows.map(r => r[1]).join(' ');
  try { await Promise.race([Promise.all([document.fonts.load(F(BODY), all), document.fonts.load(`16px ${UI}`)]), new Promise(r => setTimeout(r, 8000))]); } catch {}

  const pages = []; let ctx, y;
  const newPage = () => {
    // a page break can come mid-paragraph: carry the text font over to the new canvas
    const keep = ctx && ctx.font;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'alphabetic'; pages.push(c); y = TOP;
    if (pages.length > 1){
      ctx.font = `500 20px ${UI}`; ctx.fillStyle = COL.mute; ctx.fillText(meta.name, M, 72);
      ctx.fillStyle = COL.line; ctx.fillRect(M, 88, CW, 2); y = TOP + 20;
    }
    if (keep) ctx.font = keep;
  };
  const room = need => { if (y + need > H - FOOT - 20) newPage(); };

  newPage();
  // title block
  ctx.fillStyle = COL.band; ctx.fillRect(0, 0, W, 16);
  ctx.font = F(roman ? 54 : 60); ctx.fillStyle = COL.ink;
  let t = data.title; for (const [m] of VC.acc()) t = t.split(m).join('');
  const tl = wrap(ctx, t.split(' ').map(x => ({ text: x, marks: [], runs: null })), CW);
  y = TOP + 40;
  for (const l of tl.lines){ drawWords(ctx, l, M, y, tl.sp, 60, 'hide'); y += 76; }
  ctx.font = `20px ${UI}`; ctx.fillStyle = COL.mute;
  ctx.fillText(`${meta.name} · ${VC.SCRIPTS[st.script][0]}`, M, y - 18);
  y += 6; ctx.fillStyle = COL.gold; ctx.fillRect(M, y, 90, 5); y += 70;

  for (const [type, s, flag] of data.rows){
    if (type[0] === 'h'){
      const size = type === 'h2' || type === 'h1' ? HS : HS - 6;
      ctx.font = F(size);
      const { lines, sp } = wrap(ctx, words(s, 'hide'), CW);
      room(size * 1.6 * lines.length + BODY * LH * 2);
      y += size * 1.1;
      for (const l of lines){ ctx.fillStyle = COL.band; drawWords(ctx, l, M, y, sp, size, 'hide'); y += size * 1.45; }
      y += size * .25;
      continue;
    }
    const note = flag === 'n', size = note ? Math.round(BODY * .78) : BODY;
    ctx.font = F(size);
    const { lines, sp } = wrap(ctx, words(s, note ? 'hide' : mode), CW);
    for (const l of lines){
      room(size * LH);
      if (note){ ctx.fillStyle = COL.mute; ctx.fillText(l.map(w => w.text).join(' '), M, y + size); }
      else drawWords(ctx, l, M, y + size, sp, size, mode);
      y += size * LH;
    }
    y += flag === 'e' ? size * .8 : size * .35;
  }

  // footer with signature on every page
  const n = pages.length;
  pages.forEach((c, i) => {
    const x = c.getContext('2d'), fy = H - 70;
    x.fillStyle = COL.line; x.fillRect(M, fy - 34, CW, 2);
    x.fillStyle = COL.gold; x.beginPath(); x.arc(M + 7, fy - 7, 7, 0, 7); x.fill();
    x.font = `600 22px ${UI}`; x.fillStyle = COL.band; x.fillText(SIGN, M + 24, fy);
    x.font = `20px ${UI}`; x.fillStyle = COL.mute; x.textAlign = 'right';
    x.fillText(`${i + 1} / ${n}`, W - M, fy); x.textAlign = 'left';
  });

  await loadLib();
  const pdf = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4', compress: true });
  pdf.setProperties({ title: meta.name, author: SIGN, creator: SIGN, subject: `${meta.name} (${VC.SCRIPTS[st.script][0]})` });
  pages.forEach((c, i) => {
    if (i) pdf.addPage();
    pdf.addImage(c.toDataURL('image/jpeg', .86), 'JPEG', 0, 0, 595.28, 841.89, undefined, 'FAST');
  });
  return { blob: pdf.output('blob'), name: `${meta.name} - ${st.script}.pdf`.replace(/[\\/:*?"<>|]/g, '') };
}

const btn = document.getElementById('pdf');
btn.addEventListener('click', async () => {
  if (btn.disabled) return;
  const label = btn.textContent; btn.disabled = true; btn.textContent = 'Making PDF…';
  try {
    const { blob, name } = await build();
    const r = await save(name, blob);
    window.VC.toast(r === 'saved' ? 'PDF ready' : r === 'busy' ? 'A save is already open' : 'Download cancelled');
  } catch (e) {
    console.error(e);
    window.VC.toast('Could not make the PDF. Please try again.');
  } finally { btn.disabled = false; btn.textContent = label; }
});
window.VCpdf = build; // for testing
}
