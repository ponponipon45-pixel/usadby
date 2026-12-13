'use strict';
// CHERNOVIK = true: сайт никуда ничего не отправляет, занятые даты для примера.
// raw/sborka.py сам ставит false: рабочий сайт ходит только к себе, в api/busy.php и api/book.php.
const CHERNOVIK = true;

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
    dobavit('Дом-1', plus(t, 5), plus(t, 8)); dobavit('Дом-1', plus(t, 19), plus(t, 23));
    dobavit('Дом-2', plus(t, 7), plus(t, 10)); dobavit('Баня', plus(t, 3), plus(t, 4)); dobavit('Баня', plus(t, 13), plus(t, 14));
    return;
  }
  const r = await fetch('api/busy.php', { cache: 'no-store' });
  if (!r.ok) throw new Error('busy ' + r.status);
  for (const k in zanyato) zanyato[k].clear();
  const o = await r.json();
  for (const b of o.busy) dobavit(b.dom, b.s, b.po);
  $$('[data-cena]').forEach(el => {
    const c = o.ceny?.[el.dataset.cena];
    $('span', el).textContent = c ? `${c} BYN${el.dataset.cena === 'Баня' ? '' : ' за сутки'}` : '';
    el.classList.toggle('est', !!c);
  });
}

const forma = $('#forma'), ramka = $('#ramka'), slovoEl = $('#kal-slovo');
const dom = () => forma.elements.dom.value;
const sBaney = () => forma.elements.banya.value === '1' && dom() !== 'Только баня';
const tolkoBanya = () => dom() === 'Только баня';
const net = d => {
  const x = dom();
  return x === 'Оба дома' ? zanyato['Дом-1'].has(d) || zanyato['Дом-2'].has(d) : zanyato[x === 'Только баня' ? 'Баня' : x].has(d);
};

let ot = null, po = null, gost = 2, mes, setka, edet = false;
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
// раскраска без пересборки: так свет включается плавно
function obnovit(zazhech = false) {
  const t = segodnya();
  for (const b of $$('.den', setka)) {
    const d = b.dataset.d, prosh = d < t, zan = !prosh && net(d);
    // день, в который прошлые гости заезжают, годится для нашего выезда
    const vyezd = zan && !tolkoBanya() && !net(plus(d, -1)) && d > t;
    const vnutri = ot && (po ? d >= ot && d <= po : d === ot), kray = vnutri && (d === ot || d === po);
    const bylo = b.classList.contains('svet');
    b.classList.toggle('prosh', prosh); b.classList.toggle('zan', zan); b.classList.toggle('vyezd', zan && vyezd && d === po);
    b.classList.toggle('kray', !!kray); b.classList.toggle('svet', !!vnutri);
    if (vnutri && !bylo) { b.classList.toggle('net', !zazhech); b.style.setProperty('--d', zazhech && ot ? Math.min(nochey(ot, d), 14) * 55 + 'ms' : '0s'); }
    const shtory = $$('i', b);
    if (zan && !shtory.length) b.append(document.createElement('i'), document.createElement('i'));
    if (!zan) shtory.forEach(i => i.remove());
    b.disabled = prosh;
    b.setAttribute('aria-label', `${slovom(d)}, ${prosh ? 'прошло' : vnutri ? 'выбрано' : zan ? 'занято' : 'свободно'}`);
    b.setAttribute('aria-pressed', String(!!vnutri));
  }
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
  if (tolkoBanya()) {
    if (net(d)) return skazat(`Извините, ${slovom(d)} баня уже занята. Выберите другой день.`, true);
    ot = d; po = null; skazat(`Баня на ${slovom(d)}. Время согласуем по телефону.`); return obnovit(true);
  }
  if (!ot || po || d <= ot) {
    if (net(d)) return skazat(`Извините, ${slovom(d)} уже занято. Выберите другой день заезда.`, true);
    ot = d; po = null; skazat(`Заезд ${slovom(d)}. Теперь нажмите день выезда.`); return obnovit(true);
  }
  for (let x = ot; x < d; x = plus(x, 1)) if (net(x)) return skazat(`Извините, ${slovom(x)} внутри этих дат уже занято. Выберите выезд не позже ${slovom(x)} или другой заезд.`, true);
  po = d; const n = nochey(ot, po);
  let t = `${period(ot, po)}, ${n}\u00a0${sklon(n, 'ночь', 'ночи', 'ночей')}. Свободно.`;
  if (sBaney()) t += baniaZanyata();
  skazat(t); obnovit(true);
}
function baniaZanyata() {
  const z = []; for (let x = ot; x <= po; x = plus(x, 1)) if (zanyato['Баня'].has(x)) z.push(slovom(x));
  return z.length ? ` Баня занята ${z.join(', ')}, в другие дни свободна.` : '';
}
ramka.addEventListener('click', e => { const b = e.target.closest('.den'); if (b && !b.disabled && !edet) vybrat(b.dataset.d); });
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
    else skazat(po ? `${period(ot, po)}. Свободно.${sBaney() ? baniaZanyata() : ''}` : `Заезд ${slovom(ot)}. Теперь нажмите день выезда.`);
  } else skazat(tolkoBanya() ? 'Нажмите день, когда хотите в баню.' : 'Нажмите день заезда.');
  obnovit();
}
$$('input[name=dom],input[name=banya]').forEach(i => i.addEventListener('change', smenaDoma));
$$('[data-dom]').forEach(b => b.addEventListener('click', () => {
  if (forma.classList.contains('sdano')) zanovo();
  forma.elements.dom.value = b.dataset.dom; forma.elements.banya.value = b.dataset.banya; smenaDoma();
  $('#bron').scrollIntoView({ behavior: tiho.matches ? 'auto' : 'smooth' });
}));

/* ---------- поля ---------- */
const schet = k => { gost = Math.min(20, Math.max(1, gost + k)); $('#gosti').textContent = gost; $('#minus').disabled = gost === 1; $('#plus').disabled = gost === 20; itog(); };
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
function itog() { const k = kogda(); $('#itog').textContent = k ? `${chtoBronim()}, ${nbsp(k)}, ${gost}\u00a0${sklon(gost, 'гость', 'гостя', 'гостей')}` : ''; }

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

/* ---------- окно, фон, плавающая кнопка ---------- */
const okno = $('.okno'), otkr = v => { okno.classList.toggle('otkryto', v); okno.setAttribute('aria-pressed', String(v)); };
okno.onclick = () => otkr(!okno.classList.contains('otkryto'));
setTimeout(() => otkr(true), tiho.matches ? 0 : 650);

const bloki = $$('[data-bg]'), koleso = $('.ris-koleso'), plavaet = $('#plavaet'); let zhdet = false;
function prokrutka() {
  zhdet = false;
  const h = innerHeight, sered = h * .55;
  const b = bloki.findLast(x => x.getBoundingClientRect().top <= sered) || bloki[0], c = b.dataset.bg;
  if (document.body.dataset.c !== c) { document.body.dataset.c = c; document.body.style.backgroundColor = c; document.body.style.setProperty('--fon', c); }
  if (!tiho.matches) koleso.style.transform = `rotate(${(scrollY * .06).toFixed(1)}deg)`;
  const f = $('#bron').getBoundingClientRect(), vid = $('#verh').getBoundingClientRect().bottom < h * .6 && !(f.top < h * .8 && f.bottom > h * .2);
  plavaet.classList.toggle('vidno', vid); plavaet.tabIndex = vid ? 0 : -1; plavaet.setAttribute('aria-hidden', String(!vid));
}
addEventListener('scroll', () => { if (!zhdet) { zhdet = true; requestAnimationFrame(prokrutka); } }, { passive: true });
addEventListener('resize', prokrutka);

/* ---------- просмотр фото ---------- */
const pr = $('#prosmotr'), prImg = $('#pr-img'), foto = $$('.foto'); let fi = 0, fOt;
const stavit = () => { const im = $('img', foto[fi]); prImg.src = im.getAttribute('src'); prImg.alt = im.alt; $('#pr-t').textContent = im.alt; };
const pokaz = k => { fi = (fi + k + foto.length) % foto.length; prImg.classList.add('smena'); setTimeout(async () => { stavit(); try { await prImg.decode(); } catch { } prImg.classList.remove('smena'); }, tiho.matches ? 0 : 200); };
const zakryt = () => { pr.classList.remove('vidno'); setTimeout(() => { pr.close(); fOt?.focus({ preventScroll: true }); }, tiho.matches ? 0 : 340); };
foto.forEach((b, i) => b.addEventListener('click', () => { fi = i; fOt = b; stavit(); pr.showModal(); requestAnimationFrame(() => requestAnimationFrame(() => pr.classList.add('vidno'))); }));
$('#pr-zakr').onclick = zakryt; $('#pr-l').onclick = () => pokaz(-1); $('#pr-p').onclick = () => pokaz(1);
pr.addEventListener('cancel', e => { e.preventDefault(); zakryt(); });
pr.addEventListener('click', e => { if (e.target === pr) zakryt(); });
pr.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') pokaz(-1); if (e.key === 'ArrowRight') pokaz(1); });
let sx = null; pr.addEventListener('pointerdown', e => sx = e.clientX); pr.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) pokaz(e.clientX < sx ? 1 : -1); sx = null; });

/* ---------- старт ---------- */
// вернулись на вкладку через время: даты могли занять
let obnovleno = Date.now();
document.addEventListener('visibilitychange', () => {
  if (CHERNOVIK || document.hidden || Date.now() - obnovleno < 60e3) return;
  obnovleno = Date.now(); zagruzit().then(() => ot ? smenaDoma() : obnovit()).catch(() => { });
});
setka = narisovat(); ramka.append(setka); schet(0); smenaDoma(); prokrutka();
zagruzit().then(() => obnovit()).catch(() => skazat('Не получилось загрузить занятые даты. Выберите удобные, хозяева проверят и перезвонят.', true));
