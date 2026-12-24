// Fotoğraf işaretleme: kırmızı ok, plaka etiketi, çarpışma noktası, dur levhası
// İşaretler fotoğraf kaydında durur (photo.ann = {o: [...]}), özgün dosya değişmez.
// Ölçü birimi: görüntü genişliğinin binde biri.
function loadPhoto(asset) {
  const open = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Fotoğraf açılamadı.')); i.src = src; });
  return fetch(ekUrl(asset)).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => open(URL.createObjectURL(b))).catch(() => open(ekUrl(asset)));
}
const boxLines = o => { const max = Math.max(4, Math.floor((o.w - 16) / (o.f * .68))), out = []; for (const row of String(o.s || '').split('\n')) { let l = ''; for (const w of row.split(' ')) { if (l && (l + ' ' + w).length > max) { out.push(l); l = w; } else l = l ? l + ' ' + w : w; } out.push(l); } return out; };
const boxH = o => boxLines(o).length * o.f * 1.2 + o.f * .7;
function annShape(o) {
  const g = s => `<g data-id="${esc(o.id)}">${s}</g>`;
  if (o.t === 'ok') { const a = Math.atan2(o.y2 - o.y1, o.x2 - o.x1), q = 34, w = num(o.k, 9), p = d => `${n2(o.x2 - Math.cos(a + d) * q)} ${n2(o.y2 - Math.sin(a + d) * q)}`; return g(`<path d="M${n2(o.x1)} ${n2(o.y1)}L${n2(o.x2 - Math.cos(a) * q * .7)} ${n2(o.y2 - Math.sin(a) * q * .7)}" stroke="#f00" stroke-width="${w}"/><path d="M${n2(o.x2)} ${n2(o.y2)}L${p(.45)}L${p(-.45)}Z" fill="#f00"/><path d="M${n2(o.x1)} ${n2(o.y1)}L${n2(o.x2)} ${n2(o.y2)}" stroke="transparent" stroke-width="40"/>`); }
  if (o.t === 'kutu') { const L = boxLines(o); return g(`<rect x="${n2(o.x)}" y="${n2(o.y)}" width="${n2(o.w)}" height="${n2(boxH(o))}" fill="#fff" stroke="#000" stroke-width="2"/>` + L.map((s, i) => `<text x="${n2(o.x + o.w / 2)}" y="${n2(o.y + o.f * 1.15 + i * o.f * 1.2)}" text-anchor="middle" font-family="'Times New Roman','Liberation Serif',serif" font-weight="700" font-size="${n2(o.f)}" fill="#000">${esc(s)}</text>`).join('')); }
  if (o.t === 'carp') { let p = ''; for (let i = 0; i < 20; i++) { const r = o.f * (i % 2 ? .55 : i % 4 ? .85 : 1.05), a = i * Math.PI / 10; p += (i ? 'L' : 'M') + n2(o.x + Math.cos(a) * r) + ' ' + n2(o.y + Math.sin(a) * r * .85); } return g(`<path d="${p}Z" fill="#f00" stroke="#000" stroke-width="3"/>`); }
  let p = ''; for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; p += (i ? 'L' : 'M') + n2(o.x + Math.cos(a) * o.f) + ' ' + n2(o.y + Math.sin(a) * o.f); }
  return g(`<path d="${p}Z" fill="#c01528" stroke="#fff" stroke-width="3"/><text x="${n2(o.x)}" y="${n2(o.y + o.f * .27)}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="${n2(o.f * .74)}" fill="#fff">DUR</text>`);
}
// İşaretli görüntüyü tek resim olarak hazırlar: {blob, w, h}
const rendered = {};
function photoRender(id) {
  if (id.startsWith('kroki:')) { const k = D?.sketches.find(x => x.id === id.slice(6)); return k ? krokiPng(k, cur).then(blob => ({ blob, png: true, w: 2400, h: Math.round(2400 * 43.6 / 60) })) : Promise.reject(new Error('Kroki dosyada bulunamadı.')); }
  const p = D?.photos.find(x => x.id === id); if (!p) return Promise.reject(new Error('Fotoğraf dosyada bulunamadı.'));
  const key = id + JSON.stringify(p.ann?.o || []); if (rendered[id]?.key === key) return rendered[id].job;
  const job = (async () => {
    const im = await loadPhoto(p.asset), k = Math.min(1, 1600 / im.naturalWidth), w = Math.max(1, Math.round(im.naturalWidth * k)), H = Math.max(1, Math.round(im.naturalHeight * k)), v = h('canvas', { width: w, height: H }), g = v.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, H); g.drawImage(im, 0, 0, w, H);
    if (p.ann?.o?.length) { const s = new Image(); await new Promise((ok, no) => { s.onload = ok; s.onerror = () => no(new Error('İşaretler çizilemedi.')); s.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${H}" viewBox="0 0 1000 ${n2(1000 * H / w)}">${p.ann.o.map(annShape).join('')}</svg>`); }); g.drawImage(s, 0, 0, w, H); }
    return { w, h: H, blob: await new Promise((ok, no) => v.toBlob(b => b ? ok(b) : no(new Error('Görüntü hazırlanamadı.')), 'image/jpeg', .9)) };
  })();
  rendered[id] = { key, job }; job.catch(() => delete rendered[id]); return job;
}
function photoImg(id, alt = 'Olay yeri fotoğrafı') { const i = h('img', { alt, style: 'display:block;width:100%;height:auto' }); photoRender(id).then(r => { i.src = URL.createObjectURL(r.blob); }).catch(e => { i.replaceWith(h('p', { class: 'red' }, '[EKSİK: fotoğraf açılamadı]')); console.error(e); }); return i; }
const PLATE = /\b\d{2}[\s-]?[A-ZÇĞİÖŞÜ]{1,3}[\s-]?\d{2,5}\b/;

function annEditor(c, p, w) {
  const a = openItem.item, lab = h('span', { class: 'small soft', role: 'status' }, 'Kayıtlı'), ch = autosave(async () => { await patch(sub(c, 'photos').doc(p.id), { ann: { o: structuredClone(a.o) } }); const q = D.photos.find(x => x.id === p.id); if (q) q.ann = { o: structuredClone(a.o) }; openItem && (openItem.touched = true); }, lab);
  let sel = null, H = 600, url = '', drag = null, hist = [JSON.stringify(a.o)];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('style', 'display:block;width:100%;height:auto;touch-action:none;background:#dfe3ec;user-select:none;-webkit-user-select:none'); svg.setAttribute('tabindex', '0'); svg.setAttribute('role', 'application'); svg.setAttribute('aria-label', 'Fotoğraf işaretleme alanı');
  const insp = h('div', { class: 'zone col' }), cur = () => a.o.find(o => o.id === sel), at = e => { const r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 1000, y: (e.clientY - r.top) / r.height * H }; };
  const draw = () => {
    const o = cur(), hd = (n, x, y) => `<circle data-h="${n}" cx="${x}" cy="${y}" r="15" fill="#fff" stroke="#1240e0" stroke-width="5"/>`; svg.setAttribute('viewBox', `0 0 1000 ${H}`);
    svg.innerHTML = (url ? `<image href="${esc(url)}" width="1000" height="${H}"/>` : '') + a.o.map(annShape).join('') + (!o || !w ? '' : o.t === 'ok' ? hd('1', o.x1, o.y1) + hd('2', o.x2, o.y2) : o.t === 'kutu' ? hd('w', o.x + o.w, o.y + boxH(o) / 2) : hd('f', o.x + o.f, o.y));
  };
  const commit = () => { const j = JSON.stringify(a.o); if (j !== hist.at(-1)) { hist = [...hist, j].slice(-60); ch(); } }, undo = () => { if (hist.length < 2) return; hist.pop(); a.o = JSON.parse(hist.at(-1)); sel = null; draw(); look(); ch(); };
  const add = o => { a.o.push({ id: newId(), ...o }); sel = a.o.at(-1).id; draw(); look(); commit(); }, del = () => { a.o = a.o.filter(o => o.id !== sel); sel = null; draw(); look(); commit(); };
  const label = s => add({ t: 'kutu', x: 330, y: H * .08 + (a.o.length % 6) * 40, w: 340, f: 25, s });
  function look() {
    const o = cur(); insp.replaceChildren(); insp.hidden = !w; if (!o) return insp.append(h('p', { class: 'small soft' }, 'Yukarıdan bir işaret ekleyin. İşaretin üstüne dokunup sürükleyerek yerleştirin.')); insp.append(h('h3', {}, { ok: 'Ok', kutu: 'Etiket', carp: 'Çarpışma noktası', dur: 'Dur levhası' }[o.t]));
    if (o.t === 'kutu') insp.append(field('Yazı', h('textarea', { id: 'an-s', value: o.s, maxlength: 300, oninput: e => { o.s = e.target.value; draw(); }, onchange: commit })));
    const range = (t, k, lo, hi) => field(t, h('input', { id: 'an-' + k, type: 'range', min: lo, max: hi, value: num(o[k], k === 'k' ? 9 : 25), style: 'padding:0', oninput: e => { o[k] = +e.target.value; draw(); }, onchange: commit })); insp.append(o.t === 'ok' ? range('Kalınlık', 'k', 5, 24) : range(o.t === 'kutu' ? 'Yazı boyu' : 'Boy', 'f', 14, 70), btn('Sil', del, 's d'));
  }
  svg.addEventListener('pointerdown', e => { if (!w) return; svg.focus({ preventScroll: true }); svg.setPointerCapture(e.pointerId); const hn = e.target.dataset?.h, g = e.target.closest?.('[data-id]'), p0 = at(e); if (hn) drag = { m: hn, p0, s: { ...cur() } }; else if (g) { sel = g.dataset.id; drag = { m: 'mv', p0, s: { ...cur() } }; } else { sel = null; drag = null; } draw(); look(); });
  svg.addEventListener('pointermove', e => { const o = cur(); if (!drag || !o) return; const q = at(e), dx = q.x - drag.p0.x, dy = q.y - drag.p0.y, s = drag.s; if (drag.m === 'mv') { for (const k of ['x', 'x1', 'x2']) if (k in s) o[k] = Math.round(s[k] + dx); for (const k of ['y', 'y1', 'y2']) if (k in s) o[k] = Math.round(s[k] + dy); } else if (drag.m === 'w') o.w = Math.max(90, Math.round(s.w + dx)); else if (drag.m === 'f') o.f = Math.max(12, Math.round(s.f + dx)); else { o['x' + drag.m] = Math.round(q.x); o['y' + drag.m] = Math.round(q.y); } draw(); });
  const up = () => { if (drag) commit(); drag = null; }; svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  svg.addEventListener('keydown', e => { if (!w) return; const o = cur(); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); } else if (o && /^(Delete|Backspace)$/.test(e.key)) { e.preventDefault(); del(); } else if (o && e.key.startsWith('Arrow')) { e.preventDefault(); const [x, y] = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key]; for (const k of ['x', 'x1', 'x2']) if (k in o) o[k] += x; for (const k of ['y', 'y1', 'y2']) if (k in o) o[k] += y; draw(); commit(); } });
  loadPhoto(p.asset).then(i => { H = Math.round(1000 * i.naturalHeight / i.naturalWidth); url = i.src; draw(); }).catch(fail); draw(); look();
  const plates = [...new Set(kusurOf(c).p.map(x => x.ad.toLocaleUpperCase('tr').match(PLATE)?.[0]).filter(Boolean))];
  return h('div', { class: 'col' }, h('div', { class: 'row sp' }, h('div', { class: 'row' }, btn('Fotoğraflara dön', async () => { const t = openItem?.touched || dirty; await leave(); if (t) await log(c, 'Fotoğraf işaretlendi: ' + p.name); render(); }, 's'), h('h2', { style: 'overflow-wrap:anywhere' }, p.name), lab), btn('İşaretli resmi indir', async () => { if (dirty) await dirty(); await save(`${c.no} ${p.name.replace(/\.\w+$/, '')} işaretli.jpg`, (await photoRender(p.id)).blob); await log(c, 'İşaretli fotoğraf indirildi: ' + p.name); }, 's')),
    w && h('div', { class: 'row' }, btn('Kırmızı ok', () => add({ t: 'ok', x1: 420, y1: H * .8, x2: 500, y2: H * .5, k: 9 }), 's p'), btn('Çarpışma noktası', () => add({ t: 'carp', x: 500, y: H * .5, f: 30 }), 's p'), btn('Dur levhası', () => add({ t: 'dur', x: 850, y: H * .15, f: 30 }), 's p'), btn('Boş etiket', () => label('ETİKET'), 's'), plates.map(x => btn(x + ' seyir yönü', () => label(x + ' PL. ARACIN SEYİR YÖNÜ'), 's')), btn('Kaza anı', () => label('KAZA ANI'), 's'), btn('Geri al', undo, 's')),
    !plates.length && w && h('p', { class: 'small soft' }, 'Kusur sekmesinde taraf adını plakasıyla yazarsanız plaka etiketleri burada hazır gelir.'), h('div', { class: 'two' }, svg, insp));
}
