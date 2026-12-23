// Public shop, product page, order request and order tracking
let filter = { q: '', craft: 'all', city: 'allCities' };
const productCard = p => { const s = sellerOf(p); return `<a class="good" href="#/p/${esc(p.id)}"><span class="pic">${art(p)}<span class="by">${t('byHand', { h: h1(p.hours) })}</span></span><span class="gt">${say(p.title)}</span><span class="gs">${say(s.name)}${lang === 'ur' ? '،' : ','} ${t(s.city)}</span><b>${rs(p.price)}</b><span class="gs">${t('days', { n: p.days })}</span></a>`; };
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
  return db.products.find(p => p.id === id && p.price === num(o.p)) || { id, seller: safeId(o.s), ...(Object.hasOwn(SELLERS, safeId(o.s)) ? {} : { sn: cut(o.n, 40) || 'Maker', sy: oneOf(o.y, CITIES) }), title: cut(o.t, 60), craft: oneOf(o.c, CRAFTS), shape: oneOf(o.h, ITEMS), what: cut(o.w, 40), kind: cut(o.k, 40), pal: num(o.a) % PAL.length | 0, mat: num(o.m), extra: num(o.e), hours: num(o.o), rate: num(o.r), price: num(o.p), days: num(o.d) || 7 };
}
const productLink = p => linkTo('s', { n: ur(sellerOf(p).name), y: sellerOf(p).city, i: p.id, t: ur(p.title), s: p.seller, c: p.craft, h: p.shape, w: p.what, k: p.kind, a: p.pal, o: p.hours, p: p.price, d: p.days });
const shareProduct = id => { const p = db.products.find(x => x.id === id); messageBox(`${ur(p.title)}\nقیمت: ${n2(p.price)} روپے۔ ہاتھ کا کام، ${h1(p.hours)} گھنٹے کی محنت۔\nتصویر دیکھیں اور آرڈر کریں:\n${productLink(p)}`, 'shareH'); };
const orderLink = o => linkTo('o', { i: o.id, p: o.pid, t: ur(o.title), s: o.seller, b: cut(o.buyer, 40), c: o.contact, z: o.size, q: o.qty, d: o.by, n: cut(o.note, 140), a: o.total, h: o.hours });
const sendOrder = id => { const o = db.orders.find(x => x.id === id); messageBox(`السلام علیکم!\nمیں ${ur(o.title)} کا آرڈر دینا چاہتی/چاہتا ہوں۔ تعداد: ${o.qty}، کل: ${n2(o.total)} روپے۔\nآرڈر کھولیں:\n${orderLink(o)}`, 'orderMsgH'); };

function productView(p) {
  if (!p) return `<section class="wrap page"><p class="empty-note">${t('none')}</p><a href="#/shop">${t('back')}</a></section>`;
  // Costs and profit are her private information: only the owner sees them
  const owner = session.maker && !p.sn && p.seller === session.user.id;
  // If she priced below her full rate, show what is really left for labour
  const left = Math.max(0, p.price - p.mat - p.extra), labour = Math.min(left, p.hours * p.rate), s = sellerOf(p), me = session.buyer ? session.user : null;
  return `<section class="wrap page"><a class="backl" href="#/shop">${t('back')}</a><div class="prod">
    <div><div class="pic big-pic">${art(p)}</div>${photoCredit(p)}</div>
    <div><h1>${say(p.title)}</h1><p class="muted">${p.sn ? say(s.name) : `<a href="#/m/${esc(p.seller)}">${say(s.name)}</a>`}${lang === 'ur' ? '،' : ','} ${t(s.city)} · ${p.what && p.what !== tx(p.title) ? say(p.what) + ' · ' : ''}${craftName(p)}</p><p class="pp">${rs(p.price)}</p><p class="muted">${t('days', { n: p.days })}</p>
      ${owner ? `<div class="tag plain"><p class="lead">${t('where')}</p>${bar([[t('matCost'), p.mat, 'm'], [t('extraS'), p.extra, 'x'], [t('work', { h: h1(p.hours) }), labour, 'l'], [t('profit'), left - labour, 'p']])}<p class="count">${t('maker', { p: Math.round(left / p.price * 100) })}</p></div>` : `<div class="tag plain"><p class="lead">${t('byHand', { h: h1(p.hours) })}</p>${stitches(p.hours, 0).replace('stitches', 'stitches gold')}<p class="count">${t(['embroidery', 'stitching', 'mirror'].includes(p.craft) ? 'oneStitch' : 'oneBar')} ${t('direct')}</p></div>`}
      <p class="safe">${icon('lock')}<span>${t('privacy')}</span></p></div></div>
    <form id="order" class="card order"><h2>${t('orderH')}</h2><div class="grid">
      ${field('name', 'name', { type: 'text', len: 40, v: tx(me?.name) })}${field('contact', 'contact', { type: 'text', v: me?.contact })}
      <label class="f"><span>${t('size')}</span><span class="box"><select name="size">${sizesFor(p.shape).map(x => `<option value="${x}">${sizeText(x)}</option>`).join('')}</select></span></label>
      ${field('qty', 'qty', { v: 1, min: 1, step: 1, max: 100 })}${field('by', 'by', { type: 'date', v: day(p.days + 5), attr: `min="${day(1)}"` })}${field('note', 'note', { type: 'text', len: 140, opt: 1 })}</div>
      <div class="between"><p class="tot">${t('total')} <strong id="tot">${rs(p.price)}</strong></p><button class="btn">${t('send')}</button></div><p class="muted small">${t('cod')}</p></form><button class="mini buy" id="buy" type="button"><b>${rs(p.price)}</b><span class="btn sm">${t('orderNow')}</span></button></section>`;
}
function bindProduct(p) {
  const f = $('#order'); if (!f) return;
  const buy = $('#buy');
  buy.onclick = () => f.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => buy.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top > 0), { rootMargin: '0px 0px -200px' }).observe(f);
  f.qty.oninput = () => $('#tot').innerHTML = rs(p.price * num(f.qty.value));
  f.onsubmit = e => {
    e.preventDefault();
    const d = new FormData(f), q = num(d.get('qty')), code = uid();
    if (!d.get('name').trim() || !d.get('contact').trim()) return toast('need');
    db.orders.unshift({ id: code, buyerId: session.buyer ? session.user.id : '', ...(p.sn ? { sn: p.sn, sy: p.sy } : {}), pid: p.id, title: p.title, seller: p.seller, buyer: d.get('name').trim(), contact: d.get('contact').trim(), size: d.get('size'), qty: q, by: d.get('by'), note: d.get('note').trim(), status: 'new', total: p.price * q, mat: (p.mat + p.extra) * q, hours: p.hours * q });
    save();
    dialog(`<h2>${t('sentH')}</h2><p>${t('sentP')}</p><p class="codebig"><bdi>${code}</bdi></p><div class="row"><button class="btn" data-go="${session.buyer ? '#/mine' : '#/track/' + code}">${t('see')}</button><button class="btn ghost" data-go="#/shop">${t('back')}</button></div><p class="hint">${t('toMakerP')}</p><button class="btn ghost full" data-act="send-order" data-id="${code}">${t('toMaker')}</button>`);
  };
}
const stepsHTML = o => o.status === 'declined' ? '' : `<ol class="steps">${['new', 'accepted', 'done'].map((s, i) => `<li class="${i <= ['new', 'accepted', 'done'].indexOf(o.status) ? 'y' : ''}">${t('step_' + s)}</li>`).join('')}</ol>`;
const sizeText = s => s === 'custom' || s === 'std' ? t(s) : esc(s);
function trackView(code) {
  const o = code && db.orders.find(x => x.id === code.toUpperCase());
  return `${head(t('trackH'))}<section class="wrap page narrow"><form id="track" class="card inline">${field('code', 'code', { type: 'text', len: 8, v: code || '', attr: 'dir="ltr" autocomplete="off"' })}<button class="btn">${t('find')}</button></form>
  ${o ? `<div class="tag plain"><p class="chip ${o.status}">${t('st_' + o.status)}</p><h2>${say(o.title)}</h2>${stepsHTML(o)}<ul class="facts"><li><span>${t('size')}</span><b>${sizeText(o.size)}</b></li><li><span>${t('qty')}</span><b class="n">${o.qty}</b></li><li><span>${t('by')}</span><b>${showDate(o.by)}</b></li><li><span>${t('total')}</span><b>${rs(o.total)}</b></li></ul>${o.status === 'new' ? `<button class="btn ghost sm" data-act="send-order" data-id="${esc(o.id)}">${t('toMaker')}</button>` : ''}</div>` : code ? `<p class="empty-note">${t('notFound')}</p>` : ''}</section>`;
}
function bindTrack() { $('#track').onsubmit = e => { e.preventDefault(); go('#/track/' + encodeURIComponent(e.target.code.value.trim().toUpperCase())); }; }
