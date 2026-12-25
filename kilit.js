// Giriş kilidi. Site kodu şifreli gelir: ilk açılışta erişim kodu, sonra bu bilgisayar için seçilen PIN açar
(() => {
  const S = crypto.subtle, U = new TextEncoder(), TUR = 900000, $ = i => document.getElementById(i), rast = n => crypto.getRandomValues(new Uint8Array(n));
  const depo = new Promise((ok, no) => { const r = indexedDB.open('adli-kilit', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const al = async k => { const d = await depo; return new Promise((ok, no) => { const r = d.transaction('k').objectStore('k').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
  const koy = async (k, v) => { const d = await depo; return new Promise((ok, no) => { const t = d.transaction('k', 'readwrite', { durability: 'strict' }); t.objectStore('k').put(v, k); t.oncomplete = () => ok(); t.onabort = t.onerror = () => no(t.error); }); };
  const sade = s => s.toUpperCase().replace(/[^A-Z0-9]/g, ''), b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const turet = async (metin, tuz, tur = TUR) => S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: tuz, iterations: tur }, await S.importKey('raw', U.encode(metin.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const kapa = async (k, v) => { const iv = rast(12); return { iv, d: new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, k, v)) }; }, ac = async (k, z) => new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: z.iv }, k, z.d));
  const anah = (ham, e = false) => S.importKey('raw', ham, 'AES-GCM', e, ['encrypt', 'decrypt']);
  let paket = null; const paketAl = () => paket ||= fetch('site.kilit').then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => { paket = null; throw new Error('Site dosyası indirilemedi. İnternetinizi denetleyip yeniden deneyin.'); });
  const kodla = async kod => { const p = await paketAl(), k = await turet(sade(kod), b64(p.tuz), p.tur); try { return await ac(k, { iv: b64(p.kiv), d: b64(p.anahtar) }); } catch { throw new Error('Erişim kodu yanlış.'); } };
  const kolay = p => p.length < 6 ? 'PIN en az 6 rakam ya da harf olmalı.' : /^(.)\1+$/.test(p) || '01234567890123456789'.includes(p) || '98765432109876543210'.includes(p) || /^(\d{2,3})\1+$/.test(p) ? 'Bu PIN kolay tahmin edilir. Başka bir PIN seçin.' : '';
  const KUR = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', uret = () => { let s = ''; while (s.length < 20) for (const x of rast(32)) if (x < 248 && s.length < 20) s += KUR[x % 31]; return s.match(/.{5}/g).join('-'); };

  const el = (t, a = {}, ...k) => { const e = document.createElement(t); for (const x in a) x.startsWith('on') ? e.addEventListener(x.slice(2), a[x]) : a[x] === true ? e.setAttribute(x, '') : a[x] != null && a[x] !== false && e.setAttribute(x, a[x]); e.append(...k.filter(x => x != null)); return e; };
  const kutu = (id, ad, at = {}) => { const i = el('input', { id, type: 'password', autocomplete: 'off', ...at }), g = el('button', { type: 'button', class: 'goz', onclick: () => { const a = i.type === 'password'; i.type = a ? 'text' : 'password'; g.textContent = a ? 'Gizle' : 'Göster'; } }, 'Göster'); return el('label', { for: id }, ad, el('span', { class: 'al' }, i, i.type === 'password' ? g : null)); };
  const ekran = (baslik, acik, alanlar, dugme, is, ...alt) => {
    const u = el('p', { class: 'uyari', role: 'alert' }), b = el('button', { class: 'ana' }, dugme), f = el('form', { onsubmit: async e => { e.preventDefault(); if (b.disabled) return; b.disabled = true; b.textContent = 'Bekleyin…'; u.textContent = ''; await new Promise(r => setTimeout(r, 30)); try { await is(); } catch (x) { u.textContent = x.message || 'Bir hata oluştu.'; f.querySelector('input')?.select(); } b.disabled = false; b.textContent = dugme; } }, el('h1', {}, baslik), el('p', {}, acik), ...alanlar, u, b, ...alt);
    $('kilit-f').replaceChildren(f); f.querySelector('input')?.focus();
  };

  // Uygulamayı çöz ve başlat
  async function baslat(ham, icAnahtar) {
    const p = await paketAl(), k = await anah(icAnahtar); let v; try { v = await ac(k, { iv: b64(p.iv), d: b64(p.veri) }); } catch { throw Object.assign(new Error('Erişim kodu değişmiş.'), { kodYeni: 1 }); }
    const Z = JSON.parse(new TextDecoder().decode(await new Response(new Blob([v]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()));
    window.__anahtar = await anah(ham); ham.fill(0); icAnahtar.fill(0);
    for (const c of Z.css) document.head.append(el('style', {}, c)); $('kilit').remove(); document.getElementById('kilit-css').remove(); document.body.insertAdjacentHTML('beforeend', Z.html);
    for (const s of Z.js) { const u = URL.createObjectURL(new Blob([s], { type: 'text/javascript' })); await new Promise((ok, no) => { const e = el('script', { src: u }); e.onload = ok; e.onerror = no; document.body.append(e); }); URL.revokeObjectURL(u); }
    acildi();
  }
  const kanal = new BroadcastChannel('adm-kilit'); let acikMi = false;
  const kilitle = () => { location.reload(); }; kanal.onmessage = () => acikMi && kilitle();
  function acildi() {
    acikMi = true; const top = $('renk'); top.before(el('button', { class: 'b s', id: 'kilitle', type: 'button', onclick: () => { kanal.postMessage(1); kilitle(); } }, 'Kilitle')); kurDugme();
    top.before(el('button', { class: 'b s', id: 'pin-degis', type: 'button', onclick: pinDegis }, 'PIN değiştir'));
    // 15 dakika dokunulmazsa kilitlenir. Video hazırlanırken beklenir
    let son = Date.now(); for (const o of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(o, () => son = Date.now(), { passive: true, capture: true }); setInterval(() => { if (document.querySelector('[data-busy],.vyap.is')) son = Date.now(); else if (Date.now() - son > 9e5) kilitle(); }, 15000);
  }

  async function ilk(kodHam) { // yeni PIN
    ekran('PIN belirleyin', 'Bu PIN yalnızca bu bilgisayar için. Site her açılışta bunu sorar, dosyalarınız da bununla şifrelenir.', [kutu('p1', 'Yeni PIN'), kutu('p2', 'PIN’i yeniden yazın')], 'PIN’i kaydet', async () => {
      const a = $('p1').value, z = kolay(a); if (z) throw new Error(z); if (a !== $('p2').value) throw new Error('İki PIN aynı değil.');
      const veri = rast(32), kur = uret(), t1 = rast(16), t2 = rast(16), c = { surum: 1, tur: TUR, tuz: t1, pin: await kapa(await turet(a, t1), veri), ktuz: t2, kur: await kapa(await turet(sade(kur), t2), veri), kod: await kapa(await anah(veri), kodHam), yanlis: 0, bekle: 0 };
      kurtarmaGoster(kur, async () => { await koy('cihaz', c); navigator.storage?.persist?.().catch(() => { }); await baslat(veri, kodHam); });
    });
  }
  function kurtarmaGoster(kur, sonra) {
    const c = el('input', { type: 'checkbox', id: 'yazdim' }); ekran('Kurtarma kodunu saklayın', 'PIN’i unutursanız dosyalarınızı yalnızca bu kod açar. Kâğıda yazın, bir daha gösterilmez.', [el('p', { class: 'kod', id: 'kur-kod' }, kur), el('label', { class: 'tik', for: 'yazdim' }, c, 'Kodu yazdım, güvenli yerde saklıyorum')], 'Siteyi aç', async () => { if (!c.checked) throw new Error('Önce kodu yazıp kutuyu işaretleyin.'); await sonra(); });
  }
  const kodSor = (c, veri) => ekran(c ? 'Yeni erişim kodunu girin' : 'Erişim kodunu girin', c ? 'Sitenin erişim kodu değişti. Dosyalarınız yerinde duruyor.' : 'Bu site herkese açık değildir. Kodu siteyi size veren kişiden alın.', [kutu('kod', 'Erişim kodu')], 'Devam', async () => { const k = await kodla($('kod').value); if (!c) return ilk(k); await koy('cihaz', { ...c, kod: await kapa(await anah(veri), k) }); await baslat(veri, k); }, ...(c ? [] : [kurBilgi()]));
  const gir = async (c, metin, kurtar) => {
    const t = await al('cihaz'), kalan = Math.ceil((t.bekle - Date.now()) / 1000); if (kalan > 0) throw new Error(`Çok fazla yanlış deneme. ${kalan > 90 ? Math.ceil(kalan / 60) + ' dakika' : kalan + ' saniye'} bekleyin.`);
    try { const v = await ac(await turet(kurtar ? sade(metin) : metin, kurtar ? c.ktuz : c.tuz, c.tur), kurtar ? c.kur : c.pin); await koy('cihaz', { ...t, yanlis: 0, bekle: 0 }); return v; }
    catch { const y = t.yanlis + 1; await koy('cihaz', { ...t, yanlis: y, bekle: y >= 5 ? Date.now() + Math.min(3600, 30 * 2 ** (y - 5)) * 1000 : 0 }); throw new Error((kurtar ? 'Kurtarma kodu yanlış.' : 'PIN yanlış.') + (y < 5 ? ` ${5 - y} deneme sonra bekleme başlar.` : '')); }
  };
  const acilis = async (c, veri) => { const k = await ac(await anah(veri), c.kod); try { await baslat(veri, k); } catch (e) { if (!e.kodYeni) throw e; kodSor(c, veri); } };
  const pinSor = c => ekran('PIN’inizi girin', 'Adli Dosya Masası kilitli.', [kutu('pin', 'PIN')], 'Aç', async () => acilis(c, await gir(c, $('pin').value)), el('button', { type: 'button', class: 'bag', onclick: () => kurtar(c) }, 'PIN’imi unuttum'), kurBilgi());
  const kurtar = c => ekran('Kurtarma kodu ile açın', 'PIN’i belirlerken yazdığınız 20 harfli kodu girin, sonra yeni PIN seçin.', [kutu('kk', 'Kurtarma kodu', { type: 'text' }), kutu('p1', 'Yeni PIN'), kutu('p2', 'PIN’i yeniden yazın')], 'Yeni PIN’i kaydet', async () => { const a = $('p1').value, z = kolay(a); if (z) throw new Error(z); if (a !== $('p2').value) throw new Error('İki PIN aynı değil.'); const v = await gir(c, $('kk').value, true), t = rast(16), y = { ...await al('cihaz'), tuz: t, tur: c.tur, pin: await kapa(await turet(a, t, c.tur), v) }; await koy('cihaz', y); await acilis(y, v); }, el('button', { type: 'button', class: 'bag', onclick: () => pinSor(c) }, 'Geri dön'));
  async function pinDegis() {
    const i = [kutu('e1', 'Şimdiki PIN'), kutu('e2', 'Yeni PIN'), kutu('e3', 'Yeni PIN’i yeniden yazın')], u = el('p', { class: 'small', role: 'alert' }), d = el('dialog', { 'aria-label': 'PIN değiştir', class: 'pind' }), f = el('form', { class: 'col', onsubmit: async e => { e.preventDefault(); u.textContent = 'Bekleyin…'; try { const c = await al('cihaz'), a = $('e2').value, z = kolay(a); if (z) throw new Error(z); if (a !== $('e3').value) throw new Error('İki PIN aynı değil.'); const v = await gir(c, $('e1').value), t = rast(16); await koy('cihaz', { ...await al('cihaz'), tuz: t, pin: await kapa(await turet(a, t, c.tur), v) }); v.fill(0); u.textContent = 'PIN değişti.'; setTimeout(() => d.close(), 1200); } catch (x) { u.textContent = x.message; } } }, el('h2', {}, 'PIN değiştir'), ...i, u, el('div', { class: 'row' }, el('button', { class: 'b p' }, 'Kaydet'), el('button', { type: 'button', class: 'b', onclick: () => d.close() }, 'Vazgeç')));
    d.append(f); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  }

  // Bilgisayara kurma
  let kurma = null; const kurulu = () => matchMedia('(display-mode:standalone)').matches, kur = async () => { if (!kurma) return; const k = kurma; kurma = null; await k.prompt(); kurDugme(); };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); kurma = e; kurDugme(); }); addEventListener('appinstalled', () => { kurma = null; kurDugme(); });
  const kurBilgi = () => { const d = el('div', { class: 'kur', id: 'kur' }); queueMicrotask(kurDugme); return d; };
  function kurDugme() {
    const d = $('kur'); if (d) d.replaceChildren(...(kurulu() ? [] : kurma ? [el('button', { type: 'button', onclick: kur }, 'Bilgisayara kur')] : ['Bilgisayara kurmak için siteyi Chrome ya da Edge ile açın.'])); $('kur-ust')?.remove(); if (acikMi && kurma) $('renk')?.before(el('button', { class: 'b s', id: 'kur-ust', type: 'button', onclick: kur }, 'Bilgisayara kur'));
  }
  navigator.serviceWorker?.register('sw.js').catch(console.error);
  (async () => { if (!S) return ekran('Site açılamadı', 'Bu sayfa güvenli bağlantı ister. Adresin https ile başladığını denetleyin.', [], 'Yenile', () => location.reload()); let c; try { c = await al('cihaz'); } catch { return ekran('Site açılamadı', 'Tarayıcı kayıt tutmaya izin vermiyor. Gizli pencereden çıkıp yeniden açın.', [], 'Yenile', () => location.reload()); } c ? pinSor(c) : kodSor(); })();
})();
