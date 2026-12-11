/* Пузыри Premium: меню, галерея с лайтбоксом, карта, расчёт и бронь, анимации (GSAP). */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Куда слать заявку. Пусто = демо: заявка не уходит, показываем, как она придёт в Telegram.
     При запуске сюда ставится адрес Cloudflare Worker (POST /book), токен бота живёт только в воркере. */
  const BOT = '';
  const PRICE = 110; // от 110 BYN за дом в сутки, цена зависит от сезона
  const MAX_NIGHTS = 30;
  const HOUSES = {
    '6': { name: 'Дом с камином', cap: 6, count: 1 },
    '5': { name: 'Дом с террасой', cap: 5, count: 1 },
    both: { name: 'Оба дома', cap: 11, count: 2 },
  };

  /* ---------- шапка и нижняя панель ---------- */
  const nav = $('#nav'), hero = $('.hero'), mbar = $('#mbar'), book = $('#book');
  let pastHero = false, atBook = false;
  const syncBars = () => {
    nav.classList.toggle('is-solid', pastHero);
    const on = pastHero && !atBook;
    mbar.classList.toggle('is-on', on);
    mbar.inert = !on;
  };
  new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; syncBars(); }, { rootMargin: '-110px 0px 0px 0px' }).observe(hero);
  new IntersectionObserver(([e]) => { atBook = e.isIntersecting; syncBars(); }, { threshold: 0.05 }).observe(book);

  /* ---------- меню на телефоне: фокус не уходит из меню ---------- */
  const burger = $('#burger'), menu = $('#menu');
  const menuOpen = () => burger.getAttribute('aria-expanded') === 'true';
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    [$('main'), $('footer'), hero, mbar].forEach(el => { el.inert = open; });
    if (!open) syncBars();
    if (open) {
      const r = burger.getBoundingClientRect();
      menu.style.setProperty('--cx', (r.left + r.width / 2) + 'px'); menu.style.setProperty('--cy', (r.top + r.height / 2) + 'px');
      menu.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-open')));
      menu.focus({ preventScroll: true }); // фокус на само меню: без рамки вокруг первого пункта
    } else { menu.classList.remove('is-open'); setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, reduce ? 0 : 700); }
  };
  burger.addEventListener('click', () => setMenu(!menuOpen()));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => {
    if (!menuOpen()) return;
    if (e.key === 'Escape') { setMenu(false); burger.focus(); return; }
    if (e.key !== 'Tab') return;
    const loop = [burger, ...$$('a', menu)];
    const i = document.activeElement === menu ? -1 : loop.indexOf(document.activeElement);
    if (document.activeElement === menu && !e.shiftKey) { e.preventDefault(); loop[1].focus(); return; }
    if (e.shiftKey && i <= 0) { e.preventDefault(); loop[loop.length - 1].focus(); }
    else if (!e.shiftKey && (i === loop.length - 1 || i === -1)) { e.preventDefault(); loop[0].focus(); }
  });

  /* ---------- галерея: отбор, фильтр, «показать все» ---------- */
  const grid = $('#masonry'), moreBtn = $('#galMore');
  const items = $$('.g-item', grid);
  const LIMIT = () => (innerWidth < 700 ? 6 : 9);
  let filter = 'all', expanded = false, swapping = false;
  const inFilter = it => filter === 'all' || it.dataset.group === filter;
  const layout = () => {
    const list = items.filter(inFilter);
    items.forEach(it => { it.hidden = !inFilter(it); it.classList.remove('is-more'); });
    if (!expanded) list.slice(LIMIT()).forEach(it => it.classList.add('is-more'));
    moreBtn.parentElement.hidden = expanded || list.length <= LIMIT();
    moreBtn.textContent = `Показать все фото (${list.length})`;
  };
  $$('.chip[data-filter]').forEach(chip => chip.addEventListener('click', () => {
    if (chip.dataset.filter === filter) return;
    filter = chip.dataset.filter; expanded = false;
    $$('.chip[data-filter]').forEach(c => { const on = c === chip; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
    if (reduce) { layout(); return; }
    swapping = true; grid.classList.add('is-swap');
    setTimeout(() => { layout(); grid.classList.remove('is-swap'); swapping = false; if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 250);
  }));
  moreBtn.addEventListener('click', () => {
    const first = items.filter(inFilter)[LIMIT()];
    expanded = true; layout();
    if (first) first.focus({ preventScroll: true });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });
  let lastW = innerWidth;
  addEventListener('resize', () => { if ((lastW < 700) !== (innerWidth < 700)) layout(); lastW = innerWidth; });
  layout();

  /* ---------- лайтбокс: клавиши, свайп, стрелки ---------- */
  const lb = $('#lb'), lbImg = $('#lbImg'), lbCount = $('#lbCount');
  let set = [], idx = 0, opener = null;
  const show = (i, dir = 0) => {
    idx = (i + set.length) % set.length;
    const it = set[idx], img = $('img', it);
    const swap = () => {
      lbImg.src = it.getAttribute('href');
      lbImg.alt = img.alt;
      lbImg.style.transform = '';
      lbImg.classList.remove('is-out');
    };
    if (reduce || !dir) swap();
    else { lbImg.classList.add('is-out'); lbImg.style.transform = `translateX(${dir * -24}px)`; setTimeout(swap, 180); }
    lbCount.textContent = `${idx + 1} / ${set.length}`;
    [1, -1].forEach(d => { const n = set[(idx + d + set.length) % set.length]; if (n) new Image().src = n.getAttribute('href'); });
  };
  const openLb = (list, start, from) => {
    set = list;
    if (!set.length) return;
    opener = from || document.activeElement;
    lb.showModal();
    document.body.style.overflow = 'hidden';
    show(Math.max(0, start), 0);
    requestAnimationFrame(() => lb.classList.add('is-in'));
  };
  const closeLb = () => {
    lb.classList.remove('is-in');
    setTimeout(() => { lb.close(); document.body.style.overflow = ''; opener && opener.focus(); }, reduce ? 0 : 250);
  };
  items.forEach(it => it.addEventListener('click', e => {
    e.preventDefault();
    if (swapping) return; // во время смены фильтра не открываем чужое фото
    const list = items.filter(inFilter); // весь отбор, включая свёрнутые, в порядке сетки
    openLb(list, list.indexOf(it), it);
  }));
  $$('[data-open-group]').forEach(b => b.addEventListener('click', () => {
    const g = b.dataset.openGroup, name = b.dataset.openName;
    const list = items.filter(it => it.dataset.group === g);
    const start = name ? list.findIndex(it => it.getAttribute('href').includes(`/${name}-`)) : 0;
    openLb(list, start, b);
  }));
  $('#lbClose').addEventListener('click', closeLb);
  $('#lbPrev').addEventListener('click', () => show(idx - 1, -1));
  $('#lbNext').addEventListener('click', () => show(idx + 1, 1));
  lb.addEventListener('cancel', e => { e.preventDefault(); closeLb(); });
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1, 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1, -1); }
  });
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb__fig')) closeLb(); });
  let sx = 0, sy = 0, swiping = false;
  const fig = $('.lb__fig');
  fig.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; swiping = true; });
  fig.addEventListener('pointerup', e => {
    if (!swiping) return; swiping = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
  fig.addEventListener('pointercancel', () => { swiping = false; });

  /* ---------- карта: iframe появляется только по нажатию ---------- */
  const map = $('#map'), cover = $('#mapCover');
  cover.addEventListener('click', () => {
    if (!$('iframe', map)) {
      const fr = document.createElement('iframe');
      fr.title = 'Карта: усадьба Пузыри на озере Дривяты';
      fr.src = map.dataset.src; fr.allowFullscreen = true;
      map.prepend(fr);
    }
    map.classList.add('is-live');
    cover.tabIndex = -1;
    $('iframe', map).focus();
  });

  /* ---------- расчёт и бронь ---------- */
  const form = $('#bookForm'), done = $('#done');
  const f = form.elements;
  const DAY = 864e5;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const parse = v => { const d = v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + 'T00:00:00') : null; return d && !isNaN(d) ? d : null; };
  const maxDate = addDays(today, 730);
  f.from.min = iso(today); f.from.max = iso(maxDate);
  const resetToMin = () => { f.to.min = iso(addDays(today, 1)); };
  resetToMin(); f.to.max = iso(addDays(maxDate, MAX_NIGHTS));

  /* Даты: ok только если обе в разумных пределах и выезд позже заезда */
  const dateState = () => {
    const a = parse(f.from.value), b = parse(f.to.value);
    if (!a || !b) return { ok: false, why: 'empty' };
    if (a < today || a > maxDate) return { ok: false, why: 'from' };
    const n = Math.round((b - a) / DAY);
    if (n <= 0) return { ok: false, why: 'order' };
    if (n > MAX_NIGHTS) return { ok: false, why: 'long', n };
    return { ok: true, n };
  };
  const plural = (n, a, b, c) => { const m = n % 100, k = n % 10; return m > 10 && m < 20 ? c : k > 1 && k < 5 ? b : k === 1 ? a : c; };
  const nightsWord = n => `${n} ${plural(n, 'ночь', 'ночи', 'ночей')}`;
  const fmt = v => parse(v).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  const extras = () => $$('input[name=extra]:checked', form).map(x => x.value);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const setErr = (name, msg) => {
    const el = f[name], box = $('#' + el.id + '-err');
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (box) box.textContent = msg || '';
  };

  /* Гости: только целое от 1 до 11 */
  const guestsVal = () => { const g = Number(f.guests.value); return f.guests.value !== '' && Number.isInteger(g) ? g : NaN; };
  const fixBtn = $('#guestFix');
  const checkCapacity = (strict = false) => {
    const h = HOUSES[f.house.value], g = guestsVal();
    fixBtn.hidden = true;
    if (!(g >= 1 && g <= 11)) {
      setErr('guests', strict || f.guests.value !== '' ? 'Укажите число гостей от 1 до 11.' : '');
      return false;
    }
    if (g > h.cap) {
      setErr('guests', f.house.value === 'both' ? `В двух домах до ${h.cap} гостей.` : `${h.name} вмещает до ${h.cap} гостей.`);
      if (f.house.value !== 'both') fixBtn.hidden = false;
      return false;
    }
    setErr('guests', '');
    return true;
  };
  fixBtn.addEventListener('click', () => {
    form.querySelector('input[name=house][value=both]').checked = true;
    update(); f.guests.focus();
  });
  f.guests.addEventListener('blur', () => {
    const g = Math.round(Number(f.guests.value));
    if (f.guests.value !== '' && Number.isFinite(g)) f.guests.value = Math.min(11, Math.max(1, g));
    update();
  });

  /* Итог: число плавно доезжает от того, что сейчас на экране; скринридер слышит только конечное значение */
  const totalEl = $('#sumTotal'), barTotal = $('#sumbarTotal'), live = $('#sumLive');
  let cur = PRICE, target = PRICE, raf = 0, liveT = 0;
  const money = v => new Intl.NumberFormat('ru-RU').format(Math.round(v));
  const paint = v => { const t = `от ${money(v)} BYN`; totalEl.textContent = t; barTotal.textContent = t; };
  const tween = v => {
    target = v; cancelAnimationFrame(raf);
    if (reduce || cur === v) { cur = v; paint(v); return; }
    const from = cur, t0 = performance.now();
    const step = () => {
      const k = Math.max(0, Math.min(1, (performance.now() - t0) / 450)), e = 1 - Math.pow(1 - k, 3);
      cur = from + (target - from) * e; paint(cur);
      if (k < 1) raf = requestAnimationFrame(step); else cur = target;
    };
    raf = requestAnimationFrame(step);
  };

  const update = () => {
    const h = HOUSES[f.house.value], ds = dateState(), g = guestsVal();
    $('#sumHouse').textContent = h.name;
    $('#sumDates').textContent =
      ds.ok ? `${fmt(f.from.value)} – ${fmt(f.to.value)}, ${nightsWord(ds.n)}`
      : ds.why === 'order' ? 'Выезд должен быть позже заезда'
      : ds.why === 'long' ? `Больше ${MAX_NIGHTS} ночей обсудим лично`
      : ds.why === 'from' ? 'Проверьте дату заезда'
      : 'Выберите даты заезда и выезда';
    const n = ds.ok ? ds.n : 1;
    const sum = PRICE * n * h.count;
    const lines = [
      [ds.ok ? `Проживание: ${PRICE} BYN × ${nightsWord(n)}${h.count > 1 ? ' × 2 дома' : ''}` : `Проживание: ${PRICE} BYN за ночь${h.count > 1 ? ' × 2 дома' : ''}`, `${money(sum)} BYN`],
      ['Гостей', g >= 1 && g <= 11 ? `${g} из ${h.cap}` : `до ${h.cap}`],
      ...extras().map(x => [x, 'по запросу']),
    ];
    $('#sumLines').innerHTML = lines.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
    tween(sum);
    clearTimeout(liveT);
    liveT = setTimeout(() => { live.textContent = `Итого от ${money(sum)} BYN ${ds.ok ? 'за ' + nightsWord(n) : 'за ночь'}`; }, 700);
    checkCapacity();
  };

  const validateDates = () => {
    setErr('from', ''); setErr('to', '');
    const a = parse(f.from.value), b = parse(f.to.value), ds = dateState();
    let ok = true;
    if (!a) { setErr('from', 'Выберите дату заезда.'); ok = false; }
    else if (a < today) { setErr('from', 'Эта дата уже прошла.'); ok = false; }
    else if (a > maxDate) { setErr('from', 'Бронируем не дальше чем на два года вперёд.'); ok = false; }
    if (!b) { setErr('to', 'Выберите дату выезда.'); ok = false; }
    else if (a && ds.why === 'order') { setErr('to', 'Выезд должен быть позже заезда.'); ok = false; }
    else if (a && ds.why === 'long') { setErr('to', `Больше ${MAX_NIGHTS} ночей обсудим лично, позвоните нам.`); ok = false; }
    return ok;
  };

  form.addEventListener('change', e => {
    if (e.target.name === 'from' && parse(f.from.value)) {
      const next = addDays(parse(f.from.value), 1);
      f.to.min = iso(next);
      if (!parse(f.to.value) || f.to.value <= f.from.value) f.to.value = iso(next);
    }
    if ((e.target.name === 'from' || e.target.name === 'to') &&
        (f.from.getAttribute('aria-invalid') === 'true' || f.to.getAttribute('aria-invalid') === 'true')) validateDates();
    update();
  });
  form.addEventListener('input', e => { if (['guests', 'from', 'to'].includes(e.target.name)) update(); });
  $$('[data-step]', form).forEach(b => b.addEventListener('click', () => {
    const g = guestsVal();
    f.guests.value = Math.min(11, Math.max(1, (Number.isInteger(g) ? g : 1) + Number(b.dataset.step))); update();
  }));
  $$('[data-pick]').forEach(a => a.addEventListener('click', () => {
    const r = form.querySelector(`input[name=house][value="${a.dataset.pick}"]`); if (r) { r.checked = true; update(); }
  }));

  /* Телефон: вводится свободно, приводим к виду на выходе из поля.
     Беларусь: +375 29 123-45-67 (в том числе набранный как 8029… или 29…), Россия: 8 999… → +7 999…, остальные с «+» и кодом страны. */
  const phone = f.phone;
  const normPhone = raw => {
    const plus = raw.trim().startsWith('+');
    let d = raw.replace(/\D/g, '');
    if (!plus && d.startsWith('80') && d.length === 11) d = '375' + d.slice(2);
    else if (!plus && d.length === 9 && /^(25|29|33|44)/.test(d)) d = '375' + d;
    else if (!plus && d.startsWith('8') && d.length === 11) d = '7' + d.slice(1);
    if (d.startsWith('375') && d.length === 12) return { ok: /^375[1-4]/.test(d), text: `+375 ${d.slice(3, 5)} ${d.slice(5, 8)}-${d.slice(8, 10)}-${d.slice(10)}` };
    if (d.startsWith('7') && d.length === 11 && (plus || raw.replace(/\D/g, '').length === 11)) return { ok: /^7[3-9]/.test(d), text: `+7 ${d.slice(1, 4)} ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9)}` };
    return { ok: plus && d.length >= 10 && d.length <= 15 && !d.startsWith('375') && !d.startsWith('0'), text: d ? '+' + d : '' };
  };
  const validatePhone = () => {
    if (!phone.value.trim()) { setErr('phone', 'Укажите телефон, чтобы мы могли подтвердить бронь.'); return false; }
    const r = normPhone(phone.value);
    if (r.ok) phone.value = r.text;
    setErr('phone', r.ok ? '' : 'Проверьте номер. Нужен код страны, например +375 29 123-45-67.');
    return r.ok;
  };
  phone.addEventListener('blur', () => { if (phone.value.trim()) validatePhone(); });
  phone.addEventListener('input', () => { if (phone.getAttribute('aria-invalid') === 'true' && normPhone(phone.value).ok) setErr('phone', ''); });
  f.name.addEventListener('input', () => { if (/\p{L}.*\p{L}/u.test(f.name.value)) setErr('name', ''); });

  form.addEventListener('input', () => { if (!$('[aria-invalid="true"]', form)) $('#formErr').textContent = ''; });
  form.addEventListener('change', () => { if (!$('[aria-invalid="true"]', form)) $('#formErr').textContent = ''; });
  const validate = () => {
    const order = [];
    if (!validateDates()) order.push(f.from.getAttribute('aria-invalid') === 'true' ? f.from : f.to);
    if (!checkCapacity(true)) order.push(f.guests);
    if (!/\p{L}.*\p{L}/u.test(f.name.value)) { setErr('name', 'Напишите, как к Вам обращаться.'); order.push(f.name); } else setErr('name', '');
    if (!validatePhone()) order.push(phone);
    if (order.length) order[0].focus();
    return !order.length;
  };

  /* Плашка итога на телефоне прячется, когда видна полная карточка расчёта */
  const sumbar = $('#sumbar');
  let sumSeen = false, typing = false;
  const syncSumbar = () => sumbar.classList.toggle('is-off', sumSeen || typing);
  new IntersectionObserver(([e]) => { sumSeen = e.isIntersecting; syncSumbar(); }, { threshold: 0.2 }).observe($('.sum__card'));
  form.addEventListener('focusin', e => { typing = e.target.matches('input:not([type=radio]):not([type=checkbox]),textarea'); syncSumbar(); });
  form.addEventListener('focusout', () => { typing = false; setTimeout(syncSumbar, 150); });

  let sending = false;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending) return;
    const err = $('#formErr'); err.textContent = '';
    if (f.website.value) return;
    if (!validate()) { err.textContent = 'Проверьте поля с ошибками.'; return; }
    const h = HOUSES[f.house.value], n = dateState().n, ex = extras();
    const payload = {
      kind: 'stay', house: h.name, from: f.from.value, to: f.to.value, nights: n, guests: guestsVal(),
      extras: ex, name: f.name.value.trim().slice(0, 60), phone: phone.value.trim(), via: f.via.value,
      comment: f.comment.value.trim().slice(0, 500), estimate: PRICE * n * h.count, website: f.website.value,
    };
    const btns = $$('button[type=submit]', form);
    sending = true;
    if (BOT) {
      btns.forEach(b => { b.disabled = true; }); $('#submitBtn').textContent = 'Отправляем…';
      try {
        const r = await fetch(BOT + '/book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        if (!r.ok) throw new Error(r.status);
      } catch {
        btns.forEach(b => { b.disabled = false; }); $('#submitBtn').textContent = 'Отправить заявку'; sending = false;
        err.textContent = 'Не получилось отправить. Позвоните нам: +375 29 292-05-82.';
        return;
      }
    }
    $('#tgMsg').textContent =
      `Новая заявка с сайта\n${h.name}\n${fmt(payload.from)} – ${fmt(payload.to)}, ${nightsWord(n)}\nГостей: ${payload.guests}` +
      (ex.length ? `\nДополнительно: ${ex.join(', ')}` : '') +
      `\nПо сайту: от ${money(payload.estimate)} BYN\n${payload.name}, ${payload.phone}\nСвязаться: ${payload.via}` +
      (payload.comment ? `\n${payload.comment}` : '');
    form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
    done.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (window.gsap && !reduce) gsap.from(done.children, { y: 16, autoAlpha: 0, duration: .6, stagger: .08, ease: 'power3.out' });
  });
  $('#again').addEventListener('click', () => {
    form.reset(); sending = false;
    done.hidden = true; form.hidden = false;
    $$('button[type=submit]', form).forEach(b => { b.disabled = false; }); $('#submitBtn').textContent = 'Отправить заявку';
    ['from', 'to', 'guests', 'name', 'phone'].forEach(k => setErr(k, ''));
    $('#formErr').textContent = ''; fixBtn.hidden = true; resetToMin();
    update(); f.from.focus();
  });
  update();

  /* ---------- анимации: вход героя, проявление фото, параллакс озера, расстояния ---------- */
  const root = document.documentElement;
  const motion = (late) => {
    gsap.registerPlugin(ScrollTrigger);

    if (!late) {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.fromTo('.hero__img', { scale: 1.12 }, { scale: 1, duration: 2.2, ease: 'power2.out' }, 0)
        .fromTo('[data-hero-line]', { yPercent: 105, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.1, stagger: .12 }, .2)
        .fromTo('[data-hero]', { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .9, stagger: .1 }, .55)
        .add(() => root.classList.remove('js-motion'));
    }

    gsap.to('.hero__img', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    $$('.reveal').forEach(figEl => {
      const img = $('img', figEl);
      gsap.fromTo(figEl, { clipPath: 'inset(14% 0% 14% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power3.inOut',
        scrollTrigger: { trigger: figEl, start: 'top 85%', once: true },
      });
      gsap.fromTo(img, { scale: 1.14 }, { scale: 1, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: figEl, start: 'top 85%', once: true } });
    });

    if (getComputedStyle($('.lake__media')).display !== 'none') {
      gsap.fromTo('.parallax img', { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.lake__media', start: 'top bottom', end: 'bottom top', scrub: true } });
    }

    gsap.from('#dist li', { y: 24, autoAlpha: 0, duration: .8, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: '#dist', start: 'top 82%', once: true } });

    addEventListener('load', () => ScrollTrigger.refresh());
  };
  /* GSAP грузится асинхронно и сайт его не ждёт. Пришёл быстро: полный вход героя. Опоздал: только анимации при прокрутке. */
  if (reduce) root.classList.remove('js-motion');
  else {
    const t0 = performance.now();
    const tryStart = () => {
      if (window.gsap && window.ScrollTrigger) {
        const late = performance.now() - t0 > 2200 || !root.classList.contains('js-motion');
        if (late) root.classList.remove('js-motion');
        try { motion(late); } catch (e) { root.classList.remove('js-motion'); }
        return true;
      }
      if (performance.now() - t0 > 10000) { root.classList.remove('js-motion'); return true; }
      return false;
    };
    if (!tryStart()) { const iv = setInterval(() => { if (tryStart()) clearInterval(iv); }, 80); }
  }
})();
