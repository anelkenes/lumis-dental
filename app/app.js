(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var CRM = window.LumisCRM;

  /* Telegram WebApp, если страница открыта внутри Telegram */
  var tg = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData !== undefined && window.Telegram.WebApp.platform && window.Telegram.WebApp.platform !== 'unknown' ? window.Telegram.WebApp : null;
  var tgUser = null;
  if (tg) {
    try {
      tg.ready(); tg.expand();
      document.body.classList.add('in-tg');
      if (tg.setHeaderColor) tg.setHeaderColor('#FFFFFF');
      if (tg.setBackgroundColor) tg.setBackgroundColor('#FFFFFF');
      tgUser = tg.initDataUnsafe && tg.initDataUnsafe.user;
    } catch (e) { tg = null; }
  }

  var SERVICES = [
    ['Консультация и осмотр', 'от 5 000 ₸'],
    ['Профессиональная чистка', 'от 15 000 ₸'],
    ['Лечение кариеса', 'от 18 000 ₸'],
    ['Отбеливание', 'от 65 000 ₸'],
    ['Имплантация', 'от 280 000 ₸'],
    ['Элайнеры и брекеты', 'от 350 000 ₸']
  ];
  var TIMES = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
  var WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  var MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  var MONF = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var pick = { service: '', day: null, time: '' };

  if (tgUser && tgUser.first_name) $('#hello').textContent = tgUser.first_name + ', выберите услугу, день и время.';

  /* Услуги */
  $('#services').setAttribute('role', 'radiogroup');
  $('#services').innerHTML = SERVICES.map(function (s, i) {
    return '<button class="opt" type="button" role="radio" aria-checked="false" data-svc="' + i + '"><span>' + s[0] + '</span><small>' + s[1] + '</small></button>';
  }).join('');

  /* Ближайшие 10 дней, воскресенье выходной */
  var days = [], d = new Date(); d.setHours(0, 0, 0, 0);
  while (days.length < 10) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) days.push(new Date(d));
  }
  $('#days').innerHTML = days.map(function (x, i) {
    return '<button class="day" type="button" role="radio" aria-checked="false" data-day="' + i + '"><span>' + WD[x.getDay()] + '</span><b>' + x.getDate() + '</b><em>' + MON[x.getMonth()] + '</em></button>';
  }).join('');

  function renderTimes() {
    // занятые слоты для демо: детерминированно по дню
    var di = pick.day == null ? 0 : pick.day;
    $('#times').innerHTML = TIMES.map(function (t, i) {
      var busy = (i * 7 + di * 3) % 11 < 2;
      return '<button class="time" type="button" role="radio" aria-checked="' + (pick.time === t) + '"' + (busy ? ' disabled' : '') + ' data-time="' + t + '">' + t + '</button>';
    }).join('');
  }
  renderTimes();

  function setChecked(sel, el) { $$(sel).forEach(function (b) { b.setAttribute('aria-checked', b === el ? 'true' : 'false'); }); }

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-svc]'))) { pick.service = SERVICES[+b.dataset.svc][0]; setChecked('[data-svc]', b); changed(); }
    if ((b = e.target.closest('[data-day]'))) { pick.day = +b.dataset.day; pick.time = ''; setChecked('[data-day]', b); renderTimes(); changed(); }
    if ((b = e.target.closest('[data-time]')) && !b.disabled) { pick.time = b.dataset.time; setChecked('[data-time]', b); changed(); }
    if ((b = e.target.closest('[data-tab]'))) show(b.dataset.tab);
  });

  function changed() { hideErr(); syncMain(); }

  /* Вкладки */
  function show(name) {
    ['book', 'bonus', 'visits'].forEach(function (n) { $('#s-' + n).hidden = n !== name; });
    $$('[data-tab]').forEach(function (b) { if (b.dataset.tab === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    syncMain();
    if (tg && tg.HapticFeedback) tg.HapticFeedback.selectionChanged();
  }

  /* Контакты: в Telegram имя берём из профиля, телефон спрашиваем один раз */
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem('lumis-app-contact') || '{}'); } catch (e) {}
  if (tgUser && tgUser.first_name) $('#cName').value = (tgUser.first_name + ' ' + (tgUser.last_name || '')).trim();
  else if (saved.name) $('#cName').value = saved.name;
  if (saved.phone) $('#cPhone').value = saved.phone;

  function hideErr() { $('#bookErr').hidden = true; }
  function fail(msg) { var e = $('#bookErr'); e.textContent = msg; e.hidden = false; if (tg && tg.HapticFeedback) tg.HapticFeedback.notificationOccurred('error'); }

  function submit() {
    if (!pick.service) return fail('Выберите услугу.');
    if (pick.day == null) return fail('Выберите день.');
    if (!pick.time) return fail('Выберите время.');
    var name = $('#cName').value.trim(), phone = $('#cPhone').value.trim();
    if (name.length < 2) { fail('Укажите имя.'); $('#cName').focus(); return; }
    if (phone.replace(/\D/g, '').length < 10) { fail('Укажите телефон, чтобы мы подтвердили запись.'); $('#cPhone').focus(); return; }
    try { localStorage.setItem('lumis-app-contact', JSON.stringify({ name: name, phone: phone })); } catch (e) {}

    var day = days[pick.day];
    var slot = new Date(day); slot.setHours(+pick.time.slice(0, 2), +pick.time.slice(3), 0, 0);
    var when = WD[day.getDay()] + ', ' + day.getDate() + ' ' + MONF[day.getMonth()] + ', ' + pick.time;
    if (CRM) CRM.add({ name: name, phone: phone, service: pick.service, source: 'telegram', slot: slot.toISOString(), comment: 'Желаемое время: ' + when });
    if (CRM && CRM.sendToTelegram) {
      var u = tgUser || {};
      CRM.sendToTelegram({
        name: name, phone: phone, service: pick.service, source: 'telegram', time: when,
        tg_name: [u.first_name, u.last_name].filter(Boolean).join(' '), tg_username: u.username || ''
      });
    }
    renderUpcoming();

    $('#bookForm').hidden = true;
    $('#done').hidden = false;
    $('#doneText').textContent = pick.service + ' · ' + when;
    if (tg) {
      if (tg.HapticFeedback) tg.HapticFeedback.notificationOccurred('success');
      if (tg.MainButton) tg.MainButton.hide();
    }
  }
  $('#bookForm').addEventListener('submit', function (e) { e.preventDefault(); submit(); });
  $('#again').addEventListener('click', function () {
    $('#done').hidden = true; $('#bookForm').hidden = false;
    pick = { service: '', day: null, time: '' };
    $$('[aria-checked]').forEach(function (b) { b.setAttribute('aria-checked', 'false'); });
    renderTimes(); syncMain();
  });

  /* MainButton Telegram */
  function syncMain() {
    if (!tg || !tg.MainButton) return;
    var onBook = !$('#s-book').hidden && !$('#bookForm').hidden;
    tg.MainButton.setText('Подтвердить запись');
    if (onBook) tg.MainButton.show(); else tg.MainButton.hide();
  }
  if (tg && tg.MainButton) { tg.MainButton.onClick(submit); syncMain(); }

  /* Мои визиты: ближайшая запись из этого приложения + демо */
  function renderUpcoming() {
    var mine = CRM ? CRM.all().filter(function (l) { return l.source === 'telegram' && !l.demo && l.slot; }) : [];
    var demoDay = new Date(days[2]);
    var items = mine.map(function (l) {
      var s = new Date(l.slot);
      return '<li><div class="v__d"><b>' + s.getDate() + '</b><span>' + MON[s.getMonth()] + '</span></div><div><b>' + esc(l.service) + '</b><span>' + pad(s.getHours()) + ':' + pad(s.getMinutes()) + ' · ждёт подтверждения</span></div><span class="v__tag">Новая</span></li>';
    });
    items.push('<li><div class="v__d"><b>' + demoDay.getDate() + '</b><span>' + MON[demoDay.getMonth()] + '</span></div><div><b>Осмотр после лечения</b><span>15:30 · Д-р Арман К.</span></div></li>');
    $('#upcoming').innerHTML = items.join('');
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  renderUpcoming();

  var tab = (location.hash || '').replace('#', '');
  if (['bonus', 'visits'].indexOf(tab) !== -1) show(tab);
})();
