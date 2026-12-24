// Seçilen renk paleti sayfa çizilmeden uygulanır. Seçim yalnızca bu tarayıcıda durur.
const PALET = [['', 'Kobalt', '#1240e0', '#0c2fa8'], ['cam', 'Çam yeşili', '#0b6b4c', '#083a2b'], ['petrol', 'Petrol', '#0a6a80', '#063743'], ['bordo', 'Bordo', '#9c173c', '#4f0a1d'], ['grafit', 'Grafit', '#56678a', '#161a22']];
const paletAl = () => document.documentElement.dataset.palet || '', paletKoy = p => { if (p) document.documentElement.dataset.palet = p; else delete document.documentElement.dataset.palet; };
try { const p = localStorage.getItem('palet'); if (PALET.some(x => x[0] === p)) paletKoy(p); } catch { /* kayıt kapalı olabilir */ }
