// Hazır raporu (DOCX, UDF, PDF, TXT) yapay zekâ kullanmadan alanlara dağıtır. Dosya tarayıcıda okunur, hiçbir yere gönderilmez.
const AYLAR = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
const LOW = s => String(s || '').toLocaleLowerCase('tr');
// "06.10.2026", "06 Ekim 2026 - 08 : 10", "06.12.2026 günü saat:09:40" → 2026-10-06 ya da 2026-10-06T08:10
function trDate(s) {
  s = String(s || ''); let m = s.match(/(\d{1,2})[./](\d{1,2})[./](\d{4})/), d;
  if (m) d = [m[3], +m[2], +m[1]]; else if ((m = s.match(/(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]+)\s+(\d{4})/)) && AYLAR.includes(LOW(m[2]))) d = [m[3], AYLAR.indexOf(LOW(m[2])) + 1, +m[1]];
  if (!d || d[1] < 1 || d[1] > 12 || d[2] < 1 || d[2] > 31) return '';
  const p = x => String(x).padStart(2, '0'), t = s.slice(m.index + m[0].length).match(/^\D{0,20}?(\d{1,2})\s*[:.]\s*(\d{2})(?!\d|\.\d)/); return `${d[0]}-${p(d[1])}-${p(d[2])}` + (t && +t[1] < 24 && +t[2] < 60 ? `T${p(t[1])}:${t[2]}` : '');
}
const PLT = /\(?\s*(\d{2})[\s-]*([A-ZÇĞİÖŞÜ]{1,3})[\s-]*(\d{2,5})\s*\)?/, plateOf = s => { const m = String(s).toLocaleUpperCase('tr').match(PLT); return m ? `${m[1]} ${m[2]} ${m[3]}` : ''; };

function parseRapor(text) {
  const L = text.split('\n').map(s => s.replace(/[\u00a0\t ]+/g, ' ').trim()).filter(Boolean), r = { tip: 'savcilik', taraf: {}, ifade: [] }, c = {}, P = [], low = L.map(LOW);
  const last = re => { for (let i = L.length - 1; i >= 0; i--) if (re.test(low[i]) && L[i].length < 130) return i; return -1; };
  const iC = low.findIndex(s => /içindekiler|incelemenin konusu/.test(s)), cover = L.slice(0, iC < 0 ? 40 : iC);
  const LAB = /^(soruşturma no|esas no|dosya no|dosya numarası|müşteki\s*\/\s*şüpheli|müşteki|şüpheli|mağdur|sanık|davacı|davalı|vekili|soruşturma konusu|dava|suç|kaza yeri|kaza tarihi|görevlendirme tarihi|verilen süre|keşif tarihi|rapor tarihi)\s*:\s*(.*)$/;
  const rows = []; for (const s of cover) { const m = LOW(s).match(LAB); if (m) rows.push([m[1].replace(/\s/g, ''), s.slice(s.indexOf(':') + 1).trim()]); else if (rows.length && !/bilirkişi|sicil|imza/i.test(s)) rows.at(-1)[1] += '\n' + s; }
  const get = k => rows.find(x => x[0] === k)?.[1] || '', one = s => s.replace(/\s*\n\s*/g, ' ').trim(), ph = s => /^[.…/\s]*$/.test(s) ? '' : s;
  const head = cover.slice(0, Math.max(0, cover.findIndex(s => LAB.test(LOW(s))))).filter(s => !/^t\.?\s*c\.?$/i.test(s) && !/bilirkişi raporu/.test(LOW(s))), title = s => s.split(' ').map(w => w[0] + LOW(w.slice(1))).join(' ');
  if (head[0]) r.mahkeme = title(head[0]).replace(/(Başsavcılığı|Mahkemesi)n[ae]$/, '$1'); if (head[1]) r.buro = title(head[1]); if (r.mahkeme && /Mahkemesi$/.test(r.mahkeme)) r.tip = 'trafik';
  r.no = one(get('soruşturmano') || get('esasno') || get('dosyano') || get('dosyanumarası')).replace(/\s*([-/])\s*/g, '$1'); r.dava = title(one(get('soruşturmakonusu') || get('dava') || get('suç')) || ' ').trim();
  c.no = r.no; c.place = one(get('kazayeri')); c.date = trDate(one(get('kazatarihi'))); if (c.date && c.date.length === 10) c.date += 'T00:00';
  r.gorevTarih = trDate(get('görevlendirmetarihi')).slice(0, 10); r.sure = get('verilensüre').match(/\d+/)?.[0] || ''; r.kesif = trDate(ph(one(get('keşiftarihi')))); r.tarih = trDate(get('raportarihi')).slice(0, 10);
  // Taraflar
  rows.forEach(([k, v], i) => {
    if (!/^(müşteki|şüpheli|mağdur|sanık|davacı|davalı)/.test(k)) return; const s = one(v), pl = plateOf(s), nm = s.split('(')[0].trim(); if (!nm || /^k\.?\s*h\.?$/i.test(nm)) return;
    const arac = LOW(s.match(/plakalı\s+([^\s,)]+)/i)?.[1] || ''), yaya = /yaya/i.test(s) && !pl, p = { id: newId(), ad: yaya ? 'Yaya ' + nm : `${pl ? pl + ' plakalı ' : ''}${arac ? arac + ' ' : ''}${/yolcu/i.test(s) ? 'yolcusu' : 'sürücüsü'} ${nm}`, rol: yaya ? 'yaya' : 'sürücü', zor: '', oran: '', v: [], _pl: pl, _nm: nm };
    P.push(p); const vk = rows[i + 1]?.[0] === 'vekili' ? one(rows[i + 1][1]) : ''; r.taraf[p.id] = { sifat: SIFAT.find(x => LOW(x) === k) || '', vekil: ph(vk.replace(/^-$/, '')), tc: s.match(/(?<!\d)[1-9]\d{10}(?!\d)/)?.[0] || '' };
  });
  const partyOf = s => { const pl = plateOf(s.slice(0, 140)), l = LOW(s.slice(0, 140)); return P.find(p => pl && p._pl === pl && l.includes(LOW(p._nm).split(' ')[0])) || P.find(p => l.includes(LOW(p._nm))); }, isHead = s => s.length < 130 && /[:;]\s*$/.test(s) && !!partyOf(s);
  // Bölümler: içindekilerde de geçtikleri için son geçtikleri yer alınır
  const at = { konu: last(/incelemenin konusu/), soru: last(/cevaplaması gereken sorular/), unsur: last(/maddi unsurlar/), yontem: last(/inceleme yöntemi/), analiz: last(/analiz, tespit/), olay: last(/olayın gelişme şekli/), arac: last(/kazaya karışan araç/), ifade: last(/ifade beyanları\s*[;:]?$/), kaza: last(/kaza ile ilgili/), deg: last(/^(5\.5\.?\s*)?değerlendirme\s*[:;]?$/), sonuc: last(/gerekçeli sonuç/) }, marks = Object.values(at).filter(i => i >= 0).sort((a, b) => a - b), body = k => at[k] < 0 ? [] : L.slice(at[k] + 1, marks.find(i => i > at[k]) ?? L.length);
  const M = iC < 0 ? [] : L.slice(iC), whole = one(M.join(' '));
  r.olay = body('olay').join('\n').replace(/^\d+(\.\d+)+\.?\s+/, ''); r.sorular = body('soru').join('\n'); r.sekil = cap(low1(whole.match(/((?:tek|çift|çok) taraflı[^.,;]{0,60}?trafik kazası)/i)?.[1] || ''));
  // Yol
  const y = one(body('unsur').join(' ')), Y = LOW(y), has = (k, a) => { const x = a.find(([re]) => re.test(Y)); if (x) r[k] = x[1]; }, nums = [...y.matchAll(/\((\d+(?:[.,]\d+)?)\)\s*m/g)].map(m => +m[1].replace(',', '.'));
  has('yerlesim', [[/yerleşim yeri dışı/, 'yerleşim yeri dışı'], [/yerleşim yeri içi/, 'yerleşim yeri içi']]); has('sinif', [[/cadde yol/, 'cadde'], [/sokak yol/, 'sokak'], [/bulvar/, 'bulvar'], [/otoyol/, 'otoyol'], [/devlet yol/, 'devlet yolu'], [/il yol/, 'il yolu']]); has('yon', [[/tek yönlü/, 'tek yönlü'], [/bölünmüş/, 'bölünmüş'], [/iki yönlü|çift yönlü/, 'iki yönlü']]);
  has('kaplama', [[/asfalt/, 'asfalt'], [/parke/, 'parke'], [/beton/, 'beton'], [/stabilize/, 'stabilize'], [/toprak/, 'toprak']]); has('yatay', [[/sert viraj/, 'sert viraj'], [/viraj/, 'hafif viraj'], [/düz yol/, 'düz yol']]); has('dusey', [[/eğimsiz/, 'eğimsiz'], [/tepe üstü/, 'tepe üstü'], [/eğimli/, 'eğimli']]); has('gun', [[/vaktin gündüz/, 'gündüz'], [/vaktin gece/, 'gece'], [/alacakaranlık/, 'alacakaranlık']]); has('hava', [[/havanın açık/, 'açık'], [/havanın bulutlu/, 'bulutlu'], [/havanın yağ/, 'yağmurlu'], [/havanın kar/, 'karlı'], [/havanın sis/, 'sisli']]); has('zemin', [[/zeminin kuru|kuru zemin/, 'kuru'], [/zeminin ıslak|ıslak zemin/, 'ıslak'], [/zeminin buz|buzlu/, 'buzlu'], [/zeminin kar/, 'karlı']]);
  has('cizgi', [[/çizgisinin (olma|bulunma)/, 'bulunmayan'], [/çizgisinin (olduğu|bulunduğu)/, 'bulunan']]); has('isaret', [[/işaretlerinin (olma|bulunma)/, 'bulunmadığı'], [/işaretlerinin\s+(olduğu|bulunduğu)/, 'bulunduğu']]); has('kavsak', [[/t kavşak/, 'T kavşak'], [/dönel kavşak/, 'dönel kavşak'], [/dört yön/, 'dört yönlü kavşak']]);
  if (/yol sorunu bulunma/.test(Y) && /görüşünün yeterli|görüşe engel[^.]*bulunma/.test(Y)) r.engel = 'yok'; r.serit = Y.match(/\(?(\d+)\)?\s*şeritli/)?.[1] || ''; r.hiz = Y.match(/hız (?:limiti|sınırı\S*)\s*\(?(\d+)/)?.[1] || '';
  let swap = false; if (nums.length) { const s = +r.serit || 1, small = Math.min(...nums), big = Math.max(...nums); r.genis = String(nums.length > 1 && Math.abs(small * s - big) < .1 ? small : nums[0]); swap = nums.length > 1 && +r.genis === small && s > 1 && /\(?\d+[.,]?\d*\)?\s*m şerit genişliği/.test(Y) && new RegExp(big.toFixed(2).replace('.', '[.,]')).test(Y.match(/\(([\d.,]+)\)\s*m şerit genişliği/)?.[1] || ''); }
  // İfadeler
  { let cu = null; for (const s of body('ifade')) { const q = s.search(/[iİıI]fadesinde\s*:?/); if (isHead(s) || (q < 0 && s.length < 130 && /tanık|yolcu/i.test(s) && /[:;]\s*$/.test(s))) { cu = { kim: (partyOf(s)?.ad || s.replace(/^\d+(\.\d+)*\.?\)?\s*/, '').replace(/\s*[:;]\s*$/, '')), bas: '', metin: '' }; r.ifade.push(cu); } else if (cu) { if (q >= 0 && !cu.metin) { cu.bas = s.slice(0, q).replace(/\s*al[ıI]nan\s*$/i, '').trim(); cu.metin = s.slice(q).replace(/^[iİıI]fadesinde\s*:?\s*/, ''); } else cu.metin += '\n' + s; } } r.ifade.forEach(x => { x.metin = x.metin.replace(/\s*şeklinde beyanda bulunmuştur\.?\s*$/i, '').replace(/^['‘’“"]\s*|\s*['‘’”"]$/g, '').trim(); }); }
  // Keşif, tespitler ve sonuç
  const clean = s => s.replace(/(d[ıiuü]ğ|t[ıiuü]ğ)([ıiuü])n[dt][ae]n dolayı.*$/i, '$1$2,'), res = s => KUSURS.find(x => UP(s).replace(/\s+/g, ' ').includes(x === 'KUSURSUZ' ? 'KUSURSUZ' : x)) || '', RES = s => ['ÜST DERECEDE TALİ KUSURLU', 'ALT DERECEDE TALİ KUSURLU'].find(x => UP(s).replace(/\s+/g, ' ').includes(x)) || res(s);
  { let cu = null; const intro = []; for (const s of body('kaza')) { if (isHead(s)) { cu = r.taraf[partyOf(s).id]; cu.mad = []; } else if (cu) { const k = RES(s); if (k) cu.sonuc = k; const t = clean(s); if (!/^bu tespitler sonucunda/i.test(t)) cu.mad.push(t); } else intro.push(s); } for (const t of Object.values(r.taraf)) if (Array.isArray(t.mad)) t.mad = t.mad.join('\n');
    const g = intro.find(s => /gelindi|gidil/i.test(s)); if (g) { if (!r.kesif) r.kesif = trDate(g); r.kesifNot = g.replace(/^.*?(gelindi|gidildi|gidilerek[^.]*)\.\s*/i, '').replace(/\s*çevrede yapılan inceleme araştırma neticesinde;?\s*$/i, '').trim(); } if (r.kesif && r.kesif.length === 10) r.kesif += 'T00:00'; }
  // Değerlendirme ve ihlaller: maddeler "doğrulanmadı" olarak gelir
  { let cu = null; for (const s of body('deg')) { const p = !/^\d\.\)/.test(s) && /plakalı/i.test(s.slice(0, 60)) && /^(\d+(\.\d+)*\.?\s*)?\(?\s*\d{2}[\s-]/.test(s) ? partyOf(s) : null;
    if (p) { cu = p; const e = LOW(s).indexOf(LOW(p._nm)); r.taraf[p.id].anlat = cap(s.slice(e < 0 ? 0 : e + p._nm.length).replace(/^\s*[;:]\s*/, '').replace(/olduğunun değerlendirildiğinden\s*$/i, 'olduğu değerlendirilmiştir.').trim()); }
    else if (cu && /trafik kanunu/i.test(s) && !/kanunu ve karayolları/i.test(s.slice(0, 80))) { const no = s.match(/\((\d{2})\)/)?.[1]; if (no) { const rest = s.slice(s.indexOf('(' + no + ')') + 4), let2 = [...rest.matchAll(/(?:^|[\s(,“'])\(?([a-nA-NıI])\)/g)].map(m => LOW(m[1])), ks = [...new Set(let2)].map(x => `KTK ${no}/${x}`).filter(x => MEVK[x]); for (const x of ks.length ? ks : MEVK['KTK ' + no] ? ['KTK ' + no] : []) if (!cu.v.some(v => v.k === x)) cu.v.push({ k: x, src: '', why: 'Aktarılan raporda yazılı. Dayandığı delili yazıp doğrulayın.', ok: false }); } } } }
  for (const s of body('sonuc')) { const p = /plakalı|sürücü|yaya/i.test(s) && partyOf(s), k = p && RES(s); if (k) r.taraf[p.id].sonuc = k; const d = /arz ederim|raporudur/i.test(s) && trDate(s); if (d) r.tarih ||= d.slice(0, 10); }
  const iB = L.findIndex(s => /^(adli )?trafik bilirkişi(si)?$/i.test(s)); if (iB > 0) { r.uzman = L[iB - 1]; r.unvan = L[iB]; r.sicil = L.slice(iB, iB + 3).join(' ').match(/sicil\D{0,6}(\d+)/i)?.[1] || ''; }
  const eki = L.findLastIndex(s => /^ek(i|leri?)?\s*:?$/i.test(s)); if (eki > 0) r.ekler = L.slice(eki + 1).map(s => s.replace(/^\d+[.)]\s*/, '').replace(/^\(\s*|\s*\)$/g, '')).join('\n');
  P.forEach(p => { delete p._pl; delete p._nm; }); for (const k in r) if (r[k] === '' || r[k] == null) delete r[k];
  return { c, r, P, swap };
}
async function aktarRapor(file) {
  const o = parseRapor(blocksText(cleanBlocks(await readDoc(file)))), { c, r, P } = o;
  if (!c.no && !P.length && !r.olay) throw new Error('Bu belgede rapor alanları bulunamadı. Taranmış PDF okunamaz, Word ya da UDF dosyasını deneyin.');
  const ok = [['Dosya numarası', c.no], ['Kaza yeri', c.place], ['Kaza tarihi', fmtDate(c.date)], ['Görevlendiren makam', r.mahkeme], ['Taraflar', P.map(p => p.ad).join('; ')], ['Olay anlatımı', r.olay && 'var'], ['İfadeler', r.ifade.length && r.ifade.length + ' ifade'], ['Tespit ve değerlendirmeler', Object.values(r.taraf).filter(t => t.mad || t.anlat).length + ' taraf'], ['Yazılı kural ihlalleri', P.reduce((a, p) => a + p.v.length, 0) + ' madde, doğrulanmadı'], ['Bilirkişi', r.uzman]];
  if (!await dialog('Raporu yeni dosyaya aktar', [h('ul', {}, ok.map(([t, v]) => h('li', { class: v ? '' : 'red' }, `${t}: ${v || 'bulunamadı'}`))), o.swap && h('p', { class: 'note' }, 'Şerit genişliği ile toplam genişlik belgede yer değiştirmiş görünüyor. Küçük olan şerit genişliği olarak alındı.'), h('p', { class: 'small soft' }, 'Belge bu tarayıcıda okundu, yapay zekâya gönderilmedi. Aktarılan her alanı kontrol edin.')], [['Dosyayı oluştur', true, 'p'], ['Vazgeç', null]])) return;
  await createCase({ no: c.no || 'Aktarılan rapor', date: c.date || '', place: c.place || '', type: /ölüm/i.test(r.sekil + r.dava) ? TYPES[2] : /yarala/i.test(r.sekil + r.dava) ? TYPES[1] : TYPES[0], parties: P.map(p => p.ad).join('\n'), desc: '' }, { rapor: r, kusur: { p: P } }, 'Dosya hazır rapordan aktarıldı', 'rapor');
}

// ---- Süre takibi ----
const DAY = 864e5;
function kalan(c) { const r = c.rapor || {}; if (!r.gorevTarih || !num(r.sure) || c.status !== 'devam') return null; const [y, m, d] = r.gorevTarih.split('-').map(Number), son = new Date(y, m - 1, d + num(r.sure)), t = new Date(); if (r.tarih && new Date(r.tarih + 'T00:00') <= son && t > son) return null; return { son, gun: Math.round((son - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / DAY) }; }
const kalanText = k => k.gun < 0 ? `Süre ${-k.gun} gün önce doldu` : k.gun === 0 ? 'Süre bugün doluyor' : `${k.gun} gün kaldı`;
const kalanTag = c => { const k = kalan(c); return k ? h('span', { class: 'tag', style: k.gun <= 5 ? 'background:#c01528;color:#fff' : null, title: 'Son gün ' + k.son.toLocaleDateString('tr-TR') }, kalanText(k)) : null; };
