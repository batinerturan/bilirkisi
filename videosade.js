// ---- Hazır ses dosyası videoya burada eklenir. Görüntü yeniden sıkıştırılmaz, hiçbir şey dışarı gitmez ----
// video-kutu.js: mediabunny 1.66.8, video-ses.js: @mediabunny/aac-encoder 1.66.8 (MPL-2.0, içinde FFmpeg AAC kodlayıcısı, LGPL-2.1)
const VSR = 48000;
// Ses perdesini bozmadan hızlandırır ya da yavaşlatır (WSOLA)
function tempo(x, hiz) {
  if (Math.abs(hiz - 1) < .005) return x; const N = 1440, H = N / 2, A = 480, o = new Float32Array(Math.ceil(x.length / hiz) + N), w = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)); let on = 0;
  for (let k = 0; ; k++) {
    const y = k * H, bek = Math.round(y * hiz); if (y + N > o.length || bek + N + A >= x.length) { break; } let en = bek;
    if (k) { const hed = on + H; let iyi = -Infinity; for (let d = -A; d <= A; d += 4) { const s = bek + d; if (s < 0 || hed + H >= x.length) continue; let c = 0, e = 1e-9; for (let i = 0; i < H; i += 4) { c += x[s + i] * x[hed + i]; e += x[s + i] * x[s + i]; } c /= Math.sqrt(e); if (c > iyi) { iyi = c; en = s; } } }
    for (let i = 0; i < N; i++) o[y + i] += x[en + i] * (k || i >= H ? w[i] : 1); on = en;
  }
  return o.subarray(0, Math.ceil(x.length / hiz));
}
// Konuşma düzeyini eşitler, sessiz yerleri hesaba katmaz
function duzeyle(x) {
  const B = 4800, P = []; for (let i = 0; i + B <= x.length; i += B) { let s = 0; for (let j = i; j < i + B; j++) s += x[j] * x[j]; P.push(s / B); } const v = P.filter(p => p > 1e-5); if (!v.length) return x; const o1 = v.reduce((a, b) => a + b, 0) / v.length, v2 = v.filter(p => p > o1 * .1), g = Math.min(12, .13 / Math.sqrt(v2.reduce((a, b) => a + b, 0) / v2.length));
  const o = new Float32Array(x.length), e = .7; for (let i = 0; i < x.length; i++) { const y = x[i] * g, m = Math.abs(y); o[i] = m <= e ? y : Math.sign(y) * (e + .14 * Math.tanh((m - e) / .14)); } return o;
}
async function sesCoz(buf) { const b = await new OfflineAudioContext(1, 1, VSR).decodeAudioData(buf), n = b.numberOfChannels, o = new Float32Array(b.length); for (let c = 0; c < n; c++) { const d = b.getChannelData(c); for (let i = 0; i < o.length; i++) o[i] += d[i] / n; } return o; }
// Parça parça gelen çıktıyı Blob olarak toplar, böylece uzun videolar belleğe sığar
function blobYazici() { let B = new Blob([]), bek = [], bekB = 0; const bosalt = () => { if (bek.length) { B = new Blob([B, ...bek]); bek = []; bekB = 0; } }; return { yaz: new WritableStream({ write({ data, position }) { if (position === B.size + bekB) { bek.push(data.slice()); bekB += data.length; if (bekB > 33554432) bosalt(); } else { bosalt(); if (position > B.size) B = new Blob([B, new Uint8Array(position - B.size)]); B = new Blob([B.slice(0, position), data.slice(), B.slice(position + data.length)]); } } }), al: () => { bosalt(); return new Blob([B], { type: 'video/mp4' }); } }; }
// V: videonun süresi, son: çıkacak videonun süresi. Anlatım uzunsa görüntü yavaşlatılır, başa dönmez ve yeniden sıkıştırılmaz
async function videoBirlestirSade(video, b, p, V, asil, ilerle, son = V) {
  try { await lib('video-kutu.js'); await lib('video-ses.js'); } catch { throw new Error('Video bileşeni yüklenemedi. Sayfayı yenileyip yeniden deneyin.'); }
  const M = window.Mediabunny; if (!window.__aac) { window.MediabunnyAacEncoder.registerAacEncoder(); window.__aac = 1; }
  const L = Math.round(son * VSR), kat = son > V + .05 ? son / V : 1, gir = new M.Input({ source: new M.BlobSource(video), formats: M.ALL_FORMATS }); let cik;
  try {
    const vt = await gir.getPrimaryVideoTrack(); if (!vt || !vt.codec) throw new Error('Videonun görüntüsü okunamadı. MP4 (H.264) olarak kaydedip yeniden deneyin.');
    const at = asil ? await gir.getPrimaryAudioTrack() : null; if (asil && !(at && await at.canDecode())) throw new Error('Bu videonun kendi sesi yok ya da okunamadı. “Videonun kendi sesi” için “Kaldır” seçin.');
    const ilk0 = await vt.getFirstTimestamp(), W = blobYazici(), vs = new M.EncodedVideoPacketSource(vt.codec), as = new M.AudioSampleSource({ codec: 'aac', bitrate: 160000 });
    cik = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: false }), target: new M.StreamTarget(W.yaz, { chunked: true, chunkSize: 8388608 }) }); cik.addVideoTrack(vs, { rotation: vt.rotation }); cik.addAudioTrack(as); cik.setMetadataTags({ comment: 'Seslendirme yapay zeka ile uretildi' }); await cik.start();
    // Görüntü ve ses birlikte ilerler, biri ötekini belleğe yığmaz
    let tv = 0, ta = 0, bit = false, uyan = []; const haber = () => { const u = uyan; uyan = []; u.forEach(f => f()); }, bekle = async f => { while (!bit && !f()) await new Promise(ok => uyan.push(ok)); if (bit) throw new Error('durdu'); };
    const goruntu = async () => { const cfg = await vt.getDecoderConfig(), sink = new M.EncodedPacketSink(vt); let ilk = true, say = 0; for await (const k of sink.packets()) { const t = (k.timestamp - ilk0) * kat; await bekle(() => t < ta + 2); await vs.add(k.clone({ timestamp: t, duration: k.duration * kat }), ilk ? { decoderConfig: cfg } : undefined); ilk = false; tv = Math.max(tv, t); haber(); if (++say % 30 === 0) ilerle?.(Math.min(son, t)); } vs.close(); tv = Infinity; haber(); };
    // Videonun kendi sesi, parça parça çözülüp 48 kHz'e çevrilir
    const esne = P => { const x = new Float32Array(P.reduce((a, p) => a + p.length, 0)); let i = 0; for (const p of P) { x.set(p, i); i += p.length; } return tempo(x, 1 / kat); };
    const asilOku = async function* () { let P = [], n0 = 0; for await (const a of new M.AudioBufferSink(at).buffers()) { const x = a.buffer, n = x.numberOfChannels, o = new Float32Array(Math.round(x.length * VSR / x.sampleRate)), K = x.length / o.length; for (let c = 0; c < n; c++) { const d = x.getChannelData(c); for (let i = 0; i < o.length; i++) { const f = i * K, q = f | 0; o[i] += (d[q] + ((d[q + 1] ?? d[q]) - d[q]) * (f - q)) / n; } } if (kat === 1) { yield o; continue; } P.push(o); n0 += o.length; if (n0 > VSR * 10) { yield esne(P); P = []; n0 = 0; } } if (P.length) yield esne(P); };
    const ses = async () => {
      const K = VSR / 2, ao = at && asilOku(); let i = 0, el = null, eb = 0, art = new Float32Array(0);
      for (let s = 0; s < L; s += K) {
        const n = Math.min(K, L - s), m = new Float32Array(n); await bekle(() => s / VSR < tv + 2);
        while (i < b.length) { if (!el) { eb = Math.round(p[i].bas * VSR); if (eb >= s + n) break; el = duzeyle(tempo(await sesCoz(b[i].ham.slice().buffer), p[i].hiz)); } const x0 = Math.max(s, eb), x1 = Math.min(s + n, eb + el.length); for (let x = x0; x < x1; x++) m[x - s] += el[x - eb]; if (eb + el.length > s + n) break; el = null; i++; }
        if (ao) { let d = 0; while (d < n) { if (!art.length) { const z = await ao.next(); if (z.done) break; art = z.value; } const u = Math.min(n - d, art.length); for (let x = 0; x < u; x++) m[d + x] += art[x] * asil; art = art.subarray(u); d += u; } }
        const d = new Float32Array(n * 2); for (let j = 0; j < n; j++) d[2 * j] = d[2 * j + 1] = Math.max(-1, Math.min(1, m[j])); const a = new M.AudioSample({ data: d, format: 'f32', numberOfChannels: 2, sampleRate: VSR, timestamp: s / VSR }); await as.add(a); a.close(); ta = (s + n) / VSR; haber();
      } await ao?.return(); as.close(); ta = Infinity; haber();
    };
    const dur = e => { bit = true; haber(); throw e; }, R = await Promise.allSettled([goruntu().catch(dur), ses().catch(dur)]), kotu = R.filter(x => x.status === 'rejected').map(x => x.reason); if (kotu.length) throw kotu.find(e => e.message !== 'durdu') || kotu[0]; await cik.finalize(); return W.al();
  } catch (e) { console.error(e); try { if (cik?.state === 'started') await cik.cancel(); } catch { /* zaten kapandı */ } throw /okunamadı/.test(e.message) ? e : new Error(/memory|allocat|quota/i.test(e.message) ? 'Bilgisayarın boş belleği ya da diski yetmedi. Öteki sekmeleri kapatıp yeniden deneyin.' : 'Video hazırlanamadı. Videoyu MP4 (H.264) olarak kaydedip yeniden deneyin.'); } finally { gir.dispose?.(); }
}

// Hazır Türkçe erkek sesi (ses/isci.js). İlk kullanımda yaklaşık 45 MB iner, sonra tarayıcıda kalır
const SD = [['ort.wasm', 11905541], ['okunus.wasm', 635212], ['okunus-veri.json', 925548], ['fahrettin.json', 1932]], SM = { fahrettin: [['fahrettin.bin', 32036339]], fettah: [['fettah.bin', 32036339]] };
let sIsci = null, sNo = 0; const sHaz = {}; const sBek = new Map();
async function sesIndir(SD, yaz) {
  let inen = 0, depo = null; const toplam = SD.reduce((a, d) => a + d[1], 0), bil = n => { inen += n; yaz?.({ inen, toplam }); }; try { depo = await caches.open('adli-turkce-ses-1'); } catch { /* depo kapalı olabilir */ }
  return Promise.all(SD.map(async ([ad, boy]) => {
    const u = 'ses/' + ad, k = 'https://ses.yerel/' + ad; try { const v = await depo?.match(k), b = v && new Uint8Array(await v.arrayBuffer()); if (b?.length === boy) { bil(boy); return b; } } catch { depo = null; }
    let b = new Uint8Array(boy), n = 0; try { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); const o = r.body.getReader(); for (;;) { const { done, value } = await o.read(); if (done) break; b.set(value, n); n += value.length; bil(value.length); } if (n !== boy) throw new Error('eksik ' + ad); } catch (e) { console.error(ad, e); throw new Error('Hazır ses indirilemedi. İnternetinizi denetleyip yeniden deneyin.'); }
    try { await depo?.put(k, new Response(b)); } catch { /* yer yoksa bir dahaki sefere yeniden iner */ } return b;
  })).then(L => L.map((b, i) => { if (!/-(veri|\d)\.json$/.test(SD[i][0])) return b; const t = atob(JSON.parse(new TextDecoder().decode(b)).veri), o = new Uint8Array(t.length); for (let k = 0; k < o.length; k++) o[k] = t.charCodeAt(k); return o; }));
}
async function hazirSes(metin, hiz, yaz, ses = 'fahrettin') {
  // Ortak dosyalar bir kez, ses dosyası yalnızca seçilince iner
  const al = (ad, L) => sHaz[ad] ||= sesIndir(L, yaz).catch(e => { delete sHaz[ad]; throw e; }), ortak = await al('ortak', SD), model = await al(ses, SM[ses]);
  if (!sIsci) {
    sIsci = new Worker('ses/isci.js', { type: 'module' }); sIsci.ver = {};
    sIsci.onmessage = e => { const d = e.data; if (d.id == null) { for (const b of sBek.values()) b.yaz?.(d); return; } const b = sBek.get(d.id); sBek.delete(d.id); if (d.hata) { console.error(d.hata); b?.no(new Error('Ses üretilemedi. Metindeki alışılmadık işaretleri silip yeniden deneyin.')); } else b?.ok(d); };
    sIsci.onerror = e => { console.error(e.message); sIsci = null; for (const b of sBek.values()) b.no(new Error('Hazır ses bu tarayıcıda başlatılamadı. Güncel Chrome, Edge ya da Opera deneyin.')); sBek.clear(); };
  }
  if (!sIsci.ver.ortak) { sIsci.postMessage({ ortak }); sIsci.ver.ortak = 1; } if (!sIsci.ver[ses]) { sIsci.postMessage({ model, ad: ses }); sIsci.ver[ses] = 1; }
  return new Promise((ok, no) => { const id = ++sNo; sBek.set(id, { ok, no, yaz }); sIsci.postMessage({ id, metin, hiz, ses }); }).then(d => { const n = d.ses.length, b = new DataView(new ArrayBuffer(44 + n * 2)), y = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); y(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); y(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, d.hz, true); b.setUint32(28, d.hz * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); y(36, 'data'); b.setUint32(40, n * 2, true); for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, d.ses[i] * 32767, true); return { ham: new Uint8Array(b.buffer), zaman: null, sure: n / d.hz }; });
}
