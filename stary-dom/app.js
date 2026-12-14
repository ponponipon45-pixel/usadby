'use strict';
// SERVER = false: сайт открыт без нашего сервера. Занятых дат он не знает и так и говорит, а готовую заявку гость отправляет сам.
// raw/sborka.py ставит true: рабочий сайт ходит только к себе, в api/.
const SERVER = false;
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
let izvestno = false; // знаем ли занятые даты
const zanyato = { 'Дом-1': new Set(), 'Дом-2': new Set(), 'Баня': new Set() }; // ночи; у бани дни
const dobavit = (chto, s, po) => { for (let d = s; d < po; d = plus(d, 1)) zanyato[chto]?.add(d); };
async function zagruzit() {
  if (!SERVER) return;
  const r = await fetch('api/busy.php', { cache: 'no-store' });
  if (!r.ok) throw new Error('busy ' + r.status);
  for (const k in zanyato) zanyato[k].clear();
  const o = await r.json();
  for (const b of o.busy) dobavit(b.dom, b.s, b.po);
  izvestno = true;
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

const svobodno = () => izvestno ? 'Свободно.' : 'Свободны ли даты, подтвердят хозяева.';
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
    b.style.setProperty('--d', vnutri && zazhech && po ? Math.min(nochey(ot, d), 14) * 12 + 'ms' : '0s');
    const kl = { prosh, zan, kray, svet: vnutri, ot: d === ot, po: d === (po || ot), pred: false };
    for (const k in kl) b.classList.toggle(k, !!kl[k]);
    b.disabled = prosh;
    b.setAttribute('aria-label', `${slovom(d)}, ${prosh ? 'прошло' : d === ot ? (tolkoBanya() ? 'выбрано' : 'заезд') + ', нажмите, чтобы снять' : d === po ? 'выезд' : vnutri ? 'выбрано' : zan ? 'занято' : izvestno ? 'свободно' : 'можно выбрать'}`);
    b.setAttribute('aria-pressed', String(!!vnutri));
  }
  $$('.den', setka).at(-1).classList.add('konec');
  $('#sbros').classList.toggle('est', !!ot); $('#l-zan').hidden = !izvestno; $('#l-svob').textContent = izvestno ? 'свободно' : 'можно выбрать';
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
  ramka.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 240, easing: 'cubic-bezier(.22,.8,.28,1)' });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    staraya.style.transform = `translateX(${-k * 100}%)`; staraya.style.opacity = '0'; setka.style.transform = ''; setka.style.opacity = '';
  }));
  setTimeout(() => { staraya.remove(); edet = false; }, 260);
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
  let t = `${period(ot, po)}, ${n}\u00a0${sklon(n, 'ночь', 'ночи', 'ночей')}. ${svobodno()}`;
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
    else skazat(po ? `${period(ot, po)}. ${svobodno()}${sBaney() ? baniaZanyata() : ''}` : prosVyezd());
  } else skazat(tolkoBanya() ? 'Нажмите день, когда хотите в баню.' : 'Нажмите день заезда.');
  schet(0); obnovit();
}
$$('input[name=dom],input[name=banya]').forEach(i => i.addEventListener('change', smenaDoma));
$$('[data-dom]').forEach(b => b.addEventListener('click', () => {
  if (forma.classList.contains('sdano')) zanovo();
  forma.elements.dom.value = b.dataset.dom || (tolkoBanya() ? 'Дом-1' : dom()); forma.elements.banya.value = b.dataset.banya; smenaDoma();
  $('#bron').scrollIntoView({ behavior: tiho.matches ? 'auto' : 'smooth' });
}));

// ближайшие свободные пятница, суббота и воскресенье для выбранного дома
$('#blizh').onclick = () => {
  if (forma.classList.contains('sdano')) zanovo();
  if (tolkoBanya()) { forma.elements.dom.value = 'Дом-1'; smenaDoma(); }
  let d = plus(segodnya(), 1);
  for (let i = 0; i < 120; i++, d = plus(d, 1)) if (new Date(d).getUTCDay() === 5 && !net(d) && !net(plus(d, 1)) && !raschet(d, plus(d, 2), 1, 1).oshibka) break;
  const [y, m] = chisla(d); mes = [y, m - 1]; { const s = narisovat(); setka.replaceWith(s); setka = s; }
  ot = d; po = plus(d, 2); skazat(`Ближайшие выходные: ${period(ot, po)}. ${svobodno()} Другие даты можно нажать тут же.`); obnovit(true);
  $('#kal').scrollIntoView({ behavior: tiho.matches ? 'auto' : 'smooth', block: 'center' });
};

/* ---------- поля ---------- */
const schet = k => { const m = tolkoBanya() ? MAKS : MAKS * domov(); gost = Math.min(m, Math.max(1, gost + k)); $('#gosti').textContent = gost; $('#minus').disabled = gost === 1; $('#plus').disabled = gost >= m; itog(); };
$('#minus').onclick = () => schet(-1); $('#plus').onclick = () => schet(1);

// Номер проверяем дважды: тут, чтобы подсказать гостю, и на сервере, потому что эту проверку можно обойти.
function razborTel(v) { // { n: '+375…' } или { o: 'что не так' }
  v = v.trim(); let d = v.replace(/\D/g, ''); const hvat = (n, nado) => `Не хватает ${nado - n}\u00a0${sklon(nado - n, 'цифры', 'цифр', 'цифр')}.`;
  if (/[a-zа-яё]/i.test(v)) return { o: 'В номере остались буквы.' };
  if (!d) return { o: 'Напишите номер, хозяева перезвонят на него.' };
  if (/^80\d{2}/.test(d)) d = '375' + d.slice(2); else if (/^(25|29|33|44)\d{7}$/.test(d)) d = '375' + d; else if (/^8\d{10}$/.test(d)) d = '7' + d.slice(1);
  if (d.startsWith('375')) {
    if (d.length >= 5 && !/^375(25|29|33|44)/.test(d)) return { o: 'Нужен мобильный: после +375 идёт 25, 29, 33 или 44.' };
    if (d.length < 12) return { o: hvat(d.length, 12) }; if (d.length > 12) return { o: 'В номере лишние цифры.' };
    return /^375\d\d(0|(\d)\2{6}$|1234567$)/.test(d) ? { o: 'Такого номера не бывает, проверьте цифры.' } : { n: '+' + d };
  }
  if (d[0] === '7' && (v[0] === '+' || d.length === 11)) return d.length < 11 ? { o: hvat(d.length, 11) } : /^7[3-9]\d{9}$/.test(d) ? { n: '+' + d } : { o: 'Проверьте российский номер: +7 и ещё десять цифр.' };
  if (v[0] !== '+') return { o: 'Начните с кода страны, например +375.' };
  return d.length < 10 ? { o: hvat(d.length, 10) } : d.length > 15 ? { o: 'В номере лишние цифры.' } : { n: '+' + d };
}
const nomer = v => razborTel(v).n || null;
const krasivo = d => { const m = d.match(/^375(\d{0,2})(\d{0,3})(\d{0,2})(\d{0,2})/); return '+375' + (m[1] && ' ' + m[1]) + (m[2] && ' ' + m[2]) + (m[3] && '-' + m[3]) + (m[4] && '-' + m[4]); };
function oshibka(id, t) {
  const o = $('#o-' + id); let s = $('span', o); if (!s) { s = document.createElement('span'); o.append(s); }
  if (t) s.textContent = t; o.classList.toggle('est', !!t); o.closest('.pole')?.classList.toggle('bad', !!t);
  const p = $('#' + id); if (p) { p.setAttribute('aria-invalid', String(!!t)); p.setAttribute('aria-describedby', 'o-' + id); }
  return !!t;
}
const pImya = () => oshibka('imya', /\p{L}.*\p{L}/u.test($('#imya').value) ? '' : 'Напишите имя, чтобы знать, как обращаться.');
const pTel = () => oshibka('tel', razborTel($('#tel').value).o || '');
const pSogl = () => oshibka('soglasen', $('#soglasen').checked ? '' : 'Без согласия мы не можем принять телефон. Можно просто позвонить нам.');
$('#imya').onblur = e => e.target.value && pImya(); $('#tel').onblur = e => {
  const n = nomer(e.target.value); if (n?.startsWith('+375')) e.target.value = krasivo(n.slice(1)); if (e.target.value) pTel();
};
$('#imya').oninput = () => oshibka('imya', ''); $('#tel').oninput = e => { // пробелы и чёрточки ставим сами, пока гость печатает в конце строки
  oshibka('tel', ''); const t = e.target, d = t.value.replace(/\D/g, '');
  if (/^insert(Text|Comp)/.test(e.inputType || '') && t.selectionStart === t.value.length && /^375\d{2,9}$/.test(d)) t.value = krasivo(d);
}; $('#soglasen').onchange = e => e.target.checked && oshibka('soglasen', '');

function chtoBronim() { return dom() + (sBaney() ? ' с баней' : ''); }
function kogda() { return tolkoBanya() ? (ot ? slovom(ot) : '') : ot && po ? period(ot, po) : ''; }
const domov = () => dom() === 'Оба дома' ? 2 : 1;
function itog() {
  const k = kogda(), ch = $('#chek'), bp = CENY.banya ? rub(CENY.banya) : 'подскажем'; ch.classList.toggle('est', !!k); svet(); if (!k) return;
  $('#itog').textContent = `${chtoBronim()}, ${nbsp(k).replace('–', '\u2060–\u2060')}, ${gost}\u00a0${sklon(gost, 'гость', 'гостя', 'гостей')}`;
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

const jdat = ms => new Promise(r => setTimeout(r, ms));
let klyuch = '', klyuchV = 0;
async function vzyatKlyuch() { if (!SERVER) return; klyuch = ''; const r = await fetch('api/klyuch.php', { method: 'POST' }); klyuch = (await r.json()).klyuch || ''; klyuchV = Date.now(); }
async function poslat(z, povtor) {
  if (povtor || !klyuch || Date.now() - klyuchV > 66e5) await vzyatKlyuch();
  await jdat(Math.max(0, klyuchV + 4100 - Date.now())); // робот жмёт мгновенно, сервер такое не берёт
  const r = await fetch('api/book.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...z, klyuch }) }), j = await r.json().catch(() => ({})); klyuch = '';
  return r.status === 403 && j.error === 'klyuch' && !povtor ? poslat(z, true) : [r, j];
}
forma.addEventListener('submit', async e => {
  e.preventDefault(); oshibka('obsh', ''); if (kuki !== 'da') return pokazKuki();
  const netDat = !ot || (!po && !tolkoBanya());
  if (netDat) skazat(!ot ? (tolkoBanya() ? 'Выберите день для бани.' : 'Выберите день заезда и день выезда.') : 'Осталось выбрать день выезда.', true);
  const bad = [pImya() && $('#imya'), pTel() && $('#tel'), pSogl() && $('#soglasen')].filter(Boolean);
  if (netDat) { $('#kal').scrollIntoView({ behavior: tiho.matches ? 'auto' : 'smooth', block: 'center' }); return; }
  if (bad.length) { bad[0].focus(); return; }
  const kn = $('#otpravit'), zayavka = { dom: dom(), banya: sBaney(), ot, po: po || ot, gosti: gost, imya: $('#imya').value.trim(), tel: nomer($('#tel').value), slovo: $('#slovo').value.trim(), soglasie: true, website: forma.elements.website.value };
  if (!SERVER) return itogZayavki('Осталось отправить хозяевам', 'Текст заявки готов. Отправьте его сообщением на +375 29 677-30-06 или позвоните.', { tekst: true });
  kn.disabled = true; $('span', kn).textContent = 'Отправляем…';
  const ZVON = ' Позвоните, пожалуйста: +375 29 677-30-06.';
  try {
    const [r, j] = await poslat(zayavka);
    if (r.status === 409) { await zagruzit(); ot = po = null; obnovit(); skazat('Извините, эти даты только что заняли. Выберите другие, пожалуйста.', true); $('#kal').scrollIntoView({ block: 'center' }); return; }
    if (r.status === 400 && j.error) return oshibka('obsh', j.error);
    if (r.status === 429) return oshibka('obsh', j.error === 'potok' ? 'Сейчас на сайт идёт слишком много заявок.' + ZVON : 'Вы уже отправили несколько заявок. Подождите десять минут или позвоните: +375 29 677-30-06.');
    if (r.status === 403) return oshibka('obsh', 'Через сайт принять заявку не получилось.' + ZVON);
    if (!r.ok) throw new Error(j.error || r.status);
    itogZayavki('Заявка у хозяев', `${chtoBronim()}, ${kogda()}. Хозяева позвонят на ${$('#tel').value} и подтвердят даты.${j.bot ? ' Подтвердите номер в Telegram, и ответ придёт ещё и туда.' : ''}`, { bot: j.bot });
  } catch { itogZayavki('Сайт не смог отправить заявку', 'Но текст готов. Отправьте его сообщением на +375 29 677-30-06 или позвоните.', { tekst: true }); }
  finally { kn.disabled = false; $('span', kn).textContent = KNOPKA; if (SERVER && kuki === 'da') vzyatKlyuch().catch(() => { }); }
});
const KNOPKA = SERVER ? 'Отправить заявку' : 'Оформить заявку'; $('#otpravit span').textContent = KNOPKA;
// экран после заявки: принята, или готовый текст для сообщения хозяевам
function itogZayavki(z, t, { bot, tekst } = {}) {
  const slovo = $('#slovo').value.trim(), pis = `Здравствуйте! Хочу забронировать: ${chtoBronim()}, ${kogda()}, ${gost}\u00a0${sklon(gost, 'гость', 'гостя', 'гостей')}. ${$('#imya').value.trim()}, ${$('#tel').value}.${slovo ? ` Пожелания: ${slovo}.` : ''}${summa ? ` На сайте вышло ${rub(summa)}${sBaney() && !CENY.banya ? ' без бани' : ''}.` : ''}`, telefon = matchMedia('(pointer:coarse)').matches;
  $('#gotovo-z').textContent = z; $('#gotovo-t').textContent = t; $('#pismo').textContent = pis; $('#pismo').hidden = !tekst;
  const bt = $('#got-tg'), sms = $('#got-sms'), ko = $('#got-kopiya'); bt.hidden = !/^https:\/\/t\.me\//.test(bot || ''); if (!bt.hidden) bt.href = bot;
  sms.hidden = !(tekst && telefon); sms.href = `sms:+375296773006?&body=${encodeURIComponent(pis)}`; ko.hidden = !tekst; ko.className = telefon ? 'ssylka' : 'doska'; ko.onclick = () => kopirovat(pis, 'Текст скопирован'); $('#got-zvonok').hidden = !tekst;
  forma.classList.add('uhod');
  setTimeout(() => { forma.classList.add('sdano'); $('#gotovo').hidden = false; $('#gotovo').focus({ preventScroll: true }); $('#bron').scrollIntoView({ behavior: tiho.matches ? 'auto' : 'smooth' }); }, tiho.matches ? 0 : 350);
}
function zanovo() { $('#gotovo').hidden = true; forma.classList.remove('sdano', 'uhod'); ot = po = null; $('#soglasen').checked = false; smenaDoma(); }
$('#eshe').onclick = zanovo;

/* ---------- копирование ---------- */
let tT; const tost = t => { const el = $('#tost'); el.textContent = t; el.classList.add('vidno'); clearTimeout(tT); tT = setTimeout(() => el.classList.remove('vidno'), 2400); };
async function kopirovat(v, slovo, b) {
  let ok = true;
  try { await navigator.clipboard.writeText(v); }
  catch { const a = document.createElement('textarea'); a.value = v; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); b?.focus(); }
  tost(ok ? slovo : v);
}
// номер-ссылка: с телефона звонит и заодно копируется, на компьютере только копируется
$$('[data-copy]').forEach(b => b.addEventListener('click', e => { if (b.tagName === 'A' && matchMedia('(hover:hover) and (pointer:fine)').matches) e.preventDefault(); kopirovat(b.dataset.copy, b.dataset.slovo || 'Номер скопирован', b); }));

/* ---------- плавающая кнопка ---------- */
const plavaet = $('#plavaet'), ryadom = new Set(); let zhdet = false;
// рядом уже видна жёлтая кнопка: вторая такая же не нужна
{ const o = new IntersectionObserver(l => { l.forEach(e => e.isIntersecting ? ryadom.add(e.target) : ryadom.delete(e.target)); prokrutka(); }); $$('main .knopki .doska, #blizh').forEach(b => o.observe(b)); }
function prokrutka() {
  zhdet = false;
  const h = innerHeight;
  const f = $('#bron').getBoundingClientRect(), vid = scrollY > h * .6 && $('#kuki').hidden && !ryadom.size && !(f.top < h * .8 && f.bottom > h * .2);
  plavaet.classList.toggle('vidno', vid); plavaet.tabIndex = vid ? 0 : -1; plavaet.setAttribute('aria-hidden', String(!vid));
}
addEventListener('scroll', () => { if (!zhdet) { zhdet = true; requestAnimationFrame(prokrutka); } }, { passive: true });
addEventListener('resize', prokrutka);

/* ---------- просмотр фото ---------- */
const FOTO = {
  dom1: { 'd1-dom': 'Дом-1 со двора', 'd1-gostinaya2': 'Гостиная', 'd1-kuhnya': 'Кухня-столовая с длинным столом', 'd1-plita': 'Плита, мойка, микроволновка', 'd1-spalnya1': 'Спальня с тремя односпальными кроватями', 'd1-spalnya2': 'Спальня с двуспальной и односпальной кроватью', 'd1-gostinaya': 'Гостиная, вид на прихожую', 'd1-prihozhaya': 'Прихожая, дальше кухня', 'd1-dush': 'Душ и туалет' },
  dom2: { 'd2-dom': 'Дом-2 со двора', 'd2-divan': 'Гостиная с угловым диваном', 'd2-kuhnya': 'Кухня и большой стол', 'd2-gostinaya': 'Гостиная и лестница наверх', 'd2-veranda': 'Крытая веранда', 'd2-spalnya1': 'Спальня с широкой кроватью', 'd2-spalnya2': 'Спальня с двумя кроватями', 'd2-mansarda': 'Спальня под скатом крыши', 'd2-umyvalnik': 'Умывальник на втором этаже', 'd2-tualet': 'Туалет на первом этаже', 'd2-prihozhaya': 'Прихожая', 'd2-koridor': 'Коридор второго этажа', 'd2-spalnya3': 'Спальня с широкой кроватью, небольшой диван', 'd2-mansarda2': 'Спальня под скатом, вид на окно', 'd2-vezd': 'Въезд во двор', 'd2-zabor': 'Дом-2 с улицы' },
  banya: { 'b-kamin': 'Комната отдыха с камином', 'b-kupel': 'Купель во дворе, зимой', 'b-predbannik': 'Стол у окон', 'b-moyka': 'Мойка', 'b-parnaya': 'Парная с полками в три яруса', 'b-dver': 'Из комнаты отдыха в мойку' },
  zima: { 'z-dom': 'Дом-2 зимой', 'z-elka': 'Ёлка у бревенчатой стены', 'z-stol': 'Праздничный стол в Доме-2', 'z-dvor': 'Двор под снегом', 'b-kupel': 'Купель во дворе' },
  dni: { 'dvor-kacheli': 'Качели и мангал во дворе', 'b-kamin': 'Комната отдыха в бане', 'd2-veranda': 'Крытая веранда Дома-2', 'd2-vezd': 'Въезд во двор' },
};
// комнаты по этажам: нажал на название, увидел фото. Стены и размеры не рисуем, пока нет настоящего плана
const KOMNATY = {
  dom1: [['Что в доме, всё на одном этаже', { 'd1-kuhnya': ['Кухня-столовая', 'Газовая плита, холодильник, микроволновка, стиральная машина'], 'd1-gostinaya2': ['Гостиная', 'Деревянный стол с лавками, диваны, телевизор'], 'd1-spalnya1': ['Первая спальня', 'Три односпальные кровати'], 'd1-spalnya2': ['Вторая спальня', 'Двуспальная и односпальная кровати'], 'd1-dush': ['Душ и туалет', 'В доме, с водонагревателем'] }]],
  dom2: [['Внизу', { 'd2-divan': ['Гостиная', 'Угловой диван, телевизор, лестница наверх'], 'd2-kuhnya': ['Кухня', 'Длинный стол, холодильник, стиральная машина'], 'd2-veranda': ['Веранда', 'Крытая, со столом'], 'd2-tualet': ['Туалет', 'На первом этаже'] }], ['Наверху', { 'd2-spalnya1': ['Спальня', 'Широкая кровать и диванчик'], 'd2-spalnya2': ['Ещё спальня', 'Две односпальные кровати'], 'd2-mansarda': ['Спальня под скатом', 'Широкая кровать'], 'd2-umyvalnik': ['Умывальник', 'С зеркалом, вниз идти не надо'] }]],
  banya: [['Что в бане', { 'b-parnaya': ['Парная', 'Полки в три яруса. Веники дадим'], 'b-moyka': ['Мойка', 'Вход из комнаты отдыха'], 'b-kamin': ['Комната отдыха', 'Кирпичный камин, длинный стол с лавками'], 'b-kupel': ['Купель', 'Во дворе, с печкой и лесенкой'] }]],
};
$$('[data-komnaty]').forEach(e => { e.innerHTML = KOMNATY[e.dataset.komnaty].map(([et, k]) => `<div role="group" aria-label="${et}"><h3>${et}</h3><div style="--n:${Object.keys(k).length}">${Object.entries(k).map(([n, [t, o]]) => `<button type="button" data-k="${n}" aria-pressed="false"><b>${t}</b> <span>${o}</span></button>`).join('')}</div></div>`).join(''); });
/* ---------- галереи ---------- */
const V_GALEREE = { dom1: 9, dom2: 10, banya: 5 }; // столько первых фото в ленте, остальные в просмотре
$$('[data-gal]').forEach(g => {
  const k = g.dataset.gal, vse = Object.entries(FOTO[k]), f = vse.slice(0, V_GALEREE[k]);
  g.innerHTML = `<div class="kadr"><div class="lenta">${f.map(([n, t], i) => `<button type="button" aria-label="Открыть крупно: ${t}"${i ? ' tabindex="-1"' : ''}><img src="img/${n}.webp" srcset="img/s/${n}.webp 960w, img/${n}.webp 1600w" sizes="(max-width:720px) 62vw, ${k === 'banya' ? 1280 : 800}px" alt="${t}" width="1600" height="1200" loading="lazy" decoding="async" draggable="false"></button>`).join('')}</div><div class="strelki"><button type="button" aria-label="Предыдущее фото"><svg><use href="#i-strelka"/></svg></button><button type="button" aria-label="Следующее фото"><svg><use href="#i-strelka"/></svg></button></div></div>`
    + `<p class="gal-p"><span></span><span></span></p><div class="mini" role="group" aria-label="Выбрать фото">${f.map(([n, t]) => `<button type="button" aria-label="${t}"><img src="img/m/${n}.webp" alt="" width="264" height="198" loading="lazy"></button>`).join('')}<button type="button" class="vse">Все ${mnogo(vse.length, 'фото', 'фото', 'фото')}</button></div>`;
  const l = $('.lenta', g), kn = $$('.lenta button', g), mini = $('.mini', g), mk = $$('button:not(.vse)', mini), [nz, vp] = $$('.strelki button', g), [p1, p2] = $$('.gal-p span', g);
  let i = -1, trogal = false, tP;
  const komn = $$(`[data-komnaty="${k}"] button`), listnut = n => l.scrollTo({ left: n * l.clientWidth, behavior: tiho.matches ? 'auto' : 'smooth' });
  const na = async n => { // по кнопке кадры перетекают один в другой, пальцем листаются как обычно
    if (n === i || !f[n]) return; const nov = $('img', kn[n]); nov.loading = 'eager';
    if (tiho.matches) return l.scrollTo({ left: n * l.clientWidth, behavior: 'instant' });
    const sl = $('img', kn[i]).cloneNode(); sl.className = 'sloy'; sl.alt = ''; $('.kadr', g).append(sl); l.scrollTo({ left: n * l.clientWidth, behavior: 'instant' });
    await Promise.race([nov.decode().catch(() => { }), jdat(900)]); await sl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'cubic-bezier(.4,0,.3,1)' }).finished.catch(() => { }); sl.remove();
  };
  const stalo = n => {
    if (n === i || !f[n]) return; const pervyy = i < 0; i = n;
    mk.forEach((b, j) => b.setAttribute('aria-current', String(j === n))); kn.forEach((b, j) => b.tabIndex = j === n ? 0 : -1); nz.disabled = !n; vp.disabled = n === f.length - 1;
    komn.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === f[n][0])));
    p1.classList.add('smena'); clearTimeout(tP); tP = setTimeout(() => { p1.textContent = f[n][1]; p1.classList.remove('smena'); }, pervyy ? 0 : 170); p2.textContent = `${n + 1} из ${f.length}`;
    if (!pervyy) mini.scrollTo({ left: mk[n].offsetLeft - mini.offsetLeft - mini.clientWidth / 2 + mk[n].offsetWidth / 2, behavior: tiho.matches ? 'auto' : 'smooth' });
  };
  l.addEventListener('scroll', () => stalo(Math.round(l.scrollLeft / l.clientWidth)), { passive: true });
  for (const s of ['pointerdown', 'wheel', 'touchstart', 'keydown']) g.addEventListener(s, () => trogal = true, { passive: true });
  nz.onclick = () => na(i - 1); vp.onclick = () => na(i + 1); mk.forEach((b, j) => b.onclick = () => na(j));
  komn.forEach(b => b.onclick = () => { trogal = true; na(f.findIndex(x => x[0] === b.dataset.k)); const r = $('.kadr', g).getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) $('.kadr', g).scrollIntoView({ behavior: tiho.matches ? 'auto' : 'smooth', block: 'center' }); });
  kn.forEach((b, j) => b.onclick = () => otkrytFoto(f[j][0])); $('.vse', g).onclick = () => otkrytFoto(f[i][0]);
  addEventListener('resize', () => l.scrollTo({ left: i * l.clientWidth, behavior: 'instant' })); stalo(0);
  // один раз сама перелистывает на второе фото: видно, что её можно листать
  if (!tiho.matches) { const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect(); setTimeout(() => { if (!trogal && !i) listnut(1); }, 1500); }, { threshold: .75 }); o.observe($('.kadr', g)); }
});

const pr = $('#prosmotr'), prImg = $('#pr-img'); let nabor = [], fi = 0, fOt;
const stavit = () => { const [n, t] = nabor[fi]; prImg.src = `img/${n}.webp`; prImg.alt = t; $('#pr-t').textContent = `${t}. ${fi + 1} из ${nabor.length}`; for (const d of [1, -1]) new Image().src = `img/${nabor[(fi + d + nabor.length) % nabor.length][0]}.webp`; };
const pokaz = k => { fi = (fi + k + nabor.length) % nabor.length; prImg.classList.add('smena'); setTimeout(async () => { stavit(); try { await prImg.decode(); } catch { } prImg.classList.remove('smena'); }, tiho.matches ? 0 : 180); };
const zakryt = () => { pr.classList.remove('vidno'); setTimeout(() => { pr.close(); fOt?.focus({ preventScroll: true }); }, tiho.matches ? 0 : 340); };
window.otkrytFoto = (n, otkuda) => {
  const k = (otkuda && FOTO[otkuda]?.[n] && otkuda) || Object.keys(FOTO).find(x => FOTO[x][n]); if (!k) return;
  nabor = Object.entries(FOTO[k]); fi = nabor.findIndex(x => x[0] === n); fOt = document.activeElement; stavit(); pr.showModal(); requestAnimationFrame(() => requestAnimationFrame(() => pr.classList.add('vidno')));
};
$$('[data-foto]').forEach(b => b.addEventListener('click', () => otkrytFoto(b.dataset.foto, b.closest('#dni') ? 'dni' : b.closest('#zima') ? 'zima' : '')));
$('#pr-zakr').onclick = zakryt; $('#pr-l').onclick = () => pokaz(-1); $('#pr-p').onclick = () => pokaz(1);
pr.addEventListener('cancel', e => { e.preventDefault(); zakryt(); });
pr.addEventListener('click', e => { if (e.target === pr) zakryt(); });
pr.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') pokaz(-1); if (e.key === 'ArrowRight') pokaz(1); if (e.key === 'Home') pokaz(-fi); if (e.key === 'End') pokaz(nabor.length - 1 - fi); });
let sx = null; pr.addEventListener('pointerdown', e => sx = e.clientX); pr.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) pokaz(e.clientX < sx ? 1 : -1); sx = null; });

/* ---------- выходные: на большом экране день переключает фото ---------- */
{ const d = $$('#dni .den-v'), vyb = i => d.forEach((x, j) => { x.classList.toggle('vyb', i === j); $('[data-den]', x).setAttribute('aria-pressed', String(i === j)); $('.dv-f', x).tabIndex = innerWidth > 900 && i !== j ? -1 : 0; });
  d.forEach((x, i) => { $('[data-den]', x).onclick = () => vyb(i); if (matchMedia('(hover:hover)').matches) $('.dv-t', x).addEventListener('pointerenter', () => vyb(i)); }); vyb(0); addEventListener('resize', () => vyb(d.findIndex(x => x.classList.contains('vyb')))); }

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
  $$('[data-rub]').forEach(e => e.textContent = rub(cenaS(e.dataset.rub))); $$('[data-chel]').forEach(e => e.textContent = naChel(e.dataset.chel)); $$('[data-dopl]').forEach(e => e.textContent = CENY[e.dataset.dopl][1]);
  $('[data-cena-bani]').textContent = CENY.banya ? rub(CENY.banya) : 'Цену подскажем при брони';
}

/* ---------- старт ---------- */
// вернулись на вкладку через время: даты могли занять
let obnovleno = Date.now();
document.addEventListener('visibilitychange', () => {
  if (!SERVER || document.hidden || Date.now() - obnovleno < 60e3) return;
  obnovleno = Date.now(); zagruzit().then(() => ot ? smenaDoma() : obnovit()).catch(() => { });
});
// Куки. Принял: запоминаем выбор, форма открывается. Отказался: не пишем в браузер ничего, поэтому спросим в следующий раз снова.
let kuki = null;
{
  const k = $('#kuki'), g = $('.g-niz'), KL = 'sd-kuki', pam = f => { try { return f(localStorage); } catch { return null; } };
  const forme = () => {
    const da = kuki === 'da'; $('#lichnoe').classList.toggle('sprt', !da); $('#bez').classList.toggle('sprt', da);
    $('#bez-t').textContent = kuki === 'net' ? 'Вы отказались от куки, поэтому онлайн-заявка выключена. Календарь и цены работают, а забронировать можно звонком.' : 'Форма ставит одну служебную куку, она отсекает спам. Примите её, и появятся поля для имени и телефона.';
  };
  window.pokazKuki = () => {
    k.hidden = false; setTimeout(() => { k.classList.add('vidno'); prokrutka(); // плашка с ценой приподнимается, если её закрыло
      if (scrollY < 50 && innerWidth > 720) { const a = g.getBoundingClientRect(), b = k.offsetLeft + k.offsetWidth; if (b > a.left) g.style.transform = `translateY(${-Math.max(0, k.offsetHeight + 34 - (innerHeight - a.bottom))}px)`; } }, 60);
  };
  const ubrat = () => { k.classList.remove('vidno'); g.style.transform = ''; setTimeout(() => { k.hidden = true; prokrutka(); }, tiho.matches ? 0 : 500); };
  const reshil = v => {
    kuki = v; ubrat(); forme();
    if (v === 'da') { pam(s => s.setItem(KL, 'da')); vzyatKlyuch().catch(() => { }); }
    else { pam(s => s.removeItem(KL)); if (SERVER) fetch('api/klyuch.php?net=1', { method: 'POST' }).catch(() => { }); klyuch = ''; }
  };
  $('#kuki-da').onclick = () => reshil('da'); $('#kuki-net').onclick = () => reshil('net'); $('#kuki-vyb').onclick = pokazKuki;
  $('#bez-da').onclick = () => { reshil('da'); setTimeout(() => $('#imya').focus({ preventScroll: true }), 120); };
  pam(s => s.removeItem('sd-prochli'));
  if (pam(s => s.getItem(KL)) === 'da') { kuki = 'da'; vzyatKlyuch().catch(() => { }); } else setTimeout(pokazKuki, 900);
  forme();
}
ceny(); setka = narisovat(); ramka.append(setka); schet(0); smenaDoma(); prokrutka();
zagruzit().then(() => obnovit()).catch(() => skazat('Не получилось загрузить занятые даты. Выберите удобные, хозяева проверят и перезвонят.', true));
