// Storage, language, money and small helpers used by every screen
const KEY = 'apni-qeemat-v1';
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
};
let lang = store.get(KEY + '-lang', 'ur');
const t = (k, v = {}) => T[k][lang === 'ur' ? 0 : 1].replace(/\{(\w+)\}/g, (_, x) => v[x]);
const tx = v => typeof v === 'object' && v ? v[lang] : v ?? '';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Names typed in English still read correctly inside Urdu text
const say = v => `<bdi>${esc(tx(v))}</bdi>`;
const $ = (s, r = document) => r.querySelector(s);
const num = v => { const n = parseFloat(v); return Number.isFinite(n) && n >= 0 ? n : 0; };
const n2 = n => (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: n % 1 && Math.abs(n) < 1000 ? 2 : 0, maximumFractionDigits: Math.abs(n) < 1000 ? 2 : 0 });
const h1 = n => String(Math.round(n * 10) / 10);
const rs = n => lang === 'ur' ? `<bdi class="n">${n2(n)}</bdi> روپے` : `<bdi class="n">Rs ${n2(n)}</bdi>`;
const rsText = n => lang === 'ur' ? `${n2(n)} روپے` : `Rs ${n2(n)}`;
const day = (d = 0) => { const x = new Date(Date.now() + d * 864e5); return new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const showDate = d => `<bdi class="n">${esc(d.split('-').reverse().join('/'))}</bdi>`;
const uid = () => Math.random().toString(36).slice(2, 7).toUpperCase();

// A link can carry a product, an order or an answer to another phone. It sits after the #, so no server receives it.
const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = s => { try { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); return o && typeof o === 'object' ? o : null; } catch { return null; } };
const linkTo = (kind, o) => `${location.href.split('#')[0]}#/${kind}/${pack(o)}`;
const cut = (s, n) => String(tx(s)).slice(0, n);
const safeId = s => String(s ?? '').replace(/\W/g, '').slice(0, 12);
const oneOf = (v, list) => list.includes(v) ? v : list[0];
const ur = v => v && typeof v === 'object' ? v.ur : v;

// The maths behind every screen
const fairMin = c => c.mat + (c.extra || 0) + c.hours * c.rate;
const realHourly = (price, c) => c.hours ? (price - c.mat - (c.extra || 0)) / c.hours : 0;

const b = (ur, en) => ({ ur, en });
const SELLERS = {
  saima: { name: b('صائمہ ہنر', 'Saima Hunar'), city: 'Lahore' },
  noor: { name: b('نور دستکاری', 'Noor Dastkari'), city: 'Multan' },
  zari: { name: b('زری گھر', 'Zari Ghar'), city: 'Karachi' }
};
const CITIES = ['Lahore', 'Multan', 'Karachi', 'Islamabad', 'Faisalabad', 'Peshawar', 'Quetta'];
// Accounts live only in this browser. The scrambled PIN keeps it out of plain sight; it is not real security.
function scramble(pin, salt) {
  let h = 2166136261;
  for (let r = 0; r < 500; r++) for (const c of salt + pin) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h.toString(36);
}
const account = (id, role, name, pin, more) => { const salt = uid(); return { id, role, name, salt, pin: scramble(pin, salt), ...more }; };
const demoUsers = () => [
  account('saima', 'maker', SELLERS.saima.name, '1234', { city: 'Lahore' }),
  account('hina', 'buyer', b('حنا (فرضی)', 'Hina (made up)'), '1234', { contact: 'hina@example.com' })
];
const seed = () => ({
  users: demoUsers(),
  products: [
    { id: 'p1', seller: 'saima', title: b('پھول کڑھائی سوٹ', 'Phool embroidered suit'), craft: 'embroidery', shape: 'suit', pal: 0, mat: 900, extra: 100, hours: 10, rate: 150, price: 2800, days: 7 },
    { id: 'p2', seller: 'noor', title: b('پھلکاری دوپٹہ', 'Phulkari dupatta'), craft: 'embroidery', shape: 'dupatta', pal: 1, mat: 600, extra: 80, hours: 9, rate: 160, price: 2350, days: 6 },
    { id: 'p3', seller: 'zari', title: b('شیشے والا کشن کور', 'Mirror-work cushion cover'), craft: 'mirror', shape: 'cushion', pal: 2, mat: 250, extra: 50, hours: 4, rate: 150, price: 1000, days: 4 },
    { id: 'p4', seller: 'saima', title: b('سادہ سلا ہوا سوٹ', 'Plain stitched suit'), craft: 'stitching', shape: 'suit', pal: 3, mat: 150, extra: 50, hours: 5, rate: 150, price: 1050, days: 3 },
    { id: 'p5', seller: 'zari', title: b('کڑھائی والا بیگ', 'Embroidered bag'), craft: 'embroidery', shape: 'bag', pal: 4, mat: 300, extra: 50, hours: 5, rate: 150, price: 1250, days: 5 },
    { id: 'p6', seller: 'noor', title: b('سندھی کڑھائی دوپٹہ', 'Sindhi embroidered dupatta'), craft: 'embroidery', shape: 'dupatta', pal: 5, mat: 700, extra: 80, hours: 8, rate: 160, price: 2250, days: 6 }
  ],
  orders: [{ id: 'DEMO1', buyerId: 'hina', pid: 'p1', title: b('پھول کڑھائی سوٹ', 'Phool embroidered suit'), seller: 'saima', buyer: b('حنا (فرضی)', 'Hina (made up)'), contact: 'hina@example.com', size: 'M', qty: 1, by: day(12), note: b('گلا سادہ رکھیں', 'Keep the neckline plain'), status: 'new', total: 2800, mat: 1000, hours: 10 },
    { id: 'DEMO2', buyerId: 'hina', pid: 'p2', title: b('پھلکاری دوپٹہ', 'Phulkari dupatta'), seller: 'noor', buyer: b('حنا (فرضی)', 'Hina (made up)'), contact: 'hina@example.com', size: 'M', qty: 1, by: day(8), note: '', status: 'accepted', total: 2350, mat: 680, hours: 9 }],
  khata: [
    { id: 'K1', kind: 'middleman', who: b('ٹھیکیدار (فرضی)', 'Contractor (made up)'), item: b('5 سوٹ', '5 suits'), total: 2500, mat: 0, hours: 40, due: day(-9), pays: [{ amt: 1000, on: day(-20) }] },
    { id: 'K2', kind: 'buyer', who: b('عائشہ (فرضی)', 'Ayesha (made up)'), item: b('سادہ سلا ہوا سوٹ', 'Plain stitched suit'), total: 1050, mat: 200, hours: 5, due: day(-3), pays: [{ amt: 1050, on: day(-3) }] }
  ]
});
// Data saved before accounts existed gets the demo accounts added
const load = () => { const d = store.get(KEY, null); if (!d) return seed(); if (!d.users) { d.users = demoUsers(); for (const o of d.orders) if (o.id === 'DEMO1') o.buyerId = 'hina'; } return d; };
let db = load();
const save = () => store.set(KEY, db);
let calc = store.get(KEY + '-calc', { item: 'suit', offer: 500, hours: 8, own: true, mat: 200, rate: 150, extra: 0, profit: 10, touched: false });
const saveCalc = () => store.set(KEY + '-calc', calc);
// Login lasts only until the tab closes, because many women share a phone
const session = {
  get user() { let id; try { id = sessionStorage.getItem(KEY); } catch { id = this.mem; } return db.users.find(u => u.id === id); },
  get on() { return !!this.user; },
  get maker() { return this.user?.role === 'maker'; },
  get buyer() { return this.user?.role === 'buyer'; },
  set(id) { this.mem = id; try { id ? sessionStorage.setItem(KEY, id) : sessionStorage.removeItem(KEY); } catch {} }
};
// The maker behind a product: from a shared link, a sample shop, or an account on this phone
const sellerOf = p => p.sn ? { name: p.sn, city: p.sy } : SELLERS[p.seller] || db.users.find(u => u.id === p.seller && u.role === 'maker') || { name: b('بنانے والی', 'Maker'), city: 'Lahore' };

// Icons: one stroke style
const ICON = {
  check: '<path d="M4 5h16v14H4z"/><path d="M8 10h8M8 14h4"/>', price: '<path d="M12 3l8 6v12H4V9z"/><circle cx="12" cy="10" r="1.6"/><path d="M8.5 16h7"/>',
  shop: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-5h4v5"/>', mine: '<path d="M5 3h12a2 2 0 012 2v16H7a2 2 0 01-2-2zM9 8h6M9 12h6"/>',
  ask: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>', tag: '<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.500" cy="8.500" r="1.4"/>', yes: '<path d="M4 8h16v12H4zM8 8a4 4 0 018 0"/><path d="M9 14l2 2 4-4"/>',
  lock: '<path d="M6 11h12v9H6zM9 11V8a3 3 0 016 0v3"/>', plus: '<path d="M12 5v14M5 12h14"/>'
};
const icon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

// A phulkari flower: rings of satin-stitched petals, drawn once in code
function phulkari() {
  const ring = (n, r, w, l, c, o = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(i + o) * 360 / n})"><path d="M0 ${-r}L${w} ${-r - l / 2}L0 ${-r - l}z" fill="${c}"/><path d="M0 ${-r}L${-w} ${-r - l / 2}L0 ${-r - l}z" fill="${c}" opacity=".68"/></g>`).join('');
  return `<svg class="phul" viewBox="-200 -200 400 400" aria-hidden="true"><defs><pattern id="silk" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><path d="M0 0h4" stroke="#5c0f2e" stroke-opacity=".5" stroke-width="1.5"/></pattern></defs>
  ${ring(8, 6, 11, 40, '#f2a93b')}${ring(8, 40, 13, 38, '#e4577f', .5)}${ring(16, 74, 12, 40, '#f2a93b')}${ring(16, 106, 11, 32, '#ffd98f', .5)}${ring(24, 138, 12, 40, '#c9386a')}${ring(24, 170, 8, 22, '#f2a93b', .5)}<circle r="200" fill="url(#silk)"/></svg>`;
}
const head = (h, p, extra = '') => `<header class="band">${phulkari()}<div class="wrap"><div class="between"><h1>${h}</h1>${extra}</div>${p ? `<p>${p}</p>` : ''}</div></header>`;

// Product drawings, made in code so the pages stay tiny
const PAL = [['#e9d9c3', '#8f1d3f', '#e3a72f', '#1f6b4c'], ['#f0d3cf', '#c23b22', '#f2b632', '#7a1f4d'], ['#cfdfe2', '#17486b', '#e8edf0', '#d8602e'], ['#dfe5d3', '#3d6b57', '#f3efe0', '#22483a'], ['#eadcf0', '#4c2a63', '#e2b04a', '#d4527a'], ['#f3dfb8', '#12514b', '#eef3f2', '#e0912f']];
// Real sample photos from Wikimedia Commons, cropped and made smaller: [photographer, licence, source page]
const PHOTO = {
  p1: ['Josephine Powell, Wereldmuseum', 'CC BY 4.0', 'Collectie_NMvWereldculturen,_TM-3500-9,_Wit_geborduurd_vrouwenhemd._Josephine_Powell_Collection,_voor_1965.jpg'],
  p2: ['Chiswick Chap', 'CC BY-SA 4.0', 'A_Phulkari_with_traditional_flower_pattern_on_unworked_background.jpg'],
  p3: ['Thilagalakshmi', 'CC BY-SA 4.0', 'CUSHON_COVER-EMBROIDERY.JPG'],
  p4: ['Pakwaseb', 'CC BY-SA 3.0', 'Saraiki_Kurta.jpg'],
  p6: ['Jainamishra, Wovensouls Collection', 'CC BY-SA 4.0', 'Traditional_Sindh_Shawl_courtesy_the_Wovensouls_Collection,_Singapore.jpg']
};
const photoCredit = p => { const c = !p.photo && Object.hasOwn(PHOTO, p.id) && PHOTO[p.id]; return c ? `<p class="credit">${t('sample')} <a href="https://commons.wikimedia.org/wiki/File:${encodeURI(c[2])}" target="_blank" rel="noopener"><bdi>${c[0]}</bdi></a> · <a href="https://creativecommons.org/licenses/${c[1].slice(3).toLowerCase().replace(' ', '/')}/" target="_blank" rel="noopener license"><bdi>${c[1]}</bdi></a></p>` : ''; };
function art(p) {
  if (!p.photo && Object.hasOwn(PHOTO, p.id)) return `<img src="img/${p.id}.webp" alt="${esc(tx(p.title))}" loading="lazy" width="500" height="500">`;
  if (p.photo) return `<img src="${esc(p.photo)}" alt="${esc(tx(p.title))}" loading="lazy">`;
  const [bg, a, c, d] = PAL[p.pal || 0], id = 'a' + esc(p.id), plain = p.craft === 'stitching';
  const motif = p.craft === 'mirror'
    ? `<circle cx="15" cy="15" r="6.5" fill="${c}" stroke="${d}" stroke-width="2.2" stroke-dasharray="2.4 1.6"/><circle cx="0" cy="0" r="3" fill="${d}"/><circle cx="30" cy="0" r="3" fill="${d}"/><circle cx="0" cy="30" r="3" fill="${d}"/><circle cx="30" cy="30" r="3" fill="${d}"/>`
    : plain ? `<path d="M0 15h30" stroke="${c}" stroke-opacity=".28" stroke-width="1.4"/>`
    : `<path d="M15 2l5 8-5 5-5-5zM15 28l5-8-5-5-5 5zM2 15l8-5 5 5-5 5zM28 15l-8-5-5 5 5 5z" fill="${c}"/><path d="M15 11l4 4-4 4-4-4z" fill="${d}"/><path d="M0 4V0h4M26 0h4v4M30 26v4h-4M4 30H0v-4" fill="none" stroke="${d}" stroke-width="2.4"/>`;
  const f = `fill="${a}"`, m = `fill="url(#${id})"`, st = `fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="6 4"`;
  const S = {
    suit: `<path ${f} d="M78 42l28-10q14 14 28 0l28 10 34 72-24 11-20-38 12 128H76L88 87l-20 38-24-11z"/><path ${m} d="M104 33q16 15 32 0l5 64H99zM79 184h82l3 31H76z"/><path ${m} d="M54 93l24 11-10 21-24-11zM186 93l-24 11 10 21 24-11z"/><path ${st} d="M104 34q16 17 32 0M120 48v46M79 181h82"/>`,
    dupatta: `<path ${f} d="M52 34h94q30 4 24 40l-12 60 26 78H92L70 120z"/><path ${m} d="M52 34h94q12 2 18 9H54zM80 172h91l13 40H92zM54 46h22l22 126H86L70 120z"/><path ${st} d="M80 60q34 34 24 104M112 56q34 46 22 108"/><path d="M92 212v12M104 212v12M116 212v12M128 212v12M140 212v12M152 212v12M164 212v12M176 212v12" stroke="${c}" stroke-width="3"/>`,
    cushion: `<path ${f} d="M44 48q76 16 152 0-14 72 0 152-76-16-152 0 14-80 0-152z"/><path ${m} d="M75 76h90v96H75z"/><path ${st} d="M64 66q56 8 112 0-7 56 0 116-56-8-112 0 7-60 0-116z"/>`,
    bag: `<path d="M84 96q0-62 36-62t36 62" fill="none" stroke="${d}" stroke-width="8"/><path ${f} d="M56 88h128l14 122H42z"/><path ${m} d="M62 118h116l7 60H55z"/><path ${st} d="M60 106h120M52 192h136"/>`
  };
  const body = (S[p.shape] || S.suit), shape = body.match(/<path fill="#[^>]*? d="([^"]+)"/)[1];
  return `<svg viewBox="0 0 240 240" role="img" aria-label="${esc(tx(p.title))}"><defs><pattern id="${id}" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="scale(.72)"><rect width="30" height="30" fill="${a}"/>${motif}</pattern><linearGradient id="${id}f" spreadMethod="reflect" x2=".24"><stop stop-color="#fff" stop-opacity=".13"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient></defs><rect width="240" height="240" fill="${bg}"/><path d="M26 240V112q0-44 40-66 36-16 54-38 18 22 54 38 40 22 40 66v128z" fill="#fff" opacity=".42"/><path d="${shape}" transform="translate(7 8)" opacity=".16"/>${body}<path d="${shape}" fill="url(#${id}f)"/></svg>`;
}

// Form helpers
const field = (name, label, o = {}) => `<label class="f ${o.cls || ''}"><span>${t(label)}</span><span class="box"><input name="${name}" type="${o.type || 'number'}" ${(o.type || 'number') === 'number' ? `inputmode="decimal" min="${o.min ?? 0}" step="${o.step || 'any'}" max="${o.max || 1000000}"` : `maxlength="${o.len || 60}"`} value="${esc(o.v ?? '')}" ${o.opt ? '' : 'required'} ${o.attr || ''}>${o.unit ? `<i>${t(o.unit)}</i>` : ''}</span></label>`;
const options = (keys, sel) => keys.map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${t(k)}</option>`).join('');
const pick = (name, label, keys, sel) => `<label class="f"><span>${t(label)}</span><span class="box"><select name="${name}">${options(keys, sel)}</select></span></label>`;

let toastT;
function toast(k) { const e = $('#toast'); e.textContent = t(k); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3200); }
function dialog(html) { const d = $('#dlg'); d.innerHTML = `<div class="dlg">${html}</div>`; if (!d.open) d.showModal(); return d; }
const closeDlg = () => $('#dlg').close();
function confirmBox(k, yes) {
  const d = dialog(`<h2>${t(k)}</h2><div class="row"><button class="btn" data-yes>${t('yes')}</button><button class="btn ghost" data-close>${t('no')}</button></div>`);
  $('[data-yes]', d).onclick = () => { closeDlg(); yes(); };
}
function messageBox(text, head = 'msgH') {
  const d = dialog(`<h2>${t(head)}</h2><p>${t('msgP')}</p><textarea id="msg" lang="ur" dir="rtl" rows="9" aria-label="${t(head)}">${esc(text)}</textarea>
  <div class="row"><a class="btn" id="wa" target="_blank" rel="noopener">${t('wa')}</a><button class="btn ghost" id="cp">${t('copy')}</button><button class="btn text" data-close>${t('close')}</button></div>`);
  const m = $('#msg', d), link = () => $('#wa', d).href = 'https://wa.me/?text=' + encodeURIComponent(m.value);
  m.oninput = link; link();
  $('#cp', d).onclick = async () => { try { await navigator.clipboard.writeText(m.value); toast('copied'); } catch { m.select(); toast(document.execCommand('copy') ? 'copied' : 'copyFail'); } };
}
