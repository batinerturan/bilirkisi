// Türkçe hazır ses: metni tarayıcıda seslendirir, metin hiçbir yere gönderilmez.
// Ses: Piper tr_TR-fahrettin-medium ve tr_TR-fettah-medium (github.com/rhasspy/piper, veri lisansı CC0), ağırlıklar 16 bite indirildi. ort: onnxruntime-web 1.23.2 (MIT)
import * as ort from './ses-ort.js';
import okunusYap from './ses-okunus.js';
let hazir = null; const parca = {}, oturum = {}; // dosyaları sayfa indirip verir
async function kur(ad) {
  if (!oturum[ad]) { const m = parca[ad]; delete parca[ad]; const model = new Uint8Array(m.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of m) { model.set(x, i); i += x.length; } postMessage({ kuruluyor: 1 }); oturum[ad] = await ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }); }
  hazir.s = oturum[ad];
}
const ORAN = { fahrettin: 1.2, fettah: .9 }; // iki ses de aynı hızda okusun

// Kısaltmalar okunduğu gibi yazılır
const HARF = { A: 'a', B: 'be', C: 'ce', Ç: 'çe', D: 'de', E: 'e', F: 'fe', G: 'ge', Ğ: 'yumuşak ge', H: 'he', I: 'ı', İ: 'i', J: 'je', K: 'ke', L: 'le', M: 'me', N: 'ne', O: 'o', Ö: 'ö', P: 'pe', R: 're', S: 'se', Ş: 'şe', T: 'te', U: 'u', Ü: 'ü', V: 've', Y: 'ye', Z: 'ze', W: 'çift ve', X: 'iks', Q: 'kû' }, tek = s => [...s].map(c => HARF[c] || c).join(' ');
const rak = n => n.length > 3 ? n.replace(/^(\d+)(\d\d)$/, '$1 $2').replace(/\b0(\d)/g, 'sıfır $1') : n.replace(/^0+(?=\d)/, z => 'sıfır '.repeat(z.length));
const kisa = t => t.replace(/(?<!\d)(\d{2})[\s-]?([A-ZÇĞİÖŞÜ]{1,3})[\s-]?(\d{2,5})(?!\d)/g, (m, a, b, c) => `${rak(a)} ${tek(b)} ${rak(c)}`).replace(/(?<![\p{L}\d])[BCÇDFGĞHJKLMNPRSŞTVYZ]{2,5}(?![\p{L}\d])/gu, tek).replace(/saat (\d\d)[.:](\d\d)/g, (m, a, b) => `saat ${+a}${+b ? ' ' + (b[0] === '0' ? 'sıfır ' : '') + +b : ''}`);
// Rakamlar yazıyla okunur, yoksa yıllar anlaşılmıyor
const BIR = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], ON10 = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'], AYL = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const uc = n => [n > 199 ? BIR[n / 100 | 0] : '', n > 99 ? 'yüz' : '', ON10[(n / 10 | 0) % 10], BIR[n % 10]].filter(Boolean).join(' ');
const say = m => { if (m.length > 12) return [...m].map(c => BIR[c] || 'sıfır').join(' '); const n = +m; if (!n) return 'sıfır'; return [[1e9, 'milyar'], [1e6, 'milyon'], [1e3, 'bin'], [1, '']].map(([k, a]) => { const x = Math.floor(n / k) % 1000; return !x ? '' : a === 'bin' && x === 1 ? 'bin' : uc(x) + (a && ' ' + a); }).filter(Boolean).join(' '); };
const SIRA = { bir: 'birinci', iki: 'ikinci', üç: 'üçüncü', dört: 'dördüncü', beş: 'beşinci', altı: 'altıncı', yedi: 'yedinci', sekiz: 'sekizinci', dokuz: 'dokuzuncu', on: 'onuncu', yirmi: 'yirminci', otuz: 'otuzuncu', kırk: 'kırkıncı', elli: 'ellinci', altmış: 'altmışıncı', yetmiş: 'yetmişinci', seksen: 'sekseninci', doksan: 'doksanıncı', yüz: 'yüzüncü', bin: 'bininci' };
const rakam = t => t.replace(/(?<!\d)(\d{1,2})[./](\d{1,2})[./](\d{4})(?!\d)/g, (m, g, a, y) => AYL[a - 1] ? `${+g} ${AYL[a - 1]} ${y}` : m).replace(/(?<![\d.])(\d{1,3})((?:\.\d{3})+)(?![\d.]\d)/g, m => m.replace(/\./g, '')).replace(/(\d+)[,.](\d+)/g, (m, a, b) => `${say(a)} virgül ${/^0/.test(b) ? 'sıfır ' : ''}${say(b)}`).replace(/(\d+)\.(?=\s+[a-zçğıöşü])/g, (m, a) => say(a).replace(/\S+$/, x => SIRA[x] || x)).replace(/(\d+)'(?=\p{L})/gu, (m, a) => say(a)).replace(/\d+/g, say);
const ac = t => rakam(kisa(t.normalize('NFC').replace(/[“”"«»]/g, '').replace(/[’‘]/g, "'").replace(/%\s*(\d)/g, 'yüzde $1').replace(/(\d)\s*km\s*\/\s*(h|sa|s)\b\.?/gi, '$1 kilometre').replace(/(\d)\s*km\b/gi, '$1 kilometre').replace(/(\d)\s*cm\b/gi, '$1 santimetre').replace(/(\d)\s*m\b/g, '$1 metre').replace(/\bCad\./g, 'Caddesi').replace(/\bMah\./g, 'Mahallesi').replace(/\bSok?\./g, 'Sokak').replace(/\bNo\s*:/g, 'numara').replace(/\bvb\./g, 've benzeri').replace(/\bvs\./g, 've saire').replace(/[*_#]/g, '').replace(/\s+/g, ' '))).replace(/\s+/g, ' ').trim();
async function okunus(t) {
  const S = [], M = await okunusYap({ print: x => S.push(x), printErr() { }, wasmBinary: hazir.ow.slice().buffer, getPreloadedPackage: () => hazir.ob.slice().buffer, locateFile: x => x });
  M.callMain(['-l', 'tr', '--input', JSON.stringify([{ text: t }]), '--espeak_data', '/espeak-ng-data']); return S.flatMap(x => { try { return [JSON.parse(x).phonemes]; } catch { return []; } });
}
// Çok uzun cümle virgülden, yoksa boşluktan bölünür
const bolUzun = c => { const o = []; while (c.length > 420) { let k = c.lastIndexOf(', ', 400) + 1; if (k < 120) k = c.lastIndexOf(' ', 400); if (k < 1) k = 400; o.push(c.slice(0, k).trim()); c = c.slice(k).trim(); } return [...o, c]; };
async function soyle({ metin, hiz, ses }) {
  await kur(ses); const C = ac(metin).split(/(?<=[.!?;:])\s+(?=\S)/).flatMap(bolUzun).filter(x => /[\p{L}\d]/u.test(x)), P = []; let n = 0;
  for (let i = 0; i < C.length; i++) {
    for (const f of await okunus(/[.!?;:,]$/.test(C[i]) ? C[i] : C[i] + (i < C.length - 1 ? ',' : '.'))) {
      const id = [1, 0]; for (const k0 of f) { const k = k0 === 'g' ? 'ɡ' : k0; if (hazir.harf[k] && hazir.harf[k][0] < 154) id.push(...hazir.harf[k], 0); } id.push(2);
      const r = await hazir.s.run({ input: new ort.Tensor('int64', BigInt64Array.from(id, BigInt), [1, id.length]), input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(id.length)]), [1]), scales: new ort.Tensor('float32', Float32Array.from([.5, ORAN[ses] / hiz, .6]), [3]) });
      const x = Float32Array.from(r[hazir.s.outputNames[0]].data); P.push(x, new Float32Array(Math.round(hazir.hz * .28 / hiz))); n += x.length + P.at(-1).length;
    } postMessage({ cumle: i + 1, cumleler: C.length });
  }
  if (P.length) n -= P.pop().length; const o = new Float32Array(n); let i = 0; for (const p of P) { o.set(p, i); i += p.length; } let en = .01; for (const v of o) en = Math.max(en, Math.abs(v)); for (let k = 0; k < n; k++) o[k] *= .9 / en; return o;
}
let sira = Promise.resolve();
onmessage = e => { const d = e.data; if (d.ortak) { const [w, ow, ob, j] = d.ortak; ort.env.wasm.wasmBinary = w; ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error'; hazir = { ow, ob, ...JSON.parse(new TextDecoder().decode(j)) }; return; } if (d.model) { parca[d.ad] = d.model; return; } sira = sira.then(async () => { try { const o = await soyle(d); postMessage({ id: d.id, ses: o, hz: hazir.hz }, [o.buffer]); } catch (x) { postMessage({ id: d.id, hata: String(x?.message || x) }); } }); };
