// The maker's private area: orders, products and khata
// Rounded to paisa, so 100.1 + 200.2 settles a bill of 300.3
const paidOf = k => cents(k.pays.reduce((a, p) => a + p.amt, 0));
const leftOf = k => cents(k.total - paidOf(k));
const me = () => session.user?.id;
const mineOrders = () => db.orders.filter(o => o.seller === me());
// Entries saved before accounts existed belong to the demo maker
const mineKhata = () => db.khata.filter(k => (k.owner || 'saima') === me());
function studioView(tab = 'orders') {
  const fresh = mineOrders().filter(o => o.status === 'new').length;
  return `${head(t('hello', { n: say(session.user.name) }), '', accountButtons())}<section class="wrap page">
  ${session.user.phone ? '' : `<div class="warn need"><p>${t('noNumber')}</p><button class="btn sm" data-act="my-number">${t('addNumber')}</button></div>`}
  <nav class="sub">${['orders', 'products', 'khata'].map(k => `<a href="#/mine/${k}" ${k === tab ? 'aria-current="page"' : ''}>${t(k)}${k === 'orders' && fresh ? ` <em class="n">${fresh}</em>` : ''}</a>`).join('')}</nav>
  ${{ orders: ordersHTML, products: productsHTML, khata: khataHTML }[tab]()}</section>`;
}
// An order that arrived by link from the buyer's phone
function incoming(code) {
  const x = unpack(code), id = safeId(x?.i), known = db.orders.find(o => o.id === id);
  if (!x || !id || !num(x.q) || !num(x.h) || !/^\d{4}-\d\d-\d\d$/.test(x.d)) return `<section class="wrap page narrow"><p class="empty-note">${t('badLink')}</p></section>`;
  if (x.s && safeId(x.s) !== me()) return `<section class="wrap page narrow"><p class="empty-note">${t('otherShop')}</p></section>`;
  // Use her own saved price and hours when we know the product, not the numbers in the link
  const p = db.products.find(p => p.id === x.p && p.seller === me()), q = Math.max(1, Math.round(cap(x.q, 100)));
  const o = { id, pid: safeId(x.p), title: p ? p.title : cut(x.t, 60), seller: me(), buyer: cut(x.b, 40), contact: cut(x.c, 60), size: oneOf(x.z, SIZES), ...((p ? p.shape === 'tailor' : x.j === 1) ? { tailor: true } : {}), ...(x.v ? { ship: oneOf(x.v, SHIPS), to: [...CITIES, 'otherCity'].includes(x.y) ? x.y : 'otherCity' } : {}), qty: q, by: x.d, note: cut(x.n, 300), status: 'new', total: p ? p.price * q : cap(x.a, 1e8), mat: p ? (p.mat + p.extra) * q : 0, hours: p ? p.hours * q : cap(x.h, 5e4), key: /^[0-9a-f]{32}$/.test(x.x) ? x.x : undefined };
  incoming.order = o;
  return `${head(t('newOrder'))}<section class="wrap page narrow"><div class="tag plain"><h2>${say(o.title)}</h2>${orderFacts(o)}${tx(o.note) ? `<p class="small">${say(o.note)}</p>` : ''}${p ? '' : `<p class="warn">${t('notMine')}</p>`}${p && !o.tailor && num(x.a) !== o.total ? `<p class="warn">${t('oldPrice', { x: rs(cap(x.a, 1e8)), y: rs(o.total) })}</p>` : ''}</div>
  ${known ? `<p class="ok">${t('have')}</p><a class="btn full" href="#/mine/orders">${t('orders')}</a>` : `<button class="btn full" data-act="import">${t('addOrder')}</button>`}</section>`;
}
function importOrder() { const o = incoming.order; if (!db.orders.some(x => x.id === o.id)) { db.orders.unshift(o); save(); toast('added'); } go('#/mine/orders'); }
async function tellBuyer(id) {
  const o = db.orders.find(x => x.id === id), paid = paidFor(o), pickup = o.ship === 'pickup';
  // The full address is asked for here, in their private chat, and never stored in the app
  const bill = `قیمت: ${n2(o.total)} روپے۔${o.fee ? ` ڈیلیوری: ${n2(o.fee)} روپے۔ کل: ${n2(grand(o))} روپے۔` : ''}${paid ? ` مل چکے: ${n2(paid)} روپے۔` : ''}`;
  const say = {
    accepted: `${o.tailor ? `آپ کا ڈیزائن دیکھ لیا ہے۔ اس میں تقریباً ${h1(o.hours)} گھنٹے لگیں گے۔` : 'آپ کا آرڈر قبول ہو گیا ہے۔'}\n${bill}${o.tailor ? '\nقیمت منظور ہو تو کپڑا اور ناپ کا سوٹ یا ناپ بھیج دیں۔ دینے کی جگہ یہیں طے کر لیتے ہیں۔' : ''}${!o.ship ? '' : pickup ? '\nملنے کے لیے کوئی محفوظ عوامی جگہ طے کر لیتے ہیں۔' : '\nبراہِ کرم اپنا مکمل پتہ اسی چیٹ میں بھیج دیں۔'}`,
    declined: 'معذرت، میں یہ آرڈر ابھی نہیں لے سکتی۔',
    cloth: `آپ کا کپڑا مل گیا ہے، سلائی شروع ہے۔${o.cloth ? `\nجو ملا: ${o.cloth}` : ''}`,
    sent: pickup ? 'آپ کا آرڈر تیار ہے، آپ لے سکتے ہیں۔' : `آپ کا آرڈر روانہ کر دیا گیا ہے۔${o.courier ? ` کوریئر: ${o.courier}۔` : ''}${o.track ? ` ٹریکنگ نمبر: ${o.track}` : ''}`,
    done: 'آپ کا آرڈر مکمل ہو گیا ہے۔ شکریہ!'
  }[o.status];
  const reply = { i: o.id, s: o.status, f: o.fee, k: o.track, n: o.courier, v: paid, c: o.cloth, a: o.total, ...(o.quoted ? { w: o.hours } : {}) };
  if (o.key) reply.h = await signReply(o.key, reply);
  if (!session.on) return;
  messageBox(`السلام علیکم!\n${ur(o.title)}: ${say}\nآرڈر دیکھیں:`, 'tellH', { link: linkTo('r', reply), to: phoneOf(o.contact) });
}
// The buyer opens the maker's answer. It must carry the order's signature, and can only move the order forward.
async function receiveReply(code) {
  const x = unpack(code), o = x && db.orders.find(o => o.id === safeId(x.i)), say = k => `<section class="wrap page narrow"><p class="empty-note">${t(k)}</p></section>`;
  if (!o || !['accepted', 'declined', 'cloth', 'sent', 'done'].includes(x.s)) return say(x ? 'notFound' : 'badLink');
  if (o.key && x.h !== await signReply(o.key, x)) return say('fakeReply');
  if (rank[x.s] < rank[o.status] || (x.s === 'declined' && !['new', 'declined'].includes(o.status) && !(o.tailor && o.status === 'accepted'))) return trackView(o.id);
  o.status = x.s;
  if (x.f != null) o.fee = cap(x.f, 20000);
  if (x.v != null) o.paid = cap(x.v, 1e8);
  if (x.k) o.track = trackCode(x.k);
  if (x.n) o.courier = cut(x.n, 30);
  if (x.c) o.cloth = cut(x.c, 60);
  // The maker's price counts, in case she changed it after the buyer opened the page
  if (num(x.a)) o.total = cap(x.a, 1e8);
  if (o.tailor && num(x.w)) { o.hours = cap(x.w, 5e4); o.quoted = true; }
  save();
  toast('gotReply'); return trackView(o.id);
}
const orderFacts = o => `<ul class="facts"><li><span>${t('buyer')}</span><b>${say(o.buyer)}</b></li><li><span>${t('size')}</span><b>${sizeText(o.size)}</b></li><li><span>${t('qty')}</span><b class="n">${o.qty}</b></li><li><span>${t('by')}</span><b>${showDate(o.by)}</b></li>${totalFact(o)}${shipFacts(o)}<li><span>${t('payHour')}</span><b>${rs((o.total - o.mat) / o.hours)}</b></li></ul>`;
const rank = { new: 0, accepted: 1, cloth: 2, sent: 3, done: 4, declined: 5 };
const ordersHTML = () => { const l = mineOrders().sort((a, b) => rank[a.status] - rank[b.status]); return l.length ? `<div class="list">${l.map(o => `<article class="item"><div class="between"><h2>${say(o.title)}</h2><span class="chip ${o.status}">${t(stateKey('st_', o))}</span></div>
  ${orderFacts(o)}
  <p class="muted small"><bdi>${esc(o.contact)}</bdi>${tx(o.note) ? ` · ${say(o.note)}` : ''}</p>
  ${o.status === 'new' ? `<div class="row"><button class="btn sm" data-act="accept" data-id="${o.id}">${t(o.tailor ? 'giveQuote' : 'accept')}</button><button class="btn ghost sm" data-act="decline" data-id="${o.id}">${t('decline')}</button></div>` : `<div class="row">${o.tailor && o.status === 'accepted' ? `<button class="btn sm" data-act="cloth" data-id="${o.id}">${t('markCloth')}</button><button class="btn ghost sm" data-act="decline" data-id="${o.id}">${t('noDeal')}</button>` : ''}${(o.status === 'accepted' && !o.tailor) || o.status === 'cloth' ? `<button class="btn sm" data-act="sent" data-id="${o.id}">${t(o.ship === 'pickup' ? 'markReady' : 'markSent')}</button>` : ''}${o.status === 'sent' ? `<button class="btn sm" data-act="done" data-id="${o.id}">${t('done')}</button>` : ''}<button class="btn ghost sm" data-act="tell" data-id="${o.id}">${t('tell')}</button></div>`}</article>`).join('')}</div>` : `<p class="empty-note">${t('noOrders')}</p>`; };
// An accepted order goes into the khata. The delivery charge is added to both sides, so her real pay per hour does not change.
function addKhata(o, adv) {
  if (db.khata.some(k => k.id === 'K' + o.id)) return;
  db.khata.unshift({ id: 'K' + o.id, owner: o.seller, kind: 'buyer', who: o.buyer, item: o.title, total: grand(o), fee: o.fee || 0, mat: o.mat + (o.fee || 0), hours: o.hours, due: o.by, pays: adv ? [{ amt: adv, on: day() }] : [] });
}
const advField = o => `${field('adv', 'advance', { v: 0, unit: 'rs' })}<p class="muted small">${t('advHelp', { m: rs(o.mat) })}</p>`;
function acceptOrder(id) {
  const o = db.orders.find(x => x.id === id), ships = o.ship && o.ship !== 'pickup', rate = db.products.find(p => p.id === o.pid)?.rate || 150;
  // Tailoring: she sees the design first, then sets the hours and the final price. Money and khata wait until the cloth arrives.
  const quote = o.tailor ? `<p class="linkbox"><span>${t('design')}: ${say(o.note)}</span></p><div class="grid">${field('hours', 'designHours', { v: o.hours, unit: 'hrs', min: 0.25, max: 500 * o.qty })}${field('price', 'finalPrice', { v: o.total, unit: 'rs', min: 1, max: 1e6 * o.qty })}</div><p class="small" id="qh" aria-live="polite"></p>` : '';
  const d = dialog(`<h2>${t(o.tailor ? 'quoteH' : 'acceptH')}</h2><p>${t(o.tailor ? 'quoteP' : 'acceptP')}</p><form id="acc" novalidate>${quote}${ships ? field('fee', 'feeQ', { v: '', unit: 'rs', max: 20000 }) + `<p class="muted small">${o.ship === 'rider' ? `${t('riderTip')} ` : ''}${t('feeHelp', { s: t(o.ship), c: t(o.to) })}</p>` : ''}${o.tailor ? '' : advField(o)}<p class="tot">${t(ships ? 'grand' : 'total')} <strong id="gt"></strong></p><p class="err" role="alert"></p><div class="row"><button class="btn">${t(o.tailor ? 'sendQuote' : 'accept')}</button><button type="button" class="btn ghost" data-close>${t('close')}</button></div></form>`);
  const f = $('#acc', d), fee = () => ships ? num(f.fee.value) : 0, total = () => o.tailor ? num(f.price.value) : o.total;
  const show = () => {
    $('#gt', d).innerHTML = rs(total() + fee());
    if (!o.tailor) return;
    const h = num(f.hours.value), pay = h ? (total() - o.mat) / h : 0, low = pay < rate;
    $('#qh', d).className = low ? 'warn small' : 'ok small'; $('#qh', d).innerHTML = h ? t(pay <= 0 ? 'warnLoss' : low ? 'warnP' : 'okP', { x: rs(pay), y: rs(Math.ceil(o.mat + h * rate)) }) : '';
  };
  // More hours for a harder design raise the price at her own rate, until she types a price herself
  let follow = true;
  if (o.tailor) { const h0 = o.hours, p0 = o.total; f.price.oninput = () => follow = false; f.hours.oninput = () => { if (follow) f.price.value = Math.max(0, Math.round(p0 + (num(f.hours.value) - h0) * rate)); }; }
  f.oninput = show; show();
  f.onsubmit = e => {
    e.preventDefault(); const adv = o.tailor ? 0 : num(f.adv.value);
    if (o.tailor && (!num(f.hours.value) || num(f.hours.value) > 500 * o.qty || !total() || total() > 1e6 * o.qty)) return $('.err', d).textContent = t('quoteNeed');
    if (ships && (f.fee.value.trim() === '' || fee() > 20000)) { f.fee.focus(); return $('.err', d).textContent = t('feeNeed'); }
    if (adv > total() + fee()) return $('.err', d).textContent = t('tooMuch');
    if (o.tailor) { o.total = total(); o.hours = num(f.hours.value); o.quoted = true; }
    o.status = 'accepted'; if (ships) o.fee = fee();
    if (!o.tailor) addKhata(o, adv);
    save(); toast(o.tailor ? 'quoteOk' : 'accepted'); render(); tellBuyer(id);
  };
}
// A written record of the cloth protects both sides from a later argument
function markCloth(id) {
  const o = db.orders.find(x => x.id === id), d = dialog(`<h2>${t('markCloth')}</h2><p>${t('markClothP')}</p><form id="clo" novalidate>${field('cloth', 'clothQ', { type: 'text', len: 60, attr: `placeholder="${t('clothEg')}"` })}${advField(o)}<p class="err" role="alert"></p><div class="row"><button class="btn">${t('save')}</button><button type="button" class="btn ghost" data-close>${t('close')}</button></div></form>`);
  $('#clo', d).onsubmit = e => {
    e.preventDefault(); const cloth = cut(e.target.cloth.value, 60);
    if (!cloth) return $('.err', d).textContent = t('need');
    const adv = num(e.target.adv.value);
    if (adv > grand(o)) return $('.err', d).textContent = t('tooMuch');
    o.cloth = cloth; o.status = 'cloth'; addKhata(o, adv); save(); toast('clothOk'); render(); tellBuyer(id);
  };
}
function markSent(id) {
  const o = db.orders.find(x => x.id === id), done = () => { o.status = 'sent'; save(); toast('sentOk'); render(); tellBuyer(id); };
  if (o.ship === 'pickup' || o.ship === 'rider') return done();
  const d = dialog(`<h2>${t('markSent')}</h2><p>${t('markSentP')}</p><form id="snt" novalidate>${field('courier', 'courierName', { type: 'text', len: 30, opt: 1 })}${field('track', 'trackOpt', { type: 'text', len: 30, opt: 1, attr: 'dir="ltr" autocomplete="off"' })}<div class="row"><button class="btn">${t('markSent')}</button><button type="button" class="btn ghost" data-close>${t('close')}</button></div></form>`);
  $('#snt', d).onsubmit = e => { e.preventDefault(); o.courier = cut(e.target.courier.value, 30); o.track = trackCode(e.target.track.value); done(); };
}
const trackCode = s => String(s ?? '').replace(/[^\w-]/g, '').slice(0, 30);
// Before closing an order, ask whether the rest of the money arrived
function completeOrder(id) {
  const o = db.orders.find(x => x.id === id), k = db.khata.find(x => x.id === 'K' + id), left = k ? leftOf(k) : 0;
  if (left <= 0) return setOrder(id, 'done', 'completed');
  const d = dialog(`<h2>${t('done')}</h2><p>${t('restQ', { x: rs(left) })}</p><div class="row"><button class="btn" id="paid">${t('restYes')}</button><button class="btn ghost" id="later">${t('restNo')}</button></div><p class="muted small">${t('restHelp')}</p>`);
  $('#paid', d).onclick = () => { k.pays.push({ amt: left, on: day() }); setOrder(id, 'done', 'completed'); };
  $('#later', d).onclick = () => setOrder(id, 'done', 'completed');
}
const productsHTML = () => { const l = db.products.filter(p => p.seller === me()); return `<button class="btn" data-act="add">${icon('plus')}${t('addP')}</button>${l.length ? `<div class="list">${l.map(p => `<article class="item pi"><span class="pic">${art(p)}</span><div><h2>${say(p.title)}</h2><p><b>${rs(p.price)}</b></p><p class="muted small">${rs(realHourly(p.price, p))} ${t('perHour')}</p></div><div class="row"><button class="btn sm" data-act="share" data-id="${p.id}">${t('share')}</button><button class="btn ghost sm" data-act="edit" data-id="${p.id}">${t('edit')}</button><button class="btn text sm" data-act="del" data-id="${p.id}">${t('del')}</button></div></article>`).join('')}</div>` : `<p class="empty-note">${t('noProducts')}</p>`}`; };

function productForm(p, isNew) {
  let photo = p.photo;
  const d = dialog(`<h2>${t(isNew ? 'addP' : 'editP')}</h2><form id="pf">${field('title', 'title', { type: 'text', v: tx(p.title) })}<div class="grid">
    ${pick('shape', 'what', ITEMS, p.shape)}${pick('craft', 'craft', CRAFTS, p.craft)}
    <div class="grid own">${field('what', 'whatOwn', { type: 'text', len: 40, v: p.what, attr: `placeholder="${t('whatEg')}"` })}${field('kind', 'kindOwn', { type: 'text', len: 40, v: p.kind, attr: `placeholder="${t('kindEg')}"` })}</div>
    ${field('mat', 'matCost', { v: p.mat, unit: 'rs' })}${field('extra', 'extraS', { v: p.extra, unit: 'rs' })}${field('hours', 'hoursS', { v: p.hours, unit: 'hrs', min: 0.25, max: 500 })}${field('rate', 'rateS', { v: p.rate, unit: 'rs', min: 1 })}
    ${field('price', 'price', { v: p.price, unit: 'rs', min: 1 })}${field('days', 'daysL', { v: p.days, min: 1, step: 1, max: 120 })}</div>
    <p class="muted small" id="th">${t('tailorHelp')}</p>
    <p id="pw" aria-live="polite"></p>
    <label class="f"><span>${t('photo')}</span><input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label><p class="muted small">${t('photoHelp')}</p>
    <div class="row"><button class="btn">${t('save')}</button><button type="button" class="btn ghost" data-close>${t('close')}</button></div></form>`);
  const f = $('#pf', d), read = () => ({ mat: num(f.mat.value), extra: num(f.extra.value), hours: num(f.hours.value), rate: num(f.rate.value), price: num(f.price.value) });
  const warn = () => { const v = read(), h = realHourly(v.price, v), low = h < v.rate; $('#pw', d).className = low ? 'warn' : 'ok'; $('#pw', d).innerHTML = v.hours ? t(h <= 0 ? 'warnLoss' : low ? 'warnP' : 'okP', { x: rs(h), y: rs(Math.ceil(fairMin(v))) }) : ''; };
  f.oninput = warn; warn();
  // "Something else" opens boxes where she types her own item and craft
  const own = () => { for (const [box, on] of [[f.what, f.shape.value === 'thing'], [f.kind, f.craft.value === 'otherCraft']]) { box.disabled = !on; box.closest('.f').hidden = !on; } $('.own', f).hidden = f.what.disabled && f.kind.disabled; $('#th', f).hidden = f.shape.value !== 'tailor'; };
  // A new product's name follows the item until she writes her own name
  const name = f.elements.title, auto = () => f.shape.value === 'thing' ? f.what.value : tx(itemName(f.shape.value));
  let follow = isNew;
  name.oninput = () => follow = false;
  const rename = () => { if (follow) name.value = auto(); };
  f.shape.onchange = () => { f.craft.value = CRAFT_OF[f.shape.value]; own(); rename(); };
  f.craft.onchange = own; f.what.oninput = rename;
  own(); rename();
  f.photo.onchange = async () => { const file = f.photo.files[0]; if (!file) return; try { photo = await shrink(file); } catch { f.photo.value = ''; toast('badPhoto'); } };
  f.onsubmit = e => {
    e.preventDefault(); const text = i => i.disabled ? '' : i.value.trim(), name = f.elements.title.value.trim(), what = text(f.what), kind = text(f.kind);
    if (!name || (!f.what.disabled && !what) || (!f.kind.disabled && !kind)) return toast('need');
    const before = JSON.stringify(db), title = name === tx(p.title) ? p.title : name;
    const next = { ...p, ...read(), title, shape: f.shape.value, craft: f.craft.value, what, kind, days: num(f.days.value), photo };
    if (isNew) db.products.unshift(next); else db.products[db.products.findIndex(x => x.id === p.id)] = next;
    if (!save()) { db = JSON.parse(before); return toast('full'); }
    closeDlg(); toast('saved'); location.hash === '#/mine/products' ? render() : go('#/mine/products');
  };
}
// Photos become at most 640px wide so the shop still loads on slow internet
function shrink(file) {
  return new Promise((ok, no) => {
    // Only real photos of a sane size. Redrawing also removes the hidden GPS location many phones save in a photo.
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 15e6) return no();
    const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => { if (im.width * im.height > 6e7) return no(); const k = Math.min(1, 640 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .72)); };
    im.onerror = no; im.src = u;
  });
}
function newProduct(price) {
  const p = { id: 'p' + uid(), seller: me(), title: tx(itemName(calc.item)), craft: CRAFT_OF[calc.item], shape: calc.item, pal: (db.products.length + 4) % PAL.length, mat: calcMat(), extra: calc.extra, hours: calc.hours || 1, rate: calc.rate || 150, days: 7 };
  if (price === 'fair') p.mat = calc.mat;
  p.price = price === 'fair' ? priceParts().total : Math.ceil(fairMin(p) / 10) * 10;
  productForm(p, true);
}

// Late money first, then money still owed, then settled accounts
const khataRank = k => leftOf(k) <= 0 ? 2 : k.due < day() ? 0 : 1;
function khataHTML() {
  const all = mineKhata();
  const got = all.reduce((a, k) => a + paidOf(k), 0), owed = all.reduce((a, k) => a + k.total - paidOf(k), 0), hrs = all.reduce((a, k) => a + k.hours, 0), net = all.reduce((a, k) => a + k.total - k.mat, 0);
  return `<div class="sums"><div><span>${t('got')}</span><b>${rs(got)}</b></div><div class="${owed ? 'due' : ''}"><span>${t('owed')}</span><b>${rs(owed)}</b></div><div><span>${t('realRate')}</span><b>${rs(hrs ? net / hrs : 0)}</b></div></div>
  ${all.length ? `<div class="list">${[...all].sort((a, b) => khataRank(a) - khataRank(b)).map(k => { const p = paidOf(k), left = leftOf(k), late = left > 0 && k.due < day(); return `<article class="item ${late ? 'late' : ''}"><div class="between"><h2>${say(k.who)}</h2><span class="chip ${left <= 0 ? 'done' : late ? 'declined' : 'accepted'}">${left <= 0 ? t('clear') : late ? t('late') : t('due') + ' ' + showDate(k.due)}</span></div>
    <p class="muted small">${t(k.kind)} · ${say(k.item)} · ${rs(k.hours ? (k.total - k.mat) / k.hours : 0)} ${t('perHour')}</p>
    <div class="prog" aria-hidden="true"><i style="width:${Math.min(100, p / k.total * 100)}%"></i></div><p class="small">${t('of', { a: rs(k.total), b: rs(p) })}${k.fee ? ` · ${t('withFee', { x: rs(k.fee) })}` : ''}</p>
    ${left > 0 ? `<div class="between"><b class="left">${t('owed')}: ${rs(left)}</b><div class="row"><button class="btn sm" data-act="pay" data-id="${k.id}">${t('addPay')}</button><button class="btn ghost sm" data-act="remind" data-id="${k.id}">${t('remind')}</button></div></div>` : ''}</article>`; }).join('')}</div>` : `<p class="empty-note">${t('noKhata')}</p>`}`;
}
function addPayment(id) {
  const k = db.khata.find(x => x.id === id), left = leftOf(k);
  const d = dialog(`<h2>${t('addPay')}</h2><p>${say(k.who)} · ${t('owed')}: ${rs(left)}</p><form id="pay" novalidate>${field('amt', 'amount', { v: left, unit: 'rs' })}<p class="err" role="alert"></p><div class="row"><button class="btn">${t('save')}</button><button type="button" class="btn ghost" data-close>${t('close')}</button></div></form>`);
  $('#pay', d).onsubmit = e => { e.preventDefault(); const a = num(e.target.amt.value); if (!a || a > left) return $('.err', d).textContent = t(a ? 'tooMuch' : 'need'); k.pays.push({ amt: a, on: day() }); save(); closeDlg(); toast('payAdded'); render(); };
}
function remind(id) {
  const k = db.khata.find(x => x.id === id), left = leftOf(k);
  messageBox(`السلام علیکم!\n${ur(k.item)} کے ${n2(k.total)} روپے میں سے ${n2(paidOf(k))} روپے مل چکے ہیں اور ${n2(left)} روپے باقی ہیں۔\nبراہِ کرم بقایا رقم جلد ادا کر دیں۔ شکریہ`, 'msgH', { to: phoneOf(db.orders.find(o => 'K' + o.id === id)?.contact) });
}
