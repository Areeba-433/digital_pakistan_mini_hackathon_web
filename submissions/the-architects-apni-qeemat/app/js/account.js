// Registration, login and the buyer's dashboard
const roleCards = () => `<div class="roles">${[['maker', 'price'], ['buyer', 'shop']].map(([r, i]) => `<a class="role" href="#/join/${r}"><span>${icon(i)}</span><b>${t('role_' + r)}</b><small>${t('role_' + r + 'T')}</small><em>${t('join')}</em></a>`).join('')}</div>`;
const userField = v => field('user', 'user', { type: 'text', len: 12, v, attr: 'dir="ltr" autocomplete="username" autocapitalize="none" spellcheck="false"' });
const pinField = (name, label, auto) => field(name, label, { type: 'password', len: 4, attr: `dir="ltr" inputmode="numeric" autocomplete="${auto}"` });
// Urdu keyboards type ۱۲۳۴, so turn those into 1234
const digits = s => String(s).trim().replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632);

// Pakistani mobile numbers in any usual form become 923XXXXXXXXX, the form WhatsApp links need
const phoneOf = s => { const m = digits(s ?? '').replace(/[\s()+-]/g, '').match(/^(?:0092|92|0)?(3\d{9})$/); return m ? '92' + m[1] : ''; };
const phoneField = v => `${field('phone', 'phone', { type: 'tel', len: 20, v, attr: 'dir="ltr" inputmode="tel" autocomplete="tel" placeholder="03XX XXXXXXX"' })}<p class="muted small">${t('phoneHelp')}</p>`;

const loginView = () => `${head(t('loginH'), t(timedOut ? 'autoOut' : 'loginP'))}<section class="wrap page"><div class="check">
  <form id="login" class="card" novalidate>${userField('')}${pinField('pin', 'pin', 'current-password')}<p class="err" id="lerr" role="alert"></p><button class="btn full" id="go">${t('login')}</button>
  <p class="hint">${t('demoH')}</p><div class="row"><button type="button" class="btn ghost sm" data-demo="saima">${t('demoMaker')}</button><button type="button" class="btn ghost sm" data-demo="hina">${t('demoBuyer')}</button></div></form>
  <div class="fresh"><h2>${t('newHere')}</h2>${roleCards()}<p class="safe">${icon('lock')}<span>${t('shared')}</span></p></div></div></section>`;
function bindLogin() {
  const f = $('#login'), btn = $('#go'), err = $('#lerr'), name = () => f.user.value.trim().toLowerCase();
  let busy = false, locked = false;
  // While an account is locked, the button counts down the seconds
  const show = () => {
    if (!f.isConnected) return clearInterval(tick);
    const s = lockLeft(name());
    btn.disabled = busy || s > 0; btn.textContent = busy ? t('checking') : s ? t('wait', { s }) : t('login');
    if (!!s !== locked) { locked = !!s; err.textContent = s ? t('locked') : ''; }
  };
  const tick = setInterval(show, 500);
  f.user.addEventListener('input', show); show();
  for (const d of f.querySelectorAll('[data-demo]')) d.onclick = () => { f.user.value = d.dataset.demo; f.pin.value = '1234'; show(); };
  f.onsubmit = async e => {
    e.preventDefault();
    const u = db.users.find(x => x.id === name());
    if (busy || lockLeft(name())) return;
    err.textContent = ''; busy = true; show();
    const ok = !!u && await checkPin(u, digits(f.pin.value));
    busy = false;
    if (!f.isConnected) return;
    if (ok) { timedOut = false; session.set(u.id); return render(); }
    f.pin.value = ''; show(); if (!locked) err.textContent = t('badLogin');
  };
}

// Log out after 5 quiet minutes. The time is checked on touch too, because a sleeping phone pauses timers.
let timedOut = false, warned = false;
function checkIdle(active) {
  if (!session.on) return;
  const quiet = Date.now() - lastSeen();
  if (quiet >= IDLE) { timedOut = true; warned = false; pending = null; reg = {}; session.set(false); return go('#/mine'); }
  if (active === true) { warned = false; if (quiet > 1000) markSeen(); }
  else if (quiet >= IDLE - 30000 && !warned) { warned = true; toast('soonOut'); }
}

// The two buttons at the top of both dashboards
const accountButtons = () => `<div class="row">${session.maker ? `<button class="btn ghost sm" data-act="my-number">${t('myNumber')}</button>` : ''}<button class="btn ghost sm" data-act="new-pin">${t('newPin')}</button><button class="btn ghost sm" id="out">${t('logout')}</button></div>`;
function myNumber() {
  const u = session.user, d = dialog(`<h2>${t('myNumber')}</h2><form id="num" novalidate>${phoneField(u.phone ? '0' + u.phone.slice(2) : '')}<p class="err" role="alert"></p><div class="row"><button class="btn">${t('save')}</button><button type="button" class="btn ghost" data-close>${t('close')}</button></div></form>`);
  $('#num', d).onsubmit = e => {
    e.preventDefault(); const phone = phoneOf(e.target.phone.value);
    if (!phone) return $('.err', d).textContent = t('phoneBad');
    session.user.phone = phone; save(); closeDlg(); toast('saved'); render();
  };
}
function changePin() {
  const d = dialog(`<h2>${t('newPin')}</h2><form id="npin" novalidate>${pinField('old', 'pinOld', 'current-password')}<div class="grid">${pinField('pin', 'pinNext', 'new-password')}${pinField('pin2', 'pinAgain', 'new-password')}</div><p class="err" id="nerr" role="alert"></p><div class="row"><button class="btn">${t('newPin')}</button><button type="button" class="btn ghost" data-close>${t('no')}</button></div></form>`);
  const f = $('#npin', d), btn = $('.btn', f), id = me();
  f.onsubmit = async e => {
    e.preventDefault();
    if (btn.disabled) return;
    const pin = digits(f.pin.value), bad = !/^\d{4}$/.test(pin) ? 'pinBad' : pin !== digits(f.pin2.value) ? 'pinDiff' : '';
    if (bad) return $('#nerr').textContent = t(bad);
    btn.disabled = true; $('#nerr').textContent = '';
    const ok = await checkPin(session.user, digits(f.old.value));
    if (me() !== id || !f.isConnected) return;
    // Wrong PINs here count too, so a borrowed open phone cannot be used to guess
    if (!ok && lockLeft(id)) { session.set(false); return go('#/mine'); }
    const saved = ok && await setPin(id, pin);
    if (!f.isConnected) return;
    btn.disabled = false;
    if (!saved) { f.old.value = ''; return $('#nerr').textContent = t(ok ? 'full' : 'pinWrong'); }
    closeDlg(); toast('pinSaved');
  };
}

let reg = {};
const joinView = role => `${head(t('joinH'), t('joinP'))}<section class="wrap page narrow"><form id="join" class="card" novalidate>
  <fieldset class="f"><legend>${t('iAm')}</legend><div class="seg">${['maker', 'buyer'].map(r => `<label><input type="radio" name="role" value="${r}" ${r === role ? 'checked' : ''}><span>${t('role_' + r)}</span></label>`).join('')}</div></fieldset>
  ${field('full', role === 'maker' ? 'shopName' : 'name', { type: 'text', len: 40, v: reg.full })}
  ${role === 'maker' ? pick('city', 'city', CITIES, reg.city) + phoneField(reg.phone) : field('contact', 'contact', { type: 'text', v: reg.contact })}
  ${userField(reg.user)}<p class="muted small">${t('userHelp')}</p>
  <div class="grid">${pinField('pin', 'pinNew', 'new-password')}${pinField('pin2', 'pinAgain', 'new-password')}</div>
  <p class="err" id="jerr" role="alert"></p><button class="btn full" id="make">${t('join')}</button></form>
  <p class="between small"><span>${t('haveAcc')} <a href="#/mine">${t('login')}</a></span></p><p class="safe">${icon('lock')}<span>${t('onlyHere')}</span></p></section>`;
function bindJoin() {
  const f = $('#join');
  f.oninput = () => { reg = { ...reg, ...Object.fromEntries(new FormData(f)) }; delete reg.pin; delete reg.pin2; };
  for (const r of f.querySelectorAll('[name=role]')) r.onchange = () => { $('#main').innerHTML = joinView(r.value); bindJoin(); $('#join [name=role]:checked').focus(); };
  f.onsubmit = async e => {
    e.preventDefault();
    if ($('#make').disabled) return;
    const d = new FormData(f), v = k => String(d.get(k) || '').trim(), role = v('role'), id = v('user').toLowerCase(), pin = digits(v('pin'));
    const bad = !v('full') || (role === 'buyer' && !v('contact')) ? 'fillAll' : role === 'maker' && !phoneOf(v('phone')) ? 'phoneBad' : !/^[a-z0-9]{3,12}$/.test(id) ? 'userBad' : db.users.some(u => u.id === id) || Object.hasOwn(SELLERS, id) ? 'userTaken' : !/^\d{4}$/.test(pin) ? 'pinBad' : pin !== digits(v('pin2')) ? 'pinDiff' : '';
    if (bad) return $('#jerr').textContent = t(bad);
    $('#make').disabled = true;
    const secret = await makePin(pin);
    if (!f.isConnected) return;
    $('#make').disabled = false;
    db.users.push(account(id, role, v('full'), secret, role === 'maker' ? { city: v('city'), phone: phoneOf(v('phone')) } : { contact: v('contact') }));
    if (!save()) { db.users.pop(); return $('#jerr').textContent = t('full'); }
    reg = {}; timedOut = false; session.set(id); toast('welcome'); go('#/mine');
  };
}

// The buyer sees only their own orders
function buyerView() {
  const l = db.orders.filter(o => o.buyerId === me()), n = s => l.filter(o => o.status === s).length;
  return `${head(t('hello', { n: say(session.user.name) }), t('buyerP'), accountButtons())}<section class="wrap page">
  <div class="sums four">${STEPS.map(s => `<div><span>${t('n_' + s)}</span><b class="n">${n(s)}</b></div>`).join('')}</div>
  <div class="between dash"><h2>${t('myOrders')}</h2><a class="btn sm" href="#/shop">${t('browse')}</a></div>
  ${l.length ? `<div class="list">${l.map(buyerOrder).join('')}</div>` : `<p class="empty-note">${t('noBuys')}</p>`}
  <div class="between dash"><h2>${t('shops')}</h2><a class="btn ghost sm" href="#/shops">${t('allShops')}</a></div><div class="shops">${allShops().filter(s => s.goods.length).slice(0, 3).map(shopCard).join('')}</div></section>`;
}
function buyerOrder(o) {
  const p = db.products.find(x => x.id === o.pid), s = sellerOf(o.sn ? o : p || o);
  return `<article class="item"><div class="between"><h2>${say(o.title)}</h2><span class="chip ${o.status}">${t(stateKey('st_', o))}</span></div>
  <p class="muted small">${say(s.name)}${lang === 'ur' ? '،' : ','} ${t(s.city)} · ${t('code')}: <bdi class="n">${esc(o.id)}</bdi></p>${stepsHTML(o)}
  <ul class="facts"><li><span>${t('size')}</span><b>${sizeText(o.size)}</b></li><li><span>${t('qty')}</span><b class="n">${o.qty}</b></li><li><span>${t('by')}</span><b>${showDate(o.by)}</b></li><li><span>${t('total')}</span><b>${rs(o.total)}</b></li>${shipFacts(o)}${payFacts(o)}</ul>
  ${o.status === 'new' ? `<button class="btn ghost sm" data-act="send-order" data-id="${esc(o.id)}">${t('toMaker')}</button>` : ''}</article>`;
}
