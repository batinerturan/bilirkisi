// Kroki: çizim (metre cinsinden), düzenleyici ve dışa aktarma
const VEH = { otomobil: [4.5, 1.8], kamyonet: [5.6, 2.1], minibüs: [6, 2.1], kamyon: [9, 2.5], otobüs: [12, 2.5], tır: [16.5, 2.55], traktör: [4, 2], motosiklet: [2.2, .9], bisiklet: [1.8, .7], skuter: [1.2, .5] };
const n2 = v => Math.round(v * 100) / 100;
const num = (v, d = 0) => Number.isFinite(+v) ? +v : d;
const hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;

// Paletteki öğeler ve varsayılan değerleri
const KIT = [
  ['Düz yol', { t: 'yol', w: 40, h: 7, n: 2, orta: 'kesik', b: 0 }], ['Bölünmüş yol', { t: 'yol', w: 40, h: 14, n: 4, orta: 'çift', b: 0 }], ['Tek yönlü yol', { t: 'yol', w: 40, h: 7, n: 2, orta: 'kesik', b: 0, tek: true, ya: true }],
  ['Emniyet şeritli', { t: 'yol', w: 40, h: 7, n: 2, orta: 'kesik', b: 0, tek: true, em: 'sağ', ew: 2.5 }], ['Virajlı yol', { t: 'yol', w: 40, h: 7, n: 2, orta: 'düz', b: 7 }], ['Tek şerit', { t: 'yol', w: 40, h: 3.5, n: 1, orta: 'yok', b: 0 }],
  ['Dört yol kavşak', { t: 'kavsak', k: 'dört yol', w: 36, h: 7 }], ['T kavşak', { t: 'kavsak', k: 'T', w: 36, h: 7 }], ['Y kavşak', { t: 'kavsak', k: 'Y', w: 36, h: 7 }], ['Dönel kavşak', { t: 'kavsak', k: 'dönel', w: 36, h: 7 }], ['Yaya geçidi', { t: 'gecit', w: 7, h: 3 }], ['Kaldırım', { t: 'alan', k: 'kaldırım', w: 20, h: 2, s: '' }], ['Refüj', { t: 'alan', k: 'refüj', w: 20, h: 1.5, s: '' }],
  ...Object.entries(VEH).map(([k, [w, H]], i) => [k[0].toLocaleUpperCase('tr') + k.slice(1), { t: 'arac', k, w, h: H, c: ['#1240e0', '#c01528', '#0a7a6a', '#d98200', '#55607a', '#6b4a2f', '#2f7d32', '#0b0f1c', '#7a2fb0', '#d0236b'][i], s: '', yon: true }]), ['Yaya', { t: 'yaya', w: 1.4, h: 1.4, s: 'Yaya' }],
  ['Çarpışma noktası', { t: 'carp', w: 3.4, h: 3.4, s: 'Çarpışma noktası' }], ['Yön oku', { t: 'ok', dx: 8, dy: 0, b: 0, c: '#c01528' }], ['Fren izi', { t: 'iz', dx: 9, dy: 0 }], ['Ölçü', { t: 'olcu', dx: 8, dy: 0, v: '', ok: false }], ['Kalıntı, cam kırığı', { t: 'kirik', w: 3, h: 2 }], ['Metin kutusu', { t: 'metin', s: 'Açıklama', f: 1.3 }], ['Lejant', { t: 'lejant', f: 1 }], ['Kuzey oku', { t: 'kuzey', w: 3, h: 4 }],
  ['Dur levhası', { t: 'levha', k: 'dur', w: 2.4, h: 2.4 }], ['Yol ver', { t: 'levha', k: 'yol ver', w: 2.4, h: 2.4 }], ['Hız sınırı', { t: 'levha', k: 'hız', w: 2.4, h: 2.4, s: '50' }], ['Girilmez', { t: 'levha', k: 'girilmez', w: 2.4, h: 2.4 }], ['Geçme yasağı', { t: 'levha', k: 'geçme', w: 2.4, h: 2.4 }], ['Park yasağı', { t: 'levha', k: 'park', w: 2.4, h: 2.4 }], ['Yaya geçidi levhası', { t: 'levha', k: 'yaya', w: 2.4, h: 2.4 }], ['Anayol', { t: 'levha', k: 'anayol', w: 2.4, h: 2.4 }], ['Trafik ışığı', { t: 'levha', k: 'ışık', w: 1.4, h: 3.2 }],
  ['Bina', { t: 'alan', k: 'bina', w: 10, h: 8, s: 'Bina' }], ['Otopark', { t: 'alan', k: 'park', w: 12, h: 6, s: 'Otopark' }], ['Ağaç', { t: 'agac', w: 3, h: 3 }], ['Aydınlatma direği', { t: 'nokta', k: 'direk', w: 1.4, h: 1.4, s: '' }], ['Kamera', { t: 'nokta', k: 'kamera', w: 2, h: 2, s: 'Kamera' }], ['Bariyer', { t: 'alan', k: 'bariyer', w: 10, h: .6, s: '' }]
];
const KGRUP = [['Yol', o => ['yol', 'kavsak', 'gecit'].includes(o.t) || ['kaldırım', 'refüj'].includes(o.k)], ['Araç ve yaya', o => ['arac', 'yaya'].includes(o.t)], ['İz, ölçü, yazı', o => ['carp', 'ok', 'iz', 'olcu', 'kirik', 'metin', 'lejant', 'kuzey'].includes(o.t)], ['Levha', o => o.t === 'levha'], ['Çevre', o => ['agac', 'nokta'].includes(o.t) || ['bina', 'park', 'bariyer'].includes(o.k)]];
const isLine = o => o.t === 'ok' || o.t === 'iz' || o.t === 'olcu';
const kitName = o => (KIT.find(([, x]) => x.t === o.t && x.k === o.k) || [o.t])[0];
const txt = (x, y, s, f, at = '') => `<text x="${n2(x)}" y="${n2(y)}" font-family="Arial,Helvetica,sans-serif" font-size="${n2(f)}" text-anchor="middle" ${at}>${esc(s)}</text>`;
const halo = f => `paint-order="stroke" stroke="#fff" stroke-width="${n2(f * .28)}" stroke-linejoin="round"`;

// Viraj: orta noktasında b metre sapan yay. off, yol eksenine paralel kaydırma
function lane(L, b, off) {
  const p = [], N = b ? 28 : 1;
  for (let i = 0; i <= N; i++) { const t = i / N, x = -L / 2 + L * t, y = 4 * b * t * (1 - t) - b / 2, s = 4 * b * (1 - 2 * t) / L, q = Math.hypot(1, s); p.push(n2(x - s / q * off) + ',' + n2(y + off / q)); }
  return p.join(' ');
}
function shape(o, u, K) {
  const w = Math.max(.2, num(o.w, 4)), H = Math.max(.2, num(o.h, 2)), r = num(o.r), s = o.s || '', up = `rotate(${-r})`;
  const line = (p, sw, c, d = '') => `<polyline points="${p}" fill="none" stroke="${c}" stroke-width="${sw}" ${d ? `stroke-dasharray="${d}"` : ''}/>`;
  switch (o.t) {
    case 'yol': {
      const n = Math.min(12, Math.max(1, Math.round(num(o.n, 1)))), b = num(o.b), ew = Math.max(.3, num(o.ew, 2.5)); let g = '';
      for (const [k, on] of [[1, ['sağ', 'iki yan'].includes(o.em)], [-1, ['sol', 'iki yan'].includes(o.em)]]) if (on) g += line(lane(w, b, k * (H / 2 + ew / 2 - .05)), ew + .1, '#868b94') + line(lane(w, b, k * (H / 2 + ew - .15)), .12, '#fff');
      g += line(lane(w, b, 0), H, '#6b7079') + line(lane(w, b, H / 2 - .2), .15, '#fff') + line(lane(w, b, -H / 2 + .2), .15, '#fff');
      for (let i = 1; i < n; i++) { const y = -H / 2 + H * i / n, mid = !o.tek && n % 2 === 0 && i === n / 2; if (!mid) g += line(lane(w, b, y), .13, '#fff', '1.5 1.5'); else if (o.orta === 'kesik') g += line(lane(w, b, y), .15, '#fff', '3 2'); else if (o.orta === 'düz') g += line(lane(w, b, y), .15, '#fff'); else if (o.orta === 'çift') g += line(lane(w, b, y - .17), .13, '#fff') + line(lane(w, b, y + .17), .13, '#fff'); }
      if (o.ya && !b) for (let i = 0; i < n; i++) { const y = -H / 2 + H * (i + .5) / n, k = o.tek || y > 0 ? 1 : -1; for (let x = -w / 2 + 5; x < w / 2 - 2; x += 14) g += `<path d="M${n2(x - 1.3 * k)} ${n2(y)}h${2 * k}m0 -.42l${1.1 * k} .42l${-1.1 * k} .42z" fill="#fff" stroke="#fff" stroke-width=".16"/>`; }
      return g;
    }
    case 'kavsak': {
      const L = w / 2, a = H / 2, round = o.k === 'dönel', R = round ? Math.min(L * .75, H * 1.45) : a, Yk = o.k === 'Y', arms = o.k === 'T' ? [0, 90, 180] : Yk ? [90, 210, 330] : [0, 90, 180, 270], nl = num(o.n) === 4 ? 4 : 2; let g = '';
      if (round) g += `<circle r="${n2(R)}" fill="#6b7079"/>`; else if (Yk) g += `<circle r="${n2(a * 1.16)}" fill="#6b7079"/>`; else g += `<rect x="${-a}" y="${-a}" width="${H}" height="${H}" fill="#6b7079"/>`;
      const s0 = round ? Math.sqrt(Math.max(0, R * R - a * a)) : Yk ? a * .58 : a;
      for (const d of arms) g += `<g transform="rotate(${d})"><rect x="${n2(s0 - .1)}" y="${-a}" width="${n2(L - s0 + .1)}" height="${H}" fill="#6b7079"/><path d="M${n2(s0)} ${n2(a - .2)}H${L}M${n2(s0)} ${n2(.2 - a)}H${L}" stroke="#fff" stroke-width=".15"/><path d="M${n2(s0 + 1.5)} 0H${L}" stroke="#fff" stroke-width=".15" stroke-dasharray="3 2"/>${o.dur === false ? '' : `<path d="M${n2(s0 + .8)} ${n2(-a + .3)}V-.1" stroke="#fff" stroke-width=".4"/>`}${nl === 4 ? `<path d="M${n2(s0 + 1.5)} ${n2(a / 2)}H${L}M${n2(s0 + 1.5)} ${n2(-a / 2)}H${L}" stroke="#fff" stroke-width=".13" stroke-dasharray="1.5 1.5"/>` : ''}</g>`;
      if (o.k === 'T') g += `<path d="M${-a} ${.2 - a}H${a}" stroke="#fff" stroke-width=".15"/>`;
      if (round) g += `<circle r="${n2(R * .45)}" fill="#dfe6d8" stroke="#fff" stroke-width=".3"/>`;
      return g;
    }
    case 'gecit': { let g = ''; for (let x = -w / 2 + .25; x < w / 2 - .2; x += 1) g += `<rect x="${n2(x)}" y="${-H / 2}" width=".5" height="${H}" fill="#fff" stroke="#9aa0aa" stroke-width=".04"/>`; return g; }
    case 'alan': return `<rect x="${-w / 2}" y="${-H / 2}" width="${w}" height="${H}" fill="${{ kaldırım: '#cfd3da', refüj: '#dfe6d8', bina: '#e9e4dc', park: '#dfe4ee', bariyer: '#c9ced8' }[o.k] || '#eee'}" stroke="#7c828d" stroke-width=".12"/>` + (s ? txt(0, .4 * u, s, 1.2 * u, `transform="${up}" fill="#222"`) : '');
    case 'agac': return `<ellipse rx="${w / 2}" ry="${H / 2}" fill="#8fb37c" stroke="#4f7440" stroke-width=".12"/><circle r="${w * .09}" fill="#5c4630"/>`;
    case 'arac': {
      const c = hex(o.c, '#1240e0'), X = w / 2, Y = H / 2, gl = '#dbe7ff', sh = `<rect x="${n2(-X - .12)}" y="${n2(-Y - .12)}" width="${n2(w + .24)}" height="${n2(H + .24)}" rx=".4" fill="#000" opacity=".18"/>`, box = (x, wd, col, rx = .2, hh = H) => `<rect x="${n2(x)}" y="${n2(-hh / 2)}" width="${n2(wd)}" height="${n2(hh)}" rx="${rx}" fill="${col}" stroke="#111" stroke-width=".08"/>`, win = (x, wd, k = .8) => `<rect x="${n2(x)}" y="${n2(-Y * k)}" width="${wd}" height="${n2(H * k)}" rx=".12" fill="${gl}"/>`, far = `<path d="M${n2(X - .1)} ${n2(-Y + .2)}v.4M${n2(X - .1)} ${n2(Y - .2)}v-.4" stroke="#ffe58a" stroke-width=".18"/><path d="M${n2(.1 - X)} ${n2(-Y + .18)}v.36M${n2(.1 - X)} ${n2(Y - .18)}v-.36" stroke="#ff5a4d" stroke-width=".16"/>`; let g;
      if (['motosiklet', 'bisiklet', 'skuter'].includes(o.k)) g = `<path d="M${-X} 0H${X}" stroke="#111" stroke-width="${n2(H * (o.k === 'motosiklet' ? .3 : .16))}" stroke-linecap="round"/><path d="M${n2(X * .55)} ${n2(-Y)}V${n2(Y)}" stroke="#111" stroke-width=".12"/><ellipse cx="${n2(-X * .1)}" rx="${n2(w * .24)}" ry="${n2(H * .3)}" fill="${c}" stroke="#111" stroke-width=".05"/><circle cx="${n2(-X * .1)}" r="${n2(H * .2)}" fill="#f3d9c0" stroke="#111" stroke-width=".05"/>`;
      else if (o.k === 'kamyon') g = sh + box(-X, w - 2.3, '#d9dde5') + `<path d="M${n2(-X + .3)} ${n2(-Y + .3)}H${n2(X - 2.6)}V${n2(Y - .3)}H${n2(-X + .3)}Z" fill="none" stroke="#8a90a0" stroke-width=".08"/>` + box(X - 2.1, 2.1, c, .3) + win(X - .95, .5) + far;
      else if (o.k === 'tır') g = sh + box(-X, w - 3.1, '#d9dde5') + `<path d="M${n2(-X + .3)} ${n2(-Y + .3)}H${n2(X - 3.4)}V${n2(Y - .3)}H${n2(-X + .3)}Z" fill="none" stroke="#8a90a0" stroke-width=".08"/><rect x="${n2(X - 3.1)}" y="-.35" width=".9" height=".7" fill="#333"/>` + box(X - 2.4, 2.4, c, .3) + win(X - 1, .5) + far;
      else if (o.k === 'traktör') g = [[-X * .55, 1.5, .55], [X * .6, .9, .35]].map(([x, l, t]) => [-1, 1].map(k => `<rect x="${n2(x - l / 2)}" y="${n2(k * Y - (k > 0 ? t : 0))}" width="${l}" height="${t}" rx=".1" fill="#222"/>`).join('')).join('') + box(-X * .1, X * 1.05, c, .15, H * .45) + box(-X * .75, X * .75, c, .15, H * .62) + `<rect x="${n2(-X * .62)}" y="${n2(-H * .22)}" width="${n2(X * .5)}" height="${n2(H * .44)}" fill="${gl}"/>`;
      else if (o.k === 'otobüs' || o.k === 'minibüs') { g = sh + box(-X, w, c, .3) + win(X - .75, .5, .84) + `<rect x="${n2(-X + .5)}" y="${n2(-Y * .5)}" width="${n2(w - 1.8)}" height="${n2(H * .5)}" rx=".15" fill="#fff" opacity=".22"/>`; for (let x = -X + .6; x < X - 1.6; x += 1.3) g += `<path d="M${n2(x)} ${n2(-Y + .14)}h.9M${n2(x)} ${n2(Y - .14)}h.9" stroke="${gl}" stroke-width=".16"/>`; g += far; }
      else { const pk = o.k === 'kamyonet'; g = sh + `<path d="M${n2(-X + .3)} ${n2(-Y)}H${n2(X * .55)}Q${n2(X * .95)} ${n2(-Y)} ${n2(X)} ${n2(-Y * .6)}V${n2(Y * .6)}Q${n2(X * .95)} ${n2(Y)} ${n2(X * .55)} ${n2(Y)}H${n2(-X + .3)}Q${n2(-X)} ${n2(Y)} ${n2(-X)} ${n2(Y * .65)}V${n2(-Y * .65)}Q${n2(-X)} ${n2(-Y)} ${n2(-X + .3)} ${n2(-Y)}Z" fill="${c}" stroke="#111" stroke-width=".08"/><path d="M${n2(X * .18)} ${n2(-Y)}l.18 -.22M${n2(X * .18)} ${n2(Y)}l.18 .22" stroke="#111" stroke-width=".16"/><path d="M${n2(X * .46)} ${n2(-Y * .82)}L${n2(X * .16)} ${n2(-Y * .68)}V${n2(Y * .68)}L${n2(X * .46)} ${n2(Y * .82)}Q${n2(X * .56)} 0 ${n2(X * .46)} ${n2(-Y * .82)}Z" fill="${gl}"/>` + (pk ? `<rect x="${n2(-X + .25)}" y="${n2(-Y + .2)}" width="${n2(X * .95)}" height="${n2(H - .4)}" fill="#c9ced8" stroke="#111" stroke-width=".06"/>` : `<path d="M${n2(-X * .74)} ${n2(-Y * .76)}L${n2(-X * .5)} ${n2(-Y * .64)}V${n2(Y * .64)}L${n2(-X * .74)} ${n2(Y * .76)}Z" fill="${gl}"/><path d="M${n2(-X * .42)} ${n2(-Y * .84)}H${n2(X * .1)}M${n2(-X * .42)} ${n2(Y * .84)}H${n2(X * .1)}" stroke="${gl}" stroke-width=".17"/>`) + `<path d="M${n2(X * .55)} ${n2(-Y * .5)}H${n2(X * .9)}M${n2(X * .55)} ${n2(Y * .5)}H${n2(X * .9)}" stroke="#0004" stroke-width=".07"/>` + far; }
      if (o.kapi) g += `<path d="M${n2(X * .15)} ${n2(-Y)}l-.35 -1" stroke="${c}" stroke-width=".22"/><path d="M${n2(X * .15)} ${n2(-Y)}l-.35 -1" stroke="#111" stroke-width=".05"/>`;
      if (o.yon) g += `<path d="M${n2(X + .4)} 0h${n2(1.6 * u)}" stroke="#111" stroke-width="${n2(.16 * u)}"/><path d="M${n2(X + .4 + 2.3 * u)} 0l${n2(-.9 * u)} ${n2(-.45 * u)}v${n2(.9 * u)}z" fill="#111"/>`;
      const ra = num(o.r) * Math.PI / 180, far2 = w < 2.5 ? X + .9 * u : 0, kk = [n2(-Math.cos(ra) * far2), n2(-Math.sin(ra) * far2)]; // küçük araçta harf arkada durur
      return (o.sil ? `<g opacity=".38">${g}</g><rect x="${n2(-X - .2)}" y="${n2(-Y - .2)}" width="${n2(w + .4)}" height="${n2(H + .4)}" rx=".4" fill="none" stroke="#111" stroke-width=".1" stroke-dasharray=".5 .35"/>` : g) + (s ? `<g transform="${up}">${txt(kk[0], n2(kk[1] + .42 * u), s, 1.25 * u, `font-weight="700" fill="#111" ${halo(1.25 * u)}`)}</g>` : '');
    }
    case 'kirik': { let p = ''; for (let i = 0; i < 16; i++) { const a = i * 2.4, R = Math.sqrt((i + .5) / 16) / 2, x = Math.cos(a) * R * w, y = Math.sin(a) * R * H, z = .1 + (i % 3) * .05; p += `M${n2(x)} ${n2(y)}l${n2(z * 2)} ${n2(z * .6)}l${n2(-z)} ${n2(z * 1.4)}z`; } return `<rect x="${-w / 2}" y="${-H / 2}" width="${w}" height="${H}" fill="transparent"/><path d="${p}" fill="#bfe3f5" stroke="#234" stroke-width=".05"/>`; }
    case 'nokta': return (o.k === 'kamera' ? `<circle r="${n2(w / 2)}" fill="#111"/><rect x="${n2(-w * .26)}" y="${n2(-w * .15)}" width="${n2(w * .36)}" height="${n2(w * .3)}" fill="#fff"/><path d="M${n2(w * .12)} 0l${n2(w * .18)} ${n2(-w * .14)}v${n2(w * .28)}z" fill="#fff"/>` : `<circle r="${n2(w / 2)}" fill="#ffd84d" stroke="#111" stroke-width=".1"/><circle r="${n2(w * .16)}" fill="#111"/>`) + (s ? `<g transform="${up}">${txt(0, H / 2 + 1.2 * u, s, u, `fill="#111" ${halo(u)}`)}</g>` : '');
    case 'lejant': {
      const f = num(o.f, 1) * u, V = (K?.o || []).filter(v => ['arac', 'yaya'].includes(v.t) && !v.sil && !v.son && v.s).sort((a, b) => a.s.localeCompare(b.s, 'tr')), R = K ? V.map(v => [v.c || '#d98200', `${v.s}: ${v.ad || kitName(v)}`]) : [['#1240e0', 'A: araç'], ['#c01528', 'B: araç']]; if (K?.o.some(v => v.t === 'carp')) R.push(['#ffd84d', 'Çarpışma noktası']); if (K?.o.some(v => v.t === 'iz')) R.push(['#111', 'Fren izi']); if (K?.o.some(v => v.sil)) R.push(['#bbb', 'Silik: önceki konum']); if (K?.o.some(v => v.son)) R.push(['#fff', 'Kesik çerçeve: son konum']); if (!R.length) R.push(['#bbb', 'Araç ekleyin']);
      const W2 = Math.max(...R.map(r => r[1].length)) * f * .54 + f * 2.6, T = R.length * f * 1.5 + f * .7; return `<rect x="${n2(-W2 / 2)}" y="${n2(-T / 2)}" width="${n2(W2)}" height="${n2(T)}" fill="#fff" stroke="#111" stroke-width="${n2(.08 * u)}"/>` + R.map(([c, t], i) => `<rect x="${n2(-W2 / 2 + f * .5)}" y="${n2(-T / 2 + f * (.62 + i * 1.5))}" width="${n2(f)}" height="${n2(f)}" fill="${hex(c, c.length === 4 ? c : '#111')}" stroke="#111" stroke-width="${n2(.05 * u)}"/><text x="${n2(-W2 / 2 + f * 1.9)}" y="${n2(-T / 2 + f * (1.48 + i * 1.5))}" font-family="Arial,Helvetica,sans-serif" font-size="${n2(f)}" fill="#111">${esc(t)}</text>`).join('');
    }
    case 'yaya': return `<ellipse rx="${w * .28}" ry="${H * .5}" fill="#d98200" stroke="#111" stroke-width=".08"/><circle r="${w * .22}" fill="#3a2a1c"/>` + (s ? `<g transform="${up}">${txt(0, H / 2 + 1.3 * u, s, 1.1 * u, `fill="#111" ${halo(1.1 * u)}`)}</g>` : '');
    case 'carp': { let p = ''; for (let i = 0; i < 16; i++) { const R = i % 2 ? .24 : .5, a = i * Math.PI / 8; p += (i ? 'L' : 'M') + n2(Math.cos(a) * R * w) + ' ' + n2(Math.sin(a) * R * H); } return `<path d="${p}Z" fill="#ffd84d" stroke="#c01528" stroke-width="${n2(.2 * u)}"/><circle r="${n2(.25 * u)}" fill="#c01528"/>` + (s ? `<g transform="${up}">${txt(0, H / 2 + 1.4 * u, s, 1.15 * u, `font-weight="700" fill="#c01528" ${halo(1.15 * u)}`)}</g>` : ''); }
    case 'levha': {
      const R = w / 2;
      if (o.k === 'dur') { let p = ''; for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; p += (i ? 'L' : 'M') + n2(Math.cos(a) * R) + ' ' + n2(Math.sin(a) * R); } return `<path d="${p}Z" fill="#c01528" stroke="#fff" stroke-width=".12"/>` + txt(0, R * .28, 'DUR', R * .76, 'font-weight="700" fill="#fff"'); }
      if (o.k === 'yol ver') return `<path d="M${-R} ${-R * .8}H${R}L0 ${R}Z" fill="#fff" stroke="#c01528" stroke-width="${n2(R * .26)}" stroke-linejoin="round"/>`;
      if (o.k === 'hız') return `<circle r="${R * .88}" fill="#fff" stroke="#c01528" stroke-width="${n2(R * .24)}"/>` + txt(0, R * .3, s, R * .85, 'font-weight="700" fill="#111"');
      if (o.k === 'geçme') return `<circle r="${R * .88}" fill="#fff" stroke="#c01528" stroke-width="${n2(R * .24)}"/><rect x="${n2(-R * .58)}" y="${n2(-R * .18)}" width="${n2(R * .5)}" height="${n2(R * .36)}" rx="${n2(R * .1)}" fill="#c01528"/><rect x="${n2(R * .08)}" y="${n2(-R * .18)}" width="${n2(R * .5)}" height="${n2(R * .36)}" rx="${n2(R * .1)}" fill="#111"/>`;
      if (o.k === 'park') return `<circle r="${R * .88}" fill="#1b4fc4" stroke="#c01528" stroke-width="${n2(R * .24)}"/><path d="M${n2(-R * .6)} ${n2(-R * .6)}L${n2(R * .6)} ${n2(R * .6)}" stroke="#c01528" stroke-width="${n2(R * .22)}"/>`;
      if (o.k === 'yaya') return `<rect x="${-R}" y="${-R}" width="${w}" height="${w}" rx="${n2(R * .12)}" fill="#1b4fc4"/><path d="M0 ${n2(-R * .78)}L${n2(R * .78)} ${n2(R * .7)}H${n2(-R * .78)}Z" fill="#fff"/><circle cy="${n2(-R * .2)}" r="${n2(R * .13)}" fill="#111"/><path d="M0 ${n2(-R * .05)}V${n2(R * .28)}M0 ${n2(R * .28)}L${n2(-R * .22)} ${n2(R * .6)}M0 ${n2(R * .28)}L${n2(R * .22)} ${n2(R * .6)}M${n2(-R * .2)} ${n2(R * .12)}H${n2(R * .2)}" stroke="#111" stroke-width="${n2(R * .1)}"/>`;
      if (o.k === 'anayol') return `<g transform="rotate(45)"><rect x="${n2(-R * .72)}" y="${n2(-R * .72)}" width="${n2(R * 1.44)}" height="${n2(R * 1.44)}" fill="#fff" stroke="#111" stroke-width="${n2(R * .06)}"/><rect x="${n2(-R * .48)}" y="${n2(-R * .48)}" width="${n2(R * .96)}" height="${n2(R * .96)}" fill="#ffc52e"/></g>`;
      if (o.k === 'girilmez') return `<circle r="${R}" fill="#c01528"/><rect x="${-R * .65}" y="${-R * .17}" width="${R * 1.3}" height="${R * .34}" fill="#fff"/>`;
      return `<rect x="${-w / 2}" y="${-H / 2}" width="${w}" height="${H}" rx="${w * .25}" fill="#1b1e26"/>` + ['#e23', '#fb0', '#2b5'].map((c, i) => `<circle cy="${n2((i - 1) * H * .3)}" r="${n2(Math.min(w * .32, H * .13))}" fill="${c}"/>`).join('');
    }
    case 'kuzey': return `<path d="M0 ${-H / 2}L${w * .3} ${H * .3}L0 ${H * .12}L${-w * .3} ${H * .3}Z" fill="#111"/>` + `<g transform="translate(0 ${n2(H * .5)}) ${up}">${txt(0, .5 * u, 'K', 1.4 * u, 'font-weight="700" fill="#111"')}</g>`;
    case 'metin': { const f = num(o.f, 1.3) * u, L = String(s).split('\n'), W = Math.max(...L.map(x => x.length), 2) * f * .56 + f, T = L.length * f * 1.25 + f * .5; return `<rect x="${n2(-W / 2)}" y="${n2(-T / 2)}" width="${n2(W)}" height="${n2(T)}" fill="#fff" stroke="#111" stroke-width="${n2(.08 * u)}"/>` + L.map((x, i) => txt(0, -T / 2 + f * 1.2 + i * f * 1.25, x, f, 'fill="#111"')).join(''); }
  }
  return '';
}
function lineShape(o, u) {
  const dx = num(o.dx), dy = num(o.dy), D = Math.hypot(dx, dy) || .01, nx = -dy / D, ny = dx / D;
  if (o.t === 'iz') return [-.7, .7].map(k => `<path d="M${n2(nx * k)} ${n2(ny * k)}L${n2(dx + nx * k)} ${n2(dy + ny * k)}" stroke="#111" stroke-width=".22" stroke-dasharray="1.1 .35" opacity=".85"/>`).join('');
  if (o.t === 'olcu') {
    const a = Math.atan2(dy, dx) * 180 / Math.PI, fl = Math.abs(a) > 90 ? a + 180 : a, c = o.ok ? '#111' : '#c01528', v = o.v === '' || o.v == null ? '? m' : String(o.v).replace('.', ',') + ' m' + (o.ok ? '' : ' ?'), k = .8 * u;
    return `<path d="M0 0L${n2(dx)} ${n2(dy)}M${n2(nx * k)} ${n2(ny * k)}L${n2(-nx * k)} ${n2(-ny * k)}M${n2(dx + nx * k)} ${n2(dy + ny * k)}L${n2(dx - nx * k)} ${n2(dy - ny * k)}" fill="none" stroke="#fff" stroke-width="${n2(.42 * u)}"/><path d="M0 0L${n2(dx)} ${n2(dy)}M${n2(nx * k)} ${n2(ny * k)}L${n2(-nx * k)} ${n2(-ny * k)}M${n2(dx + nx * k)} ${n2(dy + ny * k)}L${n2(dx - nx * k)} ${n2(dy - ny * k)}" fill="none" stroke="${c}" stroke-width="${n2(.16 * u)}"/><g transform="translate(${n2(dx / 2)} ${n2(dy / 2)}) rotate(${n2(fl)})">${txt(0, -.5 * u, v, 1.3 * u, `font-weight="700" fill="${c}" ${halo(1.3 * u)}`)}</g>`;
  }
  const b = num(o.b), cx = dx / 2 + nx * b * 2, cy = dy / 2 + ny * b * 2, a = Math.atan2(dy - cy, dx - cx), q = 1.3 * u, c = hex(o.c, '#c01528'), ex = dx - Math.cos(a) * q * .8, ey = dy - Math.sin(a) * q * .8;
  return `<path d="M0 0Q${n2(cx)} ${n2(cy)} ${n2(ex)} ${n2(ey)}" fill="none" stroke="${c}" stroke-width="${n2(.32 * u)}"/><path d="M${n2(dx)} ${n2(dy)}L${n2(dx - Math.cos(a - .42) * q)} ${n2(dy - Math.sin(a - .42) * q)}L${n2(dx - Math.cos(a + .42) * q)} ${n2(dy - Math.sin(a + .42) * q)}Z" fill="${c}"/>`;
}
const drawObj = (o, u, K) => `<g data-id="${esc(o.id)}" transform="translate(${n2(num(o.x))} ${n2(num(o.y))})${isLine(o) ? '' : ` rotate(${num(o.r)})`}">${isLine(o) ? lineShape(o, u) : o.son ? `<g opacity=".6">${shape(o, u, K)}</g><rect x="${n2(-num(o.w) / 2 - .35)}" y="${n2(-num(o.h) / 2 - .35)}" width="${n2(num(o.w) + .7)}" height="${n2(num(o.h) + .7)}" rx=".5" fill="none" stroke="${hex(o.c, '#d98200')}" stroke-width="${n2(.16 * u)}" stroke-dasharray="${n2(.5 * u)} ${n2(.35 * u)}"/>` : shape(o, u, K)}</g>`;
const ZEMIN = { '': '#fff', çim: '#e2edd6', gri: '#eceff4', kum: '#f4edde' }, zeminR = k => ZEMIN[k.zemin || ''] || '#fff';
const sheetH = W => W * 38 / 60;

// Ölçekli sayılması için: istenmiş olmalı, bütün ölçüler doğrulanmalı ve çizimle %5 içinde uyuşmalı
function scaleState(k) {
  const m = k.o.filter(o => o.t === 'olcu'), open = m.filter(o => !o.ok || !(num(o.v) > 0)), off = m.filter(o => num(o.v) > 0 && Math.abs(Math.hypot(num(o.dx), num(o.dy)) - o.v) > o.v * .05);
  const why = !k.scaled ? 'Ölçekli çizim seçilmedi.' : !m.length ? 'Hiç ölçü eklenmedi.' : open.length ? open.length + ' ölçü doğrulanmadı.' : off.length ? off.length + ' ölçünün çizimdeki uzunluğu yazılan değerle uyuşmuyor.' : '';
  return { ok: !why, why };
}
function krokiSvg(k, c, opt = {}) {
  const W = num(k.W, 60), H = sheetH(W), u = W / 60, S = 5.6 * u, sc = scaleState(k), t = (x, y, s, f, at) => `<text x="${n2(x * u)}" y="${n2(H + y * u)}" font-family="Arial,Helvetica,sans-serif" font-size="${n2(f * u)}" ${at}>${esc(s)}</text>`, cut = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  const bar = [50, 20, 10, 5].find(b => b <= W / 5) || 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${n2(opt.bare ? H : H + S)}" width="1800" height="${Math.round(1800 * (opt.bare ? H : H + S) / W)}"><rect width="${W}" height="${n2(H + S)}" fill="#fff"/><svg width="${W}" height="${n2(H)}" viewBox="0 0 ${W} ${n2(H)}">${k.sb ? '<filter id="sb"><feColorMatrix type="saturate" values="0"/></filter><g filter="url(#sb)">' : ''}<rect width="${W}" height="${n2(H)}" fill="${k.sb ? '#fff' : zeminR(k)}"/>${bgSvg(k)}${k.o.map(o => drawObj(o, u, k)).join('')}${k.sb ? '</g>' : ''}</svg>` + (opt.bare ? '' :
    `<text x="${W / 2}" y="${H / 2}" transform="rotate(-24 ${W / 2} ${H / 2})" font-family="Arial,Helvetica,sans-serif" font-size="${10 * u}" font-weight="700" text-anchor="middle" fill="#c01528" opacity=".1">TASLAK</text><path d="M0 ${n2(H)}H${W}" stroke="#111" stroke-width="${.12 * u}"/>`
    + t(1, 1.7, cut(k.name, 48), 1.2, 'font-weight="700" fill="#111"') + t(1, 3.3, cut(`Dosya ${c.no} · ${fmtDate(c.date)} · ${c.place || ''}`, 72), 1, 'fill="#111"')
    + t(1, 4.8, sc.ok ? 'Ölçekli çizim. Ölçüler kullanıcı tarafından doğrulandı.' : 'ÖLÇEKSİZDİR. Temsilî çizimdir, ölçü alınamaz.', 1, 'font-weight="700" fill="#c01528"')
    + t(59, 1.7, 'TASLAK · Resmî belge değildir', 1, 'text-anchor="end" font-weight="700" fill="#c01528"')
    + (sc.ok ? `<path d="M${n2(59 * u - bar)} ${n2(H + 3.4 * u)}v${n2(.7 * u)}h${bar}v${n2(-.7 * u)}" fill="none" stroke="#111" stroke-width="${n2(.15 * u)}"/><text x="${n2(59 * u - bar / 2)}" y="${n2(H + 3.7 * u)}" text-anchor="middle" font-family="Arial,sans-serif" font-size="${n2(u)}">${bar} m</text>` : '')) + `</svg>`;
}
// Asistan için krokinin sözlü özeti
function krokiText(k) {
  const sc = scaleState(k);
  return (sc.ok ? 'Ölçekli.' : 'Ölçeksiz, temsilî. ' + sc.why) + '\n' + k.o.map(o => '- ' + kitName(o) + (o.s ? ' "' + o.s + '"' : '') + (o.ad ? ' (' + o.ad + ')' : '') + (o.sil ? ' [önceki konum]' : '') + (o.son ? ' [kaza sonrası son konum]' : '') + (o.t === 'olcu' ? `: ${o.v || 'değer yok'} m, ${o.ok ? 'doğrulandı' : 'doğrulanmadı'}` : '')).join('\n');
}
async function krokiPng(k, c) {
  await loadBg(k);
  return new Promise((ok, no) => {
    const i = new Image(), svg = krokiSvg(k, c), H = Math.round(2400 * (38 + 5.6) / 60);
    i.onload = () => { const v = h('canvas', { width: 2400, height: H }); const g = v.getContext('2d'); g.drawImage(i, 0, 0, 2400, H); v.toBlob(b => b ? ok(b) : no(new Error('PNG hazırlanamadı.')), 'image/png'); };
    i.onerror = () => no(new Error('Kroki görüntüye çevrilemedi.'));
    i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
const SAMPLE_KROKI = { name: 'Örnek', W: 60, scaled: false, o: [{ id: 'a', t: 'kavsak', k: 'dört yol', x: 30, y: 19, w: 64, h: 9 }, { id: 'b', t: 'gecit', x: 38.6, y: 19, w: 9, h: 3, r: 90 }, { id: 'h', t: 'agac', x: 8, y: 7, w: 5, h: 5 }, { id: 'i', t: 'agac', x: 52, y: 33, w: 6, h: 6 }, { id: 'j', t: 'alan', k: 'bina', x: 51, y: 6, w: 13, h: 8, s: '' }, { id: 'c', t: 'arac', k: 'otomobil', x: 26, y: 21.4, w: 6.2, h: 2.6, r: -8, c: '#1240e0', s: 'A' }, { id: 'd', t: 'arac', k: 'kamyonet', x: 32.4, y: 25.5, w: 6.8, h: 2.8, r: -96, c: '#c01528', s: 'B' }, { id: 'e', t: 'carp', x: 30.6, y: 21, w: 3.6, h: 3.6 }, { id: 'f', t: 'ok', x: 5, y: 21.4, dx: 15, dy: 0, c: '#ffd84d' }, { id: 'g', t: 'levha', k: 'dur', x: 38, y: 30, w: 3.4, h: 3.4 }] };

// ---- Düzenleyici ----
const FIELDS = {
  yol: [['w', 'Uzunluk (m)'], ['h', 'Genişlik (m)'], ['n', 'Şerit sayısı'], ['orta', 'Orta çizgi', ['kesik', 'düz', 'çift', 'yok']], ['b', 'Viraj sapması (m)'], ['r', 'Açı (°)'], ['em', 'Emniyet şeridi', ['yok', 'sağ', 'sol', 'iki yan']], ['ew', 'Emniyet şeridi genişliği (m)'], ['tek', 'Tek yönlü', 'check'], ['ya', 'Şeritlere yön oku çiz', 'check']],
  kavsak: [['k', 'Tür', ['dört yol', 'T', 'Y', 'dönel']], ['w', 'Toplam boy (m)'], ['h', 'Yol genişliği (m)'], ['n', 'Kol başına şerit (2 ya da 4)'], ['r', 'Açı (°)']],
  arac: [['s', 'Harf', 'text'], ['ad', 'Plaka ve açıklama (lejantta görünür)', 'text'], ['k', 'Araç türü', Object.keys(VEH)], ['c', 'Renk', 'color'], ['r', 'Yön açısı (°)'], ['w', 'Boy (m)'], ['h', 'En (m)'], ['yon', 'Yön oku göster', 'check'], ['kapi', 'Kapısı açık', 'check'], ['sil', 'Önceki konum (silik göster)', 'check'], ['son', 'Kaza sonrası son konum', 'check']],
  alan: [['s', 'Yazı', 'text'], ['w', 'Boy (m)'], ['h', 'En (m)'], ['r', 'Açı (°)']],
  lejant: [['f', 'Yazı boyu']], nokta: [['s', 'Yazı', 'text'], ['w', 'Boy (m)']],
  yaya: [['s', 'Etiket', 'text'], ['ad', 'Açıklama (lejantta görünür)', 'text'], ['r', 'Açı (°)']], carp: [['s', 'Etiket', 'text'], ['w', 'Boy (m)']],
  levha: [['s', 'Yazı (hız levhası)', 'text'], ['w', 'Boy (m)'], ['r', 'Açı (°)']], metin: [['s', 'Metin', 'area'], ['f', 'Yazı boyu'], ['r', 'Açı (°)']],
  ok: [['c', 'Renk', 'color'], ['b', 'Kavis (m)']], iz: [], olcu: [['v', 'Ölçülen değer (m)'], ['ok', 'Bu ölçüyü doğruladım', 'check']]
};
function krokiEditor(k, ro, onChange, onScene, onKur) {
  let sel = null, hist = [JSON.stringify(k.o)], hi = 0, snap = true, drag = null; const ptr = new Map();
  const vb = { x: 0, y: 0, w: k.W };
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'stage'); svg.setAttribute('tabindex', '0'); svg.setAttribute('role', 'application'); svg.setAttribute('aria-label', 'Kroki çizim alanı');
  const insp = h('div', { class: 'col zone' }), stat = h('p', { class: 'small' });
  const cur = () => k.o.find(o => o.id === sel), u = () => k.W / 60, q = v => snap ? Math.round(v * 2) / 2 : n2(v);
  const at = e => { const r = svg.getBoundingClientRect(); return { x: vb.x + (e.clientX - r.left) / r.width * vb.w, y: vb.y + (e.clientY - r.top) / r.height * sheetH(vb.w) }; };
  function draw() {
    const W = k.W, H = sheetH(W), z = u() * vb.w / W, o = cur(), g = W > 100 ? 10 : 5; let s = `<rect x="-999" y="-999" width="3000" height="3000" fill="#dfe3ec"/><rect width="${W}" height="${H}" fill="${zeminR(k)}"/>${bgSvg(k, true)}<path d="${Array.from({ length: Math.floor(W / g) }, (_, i) => `M${(i + 1) * g} 0V${H}`).join('') + Array.from({ length: Math.floor(H / g) }, (_, i) => `M0 ${(i + 1) * g}H${W}`).join('')}" stroke="#e3e8f6" stroke-width="${.08 * z}"/>` + k.o.map(o => drawObj(o, u(), k)).join('');
    if (o && !ro && !o.kl) {
      const hd = (n, x, y, c = '#fff') => `<circle data-h="${n}" cx="${n2(x)}" cy="${n2(y)}" r="${n2(1.05 * z)}" fill="${c}" stroke="#1240e0" stroke-width="${n2(.25 * z)}" style="cursor:pointer"/>`;
      if (isLine(o)) s += `<g transform="translate(${o.x} ${o.y})">${hd('a', 0, 0) + hd('b', o.dx, o.dy)}</g>`;
      else { const w = o.t === 'metin' ? Math.max(...o.s.split('\n').map(x => x.length), 2) * o.f * u() * .56 + 1 : num(o.w, 3), H2 = o.t === 'metin' ? o.s.split('\n').length * o.f * u() * 1.25 + 1 : o.t === 'kavsak' ? w : num(o.h, 3) + Math.abs(num(o.b)); s += `<g transform="translate(${o.x} ${o.y}) rotate(${num(o.r)})"><rect x="${-w / 2}" y="${-H2 / 2}" width="${w}" height="${H2}" fill="none" stroke="#1240e0" stroke-width="${n2(.18 * z)}" stroke-dasharray="${n2(.7 * z)}" pointer-events="none"/>${hd('r', 0, -H2 / 2 - 2 * z, '#1240e0')}${o.t === 'metin' ? '' : hd('s', w / 2, H2 / 2)}</g>`; }
    }
    svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${sheetH(vb.w)}`); svg.innerHTML = s;
    const sc = scaleState(k); stat.textContent = sc.ok ? 'Ölçekli çizim: bütün ölçüler doğrulandı ve çizimle uyuşuyor.' : 'Çıktıda “ölçeksiz, temsilî” yazacak. ' + sc.why; stat.className = 'small ' + (sc.ok ? '' : 'red');
  }
  function commit() { const j = JSON.stringify(k.o); if (j === hist[hi]) return; hist = [...hist.slice(0, hi + 1), j].slice(-80); hi = hist.length - 1; onChange(); }
  const travel = d => { if (hist[hi + d] == null) return; hi += d; k.o = JSON.parse(hist[hi]); if (!cur()) sel = null; draw(); inspect(); onChange(); };
  function add(i, p) { const o = { ...KIT[i][1], id: newId(), x: q(p?.x ?? vb.x + vb.w / 2), y: q(p?.y ?? vb.y + sheetH(vb.w) / 2) }; if (isLine(o)) { o.x -= o.dx / 2; } else o.r = 0; if (o.t === 'arac') o.s = String.fromCharCode(65 + k.o.filter(x => x.t === 'arac').length % 26); if (['yol', 'kavsak', 'alan'].includes(o.t)) { const at = k.o.findLastIndex(x => ['yol', 'kavsak', 'alan'].includes(x.t)); k.o.splice(at + 1, 0, o); } else k.o.push(o); sel = o.id; draw(); inspect(); commit(); }
  function put(o) { k.o = o; sel = null; draw(); inspect(); commit(); }
  function act(a) {
    const o = cur(); if (!o) return; const i = k.o.indexOf(o);
    if (a === 'del') { k.o.splice(i, 1); sel = null; } if (a === 'dup') { const c = { ...o, id: newId(), x: o.x + 2, y: o.y + 2 }; k.o.push(c); sel = c.id; }
    if (a === 'up') { k.o.splice(i, 1); k.o.push(o); } if (a === 'down') { k.o.splice(i, 1); k.o.unshift(o); }
    draw(); inspect(); commit();
  }
  const items = h('div', { class: 'ogeler' });
  function inspect() {
    const o = cur(); insp.replaceChildren(); insp.hidden = ro; items.replaceChildren(...[...k.o].reverse().map(x => h('button', { type: 'button', class: x.id === sel ? 'on' : '', onclick: () => { sel = x.id; draw(); inspect(); } }, `${kitName(x)}${x.s ? ' ' + String(x.s).split('\n')[0].slice(0, 22) : ''}`, x.kl ? h('span', { class: 'soft' }, 'kilitli') : '')));
    if (!o) { insp.append(h('h3', {}, 'Seçili öğe yok'), h('p', { class: 'small soft' }, 'Yukarıdan bir öğe ekleyin ya da çizimde bir öğeye dokunun. Boş alanı sürükleyerek görünümü kaydırabilirsiniz. Hazır sahnelerde yollar kilitli gelir, kilidi öğe listesinden seçip açabilirsiniz.')); return; }
    insp.append(h('h3', {}, kitName(o)));
    for (const [key, label, type] of FIELDS[o.t] || [['w', 'Boy (m)'], ['h', 'En (m)'], ['r', 'Açı (°)']]) {
      const set = v => { o[key] = v; if (key === 'k' && o.t === 'arac') [o.w, o.h] = VEH[v]; draw(); }; let el;
      const id = 'k-' + key;
      if (Array.isArray(type)) el = select(type, o[key], { id, onchange: e => { set(e.target.value); commit(); inspect(); } });
      else if (type === 'check') { insp.append(h('label', { class: 'c' }, h('input', { id, type: 'checkbox', checked: !!o[key], onchange: e => { if (key === 'ok' && e.target.checked && !(num(o.v) > 0)) { e.target.checked = false; toast('Önce ölçülen değeri yazın.'); return; } set(e.target.checked); commit(); } }), label)); continue; }
      else if (type === 'area') el = h('textarea', { id, value: o[key] || '', maxlength: 600, oninput: e => set(e.target.value), onchange: commit });
      else if (type) el = h('input', { id, type, value: o[key] || '', maxlength: 80, oninput: e => set(e.target.value), onchange: commit });
      else el = h('input', { id, type: 'number', step: 'any', inputmode: 'decimal', value: o[key] ?? '', oninput: e => { if (e.target.value !== '' || key === 'v') { let v = e.target.value === '' ? '' : +e.target.value; if (['w', 'h', 'f', 'n'].includes(key)) v = Math.max(.2, v); if (key === 'v') { o.ok = false; const c = $('k-ok'); if (c) c.checked = false; } set(v); } }, onchange: commit });
      insp.append(field(label, el));
    }
    if (o.t === 'olcu') insp.append(h('p', { class: 'small soft' }, `Çizimdeki uzunluk: ${n2(Math.hypot(o.dx, o.dy)).toLocaleString('tr-TR')} m`), btn('Çizimi bu değere getir', () => { const v = num(o.v), D = Math.hypot(o.dx, o.dy) || 1; if (!(v > 0)) return toast('Önce değeri yazın.'); o.dx = n2(o.dx / D * v); o.dy = n2(o.dy / D * v); draw(); commit(); inspect(); }, 's'));
    if (!isLine(o) && !['kuzey', 'lejant', 'metin'].includes(o.t)) insp.append(h('div', { class: 'row' }, [['90° sola', -90], ['90° sağa', 90], ['Ters yön', 180]].map(([t, d]) => btn(t, () => { o.r = ((num(o.r) + d + 540) % 360) - 180; draw(); commit(); inspect(); }, 's'))));
    insp.append(h('label', { class: 'c' }, h('input', { type: 'checkbox', id: 'k-kl', checked: !!o.kl, onchange: e => { if (e.target.checked) o.kl = true; else delete o.kl; draw(); commit(); inspect(); } }), 'Kilitle (çizimde tutulamaz)'));
    insp.append(h('div', { class: 'row' }, btn('Çoğalt', () => act('dup'), 's'), btn('Öne al', () => act('up'), 's'), btn('Arkaya al', () => act('down'), 's'), btn('Sil', () => act('del'), 's d')));
  }
  const zoom = (f, p = { x: vb.x + vb.w / 2, y: vb.y + sheetH(vb.w) / 2 }) => { const w = Math.min(k.W * 1.6, Math.max(k.W / 10, vb.w * f)), r = w / vb.w; vb.x = p.x - (p.x - vb.x) * r; vb.y = p.y - (p.y - vb.y) * r; vb.w = w; draw(); };
  const fit = () => { vb.x = vb.y = 0; vb.w = k.W; draw(); };
  svg.addEventListener('pointerdown', e => {
    svg.focus({ preventScroll: true }); svg.setPointerCapture(e.pointerId); ptr.set(e.pointerId, e);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; drag = { m: 'pinch', d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) }; return; }
    const hd = e.target.dataset?.h, g0 = e.target.closest?.('[data-id]'), g = g0 && !k.o.find(x => x.id === g0.dataset.id)?.kl ? g0 : null, p = at(e);
    if (!ro && hd) drag = { m: hd, p, o: { ...cur() } };
    else if (g && !ro) { sel = g.dataset.id; drag = { m: 'move', p, o: { ...cur() } }; draw(); inspect(); }
    else { if (sel) { sel = null; draw(); inspect(); } drag = { m: 'pan', p }; }
  });
  svg.addEventListener('pointermove', e => {
    if (!drag || !ptr.has(e.pointerId)) return; ptr.set(e.pointerId, e); const p = at(e), o = cur(), s = drag.o;
    if (drag.m === 'pinch') { const [a, b] = [...ptr.values()]; if (!b) return; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (d > 5) zoom(drag.d / d, at({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 })); drag.d = d; return; }
    if (drag.m === 'pan') { vb.x += drag.p.x - p.x; vb.y += drag.p.y - p.y; return draw(); }
    if (!o) return;
    if (drag.m === 'move') { o.x = q(s.x + p.x - drag.p.x); o.y = q(s.y + p.y - drag.p.y); }
    if (drag.m === 'r') { const a = Math.atan2(p.y - o.y, p.x - o.x) * 180 / Math.PI + 90; o.r = snap ? Math.round(a / 5) * 5 : Math.round(a); }
    if (drag.m === 's') { const a = -num(o.r) * Math.PI / 180, dx = p.x - o.x, dy = p.y - o.y, X = Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) * 2, Y = Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) * 2; o.w = Math.max(.5, q(X)); if (o.t !== 'kavsak') o.h = ['levha', 'carp', 'agac'].includes(o.t) ? n2(o.w * s.h / s.w) : Math.max(.5, q(Y - Math.abs(num(o.b)))); }
    if (drag.m === 'a') { o.x = q(p.x); o.y = q(p.y); o.dx = n2(s.x + s.dx - o.x); o.dy = n2(s.y + s.dy - o.y); }
    if (drag.m === 'b') { o.dx = n2(q(p.x) - o.x); o.dy = n2(q(p.y) - o.y); }
    draw();
  });
  const end = e => { ptr.delete(e.pointerId); if (drag && !['pan', 'pinch'].includes(drag.m)) { commit(); inspect(); } drag = null; };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  svg.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(e.deltaY > 0 ? 1.12 : .89, at(e)); }, { passive: false });
  svg.addEventListener('dragover', e => e.preventDefault());
  svg.addEventListener('drop', e => { e.preventDefault(); const i = e.dataTransfer.getData('text/plain'); if (/^\d+$/.test(i) && KIT[i]) add(+i, at(e)); });
  svg.addEventListener('keydown', e => {
    if (ro) return; const o = cur(), c = e.ctrlKey || e.metaKey, K = e.key.toLowerCase(), m = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[K];
    if (c && K === 'z') { e.preventDefault(); travel(e.shiftKey ? 1 : -1); } else if (c && K === 'y') { e.preventDefault(); travel(1); } else if (c && K === 'd') { e.preventDefault(); act('dup'); }
    else if (o && !o.kl && (K === 'delete' || K === 'backspace')) { e.preventDefault(); act('del'); }
    else if (o && m && !o.kl) { e.preventDefault(); const s = e.shiftKey ? 2 : .1; o.x = n2(o.x + m[0] * s); o.y = n2(o.y + m[1] * s); draw(); commit(); }
    else if (K === 'escape') { sel = null; draw(); inspect(); }
  });
  const palB = KIT.map(([name, d], i) => {
    const b = h('button', { type: 'button', draggable: 'true', onclick: () => add(i), ondragstart: e => e.dataTransfer.setData('text/plain', String(i)) });
    const big = { yol: 24, kavsak: 26, alan: 14 }[d.t] || (isLine(d) ? 11 : Math.max(d.w || 9, (d.h || 3) * 2.2) * 1.35), o = { ...d, id: 'p', x: isLine(d) ? -d.dx / 2 : 0, y: 0, yon: false, s: d.t === 'metin' || d.k === 'hız' ? (d.k ? d.s : 'Metin') : '', v: d.t === 'olcu' ? 8 : '', ok: true, w: d.t === 'yol' ? 22 : d.t === 'kavsak' ? 20 : d.t === 'alan' ? 12 : d.w };
    if (d.k === 'bina') o.h = 5; b.innerHTML = `<svg viewBox="${-big / 2} ${-big / 4} ${big} ${big / 2}" aria-hidden="true">${drawObj(o, d.t === 'metin' || d.t === 'olcu' ? 1 : .5)}</svg>`; b.append(name); return b;
  });
  let gr = 0; const pal = h('div', { class: 'pal', 'aria-label': 'Kroki öğeleri' }), palT = h('div', { class: 'row', style: 'gap:6px' }), pick = i => { gr = i; pal.replaceChildren(...palB.filter((_, j) => KGRUP[gr][1](KIT[j][1]))); palT.replaceChildren(...KGRUP.map(([t], j) => h('button', { type: 'button', class: 'b s' + (j === gr ? ' on' : ''), 'aria-pressed': String(j === gr), onclick: () => pick(j) }, t))); }; pick(0);
  const bar = h('div', { class: 'row' }, !ro && [onKur && btn('Bilgilerden oluştur', async () => { const x = await onKur(); if (!x) return; if (k.o.length && !await sure('Çizim değişecek', 'Var olan öğeler kaldırılıp yeni çizim yerleştirilecek. “Geri al” ile eskisine dönebilirsiniz.', 'Yerleştir')) return; k.q = x.q; put(x.o); fit(); toast('Kroki oluştu. Konumları kontrol edin.', 6000); }, 's p'), onScene && btn('Hazır sahne', async () => { const x = await onScene(); if (!x) return; if (k.o.length && !await sure('Çizim değişecek', 'Var olan öğeler kaldırılıp sahne yerleştirilecek. “Geri al” ile eskisine dönebilirsiniz.', 'Yerleştir')) return; put(x.o); fit(); toast('Sahne yerleşti. Araçları gerçek konumlarına getirin.', 6000); }, 's'), btn('Geri al', () => travel(-1), 's'), btn('Yinele', () => travel(1), 's')], btn('Yakınlaş', () => zoom(.8), 's'), btn('Uzaklaş', () => zoom(1.25), 's'), btn('Sığdır', fit, 's'), !ro && h('label', { class: 'c small' }, h('input', { type: 'checkbox', id: 'k-snap', checked: true, onchange: e => snap = e.target.checked }), 'Izgaraya otur'));
  const opts = !ro && h('div', { class: 'row' }, h('label', { class: 'c small' }, 'Sayfa genişliği', select([['30', '30 m'], ['60', '60 m'], ['100', '100 m'], ['200', '200 m']], String(k.W), { id: 'k-W', style: 'width:auto', onchange: e => { k.W = +e.target.value; fit(); onChange(); } })), h('label', { class: 'c small' }, h('input', { type: 'checkbox', id: 'k-scaled', checked: !!k.scaled, onchange: e => { k.scaled = e.target.checked; draw(); onChange(); } }), 'Ölçekli çizim (gerçek ölçüler elimde)'), h('label', { class: 'c small' }, 'Zemin', select([['', 'Beyaz'], ['çim', 'Çim'], ['gri', 'Açık gri'], ['kum', 'Toprak']], k.zemin || '', { id: 'k-zemin', style: 'width:auto', onchange: e => { k.zemin = e.target.value; draw(); onChange(); } })), h('label', { class: 'c small' }, h('input', { type: 'checkbox', id: 'k-sb', checked: !!k.sb, onchange: e => { k.sb = e.target.checked; onChange(); toast(k.sb ? 'Çıktı siyah beyaz inecek.' : 'Çıktı renkli inecek.'); } }), 'Çıktı siyah beyaz'));
  draw(); inspect();
  const root = h('div', { class: 'col' }, !ro && h('div', { class: 'zone col', style: 'gap:10px;padding:14px' }, palT, pal), h('div', { class: 'kro', style: ro ? 'grid-template-columns:minmax(0,1fr)' : null }, h('div', { class: 'col' }, bar, svg, stat, opts), !ro && h('div', { class: 'col' }, insp, h('details', {}, h('summary', {}, 'Öğe listesi'), items))));
  root.redraw = draw; if (k.bg) loadBg(k).then(draw).catch(fail);
  return root;
}
