// The maker's private area: orders, products and khata
const paidOf = k => k.pays.reduce((a, p) => a + p.amt, 0);
const loginView = () => `<section class="wrap page narrow"><h1>${t('loginH')}</h1><p class="muted">${t('loginP')}</p><form id="login" class="card">${field('user', 'user', { type: 'text', attr: 'dir="ltr" autocomplete="username" autocapitalize="none"' })}${field('pin', 'pin', { type: 'password', len: 4, attr: 'dir="ltr" inputmode="numeric" autocomplete="off"' })}<p class="err" id="lerr" role="alert"></p><button class="btn full">${t('login')}</button><button type="button" class="btn text full" id="demo">${t('demoFill')}</button></form><p class="safe">${icon('lock')}<span>${t('shared')}</span></p></section>`;
function bindLogin() {
  const f = $('#login');
  $('#demo').onclick = () => { f.user.value = 'saima'; f.pin.value = '1234'; };
  f.onsubmit = e => { e.preventDefault(); if (f.user.value.trim().toLowerCase() === 'saima' && f.pin.value === '1234') { session.set(true); render(); } else $('#lerr').textContent = t('badLogin'); };
}
const mineOrders = () => db.orders.filter(o => o.seller === 'saima');
function studioView(tab = 'orders') {
  const fresh = mineOrders().filter(o => o.status === 'new').length;
  return `<section class="wrap page"><div class="between"><h1>${t('hello')}</h1><button class="btn ghost sm" id="out">${t('logout')}</button></div>
  <nav class="sub">${['orders', 'products', 'khata'].map(k => `<a href="#/mine/${k}" ${k === tab ? 'aria-current="page"' : ''}>${t(k)}${k === 'orders' && fresh ? ` <em class="n">${fresh}</em>` : ''}</a>`).join('')}</nav>
  ${{ orders: ordersHTML, products: productsHTML, khata: khataHTML }[tab]()}</section>`;
}
const rank = { new: 0, accepted: 1, done: 2, declined: 3 };
const ordersHTML = () => { const l = mineOrders().sort((a, b) => rank[a.status] - rank[b.status]); return l.length ? `<div class="list">${l.map(o => `<article class="item"><div class="between"><h2>${say(o.title)}</h2><span class="chip ${o.status}">${t('st_' + o.status)}</span></div>
  <ul class="facts"><li><span>${t('buyer')}</span><b>${say(o.buyer)}</b></li><li><span>${t('size')}</span><b>${sizeText(o.size)}</b></li><li><span>${t('qty')}</span><b class="n">${o.qty}</b></li><li><span>${t('by')}</span><b>${showDate(o.by)}</b></li><li><span>${t('total')}</span><b>${rs(o.total)}</b></li><li><span>${t('perHour')}</span><b>${rs((o.total - o.mat) / o.hours)}</b></li></ul>
  <p class="muted small"><bdi>${esc(o.contact)}</bdi>${tx(o.note) ? ` · ${say(o.note)}` : ''}</p>
  ${o.status === 'new' ? `<div class="row"><button class="btn sm" data-act="accept" data-id="${o.id}">${t('accept')}</button><button class="btn ghost sm" data-act="decline" data-id="${o.id}">${t('decline')}</button></div>` : o.status === 'accepted' ? `<button class="btn ghost sm" data-act="done" data-id="${o.id}">${t('done')}</button>` : ''}</article>`).join('')}</div>` : `<p class="empty-note">${t('noOrders')}</p>`; };
function acceptOrder(id) {
  const o = db.orders.find(x => x.id === id);
  const d = dialog(`<h2>${t('acceptH')}</h2><p>${t('acceptP')}</p><form id="acc">${field('adv', 'advance', { v: 0, unit: 'rs', max: o.total })}<div class="row"><button class="btn">${t('accept')}</button><button type="button" class="btn ghost" data-close>${t('close')}</button></div></form>`);
  $('#acc', d).onsubmit = e => {
    e.preventDefault(); const adv = num(e.target.adv.value);
    o.status = 'accepted';
    db.khata.unshift({ id: 'K' + o.id, kind: 'buyer', who: o.buyer, item: o.title, total: o.total, mat: o.mat, hours: o.hours, due: o.by, pays: adv ? [{ amt: adv, on: day() }] : [] });
    save(); closeDlg(); toast('accepted'); go('#/mine/khata');
  };
}
const productsHTML = () => { const l = db.products.filter(p => p.seller === 'saima'); return `<button class="btn" data-act="add">${icon('plus')}${t('addP')}</button>${l.length ? `<div class="list">${l.map(p => `<article class="item pi"><span class="pic">${art(p)}</span><div><h2>${say(p.title)}</h2><p><b>${rs(p.price)}</b></p><p class="muted small">${rs(realHourly(p.price, p))} ${t('perHour')}</p></div><div class="row"><button class="btn ghost sm" data-act="edit" data-id="${p.id}">${t('edit')}</button><button class="btn text sm" data-act="del" data-id="${p.id}">${t('del')}</button></div></article>`).join('')}</div>` : `<p class="empty-note">${t('noProducts')}</p>`}`; };

function productForm(p, isNew) {
  let photo = p.photo;
  const d = dialog(`<h2>${t(isNew ? 'addP' : 'editP')}</h2><form id="pf">${field('title', 'title', { type: 'text', v: tx(p.title) })}<div class="grid">
    ${pick('shape', 'what', ['suit', 'dupatta', 'cushion', 'bag'], p.shape)}${pick('craft', 'craft', ['embroidery', 'stitching', 'mirror'], p.craft)}
    ${field('mat', 'matCost', { v: p.mat, unit: 'rs' })}${field('extra', 'extraS', { v: p.extra, unit: 'rs' })}${field('hours', 'hoursS', { v: p.hours, unit: 'hrs', min: 0.25, max: 500 })}${field('rate', 'rateS', { v: p.rate, unit: 'rs', min: 1 })}
    ${field('price', 'price', { v: p.price, unit: 'rs', min: 1 })}${field('days', 'daysL', { v: p.days, min: 1, step: 1, max: 120 })}</div>
    <p id="pw" aria-live="polite"></p>
    <label class="f"><span>${t('photo')}</span><input type="file" name="photo" accept="image/*"></label><p class="muted small">${t('photoHelp')}</p>
    <div class="row"><button class="btn">${t('save')}</button><button type="button" class="btn ghost" data-close>${t('close')}</button></div></form>`);
  const f = $('#pf', d), read = () => ({ mat: num(f.mat.value), extra: num(f.extra.value), hours: num(f.hours.value), rate: num(f.rate.value), price: num(f.price.value) });
  const warn = () => { const v = read(), h = realHourly(v.price, v), low = h < v.rate; $('#pw', d).className = low ? 'warn' : 'ok'; $('#pw', d).innerHTML = v.hours ? t(low ? 'warnP' : 'okP', { x: rs(h), y: rs(Math.ceil(fairMin(v))) }) : ''; };
  f.oninput = warn; warn();
  f.photo.onchange = async () => { const file = f.photo.files[0]; if (!file) return; try { photo = await shrink(file); } catch { f.photo.value = ''; toast('badPhoto'); } };
  f.onsubmit = e => {
    e.preventDefault(); const name = f.elements.title.value.trim(); if (!name) return toast('need');
    const before = JSON.stringify(db), title = name === tx(p.title) ? p.title : name;
    const next = { ...p, ...read(), title, shape: f.shape.value, craft: f.craft.value, days: num(f.days.value), photo };
    if (isNew) db.products.unshift(next); else db.products[db.products.findIndex(x => x.id === p.id)] = next;
    if (!save()) { db = JSON.parse(before); return toast('full'); }
    closeDlg(); toast('saved'); location.hash === '#/mine/products' ? render() : go('#/mine/products');
  };
}
// Photos become at most 640px wide so the shop still loads on slow internet
function shrink(file) {
  return new Promise((ok, no) => {
    const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => { const k = Math.min(1, 640 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .72)); };
    im.onerror = no; im.src = u;
  });
}
function newProduct(price) {
  const p = { id: 'p' + uid(), seller: 'saima', title: t(calc.item), craft: 'embroidery', shape: calc.item, pal: db.products.length % PAL.length, mat: calcMat(), extra: calc.extra, hours: calc.hours || 1, rate: calc.rate || 150, days: 7 };
  if (price === 'fair') p.mat = calc.mat;
  p.price = price === 'fair' ? priceParts().total : Math.ceil(fairMin(p) / 10) * 10;
  productForm(p, true);
}

function khataHTML() {
  const got = db.khata.reduce((a, k) => a + paidOf(k), 0), owed = db.khata.reduce((a, k) => a + k.total - paidOf(k), 0), hrs = db.khata.reduce((a, k) => a + k.hours, 0), net = db.khata.reduce((a, k) => a + k.total - k.mat, 0);
  return `<div class="sums"><div><span>${t('got')}</span><b>${rs(got)}</b></div><div class="${owed ? 'due' : ''}"><span>${t('owed')}</span><b>${rs(owed)}</b></div><div><span>${t('realRate')}</span><b>${rs(hrs ? net / hrs : 0)}</b></div></div>
  ${db.khata.length ? `<div class="list">${db.khata.map(k => { const p = paidOf(k), left = k.total - p, late = left > 0 && k.due < day(); return `<article class="item"><div class="between"><h2>${say(k.who)}</h2><span class="chip ${left <= 0 ? 'done' : late ? 'declined' : 'accepted'}">${left <= 0 ? t('clear') : late ? t('late') : t('due') + ' ' + showDate(k.due)}</span></div>
    <p class="muted small">${t(k.kind)} · ${say(k.item)} · ${rs(k.hours ? (k.total - k.mat) / k.hours : 0)} ${t('perHour')}</p>
    <div class="prog" aria-hidden="true"><i style="width:${Math.min(100, p / k.total * 100)}%"></i></div><p class="small">${t('of', { a: rs(k.total), b: rs(p) })}</p>
    ${left > 0 ? `<div class="between"><b class="left">${t('owed')}: ${rs(left)}</b><div class="row"><button class="btn sm" data-act="pay" data-id="${k.id}">${t('addPay')}</button><button class="btn ghost sm" data-act="remind" data-id="${k.id}">${t('remind')}</button></div></div>` : ''}</article>`; }).join('')}</div>` : `<p class="empty-note">${t('noKhata')}</p>`}`;
}
function addPayment(id) {
  const k = db.khata.find(x => x.id === id), left = k.total - paidOf(k);
  const d = dialog(`<h2>${t('addPay')}</h2><p>${say(k.who)} · ${t('owed')}: ${rs(left)}</p><form id="pay" novalidate>${field('amt', 'amount', { v: left, unit: 'rs' })}<p class="err" role="alert"></p><div class="row"><button class="btn">${t('save')}</button><button type="button" class="btn ghost" data-close>${t('close')}</button></div></form>`);
  $('#pay', d).onsubmit = e => { e.preventDefault(); const a = num(e.target.amt.value); if (!a || a > left) return $('.err', d).textContent = t(a ? 'tooMuch' : 'need'); k.pays.push({ amt: a, on: day() }); save(); closeDlg(); toast('payAdded'); render(); };
}
function remind(id) {
  const k = db.khata.find(x => x.id === id), left = k.total - paidOf(k), ur = v => typeof v === 'object' ? v.ur : v;
  messageBox(`السلام علیکم!\n${ur(k.item)} کے ${n2(k.total)} روپے میں سے ${n2(paidOf(k))} روپے مل چکے ہیں اور ${n2(left)} روپے باقی ہیں۔\nبراہِ کرم بقایا رقم جلد ادا کر دیں۔ شکریہ`);
}
