// ---- Olay yeri: kaza yerinde telefonla ölçü ve fotoğraf ----
const OLY = [
  ['Yol', [['Yol genişliği (m)', 1], ['Şerit sayısı', 1], ['Banket ya da kaldırım genişliği (m)', 1], ['Hız sınırı (km/s)', 1], ['Yolun eğimi', 0, 'Düz, yokuş yukarı, yokuş aşağı'], ['Yol yüzeyi ve bozukluk', 0, 'Örn. kuru asfalt, çukur yok']]],
  ['İzler', [['A aracının fren izi (m)', 1], ['B aracının fren izi (m)', 1], ['Sürüklenme ya da savrulma izi (m)', 1], ['Cam ve parça dağılımının yeri', 0, 'Örn. sağ şeritte, 3 m alanda']]],
  ['Konumlar', [['Sabit nokta (ölçülerin başlangıcı)', 0, 'Örn. 12 no.lu elektrik direği'], ['Çarpışma noktasının yol kenarına uzaklığı (m)', 1], ['Çarpışma noktasının sabit noktaya uzaklığı (m)', 1], ['A aracının son konumu', 0, 'Sabit noktaya ve yol kenarına uzaklığı'], ['B aracının son konumu', 0, 'Sabit noktaya ve yol kenarına uzaklığı']]],
  ['Görüş ve çevre', [['Görüş uzaklığı (m)', 1], ['Aydınlatma', 0, 'Örn. direk var, yanıyor'], ['Levha ve yol çizgileri', 0, 'Örn. DUR levhası var, orta çizgi kesik'], ['Kamera var mı, nerede', 0, 'İş yeri, MOBESE, araç kamerası'], ['Tanık var mı', 0, 'Kaç kişi. İsim yazmanız gerekmez']]]
];
const olyFact = q => D.facts.find(f => norm(f.q) === norm(q));
function tabOlay(c, w) {
  const hepsi = OLY.flatMap(x => x[1]), say = h('span', { class: 'small', role: 'status' }), sayYaz = () => say.textContent = `${hepsi.filter(([q]) => olyFact(q)?.v).length} / ${hepsi.length} ölçü ve gözlem`; sayYaz();
  const satir = ([q, sy, ip], i) => {
    const f0 = olyFact(q), du = h('span', { class: 'small soft', role: 'status' }, f0?.v ? (f0.ok ? 'Doğrulandı' : 'Kayıtlı, doğrulanmadı') : ''), kaydet = async e => {
      const el = e.target; let v = el.value.trim(); const f = olyFact(q); if (v === (f?.v || '')) return; if (sy && v) { v = v.replace(',', '.'); if (!(+v >= 0)) { du.textContent = 'Sayı yazın'; el.setAttribute('aria-invalid', 'true'); return; } } el.removeAttribute('aria-invalid'); du.textContent = 'Kaydediliyor…';
      try { const ref = sub(c, 'facts').doc(f?.id || newId()), d = { q, v, src: v ? 'Olay yeri ölçümü' : '', ask: f?.ask || 'Olay yeri', ok: false, t: f?.t || now(), t2: now(), by: UID }; await put(ref, d); if (f) Object.assign(f, d); else D.facts.push({ ...d, id: ref.id }); du.textContent = v ? 'Kaydedildi' : ''; sayYaz(); await touch(c); } catch (x) { du.textContent = 'Kaydedilemedi'; fail(x); }
    };
    return h('div', { class: 'oly' }, field(q, h('input', { id: 'oy-' + norm(q).replace(/ /g, '-'), value: String(f0?.v || '').replace('.', sy ? ',' : '.'), disabled: !w, maxlength: 300, inputmode: sy ? 'decimal' : 'text', placeholder: ip || '', enterkeyhint: 'next', onchange: kaydet })), du);
  };
  return h('div', { class: 'col', style: 'gap:26px;max-width:900px' }, h('div', { class: 'note' }, h('b', {}, 'Önce güvenlik: '), 'Trafiği kestirin, yelek giyin, yola çıkmadan işaret koyun. Araçlar kaldırılmadan fotoğraf ve ölçü alın.'),
    h('section', { class: 'col' }, h('div', { class: 'row sp' }, h('h2', {}, 'Fotoğraf çek'), h('span', { class: 'small' }, D.photos.length + ' fotoğraf')), h('div', { class: 'ofo' }, STEPS.map(([t, a], i) => { const n = D.photos.filter(p => p.step === i + 1).length, inp = h('input', { type: 'file', accept: IMG.join(), capture: 'environment', multiple: true, hidden: true, onchange: async e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) try { await addPhotos(c, f, i + 1, 'Olay yerinde çekildi'); if (S.tab === 'olay') render(); } catch (x) { fail(x); } } }); return h('div', {}, inp, h('button', { type: 'button', disabled: !w, class: n ? 'ok' : '', title: a, onclick: () => inp.click() }, h('b', {}, n ? '✓ ' + n : '+'), t)); }))),
    OLY.map(([t, a]) => h('section', { class: 'col' }, h('h2', {}, t), h('div', { class: 'g2' }, a.map(satir)))),
    h('div', { class: 'zone col' }, h('h2', {}, 'Bitince'), say, h('p', { class: 'small' }, 'Yazdıklarınız “Bilgi ve sorular” sekmesine doğrulanmamış olarak gider. Orada ölçüm notunuzla karşılaştırıp doğrulayın. Kroki kurarken yol genişliği, şerit sayısı, hız sınırı ve fren izi kendiliğinden gelir.'), h('div', { class: 'row' }, btn('Bilgileri doğrula', () => openTab('bilgi')), w && btn('Krokiyi kur', async () => { const x = await krokiKurucu(c); if (!x) return; await leave(); S.tab = 'kroki'; await newSketch(c, x.o, x.ad, x.q); render(); }, 'p'))));
}
// Olay yerinde girilen ölçüler kroki formuna taşınır
function olyKroki(q) {
  const s = a => { const f = olyFact(a), v = num(f?.v, NaN); return Number.isFinite(v) && v > 0 ? v : null; }, en = s('Yol genişliği (m)'), se = s('Şerit sayısı'), hz = s('Hız sınırı (km/s)'); if (en) q.en = String(en); if (se && KR.serit.some(x => x[0] === String(se))) q.serit = String(se); if (hz) q.hiz = String(hz); ['A', 'B'].forEach((l, i) => { const f = s(l + ' aracının fren izi (m)'); if (f && q.p[i] && q.p[i].tur !== 'yaya') q.p[i].fren = f; }); return q;
}

// ---- Kişisel bilgileri gizlenmiş rapor kopyası ----
function gizliListe(c, r) {
  const A = new Set(), ek = s => { s = String(s || '').replace(/\s+/g, ' ').trim(); if (s.length > 2) A.add(s); }, isimler = s => String(s || '').split(/[\n,;]/).forEach(x => ek(x.replace(/^\s*\d+[.)-]\s*/, '').replace(/^k\.?\s*h\.?$/i, '').replace(/\(.*?\)/g, '')));
  const ad = s => { const m = String(s || '').replace(/\(.*?\)/g, '').match(/(?:sürücüsü|yaya|yolcusu|yolcu|tanık|sahibi|şüpheli|müşteki|mağdur)[:,]?\s+(.+)$/i); if (m) ek(m[1]); else if (!plateOf(s) && !/aracı|taraf/i.test(s)) ek(String(s || '').replace(/\(.*?\)/g, '')); };
  for (const p of kusurOf(c).p) { ad(p.ad); const t = r.taraf?.[p.id]; ek(t?.vekil); } for (const x of r.ifade || []) ad(x.kim); for (const k of ['davaci', 'davaciV', 'supheli', 'supheliV', 'davali', 'davaliV']) isimler(r[k]); return [...A];
}
function gizle(blocks, liste) {
  const L = [...new Set(liste.flatMap(s => [s, ...s.split(/\s+/).filter(x => x.length > 2)]))].sort((a, b) => b.length - a.length), kac = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), tr = s => [...kac(s)].map((ch, i) => /\p{L}/u.test(ch) ? (i ? `[${ch.toLocaleLowerCase('tr')}${ch.toLocaleUpperCase('tr')}]` : ch.toLocaleUpperCase('tr')) : ch === ' ' ? '\\s+' : ch).join(''), re = L.length ? new RegExp(`(?<!\\p{L})(?:${L.map(tr).join('|')})`, 'gu') : null;
  // Kalın ya da altı çizili parçalara bölünmüş isimler de yakalansın diye satır birleştirilip aranır
  const kural = [re && [re, '[isim gizlendi]'], [/(?<!\d)\d{2}[\s-]?[A-ZÇĞİÖŞÜ]{1,3}[\s-]?\d{2,5}(?!\d)/g, '[plaka gizlendi]'], [/(?<!\d)[1-9]\d{10}(?!\d)/g, '[T.C. no gizlendi]'], [/(?<!\d)(?:\+?90|0)?\s?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(?!\d)/g, '[telefon gizlendi]'], [/[^\s@]+@[^\s@]+\.[a-z]{2,}/gi, '[e-posta gizlendi]']].filter(Boolean); let n = 0;
  const out = blocks.filter(b => !b.img).map(b => { const t = b.r.map(x => x.s).join(''), M = []; for (const [x, y] of kural) for (const m of t.matchAll(x)) if (!M.some(z => m.index < z.b && m.index + m[0].length > z.a)) M.push({ a: m.index, b: m.index + m[0].length, y }); if (!M.length) return b; n += M.length; let p = 0; const r = b.r.map(x => { const s0 = p, s1 = p += x.s.length; let s = '', i = s0; for (const m of M.sort((u, v) => u.a - v.a)) { if (m.b <= s0 || m.a >= s1) continue; s += t.slice(i, Math.max(i, m.a)); if (m.a >= s0) s += m.y; i = Math.min(s1, m.b); } return { ...x, s: s + t.slice(i, s1) }; }); return { ...b, r }; });
  return { b: out, n };
}
async function gizliRapor(c, r) {
  const src = isTrafik(r) ? trB(c, r, kusurOf(c)) : raporBlocks(r), ta = h('textarea', { id: 'gz-liste', rows: 7 }); ta.value = gizliListe(c, r).join('\n');
  const o = await dialog('Kişisel bilgileri gizle', [h('p', {}, 'Raporun ayrı bir kopyası hazırlanır, asıl rapor değişmez. Plaka, T.C. kimlik, telefon ve e-posta kendiliğinden kapanır.'), field('Gizlenecek isimler (her satıra bir tane)', ta), h('p', { class: 'note small' }, 'Fotoğraf ve krokiler kopyaya girmez, üzerlerinde plaka ve yüz olabilir. Dosya numarası, kaza yeri, tarih ve bilirkişinin adı kalır. İstemediğinizi listeye ekleyin. Göndermeden önce kopyayı baştan sona okuyun.')], [['PDF indir', 'pdf', 'p'], ['Word indir', 'docx'], ['Vazgeç', null]]); if (!o) return;
  const g = gizle(cleanBlocks(src), ta.value.split('\n').map(s => s.trim()).filter(s => s.length > 1)), bas = { h: false, a: 'c', r: [{ s: 'KİŞİSEL BİLGİLERİ GİZLENMİŞ KOPYA', b: true }] }; await save(`TASLAK gizlenmiş rapor.${o}`, await (o === 'pdf' ? draftPdf : draftDocx)([bas, ...g.b])); await log(c, 'Kişisel bilgileri gizlenmiş kopya indirildi (' + o.toUpperCase() + ')'); toast(`${g.n} yer gizlendi. Göndermeden önce okuyun.`, 8000);
}

// ---- Bütün dosyaların yedeği ----
async function topluYedek() {
  const L = MINE.filter(c => c.status !== 'silindi'); if (!L.length) return toast('Yedeklenecek dosya yok.'); await lib(LIB.zip); const z = new JSZip(), eksik = []; let i = 0;
  for (const c of L) { toast(`Yedekleniyor: ${c.no} (${++i}/${L.length})`, 120000); const x = await yedekZip(c); z.file(`dosyalar/${safeName(c.no)}-${c.id}.zip`, x.b, { compression: 'STORE' }); eksik.push(...x.missed.map(m => c.no + ': ' + m)); }
  z.file('toplu.json', JSON.stringify({ surum: 1, t: now(), n: L.length })); await save(`Bütün dosyalar ${new Date().toLocaleDateString('tr-TR')}.zip`, await z.generateAsync({ type: 'blob' })); const t = now(); for (const c of L) { c.yedek = t; await patch(caseRef(c), { yedek: t }); } toast(`${L.length} dosya yedeklendi.`, 6000); if (eksik.length) await dialog('Bazı ekler yedeğe girmedi', h('ul', {}, eksik.map(x => h('li', {}, x)))); if (S.view === 'panel') render();
}
async function topluGeri(zip) {
  const F = Object.values(zip.files).filter(f => /^dosyalar\/.+\.zip$/.test(f.name)), var1 = new Set(MINE.map(c => c.no.trim())); let n = 0, atla = 0;
  for (const f of F) { toast(`Geri yükleniyor (${n + atla + 1}/${F.length})`, 120000); const b = await f.async('blob'), j = JSON.parse(await (await JSZip.loadAsync(b)).file('yedek.json').async('string')); if (var1.has(String(j.dosya.no).trim())) { atla++; continue; } await restore(b); n++; }
  toast(`${n} dosya geri yüklendi.` + (atla ? ` ${atla} dosya zaten vardı, atlandı.` : ''), 9000);
}

// ---- Dosyanın her yerine sürükle bırak: görüntüler fotoğraflara, evrak belgelere gider ----
(() => {
  const uygun = e => S.view === 'dosya' && cur && mayWrite(cur) && cur.status === 'devam' && !openItem && !document.querySelector('dialog[open]') && [...(e.dataTransfer?.types || [])].includes('Files') && !e.target.closest?.('.drop');
  let n = 0; const ort = h('div', { class: 'birak', hidden: true, 'aria-hidden': 'true' }, h('b', {}, 'Buraya bırakın'), h('span', {}, 'Fotoğraflar ve evrak kendi yerine ayrılır')), kapat = () => { n = 0; ort.hidden = true; }; document.body.append(ort);
  document.addEventListener('dragenter', e => { if (uygun(e)) { n++; ort.hidden = false; } }); document.addEventListener('dragleave', () => { if (!ort.hidden && --n <= 0) kapat(); }); document.addEventListener('dragend', kapat);
  document.addEventListener('dragover', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); if (!uygun(e) && !e.target.closest?.('.drop')) e.dataTransfer.dropEffect = 'none'; } });
  document.addEventListener('drop', async e => {
    const ok = uygun(e); kapat(); if (![...(e.dataTransfer?.types || [])].includes('Files')) return; e.preventDefault(); if (!ok) return; const c = cur, F = [...e.dataTransfer.files], res = F.filter(f => IMG.includes(f.type)), bel = F.filter(f => /\.(pdf|docx|udf|txt)$/i.test(f.name)), kalanF = F.length - res.length - bel.length;
    try {
      if (res.length) { let s = S.tab === 'foto' ? S.step : null; if (!s) { const sec = select(STEPS.map(([t], i) => [String(i + 1), t]), '1', { id: 'br-adim' }); s = await dialog(`${res.length} fotoğraf eklenecek`, field('Hangi bölüme', sec), [['Ekle', () => +sec.value, 'p'], ['Vazgeç', null]]); } if (s) await addPhotos(c, res, s); }
      if (bel.length) await addDocs(c, bel, 'belge'); if (kalanF) toast(`${kalanF} dosyanın türü desteklenmiyor. Fotoğraf, PDF, DOCX, UDF ve TXT eklenebilir.`, 7000); if (cur?.id === c.id && S.view === 'dosya' && !openItem) render();
    } catch (x) { fail(x); }
  });
})();
