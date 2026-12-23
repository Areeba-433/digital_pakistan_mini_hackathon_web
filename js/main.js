// Screens, menus and button actions
const go = h => { location.hash === h ? render() : location.hash = h; };
function chrome(page) {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  document.title = lang === 'ur' ? 'اپنی قیمت · Apni Qeemat' : 'Apni Qeemat · اپنی قیمت';
  // Each role gets its own menu
  const links = session.buyer ? [['shop', 'navShop', 'shop'], ['track', 'navTrack', 'check'], ['mine', 'myOrders', 'mine']] : [['', 'navCheck', 'check'], ['price', 'navPrice', 'price'], ['shop', 'navShop', 'shop'], ['mine', session.on ? 'navMine' : 'login', 'mine']];
  const nav = ic => links.map(([p, k, i]) => `<a href="#/${p}" ${p === page ? 'aria-current="page"' : ''}>${ic ? icon(i) : ''}<span>${t(k)}</span></a>`).join('');
  $('#skip').textContent = t('skip');
  $('#top').innerHTML = `<div class="wrap"><a class="brand" href="${session.buyer ? '#/shop' : '#/'}"><img src="icon.svg" alt="" width="34" height="34"><span>${t('brand')}</span></a><nav>${nav()}</nav><button class="lang" id="lang" lang="${lang === 'ur' ? 'en' : 'ur'}">${t('other')}</button></div>`;
  $('#tabs').innerHTML = nav(1);
  $('#foot').innerHTML = `<div class="wrap between"><p>${t('footP')}</p></div>`;
}
let last, pending = null, draft = null;
function render() {
  // #/reset brings the sample data back before a presentation. It always asks first.
  const reset = location.hash === '#/reset'; if (reset) history.replaceState(null, '', '#/');
  const [page = '', a] = location.hash.replace(/^#\/?/, '').split('/').map(s => { try { return decodeURIComponent(s); } catch { return s; } });
  const nav = { p: 'shop', s: 'shop', shops: 'shop', m: 'shop', r: 'shop', track: session.buyer ? 'track' : 'shop', o: 'mine', join: 'mine' }[page] ?? page, m = $('#main'), tab = ['orders', 'products', 'khata'].includes(a) ? a : 'orders';
  if ($('#dlg').open) closeDlg();
  chrome(nav);
  if (page === 'price') { m.innerHTML = priceView(); bindPrice(); }
  else if (page === 'shop' || page === 'shops') { m.innerHTML = shopView(page === 'shops'); bindShop(page === 'shops'); }
  else if (page === 'm') m.innerHTML = makerView(a);
  else if (page === 'p') { const p = db.products.find(x => x.id === a); m.innerHTML = productView(p); bindProduct(p); }
  else if (page === 's') { const p = sharedProduct(a || ''); m.innerHTML = productView(p); bindProduct(p); }
  else if (page === 'r') { m.innerHTML = ''; const h = location.hash; receiveReply(a || '').then(x => { if (location.hash !== h) return; m.innerHTML = x; if ($('#track')) bindTrack(); }); }
  else if (page === 'join' && !session.on) { m.innerHTML = joinView(a === 'buyer' ? 'buyer' : 'maker'); bindJoin(); }
  else if (page === 'o') { if (session.on) m.innerHTML = session.maker ? incoming(a || '') : `<section class="wrap page narrow"><p class="empty-note">${t('makerOnly')}</p></section>`; else { m.innerHTML = loginView(); bindLogin(); } }
  else if (page === 'track') { m.innerHTML = trackView(a); bindTrack(); }
  else if (page === 'mine' || page === 'join') { if (session.on) { m.innerHTML = session.maker ? studioView(tab) : buyerView(); $('#out').onclick = () => { session.set(false); go('#/'); }; } else { m.innerHTML = loginView(); bindLogin(); } }
  else { m.innerHTML = homeView(); bindHome(); }
  if (last !== undefined && last !== location.hash && !(page === 'mine' && last.startsWith('#/mine')) && !(/^shops?$/.test(page) && /^#\/shops?$/.test(last))) { scrollTo(0, 0); m.focus({ preventScroll: true }); }
  last = location.hash;
  // Back to the order that was waiting for the login
  if (draft && page === 'mine' && session.on) return go(draft.hash);
  if (pending && page === 'mine' && session.on) { const f = pending; pending = null; session.maker ? f() : toast('makerOnly'); }
  if (reset) askReset();
}
// Actions that change her shop need a login first; we return to the task afterwards
const needLogin = fn => { if (session.maker) return fn(); if (session.on) return toast('makerOnly'); pending = fn; go('#/mine'); };
const setOrder = (id, s, msg) => { db.orders.find(o => o.id === id).status = s; save(); toast(msg); render(); };
const askReset = () => confirmBox('resetQ', () => { db = seed(); save(); store.set(TRIES, {}); session.set(false); calc = { item: 'suit', offer: 500, hours: 8, own: true, mat: 200, rate: 150, extra: 0, profit: 10, touched: false }; saveCalc(); toast('resetD'); go('#/'); });
const ACT = {
  ask: () => messageBox(askMessage()),
  sell: () => needLogin(() => newProduct()), 'sell-fair': () => needLogin(() => newProduct('fair')), take: () => needLogin(takeOffer),
  accept: acceptOrder, decline: id => setOrder(id, 'declined', 'declined'), cloth: markCloth, sent: markSent, done: completeOrder,
  add: () => newProduct(), edit: id => productForm(db.products.find(p => p.id === id)),
  del: id => confirmBox('delQ', () => { db.products = db.products.filter(p => p.id !== id); save(); toast('removed'); render(); }),
  pay: addPayment, remind, share: shareProduct, 'send-order': sendOrder, tell: tellBuyer, import: importOrder, 'new-pass': () => changePass(), 'my-number': myNumber
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act],[data-close],[data-go],[data-eye],#lang,#skip'); if (!el) return;
  if (el.id === 'lang') { lang = lang === 'ur' ? 'en' : 'ur'; store.set(KEY + '-lang', lang); render(); }
  else if (el.id === 'skip') { e.preventDefault(); $('#main').focus(); }
  else if ('eye' in el.dataset) { const i = el.parentElement.querySelector('input'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; el.textContent = t(on ? 'hide' : 'show'); }
  else if ('close' in el.dataset) closeDlg();
  else if (el.dataset.go) { closeDlg(); go(el.dataset.go); }
  else ACT[el.dataset.act](el.dataset.id);
});
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') closeDlg(); });
addEventListener('hashchange', () => { if (!/^#\/(mine|join)/.test(location.hash)) pending = null; if (draft && !/^#\/(mine|join)/.test(location.hash) && location.hash !== draft.hash) draft = null; render(); });
// Another tab (for example the buyer's) changed the data
addEventListener('storage', e => { if (e.key !== KEY) return; syncDb(); if (!$('#dlg').open && ((session.on && location.hash.startsWith('#/mine')) || location.hash.startsWith('#/track/'))) render(); });
// Never run inside another site's frame, where a hidden page could steal clicks
if (self !== top) { document.body.textContent = 'Apni Qeemat cannot be opened inside another page.'; throw new Error('framed'); }
for (const e of ['pointerdown', 'keydown', 'input', 'scroll']) addEventListener(e, () => checkIdle(true), { capture: true, passive: true });
for (const e of ['visibilitychange', 'pageshow']) addEventListener(e, checkIdle);
setInterval(checkIdle, 5000);
checkIdle();
render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
