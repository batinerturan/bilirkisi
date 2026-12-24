// Uygulama: panel, dosya ekranı, sihirbaz, asistan
const S = { view: 'panel', cid: null, team: false, tab: 'ozet', step: 1, q: '', form: null };
let MINE = [], TEAM = [], loaded = { mine: false, team: false }, cur = null, D = null, unsub = [], openItem = null, dirty = null, pending = false, moving = false, names = {};
const TYPES = ['Trafik kazası, maddi hasarlı', 'Trafik kazası, yaralanmalı', 'Trafik kazası, ölümlü', 'İş kazası', 'Yangın', 'Hırsızlık', 'Mala zarar verme', 'Diğer'];
const STATUS = { devam: 'Devam ediyor', tamam: 'Taslak tamam', arsiv: 'Arşiv', silindi: 'Çöp kutusu' };
const STEPS = [['Genel görünüm', 'Olay yerinin genel görünümünü yükleyin. Mümkünse karşılıklı iki yönden, bütün alan görünecek şekilde.'], ['Araçlar ve nesneler', 'Araçların ya da ilgili nesnelerin fotoğraflarını yükleyin. Son konumları ve plakaları okunur olsun.'], ['Hasarlı bölgeler', 'Hasarlı bölgeleri yakından ve bir de aracın bütünü içinde gösteren fotoğraflar yükleyin.'], ['Yol ve işaretler', 'Yolun, kavşağın, trafik levhalarının ve yer çizgilerinin fotoğraflarını yükleyin.'], ['Ölçüm ve belgeler', 'Varsa olay yeri ölçüm notlarının fotoğraflarını yükleyin. PDF, DOCX ve TXT dosyalarını Belgeler sekmesinden ekleyin.']];
const VIEWS = [['panel', 'Panel'], ['devam', 'Devam eden dosyalar'], ['tamam', 'Tamamlanan taslaklar'], ['arsiv', 'Arşiv'], ['silindi', 'Çöp kutusu'], ['video', 'Video seslendir'], ['profil', 'Profil'], ['mevzuat', 'Trafik mevzuatı'], ['guven', 'Güvenlik ve kurallar']];
const TABS = [['ozet', 'Özet'], ['olay', 'Olay yeri'], ['foto', 'Fotoğraflar'], ['belge', 'Belgeler'], ['bilgi', 'Bilgi ve sorular'], ['kroki', 'Krokiler'], ['kusur', 'Kusur'], ['rapor', 'Bilirkişi raporu'], ['taslak', 'Taslaklar'], ['gecmis', 'Geçmiş']];
const cases = () => [...MINE, ...TEAM].sort((a, b) => (b.updated || 0) - (a.updated || 0));
const pick = v => cases().filter(c => v === 'ekip' ? c.team && c.status !== 'silindi' : v === 'panel' ? c.status !== 'silindi' && c.status !== 'arsiv' : c.status === v);
const who = id => id === UID ? 'Siz' : names[id] || 'Ekip üyesi';
async function loadNames(ids) { const need = ids.filter(i => i && !names[i]); if (!need.length || !USER) return; const p = await USER.profiles(need); for (const i of need) names[i] = p?.[i]?.name || 'Ekip üyesi'; }

// ---- Gezinme ----
// Giriş hareketi yalnızca ekran ya da sekme değişince oynar. Hareket sürerken kayıt yenilenirse kaldığı yerden devam eder
let girK = '', girT = 0, girS = 0;
const mount = (...k) => {
  const m = $('main'), y = [S.view, S.cid, S.tab].join('|'), t = performance.now(); m.replaceChildren(...k.flat(3).filter(Boolean));
  if (y !== girK) { const sek = S.view === 'dosya' && girK.startsWith('dosya|' + S.cid + '|'); girK = y; girT = t; clearTimeout(girS); m.classList.toggle('sek', sek); m.classList.add('gir'); girS = setTimeout(() => m.classList.remove('gir', 'sek'), 1500); }
  m.style.setProperty('--g', -Math.round(t - girT) + 'ms'); m.classList.toggle('duran', t - girT > 2600);
};
async function leave() { if (dirty) { try { await dirty(); } catch (e) { if (!e.reload) throw e; } } dirty = null; openItem = null; }
async function go(view, o = {}) { try { await leave(); } catch (e) { return fail(e); } Object.assign(S, { view, cid: null }, o); closeCase(); $('side').classList.remove('open'); render(); scrollTo(0, 0); }
function closeCase() { unsub.forEach(f => f()); unsub = []; cur = D = null; }
async function openCase(c, tab = 'ozet') {
  try { await leave(); } catch (e) { return fail(e); } closeCase();
  Object.assign(S, { view: 'dosya', cid: c.id, team: !!c.team, tab }); cur = c; D = { photos: [], docs: [], facts: [], sketches: [], drafts: [] };
  $('side').classList.remove('open'); render(); scrollTo(0, 0);
  for (const p of PARTS) unsub.push(sub(c, p).onSnapshot(s => { if (cur !== c && cur?.id !== c.id) return; D[p] = s.docs.map(plain).sort((a, b) => (a.t || 0) - (b.t || 0)); if (!openItem) refresh(); }, fail));
  if (mayWrite(c)) { log(c, 'Dosya açıldı'); if (c.team && !(c.people || []).includes(UID)) patch(caseRef(c), { people: [...(c.people || []), UID] }).catch(() => { }); }
}
async function openTab(t) { try { await leave(); } catch (e) { return fail(e); } S.tab = t; render(); }
// Yazı yazılırken ekranı yenilemez, alan bırakılınca yeniler
function refresh() { const a = document.activeElement; if (openItem || S.view === 'yeni' || S.view === 'hizli' || S.view === 'video' || (S.view === 'profil' && PROF)) return; if (a && $('main').contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { pending = true; return; } render(); }
$('main').addEventListener('focusout', () => setTimeout(() => { if (pending && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) { pending = false; refresh(); } }, 250));

function nav() {
  const n = v => ['panel', 'guven', 'mevzuat', 'profil', 'video'].includes(v) ? '' : pick(v).length || '';
  $('side').replaceChildren(h('strong', {}, 'Adli Dosya Masası'), h('button', { type: 'button', class: 'sahip', title: 'Profili aç', onclick: () => go('profil') }, h('i', { class: 'avatar', 'aria-hidden': 'true' }, basHarf(profilAd())), h('span', { class: 'kisi' }, h('b', {}, profilAd()), h('br'), profilRutbe())), h('button', { type: 'button', class: 'new', onclick: () => go('yeni') }, 'Yeni dosya oluştur'),
    ...MENU_SIRA.map(v => VIEWS.find(x => x[0] === v)).filter(Boolean).flatMap(([v, t]) => [GRUP[v] && h('p', { class: 'grp' }, GRUP[v]), h('button', { type: 'button', class: S.view === v ? 'on' : '', 'aria-current': S.view === v ? 'page' : null, onclick: () => go(v) }, ikon(v), t, h('span', {}, String(n(v))))]).filter(Boolean),
    h('p', { class: 'end' }, 'Kayıtlar yalnızca bu tarayıcıda durur. Düzenli yedek alın.'));
}
function render() {
  nav();
  if (!DB || !UID) return mount(karsilama(S.boot));
  if (S.view === 'dosya') return cur ? renderCase() : mount(h('p', {}, 'Dosya bulunamadı.'));
  if (S.view === 'yeni') return renderNew(); if (S.view === 'hizli') return renderHizli(); if (S.view === 'video') return renderVideo(); if (S.view === 'guven') return renderRules(); if (S.view === 'profil') return renderProfil(); if (S.view === 'mevzuat') return renderMevzuat(); if (S.view === 'panel') return renderPanel();
  const v = S.view; mount(h('div', { class: 'col' }, h('h1', {}, VIEWS.find(x => x[0] === v)[1]), v === 'ekip' && h('p', { class: 'soft' }, 'Bu dosyaları siteye davet edilen herkes rolüne göre görür.'), v === 'silindi' && h('p', { class: 'soft' }, 'Çöpteki dosyalar siz kalıcı silene kadar saklanır.'), list(v)));
}

// ---- Panel ----
function list(v, limit) {
  const box = h('div', { class: 'cases' }), low = s => String(s || '').toLocaleLowerCase('tr');
  const draw = () => { const q = low(S.q), r = pick(v).filter(c => !q || low([c.no, c.place, c.type, c.parties].join(' ')).includes(q)).slice(0, limit); box.replaceChildren(...(r.length ? r.map(c => h('button', { type: 'button', onclick: () => openCase(c) }, h('span', {}, h('b', {}, c.no), adimlar(c)), h('span', {}, [c.type, c.place].filter(Boolean).join(', '), h('br'), h('span', { class: 'small soft' }, 'Son işlem ' + fmt(c.updated))), h('span', { class: 'tag ' + (c.team ? 't' : '') }, c.team ? 'Ekip' : STATUS[c.status]), kalanTag(c) && h('span', { style: 'grid-column:1/-1' }, kalanTag(c)))) : [q || loaded.mine ? h('div', { class: 'bosk' }, ikon(q ? 'ara' : IKON[v] ? v : 'devam'), h('p', {}, q ? 'Aramanıza uyan dosya yok.' : 'Burada dosya yok.')) : h('div', { class: 'iskelet', role: 'status', 'aria-label': 'Dosyalar yükleniyor' }, h('i'), h('i'), h('i'))])); };
  draw(); return [h('input', { id: 'ara', type: 'search', value: S.q, placeholder: 'Dosya no, yer ya da araç ara', 'aria-label': 'Dosyalarda ara', oninput: e => { S.q = e.target.value; draw(); } }), box];
}
function pickFile(text, accept, multiple, fn, cls = '') { const i = h('input', { type: 'file', accept, multiple, hidden: true, onchange: async e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) try { await fn(f); } catch (x) { fail(x); } } }); return [i, btn(text, () => i.click(), cls)]; }

// ---- Yeni dosya ----
function infoForm(v, onInput) {
  const set = k => e => { v[k] = e.target.value; onInput?.(); }, inp = (k, t, at = {}) => field(t, h('input', { id: 'd-' + k, value: v[k] || '', oninput: set(k), maxlength: 300, ...at }));
  return [h('div', { class: 'g2' }, inp('no', 'Dosya numarası (soruşturma ya da esas no)', { required: true }), inp('date', 'Olay tarihi ve saati', { type: 'datetime-local' }), field('Olay türü', select(TYPES, v.type ||= TYPES[0], { id: 'd-type', onchange: set('type') }))), inp('place', 'Olay yeri'), field('İlgili araç veya kişiler (gerekiyorsa)', h('textarea', { id: 'd-parties', value: v.parties || '', maxlength: 4000, oninput: set('parties') })), field('Dosyanın açıklaması', h('textarea', { id: 'd-desc', value: v.desc || '', maxlength: 8000, rows: 5, oninput: set('desc') }))];
}
async function createCase(v, extra, act, tab) {
  const c = { id: newId(), team: false, no: v.no.trim(), date: v.date, place: v.place.trim(), type: v.type, parties: v.parties || '', desc: v.desc || '', status: 'devam', steps: {}, created: now(), updated: now(), by: UID, people: [UID], ...extra }, { id, team, ...body } = c;
  if (bytes(JSON.stringify(body)) > 250000) throw new Error('Rapor tek dosya kaydı için çok uzun.'); await caseRef(c).set(body); await log(c, act); S.step = 1; await openCase(c, tab);
}
function gorevForm(v) {
  const r = v.rapor ||= { tip: 'savcilik' }; if (PROF) for (const k of ['mahkeme', 'buro']) if (r[k] == null && PROF[k]) r[k] = PROF[k];
  const f = (k, t, at = {}) => field(t, h('input', { id: 'g-' + k, value: r[k] || '', maxlength: 200, oninput: e => r[k] = e.target.value, ...at }));
  return h('fieldset', { class: 'zone col', style: 'border:0;margin:0' }, h('h2', {}, 'Görevlendirme'), h('p', { class: 'small soft' }, 'Bilmediklerinizi boş bırakın. Yazdıklarınız raporun kapağına kendiliğinden gelir.'), h('div', { class: 'g2' }, field('Hazırlanacak rapor', select([['savcilik', 'Savcılık raporu (7 bölüm)'], ['trafik', 'Mahkeme trafik raporu (6 bölüm)'], ['genel', 'Genel bilirkişi raporu']], r.tip, { id: 'g-tip', onchange: e => r.tip = e.target.value })), f('mahkeme', 'Görevlendiren makam', { placeholder: 'Örn. Örnek Cumhuriyet Başsavcılığı' }), f('buro', 'Büro'), f('dava', 'Soruşturma ya da dava konusu', { placeholder: 'Örn. Taksirle yaralama' }), f('gorevTarih', 'Görevlendirme tarihi', { type: 'date' }), f('sure', 'Verilen süre (gün)', { type: 'number', min: 1 })));
}
function renderNew() {
  const v = S.form ||= { type: TYPES[0], team: false }, err = h('p', { class: 'red', role: 'alert' });
  mount(h('form', { class: 'col', style: 'max-width:820px', novalidate: true, onsubmit: async e => {
    e.preventDefault(); const miss = [['no', 'dosya numarası'], ['date', 'olay tarihi'], ['place', 'olay yeri']].filter(([k]) => !v[k]?.trim()); if (miss.length) { err.textContent = 'Şunları doldurun: ' + miss.map(x => x[1]).join(', ') + '.'; $('d-' + miss[0][0]).focus(); return; }
    const b = e.submitter; if (b) b.disabled = true;
    try {
      if (cases().some(c => c.no.trim() === v.no.trim()) && !await sure('Bu numarayla dosya var', `${v.no} numaralı bir dosya zaten kayıtlı. İkinci bir dosya açılsın mı?`, 'Yine de aç')) return;
      const rp = { tip: 'savcilik' }; for (const [k, x] of Object.entries(v.rapor || {})) if (x) rp[k] = x; if (rp.tip !== 'genel') rp.no = v.no.trim(); await createCase(v, { rapor: rp }, 'Dosya oluşturuldu', 'foto'); S.form = null;
    } catch (x) { fail(x); } finally { if (b) b.disabled = false; }
  } }, h('h1', {}, 'Yeni dosya'), h('div', { class: 'zone row' }, h('p', { style: 'flex:1 1 300px' }, 'Trafik kazası için hızlı form dosyayı, krokiyi ve rapor taslağını birlikte kurar. Hazır raporunuz varsa alanlar ondan da dolabilir.'), btn('Hızlı forma geç', () => go('hizli'), 'p'), pickFile('Hazır raporu aktar', '.docx,.udf,.pdf,.txt', false, f => aktarRapor(f[0]))), h('p', { class: 'soft' }, 'Önce dosya bilgileri. Ardından fotoğraflar sırayla istenecek. Dosya size özel açılır, ekiple paylaşmayı sonra siz seçersiniz.'), infoForm(v), gorevForm(v), err, h('div', { class: 'row' }, h('button', { class: 'b p', type: 'submit' }, 'Dosyayı aç ve fotoğraflara geç'), btn('Vazgeç', () => { S.form = null; go('panel'); }))));
}

// ---- Dosya ekranı ----
function renderCase() {
  const c = cur; mount(h('header', { class: 'dbas' }, halka(c), h('div', {}, h('h1', { style: 'overflow-wrap:anywhere' }, 'Dosya ' + c.no), h('p', {}, [c.type, c.place, fmtDate(c.date)].filter(Boolean).join(' · '))), h('div', { class: 'row' }, h('span', { class: 'tag ' + (c.team ? 't' : '') }, c.team ? 'Ekiple paylaşılıyor' : 'Yalnızca size açık'), h('span', { class: 'tag' }, STATUS[c.status]), kalanTag(c))),
    h('div', { class: 'tabs', role: 'tablist' }, TABS.map(([t, n]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(S.tab === t), class: S.tab === t ? 'on' : '', onclick: () => openTab(t) }, n, (k => k ? h('span', { class: 'tsay', 'aria-hidden': 'true' }, k) : null)(({ foto: D.photos, belge: D.docs, kroki: D.sketches, taslak: D.drafts })[t]?.length)))),
    c.status === 'silindi' && h('p', { class: 'note' }, 'Bu dosya çöp kutusunda. Düzenlemek için Özet sekmesinden geri alın.'), c.team && ROLE.write === false && h('p', { class: 'note' }, 'Görüntüleyici rolündesiniz. Dosyayı okuyabilir, değiştiremezsiniz.'),
    { ozet: tabInfo, olay: tabOlay, foto: tabPhotos, belge: tabDocs, bilgi: tabFacts, kroki: tabKroki, kusur: tabKusur, rapor: tabRapor, taslak: tabDrafts, asistan: tabChat, gecmis: tabLog }[S.tab](c, mayWrite(c)));
}
const raporEksik = c => (blocksText(isTrafik(c.rapor) ? trB(c, c.rapor || {}, kusurOf(c)) : raporBlocks(c.rapor)).match(MISS) || []).length;
const openQs = () => D.facts.filter(f => !f.v), unverified = () => D.facts.filter(f => f.v && !f.ok);
const missingIn = d => (blocksText(d.b).match(MISS) || []).length;

function tabInfo(c, w) {
  const v = structuredClone(c), state = h('p', { class: 'small soft', role: 'status' });
  const setS = (s, t) => async () => { await touch(c, { status: s }); await log(c, t); toast(t + '.'); render(); };
  return h('div', { class: 'two' }, h('fieldset', { class: 'col', disabled: !w, style: 'border:0;padding:0;margin:0' }, infoForm(v, () => state.textContent = 'Kaydedilmemiş değişiklik var.'), h('div', { class: 'row' }, w && btn('Bilgileri kaydet', async () => { if (!v.no.trim()) return toast('Dosya numarası boş olamaz.'); const x = {}; for (const k of ['no', 'date', 'place', 'type', 'parties', 'desc']) x[k] = v[k] || ''; const ch = Object.keys(x).filter(k => x[k] !== (c[k] || '')); await touch(c, x); await log(c, 'Dosya bilgileri değişti: ' + ch.join(', ')); document.activeElement?.blur(); render(); toast('Kaydedildi.'); }, 'p'), state)),
    h('div', { class: 'col' }, rehber(c, w),
      w && c.status === 'devam' && btn('Taslağı tamamla', async () => {
        const m = D.drafts.reduce((a, d) => a + missingIn(d), 0) + raporEksik(c), warn = [...(isTrafik(c.rapor) ? trChecks(c, c.rapor || {}, kusurOf(c)) : []), m && m + ' yer hâlâ eksik ya da doğrulanacak işaretli.', openQs().length && openQs().length + ' soru cevapsız.', unverified().length && unverified().length + ' bilgi doğrulanmadı.'].filter(Boolean);
        if (await dialog('Taslağı tamamla', [warn.length ? h('ul', { class: 'red' }, warn.map(x => h('li', {}, x))) : h('p', {}, 'Eksik işareti ya da bekleyen soru yok.'), h('p', {}, 'Bu adım belgeyi resmî yapmaz. Çıktılarda TASLAK ibaresi kalır.')], [['Kontrol ettim, tamamla', true, 'p'], ['Geri dön', null]])) await setS('tamam', 'Taslak tamamlandı olarak işaretlendi')();
      }, 'p'),
      w && c.status !== 'devam' && btn('Yeniden düzenlemeye aç', setS('devam', 'Dosya yeniden açıldı')), w && c.status !== 'arsiv' && btn('Arşive kaldır', setS('arsiv', 'Arşive kaldırıldı')),
      w && !c.team && ROLE.write !== false && btn('Ekiple paylaş', async () => { if (!await dialog('Ekiple paylaş', [h('p', {}, 'Dosya, siteye davet ettiğiniz herkese açılır: görüntüleyiciler okur, editörler değiştirir.'), h('p', { class: 'note' }, 'Siteyi herkese açık bağlantıyla yayınladıysanız, bağlantıyı bilen ve oturum açan herkes bu dosyayı okuyabilir.')], [['Paylaş', true, 'p'], ['Vazgeç', null]])) return; toast('Dosya taşınıyor…', 60000); await log(c, 'Ekiple paylaşıldı'); moving = true; try { await openCase(await moveCase(c, true)); } finally { moving = false; } toast('Dosya ekiple paylaşıldı.'); }),
      w && c.team && (ROLE.owner || ROLE.edit || c.people?.[0] === UID) && btn('Paylaşımı kapat, bana özel yap', async () => { if (!await sure('Paylaşımı kapat', 'Dosya ekibin ekranından kalkar ve yalnızca sizin alanınıza taşınır.', 'Bana özel yap')) return; await log(c, 'Paylaşım kapatıldı'); moving = true; try { await openCase(await moveCase(c, false)); } finally { moving = false; } toast('Dosya artık yalnızca size açık.'); }),
      btn('Yedeği indir (.zip)', () => backup(c)), w && btn('Çöp kutusuna taşı', async () => { if (await sure('Çöp kutusuna taşı', 'Dosya listelerden kalkar. İstediğinizde geri alabilirsiniz.', 'Taşı', 'd')) await setS('silindi', 'Çöp kutusuna taşındı')(); }, 'd'),
      c.status === 'silindi' && (!c.team || ROLE.write !== false) && [btn('Geri al', setS('devam', 'Çöp kutusundan geri alındı'), 'p'), btn('Kalıcı olarak sil', async () => { const i = h('input', { id: 'sil-no', 'aria-label': 'Dosya numarası' }); if (!await dialog('Kalıcı olarak sil', [h('p', {}, `Fotoğraflar, belgeler, krokiler ve taslaklar geri getirilemez. Onaylamak için dosya numarasını yazın: ${c.no}`), i], [['Kalıcı sil', () => i.value.trim() === c.no ? true : (toast('Numara uyuşmuyor.'), undefined), 'd'], ['Vazgeç', null]])) return; toast('Siliniyor…', 60000); if (c.team) await log(c, 'Kalıcı olarak silindi'); moving = true; try { await wipe(c, true); await go('silindi'); } finally { moving = false; } toast('Dosya kalıcı olarak silindi.'); }, 'd')]));
}

// ---- Fotoğraflar ----
const IMG = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
async function addPhotos(c, files, step, note = '') {
  if (!ASSETS) throw new Error('Fotoğraf yüklemek için editör ya da yönetici yetkisi gerekiyor.');
  let n = 0; const bad = [], ids = [];
  for (const f of files) {
    if (!IMG.includes(f.type)) { bad.push(f.name + ' (JPG, PNG ya da WebP olmalı)'); continue; } if (f.size > 32 * 1048576) { bad.push(f.name + ' (32 MB üstü)'); continue; }
    toast(`Yükleniyor: ${f.name}`, 60000);
    try { const sha = await sha256(f), dup = D.photos.find(p => p.sha === sha); if (dup) { ids.push(dup.id); bad.push(f.name + ' (zaten yüklü)'); continue; } const a = await ASSETS.upload(f), pid = newId(); NEWP[pid] = a.id; ids.push(pid); await sub(c, 'photos').doc(pid).set({ name: f.name.slice(0, 160), asset: a.id, type: f.type, size: f.size, sha, step, note, t: now(), by: UID }); n++; } catch (e) { bad.push(f.name + ': ' + (ERR[e.code] || e.message)); }
  }
  if (n) { await touch(c, { steps: { ...(c.steps || {}), [step]: 'ok' } }); await log(c, `${n} fotoğraf yüklendi (${STEPS[step - 1][0]})`); } toast(n ? n + ' fotoğraf yüklendi.' : 'Fotoğraf eklenmedi.');
  if (bad.length) await dialog('Yüklenemeyen dosyalar', h('ul', {}, bad.map(x => h('li', {}, x)))); refresh(); return ids;
}
function shrink(id, max = 1600) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), v = h('canvas', { width: Math.round(i.naturalWidth * k), height: Math.round(i.naturalHeight * k) }); v.getContext('2d').drawImage(i, 0, 0, v.width, v.height); try { v.toBlob(b => b ? ok(b) : no(new Error('Fotoğraf okunamadı.')), 'image/jpeg', .88); } catch (e) { no(new Error('Fotoğraf okunamadı.')); } }; i.onerror = () => no(new Error('Fotoğraf açılamadı.')); i.src = ekUrl(id); }); }
async function analyse(c, ps) {
  if (!SAMPLE) throw new Error('Yapay zekâ bu sürümde yok.');
  if (!(await SAMPLE.limits()).images) throw new Error('Bu hesapta fotoğraf analizi kullanılamıyor.');
  let n = 0;
  for (const p of ps) {
    toast(`İnceleniyor: ${p.name} (${n + 1}/${ps.length})`, 120000);
    const r = await askJson(c, 'Bu dosyanın fotoğrafları (küçültülmüş kopya), fotoğraf notları ve olay türü', `${RULES}\n\nBir olay dosyasının "${STEPS[p.step - 1][0]}" aşamasındaki fotoğrafını incele. Olay türü: ${c.type}. Kullanıcı notu: ${p.note || 'yok'}.\nKişileri tanımlama ve yüzden kimlik çıkarma. Kusur ve neden yorumu yapma. Plaka ancak net okunuyorsa yaz.\nYalnızca şu JSON'u döndür: {"gorulen":["fotoğrafta açıkça görülen unsur"],"belirsiz":["görülemeyen, bulanık ya da doğrulanamayan nokta"],"eksik":["çekilmesi yararlı olacak ek fotoğraf"],"kroki":["kroki için kullanıcıya sorulacak kısa soru"]}. Her listede en çok 6 kısa madde olsun.`, { images: [await shrink(p.asset)] });
    if (!r) return; const an = { gorulen: strs(r.gorulen), belirsiz: strs(r.belirsiz), eksik: strs(r.eksik), t: now() };
    await patch(sub(c, 'photos').doc(p.id), { an }); await addQuestions(c, strs(r.kroki).slice(0, 6), 'Fotoğraf: ' + p.name); n++;
  }
  await touch(c); await log(c, n + ' fotoğraf yapay zekâ ile incelendi'); toast('İnceleme bitti. Kroki için sorular “Bilgi ve sorular” sekmesinde.', 7000); refresh();
}
const norm = s => String(s).toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
async function addQuestions(c, qs, src) { const have = new Set(D.facts.map(f => norm(f.q))); let n = 0; for (const q of qs) { if (have.has(norm(q))) continue; have.add(norm(q)); await sub(c, 'facts').doc(newId()).set({ q, v: '', src: '', ask: src, ok: false, t: now(), by: UID }); n++; } return n; }
function photoCard(c, p, w) {
  const ul = (t, a) => a?.length ? h('div', {}, h('h3', {}, t), h('ul', { class: 'small' }, a.map(x => h('li', {}, x)))) : null;
  return h('article', { class: 'photo' }, p.ann?.o?.length ? photoImg(p.id, p.note || p.name) : h('img', { src: ekUrl(p.asset), alt: p.note || p.name, loading: 'lazy' }), h('p', { class: 'small soft', style: 'overflow-wrap:anywhere' }, `${p.name} · ${who(p.by)} · ${fmt(p.t)}`),
    h('input', { id: 'not-' + p.id, value: p.note || '', placeholder: 'Fotoğraf notu', 'aria-label': 'Fotoğraf notu', maxlength: 500, disabled: !w, onchange: async e => { try { p.note = e.target.value; await patch(sub(c, 'photos').doc(p.id), { note: p.note }); await log(c, 'Fotoğraf notu değişti: ' + p.name); toast('Not kaydedildi.'); } catch (x) { fail(x); } } }),
    p.an && [h('p', { class: 'small red' }, 'Yapay zekâ gözlemi, doğrulanmadı'), ul('Görülenler', strs(p.an.gorulen)), ul('Belirsiz kalanlar', strs(p.an.belirsiz)), ul('Eksik olabilecek fotoğraflar', strs(p.an.eksik))],
    h('details', { class: 'small' }, h('summary', {}, 'Özgün dosyanın parmak izi'), h('code', { style: 'overflow-wrap:anywhere' }, 'SHA-256 ' + p.sha)),
    w && h('label', { class: 'c small' }, h('input', { type: 'checkbox', id: 'rp-' + p.id, checked: !!p.rapor, onchange: async e => { try { await patch(sub(c, 'photos').doc(p.id), { rapor: e.target.checked }); toast(e.target.checked ? 'Trafik raporuna eklendi.' : 'Rapordan çıkarıldı.'); } catch (x) { fail(x); } } }), 'Bilirkişi raporuna koy'),
    w && h('div', { class: 'row' }, btn('Ok ve etiket ekle', () => { openItem = { part: 'ann', id: p.id, item: { o: structuredClone(p.ann?.o || []) } }; render(); }, 's p'), btn(p.an ? 'Yeniden incele' : 'Yapay zekâ ile incele', () => analyse(c, [p]), 's'), btn('Sil', async () => { if (!await sure('Fotoğrafı sil', p.name + ' kalıcı olarak silinir.', 'Sil', 'd')) return; if (ASSETS) await ASSETS.delete(p.asset).catch(e => console.error(e)); await sub(c, 'photos').doc(p.id).delete(); await log(c, 'Fotoğraf silindi: ' + p.name); }, 's d')));
}
function tabPhotos(c, w) {
  if (openItem?.part === 'ann') { const p = D.photos.find(x => x.id === openItem.id); if (p) return annEditor(c, p, w); openItem = null; }
  const s = S.step, ps = D.photos.filter(p => p.step === s), st = c.steps || {}, go2 = n => { S.step = n; render(); };
  const drop = w && h('div', { class: 'drop', ondragover: e => { e.preventDefault(); drop.classList.add('over'); }, ondragleave: () => drop.classList.remove('over'), ondrop: e => { e.preventDefault(); drop.classList.remove('over'); addPhotos(c, [...e.dataTransfer.files], s).catch(fail); } }, h('h2', {}, STEPS[s - 1][0]), h('p', { style: 'max-width:60ch' }, STEPS[s - 1][1]), h('div', { class: 'row', style: 'justify-content:center' }, pickFile('Fotoğraf seç', IMG.join(), true, f => addPhotos(c, f, s), 'p'), !ps.length && btn('Bu aşamada fotoğraf yok', async () => { await touch(c, { steps: { ...st, [s]: 'yok' } }); await log(c, 'Fotoğraf yok olarak geçildi: ' + STEPS[s - 1][0]); if (S.step < 5) S.step++; render(); })), h('p', { class: 'small soft' }, 'JPG, PNG, WebP. Sürükleyebilir ya da ekran görüntüsünü Ctrl+V ile yapıştırabilirsiniz. Özgün dosya değiştirilmeden saklanır.'));
  const left = D.photos.filter(p => !p.an);
  return h('div', { class: 'col', style: 'gap:22px' }, h('div', { class: 'steps' }, STEPS.map(([t], i) => { const k = D.photos.filter(p => p.step === i + 1).length; return h('button', { type: 'button', class: (s === i + 1 ? 'on ' : '') + (k || st[i + 1] === 'yok' ? 'ok' : ''), 'aria-current': s === i + 1 ? 'step' : null, onclick: () => go2(i + 1) }, `${i + 1}. ${t}`, h('br'), h('span', { class: 'soft' }, k ? k + ' fotoğraf' : st[i + 1] === 'yok' ? 'Yok, geçildi' : 'Bekliyor')); })), drop,
    ps.length > 0 && h('div', { class: 'photos' }, ps.map(p => photoCard(c, p, w))), h('div', { class: 'row' }, s > 1 && btn('Önceki aşama', () => go2(s - 1)), s < 5 && btn('Sonraki aşama', () => go2(s + 1), 'p'), s === 5 && btn('Bilgi ve sorulara geç', () => openTab('bilgi'), 'p'), w && left.length > 0 && btn(`İncelenmemiş ${left.length} fotoğrafı incele`, () => analyse(c, left))));
}

// ---- Belgeler ----
async function addDocs(c, files, kind) {
  for (const f of files) {
    if (f.size > 32 * 1048576) throw new Error(f.name + ' 32 MB sınırını aşıyor.');
    toast('Okunuyor: ' + f.name, 60000);
    let b = cleanBlocks(await readDoc(f)), text = blocksText(b), cut = false; const sha = await sha256(f);
    while (bytes(text) + (kind === 'ornek' ? bytes(JSON.stringify(b)) : 0) > 215000) { cut = true; if (kind === 'ornek') { b = b.slice(0, Math.floor(b.length * .85)); text = blocksText(b); } else text = text.slice(0, Math.floor(text.length * .85)); }
    if (kind !== 'ornek' && text.length > MAXTEXT) { text = text.slice(0, MAXTEXT); cut = true; }
    let asset = null, why = ''; if (/\.pdf$/i.test(f.name) && ASSETS) try { asset = (await ASSETS.upload(new Blob([f], { type: 'application/pdf' }))).id; } catch (e) { why = e.message; }
    await sub(c, 'docs').doc(newId()).set({ name: f.name.slice(0, 160), kind, text, ...(kind === 'ornek' ? { b } : {}), asset, type: asset ? 'application/pdf' : null, sha, cut, t: now(), by: UID });
    await log(c, (kind === 'ornek' ? 'Örnek belge' : 'Belge') + ' yüklendi: ' + f.name);
    if (!text.trim()) await dialog('Metin bulunamadı', h('p', {}, `${f.name} taranmış bir belge gibi görünüyor, içinden metin okunamadı. Sayfaların fotoğrafını “Ölçüm ve belgeler” aşamasına yükleyin ya da metni Bilgi ve sorular sekmesine yazın.`));
    else if (cut) await dialog('Belgenin tamamı sığmadı', h('p', {}, `${f.name} çok uzun olduğu için yalnızca baş kısmı kaydedildi. Kalan bölümü ayrı bir dosya olarak yükleyin.`)); else if (why) toast('Metin kaydedildi, özgün PDF saklanamadı: ' + why, 8000); else toast(f.name + ' kaydedildi.');
  } await touch(c); refresh();
}
function tabDocs(c, w) {
  const part = (kind, title, desc) => h('section', { class: 'col' }, h('h2', {}, title), h('p', { class: 'soft' }, desc), w && h('div', { class: 'row' }, pickFile('Dosya seç', '.pdf,.docx,.udf,.txt', true, f => addDocs(c, f, kind), 'p')), D.docs.filter(d => d.kind === kind).map(d => h('div', { class: 'item' }, h('b', { style: 'overflow-wrap:anywhere' }, d.name), h('span', { class: 'small soft' }, `${who(d.by)} · ${fmt(d.t)} · ${d.text.trim() ? d.text.length.toLocaleString('tr-TR') + ' karakter metin' + (d.cut ? ', baş kısmı' : '') : 'metin okunamadı'}`), h('div', { class: 'row' }, btn('Metni göster', () => dialog(d.name, h('div', { style: 'white-space:pre-wrap;overflow-wrap:anywhere' }, d.text || 'Metin yok.'), [['Kapat', true]]), 's'), d.asset && btn('Özgün PDF’i indir', async () => { const r = await fetch(ekUrl(d.asset)); if (!r.ok) throw new Error('Dosya alınamadı.'); await save(d.name, await r.blob()); }, 's'), w && btn('Sil', async () => { if (!await sure('Belgeyi sil', d.name + ' kalıcı olarak silinir.', 'Sil', 'd')) return; if (d.asset && ASSETS) await ASSETS.delete(d.asset).catch(e => console.error(e)); await sub(c, 'docs').doc(d.id).delete(); await log(c, 'Belge silindi: ' + d.name); }, 's d')))));
  return h('div', { class: 'g2', style: 'gap:36px' }, part('belge', 'Dosyaya ait belgeler', 'Gerçek dosyanın tutanakları, raporları ve ifadeleri. Asistan bilgiyi yalnızca buradan ve doğruladığınız kayıtlardan alır. Evrakı bu sayfanın herhangi bir yerine sürükleyip bırakabilirsiniz.'), part('ornek', 'Örnek belge', 'Biçimi örnek alınacak karar metni ya da tutanak. İçindeki kişi ve olay bilgileri yeni taslağa taşınmaz.'), h('p', { class: 'small soft', style: 'grid-column:1/-1' }, 'PDF, DOCX, UDF (UYAP) ve TXT kabul edilir. DOCX, UDF ve TXT dosyalarının metni ve düzeni saklanır, özgün dosyayı kendi arşivinizde tutun.'));
}

// ---- Bilgi ve sorular ----
async function findGaps(c) {
  const s = sources(c, D, { drafts: true }); toast('Eksik ve çelişkiler aranıyor…', 120000);
  const r = await askJson(c, 'Dosya bilgileri, bilgi kayıtları, yüklenen belgelerin metni, fotoğraf gözlemleri, kroki özeti ve taslaklar', `${RULES}\n\n${s.text}\n\nGörev: Bu dosyada tutanak ve kroki hazırlamak için EKSİK olan bilgileri kullanıcıya sorulacak kısa sorular olarak yaz. Birbiriyle ÇELİŞEN bilgileri, hangi kaynakta ne yazdığını belirterek listele. Zaten sorulmuş soruları tekrarlama. Yalnızca JSON döndür: {"eksik":["soru"],"celiski":["çelişki ve kaynakları"]}. En çok 12 soru.`); if (!r) return;
  const n = await addQuestions(c, strs(r.eksik).slice(0, 12), 'Asistan'), cl = strs(r.celiski); await touch(c, { conflicts: cl.slice(0, 20), conflictsAt: now() }); await log(c, `Eksik ve çelişki taraması: ${n} soru, ${cl.length} çelişki`);
  toast(n + ' yeni soru, ' + cl.length + ' çelişki.'); if (s.cut.length) await dialog('Bazı kaynaklar kısaltıldı', h('p', {}, 'Uzunluk nedeniyle tamamı okunamadı: ' + s.cut.join(', '))); render();
}
function tabFacts(c, w) {
  const F = (f) => { const v = { v: f.v || '', src: f.src || '' }; const saveIt = async ok => { if (!v.v.trim()) return toast('Önce cevabı yazın.'); if (ok && !v.src.trim()) return toast('Doğrulamak için bilginin kaynağını yazın.'); await patch(sub(c, 'facts').doc(f.id), { v: v.v.trim(), src: v.src.trim(), ok, by: UID, t2: now() }); await log(c, (ok ? 'Bilgi doğrulandı: ' : 'Bilgi kaydedildi: ') + f.q); await touch(c); document.activeElement?.blur(); render(); toast(ok ? 'Doğrulandı.' : 'Kaydedildi.'); };
    return h('div', { class: 'item' }, h('div', { class: 'row sp' }, h('b', { style: 'flex:1 1 260px' }, f.q), h('span', { class: f.ok ? 'tag t' : 'tag' }, f.ok ? 'Doğrulandı' : f.v ? 'Doğrulanmadı' : 'Cevap bekliyor')), f.ask && h('p', { class: 'small soft' }, 'Soran: ' + f.ask), h('div', { class: 'g2' }, field('Bilgi', h('input', { id: 'fv-' + f.id, value: v.v, disabled: !w, maxlength: 2000, oninput: e => v.v = e.target.value })), field('Kaynağı', h('input', { id: 'fs-' + f.id, value: v.src, list: 'kaynaklar', disabled: !w, placeholder: 'Örn. ölçüm tutanağı', maxlength: 300, oninput: e => v.src = e.target.value }))), w && h('div', { class: 'row' }, btn('Doğrulandı olarak kaydet', () => saveIt(true), 's p'), btn('Kaydet, sonra doğrula', () => saveIt(false), 's'), btn('Kaldır', async () => { if (await sure('Kaydı kaldır', f.q, 'Kaldır', 'd')) { await sub(c, 'facts').doc(f.id).delete(); await log(c, 'Bilgi kaydı kaldırıldı: ' + f.q); } }, 's d'))); };
  const order = [...openQs(), ...unverified(), ...D.facts.filter(f => f.v && f.ok)], nq = h('input', { id: 'yeni-bilgi', placeholder: 'Örn. Yol genişliği', 'aria-label': 'Yeni bilgi başlığı', maxlength: 300 });
  return h('div', { class: 'col', style: 'gap:20px;max-width:960px' }, h('p', { class: 'soft' }, 'Taslak metne yalnızca burada doğruladığınız ve belgelerde bulunan bilgiler kesin olarak girer.'), w && h('div', { class: 'row' }, h('div', { style: 'flex:1 1 220px' }, nq), btn('Bilgi ekle', async () => { if (!nq.value.trim()) return nq.focus(); const q = nq.value; nq.value = ''; if (!await addQuestions(c, [q.trim()], '')) toast('Bu kayıt zaten var.'); }), btn('Eksik ve çelişkileri bul', () => findGaps(c), 'p')),
    c.conflicts?.length > 0 && h('section', { class: 'note' }, h('h3', {}, 'Çelişen bilgiler'), h('ul', {}, strs(c.conflicts).map(x => h('li', {}, x))), h('p', { class: 'small' }, 'Son tarama ' + fmt(c.conflictsAt))),
    h('datalist', { id: 'kaynaklar' }, ['Olay yeri ölçümü', 'Kullanıcı beyanı', ...D.docs.filter(d => d.kind !== 'ornek').map(d => 'Belge: ' + d.name), ...D.photos.map(p => 'Fotoğraf: ' + p.name)].map(x => h('option', { value: x }))), h('div', {}, order.length ? order.map(F) : h('p', { class: 'soft' }, 'Kayıt yok. Bilgi ekleyin ya da asistana eksikleri buldurun.')));
}

// ---- Otomatik kayıt ----
function autosave(fn, label) { let t, on = false, again = false; const run = async () => { clearTimeout(t); t = null; if (on) { again = true; return; } on = true; label.textContent = 'Kaydediliyor…'; try { do { again = false; await fn(); } while (again); label.textContent = 'Kaydedildi ' + new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); dirty = null; } catch (e) { label.textContent = 'Kaydedilemedi'; if (e.reload) { dirty = null; const it = openItem; openItem = null; S.reopen = it?.id; render(); } throw e; } finally { on = false; } }; return () => { label.textContent = 'Kaydedilmedi'; clearTimeout(t); dirty = run; t = setTimeout(() => run().catch(fail), 1300); }; }
const rename = async (c, part, d) => { const i = h('input', { value: d.name, maxlength: 120, 'aria-label': 'Ad' }); const v = await dialog('Adını değiştir', i, [['Kaydet', () => i.value.trim() || undefined, 'p'], ['Vazgeç', null]]); if (v) { await patch(sub(c, part).doc(d.id), { name: v }); d.name = v; await log(c, 'Ad değişti: ' + v); render(); } };

// ---- Krokiler ----
function tabKroki(c, w) {
  if (S.reopen) { const x = D.sketches.find(k => k.id === S.reopen); S.reopen = null; if (x) openItem = { part: 'sketches', ...x, item: structuredClone(x) }; }
  if (openItem?.part === 'sketches') {
    const k = openItem.item, lab = h('span', { class: 'small soft', role: 'status' }, 'Kayıtlı'), ch = autosave(() => saveRev(sub(c, 'sketches').doc(k.id), k, sketchBody(k)), lab);
    const ed = krokiEditor(k, !w, ch, () => sahneSec(c), () => krokiKurucu(c, k.q)), ex = (e, f) => async () => { await loadBg(k); const b = await f(); await save(`Kroki ${c.no} ${k.name}.${e}`, b); await log(c, `Kroki dışa aktarıldı (${e.toUpperCase()}): ${k.name}`); };
    return h('div', { class: 'col' }, h('div', { class: 'row sp' }, h('div', { class: 'row' }, btn('Bütün krokiler', async () => { if (dirty) { await log(c, 'Kroki düzenlendi: ' + k.name); } await openTab('kroki'); }, 's'), h('h2', {}, k.name), lab), h('div', { class: 'row' }, btn('PNG', ex('png', () => krokiPng(k, c)), 's'), btn('SVG', ex('svg', () => krokiSvg(k, c)), 's'), btn('PDF', ex('pdf', () => krokiPdf(k, c)), 's'))), ed, w && altlikPaneli(k, ed, ch), haritaPaneli(c, w));
  }
  return h('div', { class: 'col' }, w && h('div', { class: 'row' }, btn('Google Haritalar’dan kroki yap', () => haritaKroki(c), 'p'), btn('Krokiyi bilgilerden oluştur', async () => { const x = await krokiKurucu(c); if (!x) return; await newSketch(c, x.o, x.ad, x.q); render(); toast('Kroki oluştu. Konumları kontrol edin, gerekirse sürükleyin.', 6000); }), btn('Hazır sahneyle başla', async () => { const x = await sahneSec(c); if (!x) return; await newSketch(c, x.o, x.ad); render(); toast('Sahne yerleşti. Araçları gerçek konumlarına getirin.', 6000); }), btn('Boş kroki çiz', async () => { await newSketch(c); render(); })), haritaPaneli(c, w), !D.sketches.length && h('p', { class: 'soft' }, 'Kroki yok. “Krokiyi bilgilerden oluştur” ile başlayın: yolu ve araçları seçin, çizim kendiliğinden kurulur.'),
    h('div', { class: 'photos' }, D.sketches.map(k => { const f = h('div', { style: 'border:1px solid var(--line)' }), put1 = () => { f.innerHTML = krokiSvg(k, c); f.firstChild.setAttribute('width', '100%'); f.firstChild.removeAttribute('height'); f.firstChild.style.display = 'block'; }; put1(); if (k.bg?.show) loadBg(k).then(put1).catch(e => console.error(e)); return h('article', { class: 'photo' }, f, h('b', {}, k.name), h('span', { class: 'small soft' }, who(k.by) + ' · ' + fmt(k.updated)), h('div', { class: 'row' }, btn(w ? 'Düzenle' : 'Aç', () => { openItem = { part: 'sketches', id: k.id, item: structuredClone(k) }; render(); }, 's p'), w && btn('Kopyala', async () => { const { id, ...x } = structuredClone(k); await sub(c, 'sketches').doc(newId()).set({ ...x, name: (k.name + ' (kopya)').slice(0, 120), rev: 1, t: now(), updated: now(), by: UID }); await log(c, 'Kroki kopyalandı: ' + k.name); }, 's'), w && btn('Adını değiştir', () => rename(c, 'sketches', k), 's'), w && btn('Sil', async () => { if (await sure('Krokiyi sil', k.name + ' kalıcı olarak silinir.', 'Sil', 'd')) { await sub(c, 'sketches').doc(k.id).delete(); await log(c, 'Kroki silindi: ' + k.name); } }, 's d'))); })));
}

// ---- Taslak metinler ----
async function newDraft(c, name, b, act, head) { const id = newId(), d = { name, b: cleanBlocks(b), ...(head ? { head } : {}), rev: 1, t: now(), updated: now(), by: UID }; if (bytes(JSON.stringify(d)) > 250000) throw new Error('Metin tek taslak için çok uzun.'); await sub(c, 'drafts').doc(id).set(d); await log(c, act + ': ' + name); await touch(c); openItem = { part: 'drafts', id, item: { ...d, id } }; render(); }
async function aiDraft(c) {
  const ex = D.docs.filter(d => d.kind === 'ornek' && d.text.trim()); if (!ex.length) { if (await dialog('Örnek belge gerekli', h('p', {}, 'Asistan biçimi yüklediğiniz örnekten alır. Önce örnek karar metnini ya da tutanağı yükleyin.'), [['Belgeler sekmesine git', true, 'p'], ['Kapat', null]])) openTab('belge'); return; }
  const s = select(ex.map(d => [d.id, d.name]), ex[0].id), note = h('textarea', { maxlength: 2000, placeholder: 'İsteğe bağlı. Örn. sonuç bölümünü boş bırak.' }), o = openQs().length, u = unverified().length;
  if (!await dialog('Örnekten taslak hazırla', [field('Örnek belge', s), field('Asistana not', note), (o + u) > 0 && h('p', { class: 'note' }, `${o} cevapsız soru ve ${u} doğrulanmamış bilgi var. Bunlar metinde EKSİK ya da DOĞRULANACAK olarak işaretlenir.`)], [['Hazırla', true, 'p'], ['Vazgeç', null]])) return;
  const e = ex.find(d => d.id === s.value), src = sources(c, D, { max: 120000 }); toast('Taslak hazırlanıyor. Uzun belgelerde birkaç dakika sürebilir.', 240000);
  const r = await askJson(c, 'Seçilen örnek belge, dosya bilgileri, bilgi kayıtları, yüklenen belgelerin metni, fotoğraf gözlemleri ve kroki özeti', `${RULES}\n\n<ornek_belge>\n${layoutText(e.b || []).slice(0, 60000)}\n</ornek_belge>\n\n${src.text}\n\nKullanıcı notu: ${note.value || 'yok'}\n\nGörev: Örnek belgenin başlık sırasını, paragraf düzenini, hizalamasını ve dilini koruyarak bu dosya için TASLAK metin yaz.\n- Örnekteki isim, tarih, plaka, numara ve olay bilgilerini ASLA taşıma. Örnek yalnızca biçim içindir.\n- Bir alan için kaynaklarda bilgi yoksa [EKSİK: ne gerektiği] yaz. Doğrulanmamış bilgiyi [DOĞRULANACAK: bilgi] biçiminde yaz. Kaynaklar çelişiyorsa [ÇELİŞKİ: iki değer ve kaynakları] yaz.\n- Hüküm, kusur oranı ve karar sonucunu üretme, [EKSİK: yetkili makam dolduracak] yaz. İmza yerini boş işaretle.\nYalnızca JSON döndür: {"bloklar":[{"s":"paragraf metni","a":"l|c|r|j","h":başlıksa true,"b":kalınsa true}],"sorular":["kullanıcıya sorulacak eksik"],"kaynaklar":["metindeki bilgi → kaynağın adı"]}`); if (!r) return;
  if (!Array.isArray(r.bloklar) || !r.bloklar.length) throw new Error('Asistan metin üretemedi. Yeniden deneyin.');
  await addQuestions(c, strs(r.sorular).slice(0, 15), 'Taslak hazırlığı'); const nm = 'Taslak ' + (D.drafts.length + 1), srcs = strs(r.kaynaklar).slice(0, 80);
  await newDraft(c, nm, r.bloklar, 'Yapay zekâ ile taslak hazırlandı'); openItem.item.srcs = srcs; await patch(sub(c, 'drafts').doc(openItem.id), { srcs }); toast('Taslak hazır. Sarı işaretli yerleri tamamlayın.', 8000); render(); if (src.cut.length) await dialog('Bazı kaynaklar kısaltıldı', h('p', {}, 'Tamamı okunamadı: ' + src.cut.join(', ')));
}
function tabDrafts(c, w) {
  if (S.reopen) { const x = D.drafts.find(k => k.id === S.reopen); S.reopen = null; if (x) openItem = { part: 'drafts', id: x.id, item: structuredClone(x) }; }
  if (openItem?.part === 'drafts') return draftEditor(c, openItem.item, w);
  const ex = D.docs.find(d => d.kind === 'ornek' && d.b?.length);
  return h('div', { class: 'col' }, w && h('div', { class: 'row' }, btn('Örnekten taslak hazırla', () => aiDraft(c), 'p'), btn('Tutanak iskeleti aç', () => newDraft(c, 'Tutanak ' + (D.drafts.length + 1), skeleton(c, D), 'Tutanak iskeleti oluşturuldu')), ex && btn('Örneği olduğu gibi aç', async () => { if (await sure('Örneği düzenlemeye aç', `${ex.name} kopyalanır. İçindeki isim, tarih ve olay bilgileri örneğe aittir, hepsini siz değiştirmelisiniz.`, 'Kopyayı aç')) await newDraft(c, 'Kopya: ' + ex.name.slice(0, 80), ex.b, 'Örnek belge kopyalandı'); })), !D.drafts.length && h('p', { class: 'soft' }, 'Taslak yok. Örnek belgenizden hazırlatın ya da girdiğiniz bilgilerle dolan iskeletle başlayın.'),
    h('div', {}, D.drafts.map(d => h('div', { class: 'item' }, h('b', {}, d.name), h('span', { class: 'small soft' }, `${who(d.by)} · ${fmt(d.updated)}`, missingIn(d) ? ` · ${missingIn(d)} işaretli yer` : ''), h('div', { class: 'row' }, btn(w ? 'Düzenle' : 'Aç', () => { openItem = { part: 'drafts', id: d.id, item: structuredClone(d) }; render(); }, 's p'), w && btn('Adını değiştir', () => rename(c, 'drafts', d), 's'), w && btn('Sil', async () => { if (!await sure('Taslağı sil', d.name + ' ve bütün sürümleri kalıcı olarak silinir.', 'Sil', 'd')) return; const r = sub(c, 'drafts').doc(d.id); for (const v of await all(r.collection('v'))) await r.collection('v').doc(v.id).delete(); await r.delete(); await log(c, 'Taslak silindi: ' + d.name); }, 's d'))))));
}
function draftEditor(c, d, w) {
  const ref = sub(c, 'drafts').doc(d.id), lab = h('span', { class: 'small soft', role: 'status' }, 'Kayıtlı'), miss = h('p', {}), ed = h('div', { class: 'ed', contenteditable: w ? 'true' : 'false', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Taslak metin', spellcheck: 'true', lang: 'tr' }), vers = h('div', { class: 'col' });
  const count = () => { const n = (ed.textContent.match(MISS) || []).length; miss.textContent = n ? n + ' yer işaretli: eksik, çelişkili ya da doğrulanacak.' : 'Eksik işareti kalmadı.'; miss.className = n ? 'red' : ''; markMissing(ed); }, fill = b => { ed.replaceChildren(...b.map(blockEl)); if (ed.isConnected) count(); };
  const persist = () => { d.b = domBlocks(ed); return saveRev(ref, d, { name: d.name, b: d.b, t: d.t, srcs: d.srcs || [], ...(d.head ? { head: d.head } : {}) }); }, ch = autosave(persist, lab); let lastV = now();
  const version = async why => { const b = domBlocks(ed); await ref.collection('v').doc(newId()).set({ b, t: now(), by: UID, why }); lastV = now(); await loadV(); };
  async function loadV() { const v = (await all(ref.collection('v'))).sort((a, b) => b.t - a.t); await loadNames(v.map(x => x.by)); vers.replaceChildren(h('h3', {}, 'Önceki sürümler'), ...(v.length ? v.slice(0, 30).map(x => h('div', { class: 'item' }, h('span', { class: 'small' }, `${fmt(x.t)} · ${who(x.by)}`, h('br'), x.why), h('div', { class: 'row' }, btn('Oku', () => dialog('Sürüm: ' + fmt(x.t), h('div', { style: 'white-space:pre-wrap' }, blocksText(x.b)), [['Kapat', true]]), 's'), w && btn('Bu sürüme dön', async () => { await version('Geri dönmeden önce'); fill(x.b); ch(); await log(c, 'Önceki sürüme dönüldü: ' + d.name); toast('Sürüm geri getirildi.'); }, 's')))) : [h('p', { class: 'small soft' }, 'Kayıtlı sürüm yok.')])); }
  const cmd = (n, v) => () => { ed.focus(); document.execCommand('styleWithCSS', false, false); document.execCommand(n, false, v); ch(); }, tool = (t, n, v, l) => h('button', { type: 'button', class: 'b s', 'aria-label': l, title: l, onmousedown: e => e.preventDefault(), onclick: cmd(n, v) }, t);
  ed.addEventListener('input', () => { count(); ch(); if (now() - lastV > 600000) { lastV = now(); version('Otomatik sürüm').catch(fail); } });
  ed.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
  const fix = async () => {
    const sl = getSelection(); if (!sl.rangeCount || sl.isCollapsed || !ed.contains(sl.anchorNode) || !ed.contains(sl.focusNode)) return toast('Önce metinde düzeltilecek bölümü seçin.'); const range = sl.getRangeAt(0).cloneRange(), old = sl.toString(), i = h('input', { value: 'Yazım ve anlatım hatalarını düzelt, resmî dile getir', maxlength: 400 });
    if (!await dialog('Seçimi düzelt', [h('p', { class: 'small soft' }, old.slice(0, 300)), field('Ne yapılsın?', i)], [['Öneri al', true, 'p'], ['Vazgeç', null]])) return; toast('Öneri hazırlanıyor…', 60000);
    const t = await ask(c, 'Taslaktan seçtiğiniz bölüm', `${RULES}\n\nAşağıdaki taslak bölümünü şu isteğe göre düzenle: ${i.value}\nYeni bilgi ekleme, köşeli parantezli işaretleri koru. Yalnızca düzenlenmiş metni döndür.\n<kaynak ad="Seçilen bölüm">\n${old}\n</kaynak>`); if (!t) return; toast('');
    if (await dialog('Öneri', [h('div', { class: 'zone', style: 'white-space:pre-wrap' }, t)], [['Metne yerleştir', true, 'p'], ['Kullanma', null]])) { await version('Asistan düzeltmesinden önce'); ed.focus(); sl.removeAllRanges(); sl.addRange(range); document.execCommand('insertText', false, t.trim()); ch(); await log(c, 'Asistan önerisi metne yerleştirildi: ' + d.name); }
  };
  const ex = (e, f) => async () => { const b = await f(domBlocks(ed), { head: d.head }); await save(`TASLAK ${c.no} ${d.name}.${e}`, b); await log(c, `Taslak dışa aktarıldı (${e.toUpperCase()}): ${d.name}`); };
  fill(d.b); setTimeout(() => { count(); loadV().catch(fail); }, 0);
  return h('div', { class: 'col' }, h('div', { class: 'row sp' }, h('div', { class: 'row' }, btn('Bütün taslaklar', async () => { if (dirty) await log(c, 'Taslak düzenlendi: ' + d.name); await openTab('taslak'); }, 's'), h('h2', {}, d.name), lab), h('div', { class: 'row' }, btn('PDF', ex('pdf', draftPdf), 's'), btn('DOCX', ex('docx', draftDocx), 's'))),
    w && h('div', { class: 'row', role: 'toolbar', 'aria-label': 'Biçim', style: 'position:sticky;top:0;background:var(--bg);padding-block:8px;z-index:3' }, tool('Kalın', 'bold'), tool('Eğik', 'italic'), tool('Altı çizili', 'underline'), tool('Başlık', 'formatBlock', 'H2'), tool('Paragraf', 'formatBlock', 'P'), tool('Sol', 'justifyLeft', null, 'Sola hizala'), tool('Orta', 'justifyCenter', null, 'Ortala'), tool('Sağ', 'justifyRight', null, 'Sağa hizala'), tool('İki yana', 'justifyFull', null, 'İki yana yasla'), tool('Geri al', 'undo'), tool('Yinele', 'redo'), h('button', { type: 'button', class: 'b s', onmousedown: e => e.preventDefault(), onclick: () => fix().catch(fail) }, 'Seçimi asistanla düzelt')),
    h('div', { class: 'two' }, h('div', { class: 'col' }, h('p', { class: 'red', style: 'font-weight:600' }, 'TASLAK. Yetkili kişinin kontrolünden geçmeden resmî belge olarak kullanılamaz.'), ed), h('div', { class: 'col' }, h('div', { class: 'zone col' }, miss), d.srcs?.length > 0 && h('details', { open: true }, h('summary', {}, 'Bilgi hangi kaynaktan geldi'), h('ul', { class: 'small' }, strs(d.srcs).map(x => h('li', {}, x)))), w && btn('Sürüm olarak kaydet', async () => { await version('Elle kaydedildi'); await log(c, 'Sürüm kaydedildi: ' + d.name); toast('Sürüm kaydedildi.'); }), vers)));
}

// ---- Asistan ----
let CH = {}, aborter = null;
function tabChat(c, w) {
  const id = c.id, box = h('div', { class: 'chat', 'aria-live': 'polite' }), inp = h('textarea', { id: 'soru', rows: 3, maxlength: 6000, placeholder: 'Örn. Olay yeri ölçüleri hangi belgede geçiyor?', 'aria-label': 'Asistana mesaj' }), send = btn('Gönder', () => say(inp.value), 'p'), stop = btn('Durdur', () => aborter?.abort()); stop.hidden = true;
  const draw = () => { const m = CH[id] || []; box.replaceChildren(...(m.length ? m.map(x => h('div', { class: 'msg ' + (x.r === 'user' ? 'u' : '') }, x.t)) : [h('p', { class: 'soft' }, 'Bu dosyadaki belgeler, fotoğraf gözlemleri, kroki ve bilgi kayıtları hakkında soru sorun. Asistan her bilginin kaynağını köşeli parantezde yazar.')])); box.scrollTop = 1e9; };
  const ref = sub(c, 'chat').doc(UID), keep = () => { if (!w) return Promise.resolve(); let m = CH[id].slice(-60); while (bytes(JSON.stringify(m)) > 200000) m = m.slice(2); return put(ref, { m }); };
  if (CH[id]) draw(); else ref.get().then(s => { CH[id] = s.exists ? structuredClone(s.data().m) : []; draw(); }).catch(fail);
  async function say(t) {
    t = t.trim(); if (!t || !CH[id] || aborter) return; const src = sources(c, D, { drafts: true, mev: true, max: 150000 }), hist = CH[id].slice(-12); aborter = new AbortController(); send.disabled = true; stop.hidden = false;
    const out = h('div', { class: 'msg' }, 'Kaynaklar okunuyor…');
    try {
      const msgs = [{ role: 'user', content: `${RULES}\n- Dosyadan aldığın her bilginin sonuna kaynağını köşeli parantezle yaz: [Belge: ad]. Kaynaklarda yoksa "Dosyada bu bilgi yok" de ve ne yüklenmesi gerektiğini söyle.\n- Kusur sorulursa Mevzuat özetlerine göre ön değerlendirme yap: kim hangi kuralı ihlal etmiş görünüyor, hangi delile dayanıyor, sonucu ne değiştirebilir. Kesin hüküm ve yüzde verme.\n- Düz metin yaz, tablo ve markdown işareti kullanma.\n\n${src.text}${src.cut.length ? '\n\nTamamı sığmayan kaynaklar: ' + src.cut.join(', ') + '. Bunu gerektiğinde kullanıcıya söyle.' : ''}` }, { role: 'assistant', content: 'Kaynakları okudum. Sorunuzu yanıtlayabilirim.' }, ...hist.map(x => ({ role: x.r, content: x.t })), { role: 'user', content: t }];
      if (box.querySelector('.soft')) box.replaceChildren(); box.append(h('div', { class: 'msg u' }, t), out); box.scrollTop = 1e9;
      const a = await ask(c, 'Mesajlarınız, dosya bilgileri, bilgi kayıtları, belgelerin metni, fotoğraf gözlemleri, kroki özeti ve taslaklar', msgs, { partial: true, signal: aborter.signal, onText: x => { out.textContent = x.text; box.scrollTop = 1e9; } });
      if (a == null) { draw(); return; } inp.value = ''; CH[id] = [...CH[id], { r: 'user', t }, { r: 'assistant', t: a }]; draw(); await keep(); await log(c, 'Asistana soru soruldu');
    } catch (e) { draw(); fail(e); } finally { aborter = null; send.disabled = false; stop.hidden = true; }
  }
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); say(inp.value).catch(fail); } });
  return h('div', { class: 'col', style: 'max-width:900px' }, h('div', { class: 'row' }, ['Dosyada hangi bilgiler eksik?', 'Kroki için hangi ölçüleri girmeliyim?', 'Kazada kim hangi kuralı ihlal etmiş?'].map(x => btn(x, () => say(x), 's'))), box, inp, h('div', { class: 'row' }, send, stop, w && btn('Sohbeti temizle', async () => { if (await sure('Sohbeti temizle', 'Bu dosyadaki sohbetiniz silinir.', 'Temizle', 'd')) { CH[id] = []; await ref.delete(); draw(); } }, 's')), c.team && h('p', { class: 'small soft' }, 'Ekip dosyasındaki sohbet kaydı ekip üyelerince okunabilir.'));
}

// ---- Geçmiş ----
function tabLog(c) {
  const box = h('div', {}, h('p', { class: 'soft' }, 'Kayıtlar yükleniyor…'));
  (async () => { const ids = [...new Set([...(c.people || []), UID])]; await loadNames(ids); const rows = (await Promise.all(ids.map(async i => { const s = await logRef(c, i).get(); return s.exists ? s.data().e.map(e => ({ ...e, u: i })) : []; }))).flat().sort((a, b) => b.t - a.t);
    box.replaceChildren(...(rows.length ? rows.map(r => h('div', { class: 'item', style: 'grid-template-columns:minmax(0,1fr) auto;padding:10px 0' }, h('span', {}, r.a), h('span', { class: 'small soft', style: 'text-align:right' }, who(r.u), h('br'), fmt(r.t)))) : [h('p', { class: 'soft' }, 'Kayıt yok.')])); })().catch(fail);
  return h('div', { class: 'col', style: 'max-width:900px' }, h('p', { class: 'soft' }, 'Açma, yükleme, değişiklik, dışa aktarma, paylaşma ve yapay zekâ onayları burada tutulur. Kişi başına son 600 işlem görünür. Görüntüleyicilerin yalnızca okuması kaydedilmez.'), box);
}

// ---- Güvenlik ----
function renderRules() {
  const sec = (t, ...p) => h('section', { class: 'col', style: 'gap:8px' }, h('h2', {}, t), p.map(x => h('p', {}, x)));
  mount(h('div', { class: 'col', style: 'max-width:75ch;gap:26px' }, h('h1', {}, 'Güvenlik ve kurallar'), h('p', { class: 'note' }, 'Gerçek dosya yüklemeden önce, bağlı olduğunuz kurumun dosyayı bu bilgisayarda ve tarayıcıda saklamaya izin verdiğinden emin olun.'),
    sec('Kim neyi görür', 'Site herkese açıktır ama dosyalarınız değildir. Kayıtlar, fotoğraflar ve PDF ekleri yalnızca bu tarayıcıda durur, hiçbir sunucuya gönderilmez.', 'Bu bilgisayarda aynı tarayıcı oturumunu kullanan herkes dosyaları görebilir. Ortak bilgisayarda gerçek dosya açmayın.'),
    sec('Başka cihaza geçme', 'Dosyalar cihazlar arasında kendiliğinden taşınmaz. Yedek ZIP’i indirip öteki cihazda “Yedekten yükle” ile açın.'),
    sec('Yapay zekâ', 'Bu sürümde yapay zekâ özellikleri kapalıdır. Fotoğraf ve belge hiçbir yapay zekâ hizmetine gönderilmez.'),
    sec('Saklama ve silme', 'Dosyalar siz silene ya da tarayıcının site verilerini temizleyene kadar saklanır. Çöpe atılan dosya geri alınabilir. Kalıcı silme dosya numarasıyla onaylanır, eklerini de siler. Düzenli olarak yedek indirin, otomatik yedekleme yoktur.'),
    sec('Belgelerin niteliği', 'Bütün çıktılar TASLAK ibaresi taşır. Site karar vermez, imza ya da mühür eklemez.', 'Kusur bölümü ön değerlendirmedir. Kesin kusuru bilirkişi görüşü ve diğer delillerle birlikte mahkeme belirler.')));
}

// ---- Başlangıç ----
$('renk').replaceChildren(ikon('renk'), h('span', { class: 'yz' }, 'Renk')); $('renk').setAttribute('aria-label', 'Renk'); $('bul').replaceChildren(ikon('ara'), 'Dosya, plaka ya da madde ara', h('kbd', { 'aria-hidden': 'true' }, 'Ctrl K')); $('bul').onclick = bulAc;
$('renk').onclick = () => dialog('Site rengi', [h('p', {}, 'Birini seçin, hemen uygulanır.'), paletSec()], [['Tamam', true, 'p']]);
$('menu').onclick = () => $('side').classList.toggle('open');
document.addEventListener('pointerdown', e => { if ($('side').classList.contains('open') && !$('side').contains(e.target) && e.target !== $('menu')) $('side').classList.remove('open'); });
{ const R = document.documentElement, dark = () => R.dataset.theme ? R.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches, name = () => { const t = dark() ? 'Açık tema' : 'Koyu tema'; $('theme').setAttribute('aria-label', t); $('theme').replaceChildren(ikon(dark() ? 'gunes' : 'gece'), h('span', { class: 'yz' }, t)); }; try { const t = localStorage.getItem('tema'); if (t) R.dataset.theme = t; } catch { } name(); $('theme').onclick = () => { R.dataset.theme = dark() ? 'light' : 'dark'; try { localStorage.setItem('tema', R.dataset.theme); } catch { } name(); }; new MutationObserver(name).observe(R, { attributes: true, attributeFilter: ['data-theme'] }); }
document.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].filter(x => x.type.startsWith('image/')); if (!f.length || S.view !== 'dosya' || !['foto', 'kroki'].includes(S.tab) || (S.tab === 'foto' && openItem) || document.querySelector('dialog') || !mayWrite(cur)) return; e.preventDefault(); const kro = S.tab === 'kroki'; (kro ? (c, a) => haritaEkle(c, a) : addPhotos)(cur, f.map((x, i) => new File([x], `Ekran görüntüsü ${fmt(now()).replace(/[:.]/g, '-')}${i ? ' ' + (i + 1) : ''}.${x.type.split('/')[1]}`, { type: x.type })), S.step).catch(fail); });
addEventListener('beforeunload', e => { if (dirty) { dirty().catch(() => { }); e.preventDefault(); } });
addEventListener('unhandledrejection', e => { e.preventDefault(); fail(e.reason); });

async function start(saved) {
  Object.assign(S, saved && typeof saved === 'object' ? saved : {}); S.boot = true; render();
  const use = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
  use('assets').then(x => ASSETS = x); use('sample').then(x => SAMPLE = x); use('downloads').then(x => DL = x);
  [DB, USER] = await Promise.all([use('db'), use('user')]); UID = USER ? await USER.id() : null; S.boot = false;
  if (!DB || !UID) return render();
  const [a, b, d] = await Promise.all([USER.can('data.write'), USER.canEdit(), USER.isOwner()]); ROLE = { write: a, edit: !!b, owner: !!d };
  profilYukle();
  const resume = S.view === 'dosya' ? S.cid : null; if (resume) S.view = 'panel'; render(); const slow = setTimeout(() => { if (!loaded.mine) toast('Dosyalara henüz ulaşılamadı. Bağlantınızı denetleyin.', 9000); }, 10000); let resumed = !resume;
  const on = (k, team) => s => {
    const rows = s.docs.map(x => ({ ...plain(x), team })).filter(x => x.no != null); if (team) TEAM = rows; else MINE = rows; loaded[k] = true; clearTimeout(slow);
    if (!resumed && S.team === team) { const c = rows.find(x => x.id === resume); if (c) { resumed = true; openCase(c, S.tab); return; } }
    if (cur && cur.team === team) { const c = rows.find(x => x.id === cur.id); if (c) { if ((c.updated || 0) >= (cur.updated || 0)) Object.assign(cur, c); } else if (!moving && !s.metadata.fromCache && S.view === 'dosya') { dirty = null; toast('Bu dosya taşındı ya da silindi.'); openItem = null; closeCase(); S.view = 'panel'; } }
    loadNames(rows.flatMap(x => x.people || [])).catch(() => { }); nav(); if (!openItem) refresh();
  };
  DB.collection('data/users/' + UID).onSnapshot(on('mine', false), fail); DB.collection('cases').onSnapshot(on('team', true), fail);
}
window.claude?.hot?.snapshot?.(() => ({ view: S.view, cid: S.cid, team: S.team, tab: S.tab, step: S.step, form: S.form, hz: S.hz }));
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
