// Public shop, product page, order request and order tracking
let filter = { q: '', craft: 'all', city: 'allCities' };
// Tailoring time depends on the design, so the shop shows only a starting price for a simple one
const priceText = p => p.shape === 'tailor' ? t('from', { x: rs(p.price) }) : rs(p.price);
const totalFact = o => `<li><span>${t(o.tailor && !o.quoted ? 'startPrice' : 'total')}</span><b>${rs(o.total)}</b></li>${o.tailor && o.quoted ? `<li><span>${t('designHours')}</span><b class="n">${h1(o.hours)}</b></li>` : ''}`;
const daysText = p => t(p.shape === 'tailor' ? 'daysCloth' : 'days', { n: p.days });
const productCard = p => { const s = sellerOf(p); return `<a class="good" href="#/p/${esc(p.id)}"><span class="pic">${art(p)}<span class="by">${t(p.shape === 'tailor' ? 'byHandS' : 'byHand', { h: h1(p.hours) })}</span></span><span class="gt">${say(p.title)}</span><span class="gs">${say(s.name)}${lang === 'ur' ? '،' : ','} ${t(s.city)}</span><b>${priceText(p)}</b><span class="gs">${daysText(p)}</span></a>`; };
// Every shop this browser knows: the samples and the owners registered here
const allShops = () => [...Object.keys(SELLERS), ...db.users.filter(u => u.role === 'maker' && !Object.hasOwn(SELLERS, u.id)).map(u => u.id)].map(id => ({ id, ...(({ name, city }) => ({ name, city }))(sellerOf({ seller: id })), goods: db.products.filter(p => p.seller === id) }));
const shopCrafts = s => [...new Set(s.goods.map(craftName))].join(lang === 'ur' ? '، ' : ', ');
// Search reads both languages, and treats Arabic and Urdu forms of a letter as the same
const plainText = v => String(v).toLowerCase().normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/ي|ى/g, 'ی').replace(/ك/g, 'ک').replace(/ہ|ه|ۀ|ة/g, 'ہ').replace(/’/g, "'");
const both = v => v && typeof v === 'object' ? `${v.ur} ${v.en}` : v || '';
const wordsOf = p => [both(p.title), p.what, p.kind, ...T[p.craft], ...T[p.shape]].join(' ');
const hit = text => { const x = plainText(text); return plainText(filter.q).split(/\s+/).every(w => x.includes(w)); };
const inCity = c => filter.city === 'allCities' || c === filter.city, inCraft = p => filter.craft === 'all' || p.craft === filter.craft;
const findGoods = () => db.products.filter(p => { const s = sellerOf(p); return inCraft(p) && inCity(s.city) && hit(`${wordsOf(p)} ${both(s.name)} ${T[s.city].join(' ')}`); });
const findShops = () => allShops().filter(s => inCity(s.city) && (filter.craft === 'all' || s.goods.some(inCraft)) && hit(`${both(s.name)} ${T[s.city].join(' ')} ${s.goods.map(wordsOf).join(' ')}`));
const shopCard = s => `<a class="shopc" href="#/m/${esc(s.id)}"><span class="trio">${s.goods.slice(0, 3).map(p => `<span class="pic">${art(p)}</span>`).join('') || icon('shop')}</span><span class="gt">${say(s.name)}</span><span class="gs">${t(s.city)} · ${t('nGoods', { n: s.goods.length })}</span><span class="gs">${shopCrafts(s)}</span></a>`;
function resultsHTML(shops) {
  const g = findGoods(), m = findShops(), l = shops ? m : g;
  return `<nav class="sub"><a href="#/shop" ${shops ? '' : 'aria-current="page"'}>${t('products')} <span class="n">(${g.length})</span></a><a href="#/shops" ${shops ? 'aria-current="page"' : ''}>${t('shops')} <span class="n">(${m.length})</span></a></nav>
  <div class="${shops ? 'shops' : 'goods'}">${l.length ? l.map(shops ? shopCard : productCard).join('') : `<p class="empty-note">${t('none')}</p>`}</div>`;
}
function shopView(shops) {
  return `${head(t('shopH'), t('shopP'), `<a class="btn ghost sm" href="#/track">${t('track')}</a>`)}<section class="wrap page">
  <form id="filter" role="search"><label class="box find">${icon('search')}<input type="search" name="q" maxlength="60" value="${esc(filter.q)}" placeholder="${t('searchEg')}" aria-label="${t('search')}" autocomplete="off" enterkeyhint="search"></label>
  <div class="filters"><div class="seg wide">${['all', ...CRAFTS].map(k => `<label><input type="radio" name="craft" value="${k}" ${filter.craft === k ? 'checked' : ''}><span>${t(k)}</span></label>`).join('')}</div>
  <span class="box"><select name="city" aria-label="${t('city')}">${options(['allCities', ...CITIES], filter.city)}</select></span></div></form>
  <div id="results">${resultsHTML(shops)}</div></section>`;
}
function bindShop(shops) {
  const f = $('#filter');
  f.oninput = e => { filter[e.target.name] = e.target.value.trim(); $('#results').innerHTML = resultsHTML(shops); };
  f.onsubmit = e => { e.preventDefault(); f.q.blur(); };
}
// One shop and everything it sells
function makerView(id) {
  const s = allShops().find(x => x.id === id);
  if (!s) return `<section class="wrap page"><p class="empty-note">${t('noShop')}</p><a href="#/shops">${t('backShops')}</a></section>`;
  return `${head(say(s.name), `${t(s.city)}${s.goods.length ? ' · ' + shopCrafts(s) : ''}`)}<section class="wrap page"><a class="backl" href="#/shops">${t('backShops')}</a>
  ${s.goods.length ? `<div class="goods">${s.goods.map(productCard).join('')}</div>` : `<p class="empty-note">${t('shopEmpty')}</p>`}<p class="safe">${icon('lock')}<span>${t('privacy')}</span></p></section>`;
}

// A product opened from a shared link. Everything in a link is checked before use.
function sharedProduct(code) {
  const o = unpack(code); if (!o || !num(o.p) || !num(o.o)) return null;
  const id = safeId(o.i);
  return db.products.find(p => p.id === id && p.price === num(o.p)) || { id, linked: true, seller: safeId(o.s), ...(Object.hasOwn(SELLERS, safeId(o.s)) ? {} : { sn: cut(o.n, 40) || 'Maker', sy: oneOf(o.y, CITIES) }), title: cut(o.t, 60), craft: oneOf(o.c, CRAFTS), shape: oneOf(o.h, ITEMS), what: cut(o.w, 40), kind: cut(o.k, 40), pal: num(o.a) % PAL.length | 0, mat: 0, extra: 0, hours: cap(o.o, 500), rate: 0, price: cap(o.p, 1e6), days: cap(o.d, 120) || 7 };
}
const productLink = p => linkTo('s', { n: ur(sellerOf(p).name), y: sellerOf(p).city, i: p.id, t: ur(p.title), s: p.seller, c: p.craft, h: p.shape, w: p.what, k: p.kind, a: p.pal, o: p.hours, p: p.price, d: p.days });
const shareProduct = id => { const p = db.products.find(x => x.id === id); messageBox(`${ur(p.title)}\n${p.shape === 'tailor' ? `کپڑا آپ کا، سلائی میری۔ سادہ ڈیزائن ${n2(p.price)} روپے سے شروع۔` : `قیمت: ${n2(p.price)} روپے۔ ہاتھ کا کام، ${h1(p.hours)} گھنٹے کی محنت۔`}\nتصویر دیکھیں اور آرڈر کریں:`, 'shareH', { link: productLink(p) }); };
const orderLink = o => linkTo('o', { i: o.id, p: o.pid, t: ur(o.title), s: o.seller, b: cut(o.buyer, 40), c: o.contact, z: o.size, v: o.ship, y: o.to, q: o.qty, d: o.by, n: cut(o.note, 300), j: o.tailor ? 1 : undefined, a: o.total, h: o.hours, x: o.key });
// WhatsApp opens the shop's own chat when its number was registered on this phone
const makerChat = o => { const to = db.users.find(u => u.id === o.seller && !o.sn)?.phone || ''; return { to, note: to ? 'waTo' : o.sn ? 'waPick' : 'waNone' }; };
const sendOrder = id => { const o = db.orders.find(x => x.id === id); messageBox(`السلام علیکم!\n${o.tailor ? `میں آپ سے سلائی کروانا چاہتی/چاہتا ہوں: ${ur(o.title)}۔ کپڑا میرا ہوگا۔ ڈیزائن: ${cut(o.note, 300)}۔ ڈیزائن دیکھ کر قیمت بتا دیں۔` : `میں ${ur(o.title)} کا آرڈر دینا چاہتی/چاہتا ہوں۔`} تعداد: ${o.qty}${o.tailor ? '' : `، کل: ${n2(o.total)} روپے`}۔${o.ship ? ` ڈیلیوری: ${T[o.ship][0]}، ${T[o.to][0]}۔` : ''}\nآرڈر کھولیں:`, 'orderMsgH', { link: orderLink(o), ...makerChat(o) }); };

function productView(p) {
  if (!p) return `<section class="wrap page"><p class="empty-note">${t('none')}</p><a href="#/shop">${t('back')}</a></section>`;
  // Costs and profit are her private information: only the owner sees them
  const owner = session.maker && !p.sn && p.seller === session.user.id;
  // If she priced below her full rate, show what is really left for labour
  const left = Math.max(0, p.price - p.mat - p.extra), labour = Math.min(left, p.hours * p.rate), s = sellerOf(p), me = session.buyer ? session.user : null;
  return `<section class="wrap page"><a class="backl" href="#/shop">${t('back')}</a><div class="prod">
    <div><div class="pic big-pic">${art(p)}</div>${photoCredit(p)}</div>
    <div><h1>${say(p.title)}</h1><p class="muted">${p.sn ? say(s.name) : `<a href="#/m/${esc(p.seller)}">${say(s.name)}</a>`}${lang === 'ur' ? '،' : ','} ${t(s.city)} · ${p.what && p.what !== tx(p.title) ? say(p.what) + ' · ' : ''}${craftName(p)}</p><p class="pp">${priceText(p)}</p>${p.linked ? `<p class="warn">${t('linked')}</p>` : ''}<p class="muted">${daysText(p)}</p>${p.shape === 'tailor' ? `<p class="ok">${t('tailorT')}</p>` : ''}
      ${owner ? `<div class="tag plain"><p class="lead">${t('where')}</p>${bar([[t('matCost'), p.mat, 'm'], [t('extraS'), p.extra, 'x'], [t('work', { h: h1(p.hours) }), labour, 'l'], [t('profit'), left - labour, 'p']])}<p class="count">${t('maker', { p: Math.round(left / p.price * 100) })}</p></div>` : `<div class="tag plain"><p class="lead">${t(p.shape === 'tailor' ? 'byHandT' : 'byHand', { h: h1(p.hours) })}</p>${stitches(p.hours, 0).replace('stitches', 'stitches gold')}<p class="count">${t(['embroidery', 'stitching', 'mirror'].includes(p.craft) ? 'oneStitch' : 'oneBar')} ${t('direct')}</p></div>`}
      <p class="safe">${icon('lock')}<span>${t('privacy')}</span></p></div></div>
    ${owner ? `<div class="card order"><p>${t('ownP')}</p><a class="btn" href="#/mine/products">${t('products')}</a></div></section>` : `<form id="order" class="card order"><h2>${t('orderH')}</h2>${session.on ? '' : `<p class="muted small" style="margin-bottom:.8rem">${t('orderNeeds')}</p>`}<div class="grid">
      ${field('name', 'name', { type: 'text', len: 40, v: tx(me?.name) })}${field('contact', 'contact', { type: 'text', v: me?.contact })}
      <label class="f"><span>${t('size')}</span><span class="box"><select name="size">${sizesFor(p.shape).map(x => `<option value="${x}">${sizeText(x)}</option>`).join('')}</select></span></label>
      ${field('qty', 'qty', { v: 1, min: 1, step: 1, max: 100 })}${field('by', 'by', { type: 'date', v: day(p.days + 5), attr: `min="${day(1)}"` })}${field('note', p.shape === 'tailor' ? 'noteT' : 'note', { type: 'text', len: 300, opt: p.shape !== 'tailor' })}
      ${pick('to', 'yourCity', ['chooseCity', ...CITIES, 'otherCity'], 'chooseCity')}
      <fieldset class="f shipf"><legend>${t(p.shape === 'tailor' ? 'shipQT' : 'shipQ')}</legend><div class="seg">${SHIPS.map(k => `<label><input type="radio" name="ship" value="${k}" ${k === 'courier' ? 'checked' : ''}><span>${t(k)}</span></label>`).join('')}</div><p class="muted small" id="shipT" aria-live="polite"></p></fieldset></div>
      <div class="between"><p class="tot">${t(p.shape === 'tailor' ? 'startPrice' : 'total')} <strong id="tot">${rs(p.price)}</strong></p><button class="btn" ${session.on ? '' : 'formnovalidate'}>${t(session.on ? 'send' : 'loginSend')}</button></div><p class="muted small">${t('cod')}</p></form><button class="mini buy" id="buy" type="button"><b>${priceText(p)}</b><span class="btn sm">${t('orderNow')}</span></button></section>`}`;
}
function bindProduct(p) {
  const f = $('#order'), kept = session.on && draft?.hash === location.hash ? draft.data : null;
  if (session.on) draft = null;
  if (!f) return;
  const buy = $('#buy');
  buy.onclick = () => f.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => buy.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top > 0), { rootMargin: '0px 0px -200px' }).observe(f);
  // A rider can only be chosen when buyer and maker are in the same city
  const rider = $('[value=rider]', f), home = sellerOf(p).city;
  const ship = () => {
    rider.disabled = f.to.value !== home;
    if (rider.disabled && rider.checked) $('[value=courier]', f).checked = true;
    $('#shipT').textContent = `${t(f.ship.value + 'T')} ${rider.disabled ? t('riderCity', { c: t(home) }) : ''}`;
  };
  if (kept) {
    // Her own account fills the name and contact; the rest is what was typed before the login
    for (const k of ['size', 'qty', 'by', 'note', 'to', ...(session.buyer ? [] : ['name', 'contact'])]) if (kept[k]) f.elements[k].value = kept[k];
    ship(); const way = $(`[value=${oneOf(kept.ship, SHIPS)}]`, f); if (!way.disabled) way.checked = true;
    $('#tot').innerHTML = rs(p.price * num(f.qty.value)); toast('orderBack'); setTimeout(() => f.scrollIntoView());
  }
  f.onchange = ship; ship();
  f.qty.oninput = () => $('#tot').innerHTML = rs(p.price * num(f.qty.value));
  f.onsubmit = e => {
    e.preventDefault();
    const d = new FormData(f), q = Math.max(1, Math.round(cap(d.get('qty'), 100))), code = uid();
    // Without a login, go to the login page at once, even if the form is still empty
    if (!session.on) { draft = { hash: location.hash, data: Object.fromEntries(d) }; timedOut = false; return go('#/mine'); }
    if (!d.get('name').trim() || !d.get('contact').trim()) return toast('need');
    if (!contactOk(d.get('contact'))) { f.contact.focus(); return toast('contactBad'); }
    if (d.get('to') === 'chooseCity') { f.to.focus(); return toast('chooseCity'); }
    // Show the whole order once more. Nothing is saved until the buyer confirms.
    const tail = p.shape === 'tailor', note = cut(d.get('note'), 300), row = (k, v) => `<li><span>${t(k)}</span><b>${v}</b></li>`;
    const box = dialog(`<h2>${t('confirmH')}</h2><p>${say(p.title)} · ${say(sellerOf(p).name)}</p><ul class="facts">${row('size', sizeText(d.get('size')))}${row('qty', `<bdi class="n">${q}</bdi>`)}${row('by', showDate(d.get('by')))}${row('delivery', `${t(d.get('ship'))} · ${t(d.get('to'))}`)}${row(tail ? 'startPrice' : 'total', rs(p.price * q))}</ul><p class="small" style="overflow-wrap:anywhere">${t('contact1')}: ${say(cut(d.get('contact'), 60))}</p>${note ? `<p class="small" style="overflow-wrap:anywhere">${say(note)}</p>` : ''}<p class="muted small">${t('confirmP')}</p><div class="row"><button class="btn" data-yes>${t('confirmYes')}</button><button class="btn ghost" data-close>${t('confirmNo')}</button></div>`);
    $('[data-yes]', box).onclick = () => { if (session.on) place(); };
    const place = () => {
      db.orders.unshift({ id: code, key: newKey(), buyerId: session.buyer ? session.user.id : '', ...(p.sn ? { sn: p.sn, sy: p.sy } : {}), pid: p.id, title: p.title, seller: p.seller, buyer: cut(d.get('name'), 40), contact: cut(d.get('contact'), 60), size: d.get('size'), ship: oneOf(d.get('ship'), SHIPS), to: d.get('to'), qty: q, by: d.get('by'), note: cut(d.get('note'), 300), ...(p.shape === 'tailor' ? { tailor: true } : {}), status: 'new', total: p.price * q, mat: (p.mat + p.extra) * q, hours: p.hours * q });
      if (!save()) { closeDlg(); return db.orders.shift(); }
      dialog(`<h2>${t('sentH')}</h2><p>${t('sentP')}</p><p class="codebig"><bdi>${code}</bdi></p><div class="row"><button class="btn" data-go="${session.buyer ? '#/mine' : '#/track/' + code}">${t('see')}</button><button class="btn ghost" data-go="#/shop">${t('back')}</button></div><p class="hint">${t('toMakerP')}</p><button class="btn ghost full" data-act="send-order" data-id="${code}">${t('toMaker')}</button>`);
    };
  };
}
const STEPS = ['new', 'accepted', 'sent', 'done'];
// "Sent" means "ready to collect" when the buyer picks it up
// Tailoring has one more step: her customer's cloth must arrive first
const stepsOf = o => o.tailor ? ['new', 'accepted', 'cloth', 'sent', 'done'] : STEPS;
const stateKey = (pre, o, s = o.status) => o.tailor && s === 'accepted' ? (pre === 'st_' ? 'st_waitcloth' : 'step_quote') : pre + (s === 'sent' && o.ship === 'pickup' ? 'ready' : s);
const stepsHTML = o => o.status === 'declined' ? '' : `<ol class="steps">${stepsOf(o).map((s, i) => `<li class="${i <= stepsOf(o).indexOf(o.status) ? 'y' : ''}">${t(stateKey('step_', o, s))}</li>`).join('')}</ol>`;
// The delivery charge stays apart from the price, so it never touches her pay
const grand = o => o.total + (o.fee || 0);
const shipFacts = o => `${o.cloth ? `<li><span>${t('clothGot')}</span><b>${say(o.cloth)}</b></li>` : ''}${o.ship ? `<li><span>${t('delivery')}</span><b>${t(o.ship)} · ${t(o.to)}</b></li>` : ''}${o.fee ? `<li><span>${t('fee')}</span><b>${rs(o.fee)}</b></li><li><span>${t('grand')}</span><b>${rs(grand(o))}</b></li>` : ''}${o.track || o.courier ? `<li><span>${t('trackNo')}</span><b>${o.courier ? say(o.courier) : ''} <bdi class="n">${esc(o.track || '')}</bdi></b></li>` : ''}`;
// What was paid: from the khata on this phone, or from the maker's reply link
const paidFor = o => { const k = db.khata.find(x => x.id === 'K' + o.id); return k ? paidOf(k) : o.paid; };
const payFacts = o => { const p = paidFor(o); return p == null ? '' : `<li><span>${t('youPaid')}</span><b>${rs(p)}</b></li><li><span>${t('youOwe')}</span><b>${rs(Math.max(0, grand(o) - p))}</b></li>`; };
const sizeText = s => ['custom', 'std', 'sampleSuit'].includes(s) ? t(s) : esc(s);
function trackView(code) {
  const o = code && db.orders.find(x => x.id === code.toUpperCase());
  return `${head(t('trackH'))}<section class="wrap page narrow"><form id="track" class="card inline">${field('code', 'code', { type: 'text', len: 8, v: code || '', attr: 'dir="ltr" autocomplete="off"' })}<button class="btn">${t('find')}</button></form>
  ${o ? `<div class="tag plain"><p class="chip ${o.status}">${t(stateKey('st_', o))}</p><h2>${say(o.title)}</h2>${stepsHTML(o)}<ul class="facts"><li><span>${t('size')}</span><b>${sizeText(o.size)}</b></li><li><span>${t('qty')}</span><b class="n">${o.qty}</b></li><li><span>${t('by')}</span><b>${showDate(o.by)}</b></li>${totalFact(o)}${shipFacts(o)}${payFacts(o)}</ul>${o.status === 'new' ? `<button class="btn ghost sm" data-act="send-order" data-id="${esc(o.id)}">${t('toMaker')}</button>` : ''}</div>` : code ? `<p class="empty-note">${t('notFound')}</p>` : ''}</section>`;
}
function bindTrack() { $('#track').onsubmit = e => { e.preventDefault(); go('#/track/' + encodeURIComponent(e.target.code.value.trim().toUpperCase())); }; }
