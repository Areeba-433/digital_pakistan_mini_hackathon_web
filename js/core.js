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
const cents = n => Math.round(n * 100) / 100;
const h1 = n => String(Math.round(n * 10) / 10);
const rs = n => lang === 'ur' ? `<bdi class="n">${n2(n)}</bdi> روپے` : `<bdi class="n">Rs ${n2(n)}</bdi>`;
const rsText = n => lang === 'ur' ? `${n2(n)} روپے` : `Rs ${n2(n)}`;
const day = (d = 0) => { const x = new Date(Date.now() + d * 864e5); return new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const showDate = d => `<bdi class="n">${esc(d.split('-').reverse().join('/'))}</bdi>`;
// Codes come from the browser's secure random source, so nobody can guess an order code
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b & 31]).join('');

// A link can carry a product, an order or an answer to another phone. It sits after the #, so no server receives it.
const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = s => { if (s.length > 6000) return null; try { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); return o && typeof o === 'object' ? o : null; } catch { return null; } };
const linkTo = (kind, o) => `${location.href.split(/[?#]/)[0]}#/${kind}/${pack(o)}`;
// Also removes hidden characters that can make text look like something else
const cut = (s, n) => String(tx(s) ?? '').replace(/[\u0000-\u001F\u007F\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, ' ').trim().slice(0, n);
const cap = (v, max) => Math.min(num(v), max);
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
  zari: { name: b('زری گھر', 'Zari Ghar'), city: 'Karachi' },
  gul: { name: b('گل دستکاری', 'Gul Handicrafts'), city: 'Peshawar' },
  ammi: { name: b('امی کا کچن', 'Ammi’s Kitchen'), city: 'Faisalabad' }
};
// What she makes, and the craft each item usually belongs to
const CRAFT_OF = { suit: 'embroidery', tailor: 'stitching', dupatta: 'embroidery', cushion: 'embroidery', bag: 'embroidery', pot: 'utensils', basket: 'handicraft', jewellery: 'jewellery', food: 'food', thing: 'otherCraft' };
const ITEMS = Object.keys(CRAFT_OF), CRAFTS = ['embroidery', 'stitching', 'mirror', 'utensils', 'handicraft', 'jewellery', 'food', 'otherCraft'];
// Her own words, when nothing in the craft list fits
const craftName = p => p.craft === 'otherCraft' && p.kind ? say(p.kind) : t(p.craft);
const itemName = k => k === 'tailor' ? { ur: 'سوٹ کی سلائی', en: 'Suit stitching' } : k === 'thing' ? { ur: 'چیز', en: 'Item' } : { ur: T[k][0], en: T[k][1] };
// Only clothes come in S to XL. For tailoring, most customers send a suit that already fits.
const SIZES = ['std', 'S', 'M', 'L', 'XL', 'custom', 'sampleSuit'];
const sizesFor = shape => shape === 'tailor' ? ['sampleSuit', 'custom', 'S', 'M', 'L', 'XL'] : shape === 'suit' ? ['S', 'M', 'L', 'XL', 'custom'] : ['std', 'custom'];
// How an order reaches the buyer. A rider only works inside the maker's city.
const SHIPS = ['courier', 'rider', 'pickup'];
const CITIES = ['Lahore', 'Multan', 'Karachi', 'Islamabad', 'Faisalabad', 'Peshawar', 'Quetta'];
// Accounts live only in this browser. This quick scramble is used for the public demo password and for accounts made before PBKDF2 was added.
function scramble(pin, salt) {
  let h = 2166136261;
  for (let r = 0; r < 500; r++) for (const c of salt + pin) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h.toString(36);
}
const quickPass = pin => { const salt = uid(); return { salt, pin: scramble(pin, salt), k: 0 }; };
// PBKDF2: a slow, standard hash, so a copied password takes real work to guess. k is the number of rounds.
const ROUNDS = 600000, hex = a => Array.from(new Uint8Array(a), x => x.toString(16).padStart(2, '0')).join('');
async function slowHash(pin, salt, k) {
  const enc = new TextEncoder(), key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: k }, key, 256));
}
// Browsers offer crypto.subtle only on https, localhost and local files
async function hashPass(pin) {
  if (!globalThis.crypto?.subtle) return quickPass(pin);
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, pin: await slowHash(pin, salt, ROUNDS), k: ROUNDS };
}
// Five wrong passwords lock that account for one minute, even after a reload
const TRIES = KEY + '-tries', LOCK = 60000;
const triesOf = (all, id) => Object.hasOwn(all, id) ? all[id] : { n: 0 };
const lockLeft = id => { const ms = (triesOf(store.get(TRIES, {}), id).until || 0) - Date.now(); return ms > 0 && ms <= LOCK ? Math.ceil(ms / 1000) : 0; };
async function checkPass(u, pin) {
  if (lockLeft(u.id)) return false;
  // Count the try before checking it, so quick repeated tries cannot slip through
  const all = store.get(TRIES, {}), n = triesOf(all, u.id).n + 1;
  all[u.id] = n >= 5 ? { n: 0, until: Date.now() + LOCK } : { n };
  store.set(TRIES, all);
  if ((u.k ? await slowHash(pin, u.salt, u.k) : scramble(pin, u.salt)) !== u.pin) return false;
  const now = store.get(TRIES, {}); delete now[u.id]; store.set(TRIES, now);
  if (!u.k) await setPass(u.id, pin, !!u.strong); // move older accounts to the stronger hash
  return true;
}
// A signature only someone holding this order's secret key can make
async function signReply(key, x) {
  const enc = new TextEncoder(), k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(JSON.stringify([x.i, x.s, x.f ?? '', x.k ?? '', x.n ?? '', x.v ?? '', x.c ?? '', x.a ?? '', x.w ?? ''])))).slice(0, 40);
}
const newKey = () => globalThis.crypto?.subtle ? hex(crypto.getRandomValues(new Uint8Array(16))) : undefined;
async function setPass(id, pin, strong = true) { const c = await hashPass(pin), u = db.users.find(x => x.id === id); if (!u) return false; const old = { ...u }; Object.assign(u, c, { strong }); if (save()) return true; Object.assign(u, old); return false; }
// What makes a password strong enough. The saved hash keeps its old field name, pin.
const RULES = { len: p => p.length >= 8, upper: p => /[A-Z]/.test(p), lower: p => /[a-z]/.test(p), num: p => /\d/.test(p), sym: p => /[^A-Za-z0-9\s]/.test(p) };
// Words that attackers try first, even with a symbol added
const COMMON = /password|passw0rd|p@ssw|qwerty|asdf|12345|abc123|admin|welcome|letmein|iloveyou|pakistan|apni@1234/i;
const passProblem = (p, id) => !Object.values(RULES).every(ok => ok(p)) ? 'passBad' : COMMON.test(p) ? 'passCommon' : id && p.toLowerCase().includes(id) ? 'passUser' : '';
const DEMO_PASS = 'Apni@1234';
const account = (id, role, name, secret, more) => ({ id, role, name, ...secret, ...more });
const demoUsers = () => [
  account('saima', 'maker', SELLERS.saima.name, quickPass(DEMO_PASS), { strong: true, city: 'Lahore' }),
  account('hina', 'buyer', b('حنا (فرضی)', 'Hina (made up)'), quickPass(DEMO_PASS), { strong: true, contact: 'hina@example.com' })
];
const seed = () => ({
  v: 4, users: demoUsers(),
  products: [
    { id: 'p1', seller: 'saima', title: b('پھول کڑھائی سوٹ', 'Phool embroidered suit'), craft: 'embroidery', shape: 'suit', pal: 0, mat: 900, extra: 100, hours: 10, rate: 150, price: 2800, days: 7 },
    { id: 'p8', seller: 'noor', title: b('کاشی گری کا مرتبان', 'Painted pottery jar'), craft: 'utensils', shape: 'pot', pal: 2, mat: 400, extra: 150, hours: 6, rate: 160, price: 1650, days: 8 },
    { id: 'p9', seller: 'gul', title: b('ہاتھ سے بنی ٹوکری', 'Handmade basket'), craft: 'handicraft', shape: 'basket', pal: 5, mat: 200, extra: 50, hours: 5, rate: 150, price: 1100, days: 4 },
    { id: 'p2', seller: 'noor', title: b('پھلکاری دوپٹہ', 'Phulkari dupatta'), craft: 'embroidery', shape: 'dupatta', pal: 1, mat: 600, extra: 80, hours: 9, rate: 160, price: 2350, days: 6 },
    { id: 'p11', seller: 'ammi', title: b('گھر کا آم کا اچار', 'Homemade mango pickle'), craft: 'food', shape: 'food', pal: 3, mat: 450, extra: 100, hours: 2, rate: 150, price: 950, days: 6 },
    { id: 'p3', seller: 'zari', title: b('شیشے والا کشن کور', 'Mirror-work cushion cover'), craft: 'mirror', shape: 'cushion', pal: 2, mat: 250, extra: 50, hours: 4, rate: 150, price: 1000, days: 4 },
    { id: 'p10', seller: 'zari', title: b('کانچ کی چوڑیاں', 'Glass bangles'), craft: 'jewellery', shape: 'jewellery', pal: 4, mat: 350, extra: 50, hours: 3, rate: 150, price: 950, days: 3 },
    { id: 'p7', seller: 'noor', title: b('مٹی کی ہانڈی', 'Clay cooking pot'), craft: 'utensils', shape: 'pot', pal: 1, mat: 250, extra: 100, hours: 3, rate: 150, price: 900, days: 5 },
    { id: 'p4', seller: 'saima', title: b('سادہ سلا ہوا سوٹ', 'Plain stitched suit'), craft: 'stitching', shape: 'suit', pal: 3, mat: 150, extra: 50, hours: 5, rate: 150, price: 1050, days: 3 },
    { id: 'p12', seller: 'saima', title: b('سوٹ کی سلائی، کپڑا آپ کا', 'Suit stitching, your cloth'), craft: 'stitching', shape: 'tailor', pal: 1, mat: 100, extra: 50, hours: 5, rate: 150, price: 950, days: 4 },
    { id: 'p5', seller: 'zari', title: b('کڑھائی والا بیگ', 'Embroidered bag'), craft: 'embroidery', shape: 'bag', pal: 4, mat: 300, extra: 50, hours: 5, rate: 150, price: 1250, days: 5 },
    { id: 'p6', seller: 'noor', title: b('سندھی کڑھائی دوپٹہ', 'Sindhi embroidered dupatta'), craft: 'embroidery', shape: 'dupatta', pal: 5, mat: 700, extra: 80, hours: 8, rate: 160, price: 2250, days: 6 }
  ],
  orders: [{ id: 'DEMO1', buyerId: 'hina', pid: 'p1', title: b('پھول کڑھائی سوٹ', 'Phool embroidered suit'), seller: 'saima', buyer: b('حنا (فرضی)', 'Hina (made up)'), contact: 'hina@example.com', size: 'M', qty: 1, ship: 'courier', to: 'Karachi', by: day(12), note: b('گلا سادہ رکھیں', 'Keep the neckline plain'), status: 'new', total: 2800, mat: 1000, hours: 10 },
    { id: 'DEMO2', buyerId: 'hina', pid: 'p2', title: b('پھلکاری دوپٹہ', 'Phulkari dupatta'), seller: 'noor', buyer: b('حنا (فرضی)', 'Hina (made up)'), contact: 'hina@example.com', size: 'M', qty: 1, ship: 'courier', to: 'Karachi', fee: 250, courier: 'Demo Courier', track: 'TRK12345', by: day(8), note: '', status: 'sent', total: 2350, mat: 680, hours: 9 }],
  khata: [
    { id: 'K1', kind: 'middleman', who: b('ٹھیکیدار (فرضی)', 'Contractor (made up)'), item: b('5 سوٹ', '5 suits'), total: 2500, mat: 0, hours: 40, due: day(-9), pays: [{ amt: 1000, on: day(-20) }] },
    { id: 'K2', kind: 'buyer', who: b('عائشہ (فرضی)', 'Ayesha (made up)'), item: b('سادہ سلا ہوا سوٹ', 'Plain stitched suit'), total: 1050, mat: 200, hours: 5, due: day(-3), pays: [{ amt: 1050, on: day(-3) }] }
  ]
});
// Data saved before accounts existed gets the demo accounts added
const load = () => { const d = store.get(KEY, null); if (!d) return seed(); if (!d.users) { d.users = demoUsers(); for (const o of d.orders) if (o.id === 'DEMO1') o.buyerId = 'hina'; }
  // Version 2 added utensils, handicrafts, jewellery and food
  if (!(d.v >= 2)) { d.products.push(...seed().products.filter(p => ['p7', 'p8', 'p9', 'p10', 'p11'].includes(p.id) && !d.products.some(x => x.id === p.id))); d.v = 2; }
  // Version 3 replaced PINs with passwords, so the two demo accounts get the new demo password
  if (d.v < 3) { for (const u of d.users) if (Object.hasOwn({ saima: 1, hina: 1 }, u.id) && !u.strong) { delete u.k; Object.assign(u, quickPass(DEMO_PASS), { strong: true }); } d.v = 3; }
  // Version 4 added tailoring with the customer's own cloth
  if (d.v < 4) { if (!d.products.some(p => p.id === 'p12')) d.products.push(seed().products.find(p => p.id === 'p12')); d.v = 4; }
  return d; };
let db = load();
// If the browser has no space left, say so after any other message
const save = () => { const ok = store.set(KEY, db); if (!ok) setTimeout(() => toast('full')); return ok; };
// Another tab changed the data: update our copy in place, so an open box here keeps working and neither tab loses work
function syncDb() {
  const d = load();
  for (const k of ['users', 'products', 'orders', 'khata']) {
    const old = new Map(db[k].map(x => [x.id, x]));
    db[k].splice(0, Infinity, ...d[k].map(x => { const o = old.get(x.id); if (!o) return x; for (const f in o) if (!(f in x)) delete o[f]; return Object.assign(o, x); }));
  }
}
let calc = store.get(KEY + '-calc', { item: 'suit', offer: 500, hours: 8, own: true, mat: 200, rate: 150, extra: 0, profit: 10, touched: false });
const saveCalc = () => store.set(KEY + '-calc', calc);
// Login lasts only until the tab closes, or until 5 minutes pass without a touch, because many women share a phone
const IDLE = 5 * 60000, SEEN = KEY + '-seen';
let seenAt = Date.now();
const lastSeen = () => { try { return +sessionStorage.getItem(SEEN) || seenAt; } catch { return seenAt; } };
const markSeen = () => { seenAt = Date.now(); try { sessionStorage.setItem(SEEN, seenAt); } catch {} };
const session = {
  get user() { let id; try { id = sessionStorage.getItem(KEY); } catch { id = this.mem; } return db.users.find(u => u.id === id); },
  get on() { return !!this.user; },
  get maker() { return this.user?.role === 'maker'; },
  get buyer() { return this.user?.role === 'buyer'; },
  set(id) { this.mem = id; markSeen(); try { id ? sessionStorage.setItem(KEY, id) : sessionStorage.removeItem(KEY); } catch {} }
};
// The maker behind a product: from a shared link, a sample shop, or an account on this phone
const sellerOf = p => p.sn ? { name: p.sn, city: p.sy } : SELLERS[p.seller] || db.users.find(u => u.id === p.seller && u.role === 'maker') || { name: b('بنانے والی', 'Maker'), city: 'Lahore' };

// Icons: one stroke style
const ICON = {
  check: '<path d="M4 5h16v14H4z"/><path d="M8 10h8M8 14h4"/>', price: '<path d="M12 3l8 6v12H4V9z"/><circle cx="12" cy="10" r="1.6"/><path d="M8.5 16h7"/>',
  shop: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-5h4v5"/>', mine: '<path d="M5 3h12a2 2 0 012 2v16H7a2 2 0 01-2-2zM9 8h6M9 12h6"/>',
  ask: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>', tag: '<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.500" cy="8.500" r="1.4"/>', yes: '<path d="M4 8h16v12H4zM8 8a4 4 0 018 0"/><path d="M9 14l2 2 4-4"/>',
  link: '<path d="M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1"/>', search: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>', lock: '<path d="M6 11h12v9H6zM9 11V8a3 3 0 016 0v3"/>', plus: '<path d="M12 5v14M5 12h14"/>'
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
// Real sample photos, mostly from Wikimedia Commons, cropped and made smaller: [photographer, licence, source page]
const PHOTO = {
  p1: ['Josephine Powell, Wereldmuseum', 'CC BY 4.0', 'Collectie_NMvWereldculturen,_TM-3500-9,_Wit_geborduurd_vrouwenhemd._Josephine_Powell_Collection,_voor_1965.jpg'],
  p2: ['Chiswick Chap', 'CC BY-SA 4.0', 'A_Phulkari_with_traditional_flower_pattern_on_unworked_background.jpg'],
  p3: ['Thilagalakshmi', 'CC BY-SA 4.0', 'CUSHON_COVER-EMBROIDERY.JPG'],
  p4: ['Pakwaseb', 'CC BY-SA 3.0', 'Saraiki_Kurta.jpg'],
  p5: null, // supplied by the team, see the README
  p6: ['Jainamishra, Wovensouls Collection', 'CC BY-SA 4.0', 'Traditional_Sindh_Shawl_courtesy_the_Wovensouls_Collection,_Singapore.jpg'],
  p7: ['siaosiao', 'CC BY-SA 2.0', 'Chinese_Clay_Pots.jpg'],
  p8: ['Neek-Theri', 'CC BY-SA 4.0', 'Blue_Pottery_painted_object.jpg'],
  p9: ['Mjtommey', 'CC BY-SA 3.0', 'Handmade_basket_kudzu.jpg'],
  p10: ['schwiki', 'CC BY-SA 4.0', 'Multicolor_Glass_Bangles_Gangotri_WTK20150915-DSC_4117.jpg'],
  p11: ['Miansari66', 'CC0 1.0', 'Mango_Pickle_Home_Made_Style.JPG'],
  p12: ['tsuacctnt', 'CC BY 2.0', 'https://www.flickr.com/photos/8842985@N03/633158834']
};
const photoCredit = p => { const c = !p.photo && Object.hasOwn(PHOTO, p.id) && PHOTO[p.id]; return c ? `<p class="credit">${t('sample')} <a href="${c[2].startsWith('https:') ? c[2] : 'https://commons.wikimedia.org/wiki/File:' + encodeURI(c[2])}" target="_blank" rel="noopener"><bdi>${c[0]}</bdi></a> · <a href="https://creativecommons.org/${c[1] === 'CC0 1.0' ? 'publicdomain/zero/1.0' : 'licenses/' + c[1].slice(3).toLowerCase().replace(' ', '/')}/" target="_blank" rel="noopener license"><bdi>${c[1]}</bdi></a></p>` : ''; };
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
    tailor: `<path ${f} d="M44 96h152v108H44z"/><path ${m} d="M44 124h152v38H44z"/><path d="M54 74h132v26H54z" fill="${d}"/><path ${st} d="M50 114h140M50 172h140"/><path d="M186 34L92 158" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M184 38q-60-26-84 8t-46 10" fill="none" stroke="${c}" stroke-width="2.500"/>`,
    cushion: `<path ${f} d="M44 48q76 16 152 0-14 72 0 152-76-16-152 0 14-80 0-152z"/><path ${m} d="M75 76h90v96H75z"/><path ${st} d="M64 66q56 8 112 0-7 56 0 116-56-8-112 0 7-60 0-116z"/>`,
    bag: `<path d="M84 96q0-62 36-62t36 62" fill="none" stroke="${d}" stroke-width="8"/><path ${f} d="M56 88h128l14 122H42z"/><path ${m} d="M62 118h116l7 60H55z"/><path ${st} d="M60 106h120M52 192h136"/>`,
    pot: `<path ${f} d="M84 70h72q-4 18 14 30 30 20 30 56 0 54-80 54t-80-54q0-36 30-56 18-12 14-30z"/><path ${m} d="M42 138h156q4 26-6 40H48q-10-14-6-40z"/><path d="M78 56h84v16H78zM110 42h20v14h-20z" fill="${d}"/><path ${st} d="M48 130h144M54 186h132"/>`,
    basket: `<path d="M70 110q0-72 50-72t50 72" fill="none" stroke="${d}" stroke-width="9"/><path ${f} d="M44 104h152l-18 104H62z"/><path ${m} d="M49 128h142l-5 30H54z"/><path ${st} d="M48 116h144M58 170h124M61 188h118"/>`,
    jewellery: `<path ${f} d="M120 44a76 76 0 1 1 0 152a76 76 0 1 1 0-152zM120 68a52 52 0 1 0 0 104a52 52 0 1 0 0-104z"/><circle cx="120" cy="120" r="64" fill="none" stroke="${c}" stroke-width="10" stroke-dasharray="1 15.750" stroke-linecap="round"/><circle cx="120" cy="120" r="74" fill="none" stroke="${d}" stroke-width="3"/><circle cx="120" cy="120" r="54" fill="none" stroke="${d}" stroke-width="3"/>`,
    food: `<path ${f} d="M76 82h88q16 10 16 34v70q0 20-20 20H80q-20 0-20-20v-70q0-24 16-34z"/><path ${m} d="M60 122h120v48H60z"/><path d="M74 52h92v26H74z" fill="${d}"/><path ${st} d="M66 114h108M66 178h108"/>`,
    thing: `<path ${f} d="M52 100h136v106H52z"/><path ${m} d="M44 78h152v30H44z"/><path d="M112 78h16v128h-16z" fill="${c}"/><path d="M120 78q-42-6-34-32 26-6 34 32 8-38 34-32 8 26-34 32z" fill="${d}"/>`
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
// link: goes with the message but stays out of the text box. to: the WhatsApp number to open, if known. note: who will get it.
function messageBox(text, head = 'msgH', { link = '', to = '', note = '' } = {}) {
  const local = /^(localhost|127\.|\[::1\]|$)/.test(location.hostname);
  const d = dialog(`<h2>${t(head)}</h2><p>${t('msgP')}</p><textarea id="msg" lang="ur" dir="rtl" rows="9" aria-label="${t(head)}">${esc(text)}</textarea>
  ${link ? `<div class="linkbox">${icon('link')}<div><p>${t('linkT')}${local ? ` <b>${t('linkLocal')}</b>` : ''}</p><details><summary>${t('linkSee')}</summary><bdi>${esc(link)}</bdi></details></div></div>` : ''}${note ? `<p class="muted small">${t(note)}</p>` : ''}
  <div class="row"><a class="btn" id="wa" target="_blank" rel="noopener">${t('wa')}</a><button class="btn ghost" id="cp">${t('copy')}</button><button class="btn text" data-close>${t('close')}</button></div>`);
  if (link) $('#msg', d).rows = 5;
  const m = $('#msg', d), full = () => m.value.trimEnd() + (link ? '\n' + link : ''), set = () => $('#wa', d).href = `https://wa.me/${to}?text=${encodeURIComponent(full())}`;
  m.oninput = set; set();
  $('#cp', d).onclick = async () => { try { await navigator.clipboard.writeText(full()); toast('copied'); } catch { const text = m.value; m.value = full(); m.select(); toast(document.execCommand('copy') ? 'copied' : 'copyFail'); m.value = text; } };
}
