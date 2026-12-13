'use strict';
// CHERNOVIK = true: сайт никуда ничего не отправляет, занятые даты для примера.
// raw/sborka.py сам ставит false: рабочий сайт ходит только к себе, в api/busy.php и api/book.php.
const CHERNOVIK = true;
document.documentElement.classList.add('js');

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const tiho = matchMedia('(prefers-reduced-motion: reduce)');
const nbsp = s => s.replace(/ /g, ' ');

/* ---------- даты: строки ГГГГ-ММ-ДД, время Минска ---------- */
const MES = ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
const MESR = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const iso = (y, m, d) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
const plus = (s, n) => { const [y, m, d] = s.split('-').map(Number); return iso(y, m - 1, d + n); };
const chisla = s => s.split('-').map(Number);
const slovom = s => { const [, m, d] = chisla(s); return `${d} ${MESR[m - 1]}`; };
const period = (a, b) => a.slice(0, 7) === b.slice(0, 7) ? `${chisla(a)[2]}–${slovom(b)}` : `${slovom(a)} – ${slovom(b)}`;
const segodnya = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
const nochey = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const sklon = (n, a, b, c) => { const t = n % 100, e = n % 10; return t > 10 && t < 15 ? c : e === 1 ? a : e > 1 && e < 5 ? b : c; };

/* ---------- занятость ---------- */
const zanyato = { 'Дом-1': new Set(), 'Дом-2': new Set(), 'Баня': new Set() }; // ночи; у бани дни
const dobavit = (chto, s, po) => { for (let d = s; d < po; d = plus(d, 1)) zanyato[chto]?.add(d); };
async function zagruzit() {
  if (CHERNOVIK) {
    const t = segodnya();
    dobavit('Дом-1', plus(t, 5), plus(t, 8)); dobavit('Дом-1', plus(t, 26), plus(t, 29));
    dobavit('Дом-2', plus(t, 7), plus(t, 10)); dobavit('Баня', plus(t, 3), plus(t, 4)); dobavit('Баня', plus(t, 13), plus(t, 14));
    return;
  }
  const r = await fetch('api/busy.php', { cache: 'no-store' });
  if (!r.ok) throw new Error('busy ' + r.status);
  for (const k in zanyato) zanyato[k].clear();
  const o = await r.json();
  for (const b of o.busy) dobavit(b.dom, b.s, b.po);
  if (o.ceny?.sezon) { Object.assign(CENY, o.ceny); ceny(); }
}

const forma = $('#forma'), ramka = $('#ramka'), slovoEl = $('#kal-slovo');
const dom = () => forma.elements.dom.value;
const sBaney = () => forma.elements.banya.value === '1' && dom() !== 'Только баня';
const tolkoBanya = () => dom() === 'Только баня';
const net = d => {
  const x = dom();
  return x === 'Оба дома' ? zanyato['Дом-1'].has(d) || zanyato['Дом-2'].has(d) : zanyato[x === 'Только баня' ? 'Баня' : x].has(d);
};

let ot = null, po = null, gost = 2, summa = 0, mes, setka, edet = false;
{ const [y, m] = chisla(segodnya()); mes = [y, m - 1]; }
const mesN = () => mes[0] * 12 + mes[1];

function skazat(t, ploho = false) { slovoEl.textContent = t; slovoEl.classList.toggle('ploho', ploho); }

function narisovat() {
  const el = document.createElement('div'); el.className = 'setka';
  const [y, m] = mes, pusto = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7, dney = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  for (let i = 0; i < pusto; i++) el.append(document.createElement('span'));
  for (let d = 1; d <= dney; d++) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'den'; b.dataset.d = iso(y, m, d);
    const n = document.createElement('b'); n.textContent = d; b.append(n); el.append(b);
  }
  return el;
}
// раскраска без пересборки: так полоса выбора появляется плавно
function obnovit(zazhech = false) {
  const t = segodnya();
  // первый занятый день после заезда годится для выезда: прошлые гости ещё не приехали
  let predel = null; if (ot && !po && !tolkoBanya()) for (let x = plus(ot, MIN_NOCHEY), i = 0; i < 60; i++, x = plus(x, 1)) if (net(x)) { predel = x; break; }
  for (const b of $$('.den', setka)) {
    const d = b.dataset.d, prosh = d < t, zan = !prosh && net(d) && d !== predel && d !== po;
    const vnutri = ot && (po ? d >= ot && d <= po : d === ot), kray = vnutri && (d === ot || d === po);
    b.style.setProperty('--d', vnutri && zazhech && po ? Math.min(nochey(ot, d), 14) * 35 + 'ms' : '0s');
    const kl = { prosh, zan, kray, svet: vnutri, ot: d === ot, po: d === (po || ot), pred: false };
    for (const k in kl) b.classList.toggle(k, !!kl[k]);
    b.disabled = prosh;
    b.setAttribute('aria-label', `${slovom(d)}, ${prosh ? 'прошло' : d === ot ? (tolkoBanya() ? 'выбрано' : 'заезд') + ', нажмите, чтобы снять' : d === po ? 'выезд' : vnutri ? 'выбрано' : zan ? 'занято' : 'свободно'}`);
    b.setAttribute('aria-pressed', String(!!vnutri));
  }
  $$('.den', setka).at(-1).classList.add('konec');
  $('#sbros').classList.toggle('est', !!ot);
  $('#mesyac').textContent = `${MES[mes[1]]} ${mes[0]}`;
  const [ty, tm] = chisla(t); const now = ty * 12 + tm - 1;
  $('#nazad').disabled = mesN() <= now; $('#vpered').disabled = mesN() >= now + 12;
  itog();
}
function listat(k) {
  if (edet) return;
  const n = mesN() + k; mes = [Math.floor(n / 12), n % 12];
  const staraya = setka; setka = narisovat();
  if (tiho.matches) { staraya.replaceWith(setka); obnovit(); return; }
  edet = true;
  const h0 = ramka.offsetHeight;
  Object.assign(staraya.style, { position: 'absolute', left: '4px', right: '4px', top: '4px' });
  setka.style.transform = `translateX(${k * 100}%)`; setka.style.opacity = '0'; ramka.append(setka); obnovit();
  const h1 = ramka.offsetHeight;
  ramka.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 420, easing: 'cubic-bezier(.22,.8,.28,1)' });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    staraya.style.transform = `translateX(${-k * 100}%)`; staraya.style.opacity = '0'; setka.style.transform = ''; setka.style.opacity = '';
  }));
  setTimeout(() => { staraya.remove(); edet = false; }, 440);
}
$('#nazad').onclick = () => listat(-1); $('#vpered').onclick = () => listat(1);

function vybrat(d) {
  if (d === ot) { // второе нажатие на день заезда снимает выбор
    ot = po = null; skazat(tolkoBanya() ? 'День снят. Нажмите другой, когда хотите в баню.' : 'Дата заезда снята. Нажмите новый день заезда.'); return obnovit();
  }
  if (tolkoBanya()) {
    if (net(d)) return skazat(`Извините, ${slovom(d)} баня уже занята. Выберите другой день.`, true);
    ot = d; po = null; skazat(`Баня на ${slovom(d)}. Время согласуем по телефону.`); return obnovit(true);
  }
  if (!ot || po || d < ot) {
    if (net(d)) return skazat(`Извините, ${slovom(d)} уже занято. Выберите другой день заезда.`, true);
    ot = d; po = null; skazat(prosVyezd()); return obnovit(true);
  }
  for (let x = ot; x < d; x = plus(x, 1)) if (net(x)) return skazat(`Извините, ${slovom(x)} внутри этих дат уже занято. Выберите выезд не позже ${slovom(x)} или другой заезд.`, true);
  const ras = raschet(ot, d, 1, 1);
  if (ras.oshibka) return skazat(`${ras.oshibka} Выберите выезд ${nochey(ot, d) < MIN_NOCHEY && sezonDnya(ot) !== 'ng' ? `${slovom(plus(ot, MIN_NOCHEY))} или позже.` : 'не раньше 2 января, а заезд не позже 31 декабря.'}`, true);
  po = d; const n = nochey(ot, po);
  let t = `${period(ot, po)}, ${n}\u00a0${sklon(n, 'ночь', 'ночи', 'ночей')}. Свободно.`;
  if (sBaney()) t += baniaZanyata();
  skazat(t); obnovit(true);
}
const prosVyezd = () => `Заезд ${slovom(ot)}. Теперь нажмите день выезда. Чтобы снять дату, нажмите на неё ещё раз.`;
function baniaZanyata() {
  const z = []; for (let x = ot; x <= po; x = plus(x, 1)) if (zanyato['Баня'].has(x)) z.push(slovom(x));
  return z.length ? ` Баня занята ${z.join(', ')}, в другие дни свободна.` : '';
}
ramka.addEventListener('click', e => { const b = e.target.closest('.den'); if (b && !b.disabled && !edet) vybrat(b.dataset.d); });
// мышкой видно, какие дни войдут
if (matchMedia('(hover:hover)').matches) {
  const pred = d => $$('.den', setka).forEach(b => b.classList.toggle('pred', !!(d && ot && !po && !tolkoBanya() && b.dataset.d > ot && b.dataset.d <= d)));
  ramka.addEventListener('pointerover', e => pred(e.target.closest('.den')?.dataset.d)); ramka.addEventListener('pointerleave', () => pred());
}
$('#sbros').onclick = () => { ot = po = null; skazat(tolkoBanya() ? 'Нажмите день, когда хотите в баню.' : 'Нажмите день заезда.'); obnovit(); };
ramka.addEventListener('keydown', e => {
  const k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], b = e.target.closest('.den');
  if (!k || !b) return; e.preventDefault();
  $(`.den[data-d="${plus(b.dataset.d, k)}"]:not(:disabled)`, setka)?.focus();
});

/* ---------- что бронируем ---------- */
function smenaDoma() {
  $('#banya-vybor').classList.toggle('sprt', tolkoBanya());
  if (ot) {
    let ploho = net(ot); if (po) for (let x = ot; x < po; x = plus(x, 1)) ploho ||= net(x);
    if (tolkoBanya() && po) { po = null; ploho = net(ot); }
    if (ploho) { ot = po = null; skazat('На эти даты уже занято. Выберите другие, пожалуйста.', true); }
    else if (tolkoBanya()) skazat(`Баня на ${slovom(ot)}. Время согласуем по телефону.`);
    else skazat(po ? `${period(ot, po)}. Свободно.${sBaney() ? baniaZanyata() : ''}` : prosVyezd());
  } else skazat(tolkoBanya() ? 'Нажмите день, когда хотите в баню.' : 'Нажмите день заезда.');
  schet(0); obnovit();
}
$$('input[name=dom],input[name=banya]').forEach(i => i.addEventListener('change', smenaDoma));
$$('[data-dom]').forEach(b => b.addEventListener('click', () => {
  if (forma.classList.contains('sdano')) zanovo();
  forma.elements.dom.value = b.dataset.dom; forma.elements.banya.value = b.dataset.banya; smenaDoma();
  $('#bron').scrollIntoView({ behavior: tiho.matches ? 'auto' : 'smooth' });
}));

/* ---------- поля ---------- */
const schet = k => { const m = tolkoBanya() ? MAKS : MAKS * domov(); gost = Math.min(m, Math.max(1, gost + k)); $('#gosti').textContent = gost; $('#minus').disabled = gost === 1; $('#plus').disabled = gost >= m; itog(); };
$('#minus').onclick = () => schet(-1); $('#plus').onclick = () => schet(1);

function nomer(v) { // вернёт +375… / +7… или null
  let d = v.replace(/\D/g, '');
  if (/^80(25|29|33|44)\d{7}$/.test(d)) d = '375' + d.slice(2);
  else if (/^(25|29|33|44)\d{7}$/.test(d)) d = '375' + d;
  else if (/^8\d{10}$/.test(d)) d = '7' + d.slice(1);
  if (/^375(25|29|33|44)\d{7}$/.test(d)) return /^375\d\d(\d)\1{6}$/.test(d) ? null : '+' + d;
  if (/^7[3-9]\d{9}$/.test(d)) return '+' + d;
  return v.trim().startsWith('+') && !/^(375|7)/.test(d) && d.length >= 10 && d.length <= 15 ? '+' + d : null;
}
function oshibka(id, t) {
  const o = $('#o-' + id); let s = $('span', o); if (!s) { s = document.createElement('span'); o.append(s); }
  if (t) s.textContent = t; o.classList.toggle('est', !!t); o.closest('.pole')?.classList.toggle('bad', !!t);
  const p = $('#' + id); if (p) { p.setAttribute('aria-invalid', String(!!t)); p.setAttribute('aria-describedby', 'o-' + id); }
  return !!t;
}
const pImya = () => oshibka('imya', $('#imya').value.trim().length > 1 ? '' : 'Напишите имя, чтобы знать, как обращаться.');
const pTel = () => oshibka('tel', nomer($('#tel').value) ? '' : 'Проверьте номер. Пример: +375 29 123-45-67.');
const pSogl = () => oshibka('soglasen', $('#soglasen').checked ? '' : 'Без согласия мы не можем принять телефон. Можно просто позвонить нам.');
$('#imya').onblur = e => e.target.value && pImya(); $('#tel').onblur = e => {
  const n = nomer(e.target.value); if (n?.startsWith('+375')) e.target.value = n.replace(/(\+375)(\d\d)(\d{3})(\d\d)(\d\d)/, '$1 $2 $3-$4-$5'); if (e.target.value) pTel();
};
$('#imya').oninput = () => oshibka('imya', ''); $('#tel').oninput = () => oshibka('tel', ''); $('#soglasen').onchange = e => e.target.checked && oshibka('soglasen', '');

function chtoBronim() { return dom() + (sBaney() ? ' с баней' : ''); }
function kogda() { return tolkoBanya() ? (ot ? slovom(ot) : '') : ot && po ? period(ot, po) : ''; }
const domov = () => dom() === 'Оба дома' ? 2 : 1;
function itog() {
  const k = kogda(), ch = $('#chek'), bp = CENY.banya ? rub(CENY.banya) : 'подскажем'; ch.classList.toggle('est', !!k); svet(); if (!k) return;
  $('#itog').textContent = `${chtoBronim()}, ${nbsp(k)}, ${gost}\u00a0${sklon(gost, 'гость', 'гостя', 'гостей')}`;
  const x = tolkoBanya() ? { summa: CENY.banya || 0, stroki: [['Баня', CENY.banya ? 0 : null]] } : raschet(ot, po, gost, domov());
  const st = tolkoBanya() ? [['Цена бани', bp]] : x.stroki.map(([t, v]) => [t, rub(v)]);
  if (sBaney()) st.push(['Баня', bp]);
  $('#chek-l').replaceChildren(...st.map(([t, v]) => { const l = document.createElement('li'), b = document.createElement('b'); b.textContent = v; l.append(t, b); return l; }));
  schetchik(x.summa + (sBaney() ? CENY.banya || 0 : 0));
}
let sK; function schetchik(v) { // сумма докручивается, а не прыгает
  const el = $('#summa'), slovo = document.createElement('small'), b = document.createElement('span'); slovo.textContent = !v ? 'Сумму назовут хозяева' : sBaney() && !CENY.banya ? 'За дом, без бани' : 'Всего';
  el.replaceChildren(slovo, b); const s0 = summa, t0 = performance.now(); summa = v; cancelAnimationFrame(sK);
  const shag = t => { const e = tiho.matches ? 1 : Math.min(1, (t - t0) / 700), q = 1 - Math.pow(1 - e, 3); b.textContent = v ? rub(Math.round((s0 + (v - s0) * q) / (e < 1 ? 10 : 1)) * (e < 1 ? 10 : 1)) : ''; if (e < 1) sK = requestAnimationFrame(shag); }; shag(t0);
}

forma.addEventListener('submit', async e => {
  e.preventDefault(); oshibka('obsh', '');
  const netDat = !ot || (!po && !tolkoBanya());
  if (netDat) skazat(!ot ? (tolkoBanya() ? 'Выберите день для бани.' : 'Выберите день заезда и день выезда.') : 'Осталось выбрать день выезда.', true);
  const bad = [pImya() && $('#imya'), pTel() && $('#tel'), pSogl() && $('#soglasen')].filter(Boolean);
  if (netDat) { $('#kal').scrollIntoView({ behavior: tiho.matches ? 'auto' : 'smooth', block: 'center' }); return; }
  if (bad.length) { bad[0].focus(); return; }
  const kn = $('#otpravit'), zayavka = { dom: dom(), banya: sBaney(), ot, po: po || ot, gosti: gost, imya: $('#imya').value.trim(), tel: nomer($('#tel').value), slovo: $('#slovo').value.trim(), soglasie: true, website: forma.elements.website.value };
  kn.disabled = true; $('span', kn).textContent = 'Отправляем…';
  try {
    if (CHERNOVIK) await new Promise(r => setTimeout(r, 900));
    else {
      const r = await fetch('api/book.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(zayavka) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 409) { await zagruzit(); ot = po = null; obnovit(); skazat('Извините, эти даты только что заняли. Выберите другие, пожалуйста.', true); $('#kal').scrollIntoView({ block: 'center' }); return; }
      if (r.status === 400 && j.error) { oshibka('obsh', j.error); return; }
      if (r.status === 429) { oshibka('obsh', 'Вы уже отправили несколько заявок. Подождите десять минут или позвоните: +375 29 677-30-06.'); return; }
      if (!r.ok) throw new Error(j.error || r.status);
    }
    $('#gotovo-t').textContent = CHERNOVIK
      ? `${chtoBronim()}, ${kogda()}. Это черновик сайта, поэтому заявка никуда не ушла. На рабочем сайте она придёт хозяевам в Telegram.`
      : `${chtoBronim()}, ${kogda()}. Хозяева позвонят на ${$('#tel').value} и подтвердят даты.`;
    forma.classList.add('uhod');
    setTimeout(() => { forma.classList.add('sdano'); $('#gotovo').hidden = false; $('#gotovo').focus({ preventScroll: true }); $('#bron').scrollIntoView({ behavior: tiho.matches ? 'auto' : 'smooth' }); }, tiho.matches ? 0 : 350);
  } catch { oshibka('obsh', 'Заявка не отправилась. Позвоните нам: +375 29 677-30-06, забронируем по телефону.'); }
  finally { kn.disabled = false; $('span', kn).textContent = 'Отправить заявку'; }
});
function zanovo() { $('#gotovo').hidden = true; forma.classList.remove('sdano', 'uhod'); ot = po = null; $('#soglasen').checked = false; smenaDoma(); }
$('#eshe').onclick = zanovo;

/* ---------- копирование ---------- */
let tT; const tost = t => { const el = $('#tost'); el.textContent = t; el.classList.add('vidno'); clearTimeout(tT); tT = setTimeout(() => el.classList.remove('vidno'), 2400); };
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  const v = b.dataset.copy; let ok = true;
  try { await navigator.clipboard.writeText(v); }
  catch { const a = document.createElement('textarea'); a.value = v; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); b.focus(); }
  tost(ok ? b.dataset.slovo || 'Номер скопирован' : v);
}));

/* ---------- цвет фона и плавающая кнопка ---------- */
const bloki = $$('[data-bg]'), plavaet = $('#plavaet'); let zhdet = false;
function prokrutka() {
  zhdet = false;
  const h = innerHeight, sered = h * .55, b = bloki.findLast(x => x.getBoundingClientRect().top <= sered) || bloki[0], c = b.dataset.bg;
  if (document.body.dataset.c !== c) { document.body.dataset.c = c; document.body.style.backgroundColor = c; }
  const f = $('#bron').getBoundingClientRect(), vid = scrollY > h * .6 && $('#kuki').hidden && !(f.top < h * .8 && f.bottom > h * .2);
  plavaet.classList.toggle('vidno', vid); plavaet.tabIndex = vid ? 0 : -1; plavaet.setAttribute('aria-hidden', String(!vid));
}
addEventListener('scroll', () => { if (!zhdet) { zhdet = true; requestAnimationFrame(prokrutka); } }, { passive: true });
addEventListener('resize', prokrutka);

/* ---------- просмотр фото ---------- */
const FOTO = {
  dom1: { 'd1-dom': 'Дом-1 со двора', 'd1-gostinaya2': 'Гостиная', 'd1-kuhnya': 'Кухня-столовая с длинным столом', 'd1-plita': 'Плита, мойка, микроволновка', 'd1-spalnya1': 'Спальня с тремя односпальными кроватями', 'd1-spalnya2': 'Спальня с двуспальной и односпальной кроватью', 'd1-gostinaya': 'Гостиная, вид на прихожую', 'd1-prihozhaya': 'Прихожая, дальше кухня', 'd1-dush': 'Душ и туалет' },
  dom2: { 'd2-dom': 'Дом-2 со двора', 'd2-divan': 'Гостиная с угловым диваном', 'd2-kuhnya': 'Кухня и большой стол', 'd2-gostinaya': 'Гостиная и лестница наверх', 'd2-spalnya1': 'Спальня с широкой кроватью', 'd2-spalnya2': 'Спальня с двумя кроватями', 'd2-mansarda': 'Спальня под скатом крыши', 'd2-veranda': 'Крытая веранда', 'd2-prihozhaya': 'Прихожая', 'd2-koridor': 'Коридор второго этажа', 'd2-spalnya3': 'Та же спальня, небольшой диван', 'd2-mansarda2': 'Она же, вид на окно', 'd2-umyvalnik': 'Умывальник на втором этаже', 'd2-tualet': 'Туалет на первом этаже', 'd2-vezd': 'Въезд во двор', 'd2-zabor': 'Дом-2 с улицы' },
  banya: { 'b-kamin': 'Комната отдыха с камином', 'b-predbannik': 'Стол у окон', 'b-moyka': 'Мойка', 'b-dver': 'Из комнаты отдыха в мойку', 'b-parnaya': 'Парная с полками в три яруса' },
  dvor: { 'dvor-kacheli': 'Качели и мангал во дворе', 'd2-vezd': 'Въезд во двор' },
};
/* ---------- галереи ---------- */
const V_GALEREE = { dom1: 7, dom2: 7, banya: 3 }; // столько первых фото в ленте, остальные в просмотре
$$('[data-gal]').forEach(g => {
  const k = g.dataset.gal, vse = Object.entries(FOTO[k]), f = vse.slice(0, V_GALEREE[k]);
  g.innerHTML = `<div class="kadr"><div class="lenta">${f.map(([n, t], i) => `<button type="button" aria-label="Открыть крупно: ${t}"${i ? ' tabindex="-1"' : ''}><img src="img/${n}.webp" alt="${t}" width="1600" height="1200" loading="lazy" decoding="async" draggable="false"></button>`).join('')}</div><div class="strelki"><button type="button" aria-label="Предыдущее фото"><svg><use href="#i-strelka"/></svg></button><button type="button" aria-label="Следующее фото"><svg><use href="#i-strelka"/></svg></button></div></div>`
    + `<p class="gal-p"><span></span><span></span></p><div class="mini" role="group" aria-label="Выбрать фото">${f.map(([n, t]) => `<button type="button" aria-label="${t}"><img src="img/m/${n}.webp" alt="" width="264" height="198" loading="lazy"></button>`).join('')}<button type="button" class="vse">Все ${mnogo(vse.length, 'фото', 'фото', 'фото')}</button></div>`;
  const l = $('.lenta', g), kn = $$('.lenta button', g), mini = $('.mini', g), mk = $$('button:not(.vse)', mini), [nz, vp] = $$('.strelki button', g), [p1, p2] = $$('.gal-p span', g);
  let i = -1, trogal = false, tP;
  const na = n => l.scrollTo({ left: n * l.clientWidth, behavior: tiho.matches ? 'auto' : 'smooth' });
  const stalo = n => {
    if (n === i || !f[n]) return; const pervyy = i < 0; i = n;
    mk.forEach((b, j) => b.setAttribute('aria-current', String(j === n))); kn.forEach((b, j) => b.tabIndex = j === n ? 0 : -1); nz.disabled = !n; vp.disabled = n === f.length - 1;
    p1.classList.add('smena'); clearTimeout(tP); tP = setTimeout(() => { p1.textContent = f[n][1]; p1.classList.remove('smena'); }, pervyy ? 0 : 170); p2.textContent = `${n + 1} из ${f.length}`;
    if (!pervyy) mini.scrollTo({ left: mk[n].offsetLeft - mini.offsetLeft - mini.clientWidth / 2 + mk[n].offsetWidth / 2, behavior: tiho.matches ? 'auto' : 'smooth' });
  };
  l.addEventListener('scroll', () => stalo(Math.round(l.scrollLeft / l.clientWidth)), { passive: true });
  for (const s of ['pointerdown', 'wheel', 'touchstart', 'keydown']) g.addEventListener(s, () => trogal = true, { passive: true });
  nz.onclick = () => na(i - 1); vp.onclick = () => na(i + 1); mk.forEach((b, j) => b.onclick = () => na(j));
  kn.forEach((b, j) => b.onclick = () => otkrytFoto(f[j][0])); $('.vse', g).onclick = () => otkrytFoto(f[i][0]);
  addEventListener('resize', () => l.scrollTo({ left: i * l.clientWidth, behavior: 'instant' })); stalo(0);
  // один раз сама перелистывает на второе фото: видно, что её можно листать
  if (!tiho.matches) { const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect(); setTimeout(() => { if (!trogal && !i) na(1); }, 1500); }, { threshold: .75 }); o.observe($('.kadr', g)); }
});

const pr = $('#prosmotr'), prImg = $('#pr-img'); let nabor = [], fi = 0, fOt;
const stavit = () => { const [n, t] = nabor[fi]; prImg.src = `img/${n}.webp`; prImg.alt = t; $('#pr-t').textContent = `${t}. ${fi + 1} из ${nabor.length}`; };
const pokaz = k => { fi = (fi + k + nabor.length) % nabor.length; prImg.classList.add('smena'); setTimeout(async () => { stavit(); try { await prImg.decode(); } catch { } prImg.classList.remove('smena'); }, tiho.matches ? 0 : 200); };
const zakryt = () => { pr.classList.remove('vidno'); setTimeout(() => { pr.close(); fOt?.focus({ preventScroll: true }); }, tiho.matches ? 0 : 340); };
window.otkrytFoto = (n, otkuda) => {
  const k = (otkuda === 'dvor' && FOTO.dvor[n] && 'dvor') || Object.keys(FOTO).find(x => FOTO[x][n]); if (!k) return;
  nabor = Object.entries(FOTO[k]); fi = nabor.findIndex(x => x[0] === n); fOt = document.activeElement; stavit(); pr.showModal(); requestAnimationFrame(() => requestAnimationFrame(() => pr.classList.add('vidno')));
};
$$('[data-foto]').forEach(b => b.addEventListener('click', () => otkrytFoto(b.dataset.foto, b.closest('#dvor') ? 'dvor' : '')));
$('#pr-zakr').onclick = zakryt; $('#pr-l').onclick = () => pokaz(-1); $('#pr-p').onclick = () => pokaz(1);
pr.addEventListener('cancel', e => { e.preventDefault(); zakryt(); });
pr.addEventListener('click', e => { if (e.target === pr) zakryt(); });
pr.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') pokaz(-1); if (e.key === 'ArrowRight') pokaz(1); });
let sx = null; pr.addEventListener('pointerdown', e => sx = e.clientX); pr.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) pokaz(e.clientX < sx ? 1 : -1); sx = null; });

/* ---------- вечер: сколько ночей, столько окон ---------- */
// место каждого окна на вечернем фото, в процентах: слева, сверху, ширина, высота
const OKNA = {"Дом-1": [[20.86, 37.79, 31.26, 54.42], [38.3, 35.2, 35.1, 59.21], [9.91, 42.9, 26.49, 39.42], [0.0, 41.52, 15.93, 47.12], [64.9, 38.28, 21.18, 55.64]], "Дом-2": [[23.79, 33.83, 31.92, 58.18], [32.62, 34.27, 38.25, 57.55], [64.38, 40.32, 30.88, 48.75], [71.79, 42.2, 27.79, 45.44], [0.67, 42.07, 20.42, 45.19], [10.33, 10.74, 20.58, 37.39], [3.21, 17.04, 18.62, 38.51]]};
const PORYADOK = { 'Дом-1': [1, 0, 2, 3, 4], 'Дом-2': [0, 2, 3, 4, 1, 6, 5] };
$$('#vecher .vd').forEach(v => (OKNA[v.dataset.v] || []).forEach((p, i) => {
  const m = document.createElement('img'); m.className = 'svet'; m.loading = 'lazy'; m.alt = ''; m.src = `img/vecher${v.dataset.v === 'Дом-1' ? 1 : 2}-o${i + 1}.webp`;
  Object.assign(m.style, { left: p[0] + '%', top: p[1] + '%', width: p[2] + '%', height: p[3] + '%' }); $('.vk', v).append(m);
}));
function svet() {
  const x = dom(), n = !ot ? 0 : po ? nochey(ot, po) : 1;
  $$('#vecher .vd').forEach(v => {
    const k = v.dataset.v, da = x === 'Оба дома' ? k !== 'Баня' : x === 'Только баня' ? k === 'Баня' : k === x; v.classList.toggle('da', da); v.classList.toggle('gorit', da && n > 0);
    const l = $$('.svet', v); (PORYADOK[k] || []).forEach((j, i) => { const g = da && i < n; if (g && !l[j].classList.contains('gorit')) l[j].style.setProperty('--d', i * 160 + 'ms'); l[j].classList.toggle('gorit', g); });
  });
}

/* ---------- цены и год на срезе бревна ---------- */
const CVET = { nesezon: '#a9bcc0', sezon: '#e8b42f', prazdnik: '#b4472f', ng: '#24503f' };
let vybS = sezonDnya(segodnya());
const cenaS = k => k === 'ng' ? CENY.ng : CENY[k][0];
const naChel = k => Math.round(k === 'ng' ? CENY.ng / MAKS / 2 : CENY[k][0] / BAZA);
const proS = k => k === 'ng' ? `За дом за двое суток, до ${MAKS} гостей. Вдесятером по ${naChel(k)} BYN с человека за сутки.` : `За дом за сутки, до ${BAZA} гостей. Впятером по ${naChel(k)} BYN с человека. С шестого гостя доплата ${CENY[k][1]} BYN.`;
{ // рисуем один раз: ровные кольца, доли стоят встык
  const C = 250, ug = (m, d) => (Date.UTC(2025, m - 1, d) - Date.UTC(2025, 0, 1)) / 864e5 / 365 * 360, tk = (a, r) => { const x = (a - 90) * Math.PI / 180; return [C + r * Math.cos(x), C + r * Math.sin(x)].map(v => v.toFixed(2)).join(' '); };
  const dolya = (k, a, b) => `<path class="dolya" data-s="${k}" fill="${CVET[k]}" d="M${tk(a, 98)}L${tk(a, 197)}A197 197 0 ${b - a > 180 ? 1 : 0} 1 ${tk(b, 197)}L${tk(b, 98)}A98 98 0 ${b - a > 180 ? 1 : 0} 0 ${tk(a, 98)}Z"/>`;
  const kr = (r, w, c, o = 1) => `<circle cx="250" cy="250" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`;
  const grani = [-2, 2, 9, ug(5, 1), ug(10, 1)].map(a => `<path d="M${tk(a, 98)}L${tk(a, 197)}"/>`).join('');
  const mes = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'].map((m, i) => { const u = (ug(i + 1, 15) - 90) * Math.PI / 180, x = (C + 242 * Math.cos(u)).toFixed(1), y = (C + 231 * Math.sin(u)).toFixed(1); return `<text class="mz" data-m="${i + 1}" x="${x}" y="${+y + 6}" font-size="17">${m}</text>`; }).join('');
  const t = chisla(segodnya()), [tx, ty] = tk(ug(t[1], t[2]), 206).split(' ');
  // Новый год и праздники на круге чуть шире настоящих, иначе их не видно и не нажать
  $('#god').innerHTML = `<svg viewBox="0 0 500 500" role="img" aria-label="Год по сезонам на срезе бревна">${dolya('nesezon', 9, ug(5, 1))}${dolya('sezon', ug(5, 1), ug(10, 1))}${dolya('nesezon', ug(10, 1), 358)}${dolya('prazdnik', 2, 9)}${dolya('ng', -2, 2)}<g pointer-events="none">${[112, 125, 136, 151, 163, 179].map((r, i) => kr(r, i % 2 ? 1 : 1.6, '#4d3a29', .2)).join('')}<g stroke="#f3e6ba" stroke-width="3">${grani}</g>${kr(206, 14, '#6d4b2a')}${kr(211.5, 3, '#4d3a29')}</g><circle cx="250" cy="250" r="97" fill="#fbf1d2"/>${mes}<text class="g-c" x="250" y="258"></text><text class="g-t" x="250" y="288"></text><circle cx="${tx}" cy="${ty}" r="8.5" fill="#fffdf4" stroke="#26231f" stroke-width="4"><title>Сегодня</title></circle></svg>`;
  $('#sezony').innerHTML = Object.entries(SEZONY).map(([k, v]) => `<button type="button" data-s="${k}"><i style="background:${CVET[k]}"></i><span><b>${v.imya}</b><br><small>${v.kogda}</small></span><span class="sz-c"></span><span class="sz-p"></span></button>`).join('');
  $$('.ceny [data-s]').forEach(e => e.addEventListener('click', () => { vybS = e.dataset.s; ceny(); }));
}
let tG; function ceny() {
  $$('#sezony button').forEach(b => { const k = b.dataset.s; $('.sz-c', b).textContent = rub(cenaS(k)); $('.sz-p', b).textContent = proS(k); b.setAttribute('aria-pressed', String(k === vybS)); });
  $$('.dolya').forEach(d => d.classList.toggle('vyb', d.dataset.s === vybS));
  const VM = { nesezon: [10, 11, 12, 1, 2, 3, 4], sezon: [5, 6, 7, 8, 9], prazdnik: [1], ng: [12, 1] }[vybS]; $$('.mz').forEach(m => m.classList.toggle('vyb', VM.includes(+m.dataset.m)));
  const a = $('.g-c'), b = $('.g-t'), nov = String(cenaS(vybS)); clearTimeout(tG); [a, b].forEach(x => x.classList.add('smena'));
  tG = setTimeout(() => { a.textContent = nov; b.textContent = vybS === 'ng' ? 'BYN за двое суток' : 'BYN за сутки'; [a, b].forEach(x => x.classList.remove('smena')); }, a.textContent ? 240 : 0);
  const s = sezonDnya(segodnya());
  $$('[data-segodnya]').forEach(e => { e.textContent = s === 'ng' ? `${rub(CENY.ng)} за Новый год` : `${rub(CENY[s][0])} за сутки`; e.nextElementSibling.textContent = proS(s); });
  const desh = ['nesezon', 'sezon', 'prazdnik'].reduce((a, k) => CENY[k][0] < CENY[a][0] ? k : a);
  $('[data-s-cheloveka]').textContent = naChel(desh); $('[data-uslovie]').textContent = `Если едете впятером${desh === 'nesezon' ? ' не в сезон' : ''}. Дом целиком от ${rub(CENY[desh][0])}, сдаём от двух суток.`;
  $('[data-cena-bani]').textContent = CENY.banya ? rub(CENY.banya) : 'Цену подскажем при брони';
}

/* ---------- старт ---------- */
// вернулись на вкладку через время: даты могли занять
let obnovleno = Date.now();
document.addEventListener('visibilitychange', () => {
  if (CHERNOVIK || document.hidden || Date.now() - obnovleno < 60e3) return;
  obnovleno = Date.now(); zagruzit().then(() => ot ? smenaDoma() : obnovit()).catch(() => { });
});
// сообщение о данных: запоминаем только то, что его прочли
{ const k = $('#kuki'), g = $('.g-niz'); let bylo = false; try { bylo = localStorage.getItem('sd-prochli') === '1'; } catch { }
  if (!bylo) { k.hidden = false; setTimeout(() => { k.classList.add('vidno'); const z = innerHeight - g.parentElement.getBoundingClientRect().bottom; if (scrollY < 50) g.style.transform = `translateY(${-Math.max(0, k.offsetHeight + 22 - Math.max(0, z))}px)`; }, 900); }
  $('#kuki-ok').onclick = () => { try { localStorage.setItem('sd-prochli', '1'); } catch { } k.classList.remove('vidno'); g.style.transform = ''; setTimeout(() => { k.hidden = true; prokrutka(); }, tiho.matches ? 0 : 700); }; }
ceny(); setka = narisovat(); ramka.append(setka); schet(0); smenaDoma(); prokrutka();
zagruzit().then(() => obnovit()).catch(() => skazat('Не получилось загрузить занятые даты. Выберите удобные, хозяева проверят и перезвонят.', true));
