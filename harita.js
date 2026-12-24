// Google Haritalar bağlantıları ve kroki altlığı. Harita yeni sekmede açılır, ekran görüntüsünü kullanıcı alıp yapıştırır.
const BGC = {};
const photoAsset = id => D?.photos.find(p => p.id === id)?.asset || NEWP[id];
const NEWP = {};
// Altlık, dışa aktarımda da görünebilsin diye veri adresi olarak hazırlanır
async function loadBg(k) {
  const id = k.bg?.photo; if (!id || BGC[id]) return; if (id.startsWith('g:')) { if (window.HARITA) BGC[id] = await googleAl(id); return; } const a = photoAsset(id); if (!a) return;
  const i = await loadPhoto(a), s = Math.min(1, 1600 / i.naturalWidth), v = h('canvas', { width: Math.round(i.naturalWidth * s), height: Math.round(i.naturalHeight * s) }); v.getContext('2d').drawImage(i, 0, 0, v.width, v.height); BGC[id] = { url: v.toDataURL('image/jpeg', .85), ar: v.height / v.width };
}
const bgSvg = (k, edit) => { const b = k.bg, g = b && BGC[b.photo]; if (!g || (!edit && !b.show)) return ''; const w = num(b.w, k.W); return `<image href="${g.url}" x="${n2(num(b.x))}" y="${n2(num(b.y))}" width="${n2(w)}" height="${n2(w * g.ar)}" preserveAspectRatio="none" opacity="${Math.min(1, Math.max(.1, num(b.op, .6)))}" pointer-events="none"/>`; };

// "40.1826, 29.0669" ya da Google Haritalar bağlantısı → [enlem, boylam]
function coordOf(s) {
  s = String(s || ''); const m = s.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/) || s.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/) || s.match(/(-?\d{1,2}\.\d{3,})\s*[,;\s]\s*(-?\d{1,3}\.\d{3,})/);
  return m && Math.abs(m[1]) <= 90 && Math.abs(m[2]) <= 180 ? [+m[1], +m[2]] : null;
}
function haritaPaneli(c, w) {
  const G = 'https://www.google.com/maps/', st = c.harita || {}, a = h('input', { id: 'hr-adres', value: st.adres ?? c.place ?? '', maxlength: 300, disabled: !w, placeholder: 'Mahalle, cadde, ilçe, il', oninput: () => links(), onchange: () => keep() }), k = h('input', { id: 'hr-konum', value: st.konum || '', maxlength: 600, disabled: !w, placeholder: 'Örn. 40.18260, 29.06690', oninput: () => links(), onchange: () => keep() }), box = h('div', { class: 'row' }), hint = h('p', { class: 'small soft' });
  const keep = () => touch(c, { harita: { adres: a.value.trim(), konum: k.value.trim() } }).catch(fail), link = (t, u, p) => h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', class: 'b s ' + (p || ''), style: 'text-decoration:none' }, t);
  const links = () => {
    const p = coordOf(k.value), q = a.value.trim(), at = p?.join(','); box.replaceChildren(...[(q || p) && link('Haritada aç', G + 'search/?api=1&query=' + encodeURIComponent(q || at), 'p'), p && link('Uydu görünümü', `${G}@?api=1&map_action=map&center=${encodeURIComponent(at)}&zoom=19&basemap=satellite`), p && link('Sokak görünümü', `${G}@?api=1&map_action=pano&viewpoint=${encodeURIComponent(at)}`)].filter(Boolean));
    hint.textContent = p ? 'Sokak görünümü o noktada çekim varsa açılır.' : k.value.trim() ? 'Koordinat okunamadı. 40.18260, 29.06690 biçiminde yazın ya da haritanın adres çubuğundaki bağlantıyı yapıştırın.' : 'Uydu ve sokak görünümü düğmeleri için: haritada kaza noktasına sağ tıklayın, çıkan koordinata basıp kopyalayın ve buraya yapıştırın.';
  }; links();
  return h('details', { class: 'zone', open: true }, h('summary', { style: 'cursor:pointer;font:600 18px/1.4 var(--disp)' }, 'Olay yeri haritası'), h('div', { class: 'col', style: 'margin-top:14px' }, h('div', { class: 'g2' }, field('Olay yerinin adresi', a), field('Koordinat ya da harita bağlantısı', k)), box, hint,
    w && h('div', { class: 'row' }, pickFile('Görüntü ekle', IMG.join(), true, f => haritaEkle(c, f)), h('p', { class: 'small', style: 'flex:1 1 280px' }, 'Harita yeni sekmede açılır. Ekran görüntüsünü alın (Windows: Win+Shift+S), bu sayfaya dönüp Ctrl+V ile yapıştırın.')), h('p', { class: 'small soft' }, 'Bağlantıya bastığınızda adres Google’a gider. Google’ın kaynak yazısını görüntüden kesmeyin. Haritadan okunan mesafe ölçüm yerine geçmez.')));
}
// Yapıştırılan ya da seçilen görüntü: krokiye altlık, dosyaya fotoğraf ya da ikisi
async function haritaEkle(c, files) {
  const o = await dialog('Görüntüyü nasıl kullanalım?', h('p', {}, 'Görüntü her durumda dosyanın fotoğraflarına kaydedilir. Kroki altlığı yaparsanız çizim alanının arkasında durur, üstünden yolu ve araçları çizersiniz. “Haritadan kroki kur” araçları görüntüdeki yolun üstüne kendisi yerleştirir.'), [...(openItem?.part !== 'sketches' && files.length === 1 ? [['Haritadan kroki kur', 'kur', 'p']] : []), ['Kroki altlığı yap', 'bg', openItem?.part === 'sketches' ? 'p' : ''], ['Yalnızca fotoğraflara ekle', 'foto'], ['Vazgeç', null]]); if (!o) return; if (o === 'kur') return haritaKroki(c, files[0]);
  const ids = await addPhotos(c, files, S.step || 1, 'Olay yeri görüntüsü: ' + (c.harita?.adres || c.place || '')); if (o !== 'bg' || !ids.length) return;
  if (openItem?.part !== 'sketches') await newSketch(c); const k = openItem.item; k.bg = { photo: ids[0], w: k.W, x: 0, y: 0, op: .6, show: false }; await loadBg(k); await saveRev(sub(c, 'sketches').doc(k.id), k, sketchBody(k)); await log(c, 'Krokiye harita altlığı eklendi: ' + k.name); render(); toast('Altlık eklendi. Yolu ve araçları üstüne çizin.', 6000);
}
const sketchBody = k => ({ name: k.name, W: k.W, scaled: !!k.scaled, ...(k.zemin ? { zemin: k.zemin } : {}), ...(k.sb ? { sb: true } : {}), o: structuredClone(k.o), t: k.t, ...(k.bg ? { bg: { ...k.bg } } : {}), ...(k.q ? { q: structuredClone(k.q) } : {}) });
async function newSketch(c, o = [], ad = '', q = null, bg = null) { const id = newId(), k = { name: ad || 'Kroki ' + (D.sketches.length + 1), W: 60, scaled: false, o, ...(q ? { q } : {}), ...(bg ? { bg } : {}), rev: 1, t: now(), updated: now(), by: UID }; await sub(c, 'sketches').doc(id).set(k); await log(c, 'Kroki oluşturuldu: ' + k.name); await touch(c); openItem = { part: 'sketches', id, item: { ...k, id } }; }
function altlikPaneli(k, ed, ch) {
  if (!k.bg) return null; const b = k.bg, go = () => { ed.redraw(); ch(); }, rg = (id, t, key, lo, hi, step) => field(t, h('input', { id: 'bg-' + id, type: 'range', min: lo, max: hi, step, value: num(b[key]), style: 'padding:0', oninput: e => { b[key] = +e.target.value; go(); } }));
  return h('div', { class: 'zone col' }, h('h3', {}, 'Harita altlığı'), h('div', { class: 'g2' }, rg('op', 'Görünürlük', 'op', .1, 1, .05), field('Görüntünün gerçek genişliği (m)', h('input', { id: 'bg-w', type: 'number', min: 5, max: 1000, step: 'any', value: num(b.w, k.W), oninput: e => { if (+e.target.value > 0) { b.w = +e.target.value; go(); } } })), rg('x', 'Sağa ya da sola kaydır', 'x', -k.W, k.W, .5), rg('y', 'Yukarı ya da aşağı kaydır', 'y', -k.W, k.W, .5)), h('label', { class: 'c' }, h('input', { type: 'checkbox', id: 'bg-show', checked: !!b.show, onchange: e => { b.show = e.target.checked; go(); } }), 'Altlığı PNG, SVG, PDF ve raporda da göster'), h('div', {}, btn('Altlığı kaldır', async () => { delete k.bg; go(); render(); }, 's d')), h('p', { class: 'small soft' }, 'Genişliği haritadaki ölçek çubuğundan hesaplayın. Bu, krokiyi ölçekli yapmaz; ölçekli çizim için doğrulanmış ölçü gerekir.'));
}
