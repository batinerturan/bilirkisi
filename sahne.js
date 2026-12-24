// Hazır kaza sahneleri. Konumlar temsilîdir, ölçü yerine geçmez. Yollar kilitli gelir, araçlar serbesttir.
const ARC = [['tır', /tır|çekici/i], ['minibüs', /minibüs|dolmuş/i], ['otobüs', /otobüs/i], ['kamyonet', /kamyonet|panelvan/i], ['kamyon', /kamyon/i], ['traktör', /traktör/i], ['motosiklet', /motosiklet|motorlu bisiklet/i], ['skuter', /skuter|scooter/i], ['bisiklet', /bisiklet/i]];
const arcOf = ad => (ARC.find(([, re]) => re.test(ad || '')) || ['otomobil'])[0];
const partyShort = ad => { const p = plateOf(ad); return p ? `${p} ${arcOf(ad)}` : String(ad || '').slice(0, 34); };
const yolH = (x = {}) => [{ t: 'yol', x: 30, y: 19, w: 60, h: 7, n: 2, orta: 'kesik', b: 0, r: 0, kl: true, ...x }], kaldirim = (h = 7) => [-1, 1].map(k => ({ t: 'alan', k: 'kaldırım', x: 30, y: 19 + k * (h / 2 + 1), w: 60, h: 2, r: 0, s: '', kl: true })), kav = (k, r = 0, x = {}) => [{ t: 'kavsak', k, x: 30, y: 19, w: 64, h: 7, r, kl: true, ...x }];
const A = (x, y, r = 0, f = {}) => ({ who: 0, t: 'arac', x, y, r, ...f }), B = (x, y, r = 0, f = {}) => ({ who: 1, t: 'arac', x, y, r, ...f }), carp = (x, y) => ({ t: 'carp', x, y, w: 1.5, h: 1.5, r: 0, s: '' }), okk = (x, y, dx, dy, c = 0, b = 0) => ({ t: 'ok', x, y, dx, dy, b, c: c ? '#c01528' : '#1240e0' });
const SAHNE = {
  'Arkadan çarpma': () => [...yolH(), ...kaldirim(), { t: 'iz', x: 19, y: 20.75, dx: 9.5, dy: 0 }, A(31.2, 20.75), B(35.8, 20.75, 0, { arka: 1 }), carp(33.5, 20.75), okk(8, 20.75, 9, 0)],
  'Sola dönen ile karşıdan gelen': () => [...kav('T', -90), okk(28.2, 2, 0, 11), okk(31.8, 36, 0, -9, 1), A(30.6, 17.6, 42), B(31.7, 22.4, -90), carp(31.5, 20.2)],
  'Işıksız kavşakta çarpışma': () => [...kav('dört yol'), okk(8, 20.75, 14, 0), okk(31.75, 36, 0, -9, 1), A(28.3, 20.75), B(31.75, 21.6, -90), carp(30.8, 20.8)],
  'Işıklı kavşakta çarpışma': () => [...kav('dört yol'), { t: 'levha', k: 'ışık', x: 24.6, y: 25, w: 1.4, h: 3.2, r: 0 }, { t: 'levha', k: 'ışık', x: 35.6, y: 25.2, w: 1.4, h: 3.2, r: 0 }, okk(8, 20.75, 14, 0), okk(31.75, 36, 0, -9, 1), A(28.3, 20.75), B(31.75, 21.6, -90), carp(30.8, 20.8)],
  'Dönel kavşakta çarpışma': () => [...kav('dönel'), okk(31.8, 37.5, 0, -5), okk(21.4, 21.5, 5.6, 4.6, 1, 1), A(31.9, 29.3, -90), B(29.6, 26.2, 0), carp(31.8, 27)],
  'Şerit değiştirirken çarpışma': () => [...yolH({ h: 10.5, n: 3, tek: true, em: 'sağ', ew: 2.5, ya: true }), okk(12, 19, 13, 1, 0, .6), okk(12, 22.5, 14, 0, 1), A(28.8, 20.6, 14), B(31.2, 22.6), carp(30.3, 21.7)],
  'Karşı şeride geçerek çarpışma': () => [...yolH(), ...kaldirim(), okk(10, 20.75, 14, -1.6, 0, .4), okk(50, 17.25, -13, 0, 1), A(28.1, 18.3, -14), B(32.7, 17.3, 180), carp(30.4, 17.6)],
  'Hatalı geçme': () => [...yolH({ orta: 'düz' }), okk(10, 20.6, 14, -3.2, 0, .5), okk(50, 17.25, -13, 0, 1), { t: 'arac', k: 'kamyon', x: 24, y: 20.8, r: 0, s: 'C', ad: 'Geçilen araç', c: '#55607a', yon: true }, A(28.4, 17.3, 0), B(33, 17.25, 180), carp(30.7, 17.3)],
  'Geri gitme ya da parktan çıkma': () => [...yolH(), ...kaldirim(), { t: 'alan', k: 'park', x: 30, y: 28, w: 14, h: 7, r: 0, s: 'Otopark', kl: true }, okk(30, 32, 0, -5.5), okk(8, 20.75, 13, 0, 1), A(30, 23.5, 90, { yon: false, arka: 1 }), B(26.7, 20.75), carp(29.1, 21.3)],
  'Park etmiş ya da duran araca çarpma': () => [...yolH(), ...kaldirim(), okk(10, 20.75, 13, .3), A(30.3, 21), B(34.9, 21.5, 0, { yon: false, arka: 1 }), carp(32.6, 21.2)],
  'Kapı açılması': () => [...yolH(), ...kaldirim(), okk(14, 20.1, 12, 0, 1), A(34.5, 21.5, 0, { yon: false, kapi: true }), B(32.2, 20.05), carp(33.9, 20.2)],
  'Yayaya çarpma': () => [...yolH(), ...kaldirim(), { t: 'gecit', x: 34, y: 19, w: 7, h: 3, r: 90, kl: true }, okk(12, 20.75, 13, 0), okk(34, 26.5, 0, -4.2, 1), A(30.9, 20.75), { who: 1, t: 'yaya', x: 34, y: 20.9, r: 0, w: 1.4, h: 1.4 }, carp(33.3, 20.8)],
  'Dar yolda karşılaşma': () => [...yolH({ h: 5, n: 1, orta: 'yok' }), okk(12, 19.9, 12, 0), okk(48, 18.1, -11, 0, 1), A(27.9, 19.5), B(32.5, 18.6, 180), carp(30.2, 19)],
  'Tek araçlı kaza': () => [{ t: 'yol', x: 30, y: 22, w: 56, h: 7, n: 2, orta: 'düz', b: 9, r: 0, kl: true }, { t: 'iz', x: 27, y: 28, dx: 8.5, dy: 2.6 }, okk(13, 24.7, 10, 2.7), A(38, 31.2, 20), { t: 'agac', x: 42, y: 33.2, w: 4, h: 4, r: 0 }, carp(40.4, 32.3)]
};
// Taraf adlarından araç türü ve lejant yazısı çıkarılır
function sahneObjs(ad, P = []) {
  const yaya = P.find(p => p.rol === 'yaya'), sur = P.filter(p => p.rol !== 'yaya'), pick = i => ad === 'Yayaya çarpma' ? (i ? yaya : sur[0]) : sur[i], out = SAHNE[ad]().map(({ who, arka, ...o }) => {
    if (who == null) return o.t === 'arac' ? { ...o, w: VEH[o.k][0], h: VEH[o.k][1] } : o; const p = pick(who), s = who ? 'B' : 'A'; if (o.t === 'yaya') return { ...o, s, ad: p ? p.ad : 'Yaya' };
    const k = p ? arcOf(p.ad) : ad === 'Kapı açılması' && who ? 'bisiklet' : 'otomobil', [w, h] = VEH[k], len = VEH.otomobil[0], a = num(o.r) * Math.PI / 180, d = (len - w) / 2 * (arka ? -1 : 1); // çarpan uç yerinde kalsın
    return { yon: true, ...o, k, w, h, x: n2(o.x + Math.cos(a) * d), y: n2(o.y + Math.sin(a) * d), c: who ? '#c01528' : '#1240e0', s, ad: p ? partyShort(p.ad) : k };
  });
  return [...out, { t: 'lejant', x: 11.5, y: 5, r: 0, f: 1 }].map(o => ({ ...o, id: newId() }));
}
async function sahneSec(c) {
  let sel = null; const P = kusurOf(c).p, cards = Object.keys(SAHNE).map(ad => { const b = h('button', { type: 'button', class: 'sahne', onclick: () => { sel = ad; cards.forEach(x => x.classList.toggle('on', x === b)); } }); const f = h('div'); f.innerHTML = krokiSvg({ name: '', W: 60, o: sahneObjs(ad, P) }, { no: '' }, { bare: true }); f.firstChild.setAttribute('width', '100%'); f.firstChild.removeAttribute('height'); b.append(f, ad); return b; });
  const r = await dialog('Hazır sahne seç', [h('p', { class: 'small soft' }, P.length ? 'Araçlar, Kusur sekmesindeki taraflara göre yerleşir. Konumlar temsilîdir, sonra siz düzeltirsiniz.' : 'Konumlar temsilîdir. Kusur sekmesine tarafları eklerseniz plakalar kendiliğinden gelir.'), h('div', { class: 'sahneler' }, cards)], [['Sahneyi yerleştir', () => sel || (toast('Bir sahne seçin.'), undefined), 'p'], ['Vazgeç', null]]);
  return r ? { ad: r, o: sahneObjs(r, P) } : null;
}
