// GitHub sürümünün kayıt katmanı. Her şey ziyaretçinin kendi tarayıcısında (IndexedDB) durur, sunucuya hiçbir şey gitmez.
(() => {
  const UID = 'ben', dondur = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(dondur); } return o; };
  const soz = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const hata = e => { if (e?.name === 'QuotaExceededError') e = Object.assign(new Error('Tarayıcının depolama alanı doldu. Eski dosyaları yedekleyip kalıcı silin.'), { code: 'quota_exceeded' }); throw e; };
  const ac = new Promise((ok, no) => { const r = indexedDB.open('adli-dosya-masasi', 1); r.onupgradeneeded = () => { r.result.createObjectStore('belge'); r.result.createObjectStore('ek'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  // Tek işlemde oku ve yaz. Söz, kayıt diske geçince tamamlanır
  const islem = async (depo, kip, f) => { const db = await ac; return new Promise((ok, no) => { const t = db.transaction(depo, kip); let s; t.oncomplete = () => ok(s); t.onabort = t.onerror = () => no(t.error); Promise.resolve(f(t.objectStore(depo))).then(x => { s = x; }, e => { try { t.abort(); } catch { /* bitmiş olabilir */ } no(e); }); }).catch(hata); };
  const kanal = 'BroadcastChannel' in window ? new BroadcastChannel('adli-dosya-masasi') : null, dinle = new Set();
  const duyur = (p, uzak) => { for (const d of dinle) if (d.uyar(p)) d.yenile(); if (!uzak) kanal?.postMessage({ p }); };
  const anlik = (ref, v) => ({ id: ref.id, ref, exists: v !== undefined, data: () => v === undefined ? undefined : dondur(v), metadata: { fromCache: false, hasPendingWrites: false } });
  const canli = (oku, uyar, ok, no) => { let son = 0, bitti = false; const d = { uyar, yenile: () => { const n = ++son; oku().then(s => { if (!bitti && n === son) ok(s); }, e => { if (!bitti) no?.(e); }); } }; dinle.add(d); d.yenile(); return () => { bitti = true; dinle.delete(d); }; };
  function doc(path) {
    const ref = { path, id: path.split('/').pop(), collection: n => collection(path + '/' + n) };
    ref.get = async () => anlik(ref, await islem('belge', 'readonly', s => soz(s.get(path))));
    ref.set = async v => { const k = JSON.parse(JSON.stringify(v)); await islem('belge', 'readwrite', s => soz(s.put(k, path))); duyur(path); };
    ref.update = async v => { const k = JSON.parse(JSON.stringify(v)); await islem('belge', 'readwrite', async s => { const e = await soz(s.get(path)); if (e === undefined) throw new Error('Kayıt bulunamadı. Silinmiş olabilir.'); await soz(s.put({ ...e, ...k }, path)); }); duyur(path); };
    ref.delete = async () => { await islem('belge', 'readwrite', s => soz(s.delete(path))); duyur(path); };
    ref.onSnapshot = (ok, no) => canli(ref.get, p => p === path, ok, no);
    return ref;
  }
  function collection(path) {
    const on = path + '/', ait = p => p.startsWith(on) && !p.includes('/', on.length), ref = { path, doc: id => doc(on + id) };
    ref.get = async () => { const L = await islem('belge', 'readonly', async s => { const K = (await soz(s.getAllKeys(IDBKeyRange.bound(on, on + '\uffff')))).filter(ait); return Promise.all(K.map(async k => [k, await soz(s.get(k))])); }); const docs = L.map(([k, v]) => anlik(doc(k), v)); return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false } }; };
    ref.onSnapshot = (ok, no) => canli(ref.get, ait, ok, no);
    return ref;
  }

  // Ekler: fotoğraf ve PDF. Adresleri sayfa açılırken hazırlanır
  const url = new Map(), ekle = (id, b) => { if (!url.has(id)) url.set(id, URL.createObjectURL(b)); };
  window.ekUrl = id => url.get(id) || 'ek-bulunamadi';
  const ekler = async () => { const [K, V] = await islem('ek', 'readonly', s => Promise.all([soz(s.getAllKeys()), soz(s.getAll())])); K.forEach((k, i) => ekle(k, V[i])); };
  const sil = id => { const u = url.get(id); if (u) { url.delete(id); URL.revokeObjectURL(u); } };
  if (kanal) kanal.onmessage = async e => { const d = e.data; if (d.ek) await ekler().catch(console.error); if (d.eksil) sil(d.eksil); if (d.p) duyur(d.p, true); };
  const assets = {
    upload: async f => { const id = crypto.randomUUID(), b = new Blob([await f.arrayBuffer()], { type: f.type }); await islem('ek', 'readwrite', s => soz(s.put(b, id))); ekle(id, b); kanal?.postMessage({ ek: 1 }); navigator.storage?.persist?.().catch(() => { }); return { id }; },
    delete: async id => { await islem('ek', 'readwrite', s => soz(s.delete(id))); sil(id); kanal?.postMessage({ eksil: id }); }
  };
  const downloads = { save: async ({ filename, data }) => { const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])), a = Object.assign(document.createElement('a'), { href: u, download: filename }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } };
  // Ekip paylaşımı sunucu ister, bu sürümde kapalıdır
  const user = { id: async () => UID, can: async () => false, canEdit: async () => true, isOwner: async () => true, profiles: async () => ({}) };
  const N = { db: async () => { await ac; await ekler(); return { doc, collection }; }, assets: async () => { await ac; return assets; }, downloads: async () => downloads, user: async () => user };
  window.claude = { use: n => N[n] ? N[n]() : Promise.resolve(null) };
})();
