// Screens, menus and button actions
const go = h => { location.hash === h ? render() : location.hash = h; };
function chrome(page) {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  document.title = lang === 'ur' ? 'اپنی قیمت · Apni Qeemat' : 'Apni Qeemat · اپنی قیمت';
  const links = [['', 'navCheck', 'check'], ['price', 'navPrice', 'price'], ['shop', 'navShop', 'shop'], ['mine', 'navMine', 'mine']];
  const nav = ic => links.map(([p, k, i]) => `<a href="#/${p}" ${p === page ? 'aria-current="page"' : ''}>${ic ? icon(i) : ''}<span>${t(k)}</span></a>`).join('');
  $('#skip').textContent = t('skip');
  $('#top').innerHTML = `<div class="wrap"><a class="brand" href="#/"><img src="icon.svg" alt="" width="34" height="34"><span>${t('brand')}</span></a><nav>${nav()}</nav><button class="lang" id="lang" lang="${lang === 'ur' ? 'en' : 'ur'}">${t('other')}</button></div>`;
  $('#tabs').innerHTML = nav(1);
  $('#foot').innerHTML = `<div class="wrap between"><p>${t('footP')}</p><button class="btn text sm" id="reset">${t('reset')}</button></div>`;
}
let last;
function render() {
  const [page = '', a] = location.hash.replace(/^#\/?/, '').split('/').map(s => { try { return decodeURIComponent(s); } catch { return s; } });
  const nav = { p: 'shop', s: 'shop', r: 'shop', track: 'shop', o: 'mine' }[page] ?? page, m = $('#main'), tab = ['orders', 'products', 'khata'].includes(a) ? a : 'orders';
  if ($('#dlg').open) closeDlg();
  chrome(nav);
  if (page === 'price') { m.innerHTML = priceView(); bindPrice(); }
  else if (page === 'shop') { m.innerHTML = shopView(); bindShop(); }
  else if (page === 'p') { const p = db.products.find(x => x.id === a); m.innerHTML = productView(p); bindProduct(p); }
  else if (page === 's') { const p = sharedProduct(a || ''); m.innerHTML = productView(p); bindProduct(p); }
  else if (page === 'r') { m.innerHTML = receiveReply(a || ''); if ($('#track')) bindTrack(); }
  else if (page === 'o') { if (session.on) m.innerHTML = incoming(a || ''); else { m.innerHTML = loginView(); bindLogin(); } }
  else if (page === 'track') { m.innerHTML = trackView(a); bindTrack(); }
  else if (page === 'mine') { if (session.on) { m.innerHTML = studioView(tab); $('#out').onclick = () => { session.set(false); go('#/'); }; } else { m.innerHTML = loginView(); bindLogin(); } }
  else { m.innerHTML = homeView(); bindHome(); }
  if (last !== undefined && last !== location.hash && !(page === 'mine' && last.startsWith('#/mine'))) { scrollTo(0, 0); m.focus({ preventScroll: true }); }
  last = location.hash;
}
// Actions that change her shop need a login first; we return to the task afterwards
let pending = null;
const needLogin = fn => { if (session.on) return fn(); pending = fn; go('#/mine'); };
const setOrder = (id, s, msg) => { db.orders.find(o => o.id === id).status = s; save(); toast(msg); render(); };
const ACT = {
  ask: () => messageBox(askMessage()),
  sell: () => needLogin(() => newProduct()), 'sell-fair': () => needLogin(() => newProduct('fair')), take: () => needLogin(takeOffer),
  accept: acceptOrder, decline: id => setOrder(id, 'declined', 'declined'), done: id => setOrder(id, 'done', 'completed'),
  add: () => newProduct(), edit: id => productForm(db.products.find(p => p.id === id)),
  del: id => confirmBox('delQ', () => { db.products = db.products.filter(p => p.id !== id); save(); toast('removed'); render(); }),
  pay: addPayment, remind, share: shareProduct, 'send-order': sendOrder, tell: tellBuyer, import: importOrder
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act],[data-close],[data-go],#lang,#reset,#skip'); if (!el) return;
  if (el.id === 'lang') { lang = lang === 'ur' ? 'en' : 'ur'; store.set(KEY + '-lang', lang); render(); }
  else if (el.id === 'reset') confirmBox('resetQ', () => { db = seed(); save(); session.set(false); calc = { item: 'suit', offer: 500, hours: 8, own: true, mat: 200, rate: 150, extra: 0, profit: 10, touched: false }; saveCalc(); toast('resetD'); go('#/'); });
  else if (el.id === 'skip') { e.preventDefault(); $('#main').focus(); }
  else if ('close' in el.dataset) closeDlg();
  else if (el.dataset.go) { closeDlg(); go(el.dataset.go); }
  else ACT[el.dataset.act](el.dataset.id);
});
document.addEventListener('submit', e => { if (e.target.id === 'login') setTimeout(() => { if (session.on && pending) { const f = pending; pending = null; f(); } }); });
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') closeDlg(); });
addEventListener('hashchange', () => { if (!location.hash.startsWith('#/mine')) pending = null; render(); });
// Another tab (for example the buyer's) changed the data
addEventListener('storage', e => { if (e.key === KEY && !$('#dlg').open) { db = store.get(KEY, null) || seed(); if (location.hash.startsWith('#/mine') || location.hash.startsWith('#/track')) render(); } });
render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
