// Belgeler: PDF, DOCX ve TXT okuma, metin düzenleyici, PDF ve DOCX dışa aktarma
// Blok biçimi: {h: başlık mı, a: 'l' | 'c' | 'r' | 'j', r: [{s: metin, b, i, u}]}
const blk = (s, a = 'j', head = false, b = false) => ({ h: head, a, r: [{ s: String(s ?? ''), ...(b ? { b: true } : {}) }] });
const blocksText = b => (b || []).map(x => x.r.map(r => r.s).join('')).join('\n');
// Ek alanlar: img (fotoğraf kaydı), tab ve ind (mm), kn (sonraki satırla kalsın)
const extra = x => ({ ...(x.img ? { img: String(x.img) } : {}), ...(num(x.tab) ? { tab: num(x.tab) } : {}), ...(num(x.ind) ? { ind: num(x.ind) } : {}), ...(x.kn ? { kn: true } : {}), ...(x.pb ? { pb: true } : {}) });
const cleanBlocks = a => (Array.isArray(a) ? a : []).slice(0, 3000).map(x => ({ ...extra(x), h: !!x.h, a: ['l', 'c', 'r', 'j'].includes(x.a) ? x.a : 'j', r: (Array.isArray(x.r) ? x.r : [{ s: x.s, b: x.b }]).map(r => ({ s: String(r.s ?? ''), ...(r.b ? { b: true } : {}), ...(r.i ? { i: true } : {}), ...(r.u ? { u: true } : {}) })) }));
const MAXTEXT = 100000;

// ---- Okuma ----
async function readDocx(file) {
  await lib(LIB.zip);
  let xml; try { const z = await JSZip.loadAsync(file); xml = await z.file('word/document.xml').async('string'); } catch { throw new Error('DOCX dosyası açılamadı. Dosya bozuk ya da parola korumalı olabilir.'); }
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', d = new DOMParser().parseFromString(xml, 'application/xml'), kid = (e, n) => [...(e?.children || [])].find(x => x.localName === n && x.namespaceURI === W), val = e => e?.getAttributeNS(W, 'val');
  const on = e => e && !['0', 'false', 'none'].includes(val(e));
  return [...d.getElementsByTagNameNS(W, 'p')].map(p => {
    const pr = kid(p, 'pPr'), jc = val(kid(pr, 'jc')), st = val(kid(pr, 'pStyle')) || '';
    const r = [...p.getElementsByTagNameNS(W, 'r')].filter(x => { let e = x.parentElement; while (e && e.localName !== 'p') e = e.parentElement; return e === p; }).map(x => {
      const rp = kid(x, 'rPr'), s = [...x.children].map(t => t.localName === 't' ? t.textContent : t.localName === 'tab' ? '\t' : t.localName === 'br' ? '\n' : '').join('');
      return { s, ...(on(kid(rp, 'b')) ? { b: true } : {}), ...(on(kid(rp, 'i')) ? { i: true } : {}), ...(on(kid(rp, 'u')) ? { u: true } : {}) };
    }).filter(x => x.s);
    return { h: /^(heading|balk|title|konu)/i.test(st), a: { center: 'c', right: 'r', end: 'r', both: 'j' }[jc] || 'l', r: r.length ? r : [{ s: '' }] };
  });
}
async function readPdf(file) {
  await lib(LIB.read);
  pdfjsLib.GlobalWorkerOptions.workerSrc = CDN + 'pdf.js/3.11.174/pdf.worker.min.js';
  let pdf; try { pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise; } catch (e) { throw new Error(e?.name === 'PasswordException' ? 'PDF parola korumalı. Parolasız kopyasını yükleyin.' : 'PDF açılamadı.'); }
  const out = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const pg = await pdf.getPage(n), W = pg.getViewport({ scale: 1 }).width, tc = await pg.getTextContent(), rows = [];
    for (const t of tc.items) { if (!t.str) continue; const x = t.transform[4], y = t.transform[5]; const last = rows.at(-1); if (last && Math.abs(last.y - y) < 3) { if (x - last.x2 > 1.5 && !last.s.endsWith(' ') && !t.str.startsWith(' ')) last.s += ' '; last.s += t.str; last.x2 = x + t.width; } else rows.push({ y, x1: x, x2: x + t.width, s: t.str }); }
    const min = Math.min(...rows.map(r => r.x1)), max = Math.max(...rows.map(r => r.x2));
    let para = null, prevY = null;
    for (const r of rows) {
      if (!r.s.trim()) continue;
      const L = r.x1 - min, R = max - r.x2, center = L > 25 && Math.abs((r.x1 + r.x2) / 2 - W / 2) < 18, right = L > 120 && R < 12 && !center, gap = prevY == null ? 99 : Math.abs(prevY - r.y);
      if (para && !center && !right && para.a === 'j' && para.full && gap < 24) para.r[0].s += (para.r[0].s.endsWith('-') ? '' : ' ') + r.s.trim();
      else { para = blk(r.s.trim(), center ? 'c' : right ? 'r' : 'j'); out.push(para); }
      para.full = R < 40; prevY = r.y;
    }
  }
  out.forEach(b => delete b.full);
  return out;
}
// UDF (UYAP): zip içinde content.xml. Metin tek havuzdadır, öğeler startOffset ve length ile ona bakar
async function readUdf(file) {
  await lib(LIB.zip);
  let xml; try { xml = await (await JSZip.loadAsync(file)).file('content.xml').async('string'); } catch { throw new Error('UDF dosyası açılamadı. Dosya bozuk olabilir, UYAP Doküman Editörü ile açılıp açılmadığını deneyin.'); }
  const root = new DOMParser().parseFromString(xml, 'application/xml').documentElement, kid = (e, n) => [...(e?.children || [])].find(x => x.localName === n), body = kid(root, 'elements');
  if (root.localName !== 'template' || !body) throw new Error('UDF dosyasının içeriği tanınmadı.');
  const pool = [...(kid(root, 'content')?.textContent || '')], out = [], yes = (e, k) => e.getAttribute(k) === 'true';
  const para = p => {
    const r = []; for (const e of p.children) { if (e.localName === 'image') continue; const a = +e.getAttribute('startOffset'), n = +e.getAttribute('length'); if (!(n > 0) || !(a >= 0)) continue; const s = e.localName === 'tab' ? '\t' : pool.slice(a, a + n).join('').replace(/[\u200b\ufffc]/g, '').replace(/\n+$/, ''); if (s) r.push({ s, ...(yes(e, 'bold') ? { b: true } : {}), ...(yes(e, 'italic') ? { i: true } : {}), ...(yes(e, 'underline') ? { u: true } : {}) }); }
    out.push({ h: false, a: ['l', 'c', 'r', 'j'][+p.getAttribute('Alignment')] || 'l', r: r.length ? r : [{ s: '' }] });
  };
  (function walk(e) { for (const x of e.children) { if (x.localName === 'paragraph') para(x); else if (!/^(header|footer)$/.test(x.localName)) walk(x); } })(body);
  return out;
}
async function readTxt(file) {
  const buf = await file.arrayBuffer(); let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('windows-1254').decode(buf); }
  return t.replace(/\r/g, '').split('\n').map(s => blk(s, 'l'));
}
async function readDoc(file) {
  const e = file.name.split('.').pop().toLowerCase();
  if (!['pdf', 'docx', 'udf', 'txt'].includes(e)) throw new Error('Yalnızca PDF, DOCX, UDF ve TXT yüklenebilir: ' + file.name);
  return e === 'pdf' ? readPdf(file) : e === 'docx' ? readDocx(file) : e === 'udf' ? readUdf(file) : readTxt(file);
}
// Örnek belgenin düzenini asistana anlatmak için satır başı işaretleri
const layoutText = b => b.map(x => { const s = x.r.map(r => r.s).join(''); return s.trim() ? `[${x.h ? 'BAŞLIK ' : ''}${{ l: 'SOL', c: 'ORTA', r: 'SAĞ', j: 'İKİ YANA' }[x.a]}${x.r.every(r => r.b || !r.s.trim()) ? ' KALIN' : ''}] ${s}` : '[BOŞ SATIR]'; }).join('\n');

// ---- Düzenleyici ----
const AL = { l: 'left', c: 'center', r: 'right', j: 'justify' };
const blockEl = b => b.img ? h('figure', { contenteditable: 'false', 'data-img': b.img, style: 'margin:0 0 .8em' }, photoImg(b.img)) : h(b.h ? 'h2' : 'p', { 'data-tab': b.tab, 'data-ind': b.ind, 'data-kn': b.kn ? 1 : null, 'data-pb': b.pb ? 1 : null, style: (b.pb ? 'border-top:2px dashed #9aa3bd;padding-top:18px;margin-top:26px;' : '') + 'text-align:' + AL[b.a] + (b.tab ? `;tab-size:min(${b.tab}mm,54cqi)` : '') + (b.ind ? `;padding-left:min(${b.ind}mm,54cqi);text-indent:max(-${b.ind}mm,-54cqi)` : '') }, b.r.map(r => { let e = document.createTextNode(r.s); if (!r.s) return h('br'); for (const [k, t] of [['u', 'u'], ['i', 'i'], ['b', 'b']]) if (r[k]) e = h(t, {}, e); return e; }));
function domBlocks(root) {
  const out = []; let cur = null;
  const BLOCK = /^(P|DIV|H[1-6]|LI|BLOCKQUOTE|UL|OL)$/;
  const open = e => { const t = e.closest('p,div:not(.ed),h1,h2,h3,li') || e, a = getComputedStyle(t).textAlign; cur = { ...extra(t.dataset), h: /^H/.test(t.tagName), a: { center: 'c', right: 'r', end: 'r', justify: 'j' }[a] || 'l', r: [] }; out.push(cur); };
  (function walk(n, f) {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) { if (!cur) open(n); if (c.data) { const s = c.data.replace(/\u00a0/g, ' '), l = cur.r.at(-1); if (l && !!l.b === !!f.b && !!l.i === !!f.i && !!l.u === !!f.u) l.s += s; else cur.r.push({ s, ...f }); } }
      else if (c.nodeType === 1) {
        if (c.dataset.img) { out.push({ h: false, a: 'c', r: [{ s: '' }], img: c.dataset.img }); cur = null; continue; }
        if (c.tagName === 'BR') { if (!cur) open(n); else if (c.nextSibling) cur.r.push({ s: '\n', ...f }); continue; }
        if (BLOCK.test(c.tagName)) { cur = null; if (!/^(UL|OL)$/.test(c.tagName) && ![...c.children].some(x => BLOCK.test(x.tagName))) open(c); walk(c, f); cur = null; continue; }
        const g = { ...f }, w = c.style.fontWeight; if (/^(B|STRONG)$/.test(c.tagName) || w === 'bold' || +w >= 600) g.b = true; else if (w === 'normal' || w === '400') delete g.b;
        if (/^(I|EM)$/.test(c.tagName) || c.style.fontStyle === 'italic') g.i = true; if (c.tagName === 'U' || /underline/.test(c.style.textDecoration)) g.u = true; walk(c, g);
      }
    }
  })(root, {});
  out.forEach(b => { if (!b.r.length) b.r = [{ s: '' }]; });
  return out;
}
const MISS = /\[(EKSİK|DOĞRULANACAK|ÇELİŞKİ)[^\]]*\]/g;
function markMissing(ed) {
  if (!window.CSS?.highlights) return; const rs = [], w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) for (const m of w.currentNode.data.matchAll(MISS)) { const r = new Range(); r.setStart(w.currentNode, m.index); r.setEnd(w.currentNode, m.index + m[0].length); rs.push(r); }
  CSS.highlights.set('eksik', new Highlight(...rs));
}

// ---- Dışa aktarma ----
const FOOT = 'TASLAK · Yetkili kişinin kontrolünden geçmeden resmî belge olarak kullanılamaz';
async function pdfDoc(land) {
  await Promise.all([lib(LIB.pdf), lib('yazi.js')]);
  const d = new jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: land ? 'landscape' : 'portrait', compress: true });
  for (const s of ['normal', 'bold', 'italic']) { d.addFileToVFS(s + '.ttf', YAZI[s]); d.addFont(s + '.ttf', 'Yazi', s); }
  d.setFont('Yazi', 'normal'); return d;
}
function stamp(d, head) {
  const N = d.getNumberOfPages(), W = d.internal.pageSize.getWidth(), H = d.internal.pageSize.getHeight();
  for (let i = 1; i <= N; i++) {
    d.setPage(i); d.setFont('Yazi', 'bold').setFontSize(10).setTextColor(192, 21, 40); d.text('TASLAK', W / 2, 9, { align: 'center' }); d.setFont('Yazi', 'normal').setFontSize(9); d.text(FOOT, 20, H - 8);
    if (head) { d.setTextColor(17, 17, 17).setFontSize(11); d.text(head.l.slice(0, 70), 20, 16); d.text(head.r.slice(0, 40), W - 13, 16, { align: 'right' }); d.setDrawColor(17, 17, 17).setLineWidth(.2); d.line(20, 17.5, W - 13, 17.5); }
    d.setFontSize(9).setTextColor(17, 17, 17); d.text(i + ' / ' + N, W - 13, H - 8, { align: 'right' });
  }
}
async function draftPdf(blocks, opt = {}) {
  const d = await pdfDoc(), X = opt.head ? 20 : 25, W = opt.head ? 177 : 165, TOP = 23, BOT = 280; let y = TOP;
  const water = () => { d.setFont('Yazi', 'bold').setFontSize(110).setTextColor(250, 232, 234); d.text('TASLAK', 52, 205, { angle: 50 }); }, page = () => { d.addPage(); y = TOP; water(); };
  water();
  for (const [bi, b] of blocks.entries()) {
    if (b.pb && y > TOP) page();
    if (b.kn) { let j = bi + 1; while (blocks[j]?.kn) j++; if (blocks[j]?.img && y + 125 > BOT && y > TOP) page(); }
    if (b.img) {
      let r; try { r = await photoRender(b.img); } catch { r = null; }
      if (!r) { d.setFont('Yazi', 'normal').setFontSize(12).setTextColor(17, 17, 17); y += 6; d.text('[EKSİK: fotoğraf açılamadı]', X, y); y += 3; continue; }
      const k = Math.min(W / r.w, 105 / r.h), w = r.w * k, H = r.h * k; if (y + H + 4 > BOT) page();
      d.addImage(new Uint8Array(await r.blob.arrayBuffer()), r.png ? 'PNG' : 'JPEG', X + (W - w) / 2, y + 2, w, H, undefined, 'FAST'); y += H + 6; continue;
    }
    const size = b.h ? 13 : 12, lh = size * .3528 * (opt.head ? 1.22 : 1.4), tab = b.tab || 30, ind = b.ind || 0; d.setFontSize(size);
    const words = [];
    for (const r of b.r) { const st = r.b || b.h ? 'bold' : r.i ? 'italic' : 'normal'; for (const t of r.s.split(/(\n|\t| +)/)) if (t) words.push({ t, st, u: r.u }); }
    const wid = w => { d.setFont('Yazi', w.st).setFontSize(size); return d.getTextWidth(w.t); };
    const lines = [Object.assign([], { off: 0 })]; let x = 0; const nl = () => { lines.push(Object.assign([], { off: ind })); x = ind; };
    for (let w of words) {
      const ln = lines.at(-1); if (w.t === '\n') { ln.brk = true; nl(); continue; }
      let L = w.t === '\t' ? tab - x % tab : wid(w); if (x + L > W + .01 && w.t.trim() && ln.length) nl();
      while (x + L > W + .01 && w.t.length > 1) { let n = w.t.length; while (n > 1 && x + wid({ ...w, t: w.t.slice(0, n) }) > W) n--; const q = { ...w, t: w.t.slice(0, n) }; lines.at(-1).push({ ...q, w: wid(q) }); nl(); w = { ...w, t: w.t.slice(n) }; L = wid(w); }
      if (!lines.at(-1).length && lines.length > 1 && /^ +$/.test(w.t)) continue; lines.at(-1).push({ ...w, w: L }); x += L;
    }
    if ((b.h || b.kn) && y + lh * 3 > BOT) { page(); d.setFontSize(size); }
    lines.forEach((ln, i) => {
      while (ln.length && !ln.at(-1).t.trim()) ln.pop();
      if (y + lh > BOT) page();
      const total = ln.off + ln.reduce((a, w) => a + w.w, 0), gaps = ln.filter(w => /^ +$/.test(w.t)).length, last = i === lines.length - 1 || ln.brk, add = b.a === 'j' && !last && gaps ? (W - total) / gaps : 0;
      let cx = X + ln.off + (b.a === 'c' ? (W - total) / 2 : b.a === 'r' ? W - total : 0); y += lh;
      for (const w of ln) { const W2 = w.w + (/^ +$/.test(w.t) ? add : 0); if (w.t.trim()) { d.setFont('Yazi', w.st).setFontSize(size).setTextColor(17, 17, 17); d.text(w.t, cx, y); } if (w.u && w.t !== '\t') { d.setDrawColor(17, 17, 17).setLineWidth(.2); d.line(cx, y + .8, cx + W2, y + .8); } cx += W2; }
    });
    y += 1.8;
  }
  stamp(d, opt.head); return d.output('blob');
}
async function krokiPdf(k, c) {
  const d = await pdfDoc(true), png = new Uint8Array(await (await krokiPng(k, c)).arrayBuffer()), w = 250, H = w * 43.6 / 60;
  d.addImage(png, 'PNG', (297 - w) / 2, 15, w, H, undefined, 'FAST'); stamp(d); return d.output('blob');
}
async function draftDocx(blocks, opt = {}) {
  const pics = {}; for (const b of blocks) if (b.img) try { const r = await photoRender(b.img), k = Math.min(660 / r.w, 400 / r.h); pics[b.img] = { data: await r.blob.arrayBuffer(), transformation: { width: Math.round(r.w * k), height: Math.round(r.h * k) } }; } catch (e) { console.error(e); }
  await lib(LIB.docx); const D = docx, A = D.AlignmentType, al = { l: A.LEFT, c: A.CENTER, r: A.RIGHT, j: A.JUSTIFIED }, red = t => new D.Paragraph({ alignment: A.CENTER, children: [new D.TextRun({ text: t, bold: true, color: 'C01528', size: 18 })] });
  const doc = new D.Document({
    styles: { default: { document: { run: { font: 'Times New Roman', size: 24 } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: opt.head ? { top: 1300, bottom: 1000, left: 1134, right: 709 } : { top: 1417, bottom: 1417, left: 1417, right: 1134 } } }, headers: { default: new D.Header({ children: [red('TASLAK'), ...(opt.head ? [new D.Paragraph({ tabStops: [{ type: D.TabStopType.RIGHT, position: 10060 }], border: { bottom: { style: 'single', size: 4, space: 1, color: '111111' } }, children: [new D.TextRun({ children: [opt.head.l, new D.Tab(), opt.head.r], size: 22 })] })] : [])] }) }, footers: { default: new D.Footer({ children: [red(FOOT), new D.Paragraph({ alignment: A.CENTER, children: [new D.TextRun({ children: [D.PageNumber.CURRENT, '/', D.PageNumber.TOTAL_PAGES], size: 18 })] })] }) },
      children: blocks.map(b => b.img ? new D.Paragraph({ alignment: A.CENTER, spacing: { before: 60, after: 160 }, children: [pics[b.img] ? new D.ImageRun(pics[b.img]) : new D.TextRun('[EKSİK: fotoğraf açılamadı]')] }) : new D.Paragraph({ alignment: al[b.a], pageBreakBefore: !!b.pb, tabStops: [{ type: D.TabStopType.LEFT, position: Math.round((b.tab || 30) * 56.7) }], ...(b.ind ? { indent: { left: Math.round(b.ind * 56.7), hanging: Math.round(b.ind * 56.7) } } : {}), spacing: opt.head ? { after: 80, line: 252 } : { after: 120, line: 300 }, ...(b.h || b.kn ? { keepNext: true } : {}), children: b.r.flatMap(r => r.s.split('\n').map((s, i) => new D.TextRun({ children: s.split('\t').flatMap((x, j) => j ? [new D.Tab(), x] : [x]), bold: r.b || b.h, italics: r.i, underline: r.u ? {} : undefined, break: i ? 1 : undefined, size: b.h ? 26 : 24 }))) })) }]
  });
  return D.Packer.toBlob(doc);
}

// Yapay zekâsız başlangıç: yalnızca girilen ve doğrulanan bilgiler yerleşir, kalan yerler EKSİK işaretlenir
function skeleton(c, d) {
  const v = (x, n) => x || `[EKSİK: ${n}]`, ok = d.facts.filter(f => f.v && f.ok), row = (a, b) => ({ h: false, a: 'l', r: [{ s: a + ': ', b: true }, { s: b }] });
  return [blk('OLAY YERİ TESPİT TUTANAĞI', 'c', true), blk(''), row('Dosya no', c.no), row('Olay tarihi', v(fmtDate(c.date), 'olay tarihi')), row('Olay yeri', v(c.place, 'olay yeri')), row('Olay türü', v(c.type, 'olay türü')), row('İlgili araç ve kişiler', v(c.parties, 'araç ve kişiler')), blk(''),
    blk('Olayın özeti', 'l', true), blk(v(c.desc, 'olayın açıklaması')), blk('Doğrulanan bilgiler', 'l', true), ...(ok.length ? ok.map(f => blk(`${f.q}: ${f.v}`)) : [blk('[EKSİK: doğrulanmış bilgi kaydı yok]')]),
    blk('Fotoğraflar', 'l', true), ...(d.photos.length ? d.photos.map((p, i) => blk(`Fotoğraf ${i + 1}: ${p.note || p.name}`)) : [blk('[EKSİK: fotoğraf]')]), blk('Ekler', 'l', true), ...(d.sketches.length ? d.sketches.map(k => blk(`Kroki: ${k.name}${scaleState(k).ok ? '' : ' (ölçeksiz, temsilî)'}`)) : [blk('Ek yok.')]),
    blk(''), blk('Düzenleyen (ad, unvan, imza): [EKSİK: yetkili kişi dolduracak]', 'l')];
}
