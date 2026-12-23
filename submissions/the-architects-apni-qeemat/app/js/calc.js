// Offer check and fair price calculator
const calcMat = () => calc.own ? calc.mat : 0;
const cost = () => ({ mat: calcMat(), hours: calc.hours, rate: calc.rate });

// One stitch per hour. Coloured stitches are hours paid at her own rate.
function stitches(hours, paid) {
  const n = Math.min(Math.ceil(hours), 24), per = hours / n;
  return `<div class="stitches" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<b style="--p:${Math.max(0, Math.min(1, paid / per - i)) * 100}%;--i:${i}"></b>`).join('')}</div>`;
}
function resultHTML() {
  if (!calc.offer || !calc.hours) return `<div class="tag empty"><p>${t('fill')}</p></div>`;
  const c = cost(), h = realHourly(calc.offer, c), fair = fairMin(c), state = h <= 0 ? 'loss' : h < calc.rate ? 'low' : 'good';
  const paid = calc.rate ? Math.max(0, Math.min(c.hours, (calc.offer - c.mat) / calc.rate)) : c.hours;
  const line = { loss: 'stitchLoss', low: 'stitchLow', good: 'stitchGood' }[state];
  return `<div class="tag ${state}">
    <p class="lead">${t('youEarn')}</p>
    <p class="big">${rs(h)}</p><p class="per">${t('perHour')}</p>
    <p class="verdict">${t(state)}</p>
    ${stitches(c.hours, paid)}
    <p class="count">${t(line, { h: h1(c.hours), p: h1(paid) })}</p>
    ${state === 'good' ? '' : `<p class="fair"><span>${t('askFor')}</span><strong>${rs(fair)}</strong></p>`}
  </div>
  <div class="acts">${state === 'good' ? '' : `<button class="btn" data-act="ask">${t('ask')}</button>`}
    <button class="btn ${state === 'good' ? '' : 'ghost'}" data-act="sell">${t('sellDirect')}</button>
    <button class="btn text" data-act="take">${t('takeOffer')}</button></div>`;
}
// On a phone the answer stays in view while she types
const miniHTML = () => { if (!calc.offer || !calc.hours) return ''; const h = realHourly(calc.offer, cost()); return `<span>${t('youEarn')}</span><b class="${h < calc.rate ? 'bad' : ''}">${rs(h)} <small>${t('perHour')}</small></b>`; };
function homeView() {
  return `<section class="hero">${phulkari()}<div class="wrap">
    <div class="intro"><h1>${t('h1')}</h1><p>${t('sub')}</p></div>
    <div class="check">
      <form id="offer" class="card" novalidate>
        ${calc.touched ? '' : `<p class="ex">${t('exNote')}</p>`}
        <div class="grid">
        ${pick('item', 'what', ITEMS, calc.item)}
        ${field('offer', 'offer', { v: calc.offer || '', unit: 'rs' })}
        ${field('hours', 'hours', { v: calc.hours || '', unit: 'hrs', max: 500 })}
        ${field('rate', 'rate', { v: calc.rate || '', unit: 'rs' })}
        <fieldset class="f"><legend>${t('whoMat')}</legend><div class="seg"><label><input type="radio" name="own" value="1" ${calc.own ? 'checked' : ''}><span>${t('me')}</span></label><label><input type="radio" name="own" value="" ${calc.own ? '' : 'checked'}><span>${t('he')}</span></label></div></fieldset>
        ${field('mat', 'mat', { v: calc.mat, unit: 'rs', cls: calc.own ? '' : 'off', attr: calc.own ? '' : 'disabled' })}
        </div>
      </form>
      <div id="result" aria-live="polite">${resultHTML()}</div>
    </div></div><button class="mini" id="mini" type="button">${miniHTML()}</button></section>
  <section class="wrap why"><h2>${t('pathH')}</h2><ol class="path">${[['#/', 'check'], ['#/price', 'ask'], ['#/mine/products', 'tag'], ['#/mine/orders', 'yes'], ['#/mine/khata', 'mine']].map(([h, i], n) => `<li><a href="${h}"><span>${icon(i)}</span><b>${t('s' + (n + 1))}</b><small>${t('s' + (n + 1) + 't')}</small></a></li>`).join('')}</ol></section>
  ${session.on ? '' : `<section class="wrap join"><h2>${t('joinH')}</h2>${roleCards()}</section>`}
  <section class="wrap"><div class="between"><h2>${t('fromShop')}</h2><a href="#/shop">${t('seeAll')}</a></div><div class="goods peek">${db.products.slice(0, 3).map(productCard).join('')}</div></section>
  <section class="creed"><div class="wrap"><h2>${t('whyH')}</h2><p class="muted">${t('whyP')}</p>
    <dl>${[1, 2, 3].map(i => `<div><dt>${t('w' + i)}</dt><dd>${t('w' + i + 't')}</dd></div>`).join('')}</dl></div></section>`;
}
function bindHome() {
  const f = $('#offer');
  f.onsubmit = e => e.preventDefault();
  f.oninput = () => {
    const d = new FormData(f);
    const own = !!d.get('own');
    if (own !== calc.own) { f.mat.disabled = !own; f.mat.closest('.f').classList.toggle('off', !own); }
    Object.assign(calc, { item: d.get('item'), offer: cap(d.get('offer'), 1e6), hours: cap(d.get('hours'), 500), rate: cap(d.get('rate'), 1e6), own, touched: true });
    if (!f.mat.disabled) calc.mat = cap(f.mat.value, 1e6);
    saveCalc(); $('.ex', f)?.remove(); $('#result').innerHTML = resultHTML(); $('#mini').innerHTML = miniHTML();
  };
  const mini = $('#mini'), res = $('#result');
  mini.onclick = () => res.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => mini.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top > 0), { rootMargin: '0px 0px -240px' }).observe(res);
}
function askMessage() {
  const c = cost();
  return `السلام علیکم!\nآپ نے ایک ${itemName(calc.item).ur} کے لیے ${n2(calc.offer)} روپے کی پیشکش کی ہے۔ اس کام میں ${h1(calc.hours)} گھنٹے لگتے ہیں${c.mat ? ` اور سامان پر ${n2(c.mat)} روپے خرچ ہوتے ہیں` : ''}۔\nاس حساب سے میری مناسب قیمت ${n2(fairMin(c))} روپے ہے۔ کیا ہم اس قیمت پر بات کر سکتے ہیں؟\nشکریہ`;
}
function takeOffer() {
  const h = realHourly(calc.offer, cost());
  const d = dialog(`<h2>${t('takeH')}</h2>${h < calc.rate ? `<p class="warn">${t('takeWarn', { x: rs(h) })}</p>` : ''}<form id="take">${field('who', 'whoName', { type: 'text' })}<div class="grid">${field('qty', 'pieces', { v: 1, min: 1, step: 1, max: 1000 })}${field('due', 'due', { type: 'date', v: day(14) })}</div><p class="err" role="alert"></p><div class="row"><button class="btn">${t('save')}</button><button type="button" class="btn ghost" data-close>${t('close')}</button></div></form>`);
  $('#take', d).onsubmit = e => {
    e.preventDefault(); const f = e.target, q = Math.round(cap(f.qty.value, 1000));
    if (!f.who.value.trim() || !q || !f.due.value) return $('.err', d).textContent = t('need');
    db.khata.unshift({ id: uid(), owner: me(), kind: 'middleman', who: f.who.value.trim(), item: { ur: `${q} ${itemName(calc.item).ur}`, en: `${q} × ${itemName(calc.item).en}` }, total: calc.offer * q, mat: calcMat() * q, hours: calc.hours * q, due: f.due.value, pays: [] });
    save(); closeDlg(); toast('saved'); go('#/mine/khata');
  };
}

function priceParts() {
  const labour = calc.hours * calc.rate, base = calc.mat + calc.extra + labour, profit = base * calc.profit / 100;
  return { labour, base, profit, total: Math.ceil((base + profit) / 10) * 10 };
}
const bar = parts => { const s = parts.reduce((a, p) => a + p[1], 0) || 1; return `<div class="bar" aria-hidden="true">${parts.map(p => `<i class="${p[2]}" style="width:${p[1] / s * 100}%"></i>`).join('')}</div><ul class="parts">${parts.map(p => `<li><i class="${p[2]}"></i><span>${p[0]}</span><b>${rs(p[1])}</b></li>`).join('')}</ul>`; };
function priceResult() {
  const p = priceParts();
  if (!calc.hours || !calc.rate) return `<div class="tag empty"><p>${t('fill')}</p></div>`;
  return `<div class="tag good"><p class="lead">${t('fairIs')}</p><p class="big">${rs(p.total)}</p>
    ${bar([[t('matCost'), calc.mat, 'm'], [t('extraS'), calc.extra, 'x'], [t('labour'), p.labour, 'l'], [t('profit'), p.total - p.base, 'p']])}
    <p class="count">${t('minIs')}${rs(p.base)}</p></div><div class="acts"><button class="btn" data-act="sell-fair">${t('sellAt')}</button></div>`;
}
function priceView() {
  return `${head(t('priceH'), t('priceP'))}<section class="wrap page"><div class="check">
    <form id="price" class="card" novalidate><div class="grid">
    ${field('mat', 'matCost', { v: calc.mat, unit: 'rs' })}${field('extra', 'extra', { v: calc.extra, unit: 'rs' })}
    ${field('hours', 'hoursS', { v: calc.hours || '', unit: 'hrs', max: 500 })}${field('rate', 'rateS', { v: calc.rate || '', unit: 'rs' })}</div>
    <label class="f range"><span>${t('profit')} <b id="pv" class="n">${calc.profit}%</b></span><input type="range" name="profit" min="0" max="50" step="5" value="${calc.profit}"></label></form>
    <div id="result" aria-live="polite">${priceResult()}</div></div></section>`;
}
function bindPrice() {
  const f = $('#price');
  f.onsubmit = e => e.preventDefault();
  f.oninput = () => { for (const k of ['mat', 'extra', 'hours', 'rate', 'profit']) calc[k] = cap(f[k].value, k === 'hours' ? 500 : 1e6); calc.touched = true; saveCalc(); $('#pv').textContent = calc.profit + '%'; $('#result').innerHTML = priceResult(); };
}
