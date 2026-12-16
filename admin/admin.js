(function () {
  'use strict';
  var CRM = window.LumisCRM;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ST = CRM.STATUSES;
  var label = function (id) { var s = ST.filter(function (x) { return x.id === id; })[0]; return s ? s.label : id; };

  var state = { q: '', status: '', source: '', open: null, highlight: null };
  try {
    var h = sessionStorage.getItem('lumis-crm-highlight');
    if (h) { state.highlight = h; sessionStorage.removeItem('lumis-crm-highlight'); }
  } catch (e) {}
  if (location.hash.indexOf('#lead=') === 0) state.highlight = decodeURIComponent(location.hash.slice(6));

  var MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function fmtShort(iso) {
    var d = new Date(iso), now = new Date(), y = new Date(now); y.setDate(now.getDate() - 1);
    var t = pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (sameDay(d, now)) return 'Сегодня, ' + t;
    if (sameDay(d, y)) return 'Вчера, ' + t;
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + t;
  }
  function fmtFull(iso) {
    var d = new Date(iso);
    return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  var DAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  function fmtSlot(iso) {
    var d = new Date(iso);
    return DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function digits(s) { return String(s).replace(/\D/g, ''); }

  function filtered() {
    var q = state.q.trim().toLowerCase(), qd = digits(q);
    return CRM.all().filter(function (l) {
      if (state.status && l.status !== state.status) return false;
      if (state.source && l.source !== state.source) return false;
      if (!q) return true;
      var hay = (l.name + ' ' + l.service + ' ' + l.phone).toLowerCase();
      return hay.indexOf(q) !== -1 || (qd.length >= 3 && digits(l.phone).indexOf(qd) !== -1);
    });
  }

  /* Счётчики */
  var counts = $('#counts');
  function renderCounts() {
    var all = CRM.all();
    var items = [{ id: '', label: 'Всего', n: all.length }].concat(ST.map(function (s) {
      return { id: s.id, label: s.label, n: all.filter(function (l) { return l.status === s.id; }).length };
    }));
    counts.innerHTML = items.map(function (it) {
      return '<button class="count" type="button" data-status="' + it.id + '" aria-pressed="' + (state.status === it.id) + '">' +
        '<b>' + it.n + '</b><span class="' + (it.id ? 'st-' + it.id : '') + '">' + (it.id ? '<i></i>' : '') + it.label + '</span></button>';
    }).join('');
  }

  /* Фильтр статусов */
  var sf = $('#statusFilter');
  function renderStatusFilter() {
    sf.innerHTML = [{ id: '', label: 'Все' }].concat(ST).map(function (s) {
      return '<button class="fbtn" type="button" data-status="' + s.id + '" aria-pressed="' + (state.status === s.id) + '">' + s.label + '</button>';
    }).join('');
  }

  /* Список */
  var rows = $('#rows'), empty = $('#empty');
  function chip(l) {
    return '<button class="chip st-' + l.status + '" type="button" data-chip="' + l.id + '" title="Нажмите, чтобы сменить статус" aria-label="Статус: ' + label(l.status) + '. Нажмите, чтобы сменить">' +
      '<i></i>' + label(l.status) + '</button>';
  }
  function renderRows() {
    var list = filtered();
    rows.innerHTML = list.map(function (l) {
      return '<li><div class="row' + (l.id === state.highlight ? ' is-new' : '') + (l.id === state.open ? ' is-open' : '') + '" data-id="' + l.id + '">' +
        '<button class="row__open" type="button" data-open="' + l.id + '"><span class="row__name">' + esc(l.name) + '</span><span class="row__phone">' + esc(l.phone) + '</span></button>' +
        '<span class="row__svc">' + esc(l.service) + '</span>' +
        '<span class="row__meta"><span class="src src--' + l.source + '"><i></i>' + CRM.SOURCES[l.source] + '</span>' +
        '<span class="row__time">' + fmtShort(l.createdAt) + '</span></span>' +
        chip(l) + '</div></li>';
    }).join('');
    empty.hidden = list.length > 0;
  }

  /* Превью уведомления бота */
  function renderBot() {
    var l = CRM.all()[0];
    var box = $('#tgPreview');
    if (!l) { box.innerHTML = ''; return; }
    var first = esc(l.name.split(' ')[0]);
    box.innerHTML =
      '<div class="tg__from"><span class="tg__ava"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 4L3 11l6 2.2L18 7l-7 7.4V19l3-3.3 4 2.3z" fill="currentColor"/></svg></span>Lumis CRM bot</div>' +
      '<div class="tg__text">🦷 <b>Новая заявка</b><br>' + first + ', ' + esc(l.phone) + '<br>' + esc(l.service) +
      (l.slot ? '<br>Желаемое время: ' + fmtSlot(l.slot) : '') +
      '<br>Источник: ' + CRM.SOURCES[l.source].toLowerCase() + '</div>' +
      '<div class="tg__btns"><span>Взять в работу</span><span>Открыть в CRM</span></div>' +
      '<div class="tg__time">' + fmtShort(l.createdAt).split(', ')[1] + '</div>';
  }

  function render() { renderCounts(); renderStatusFilter(); renderRows(); renderBot(); }

  function setStatus(id) { state.status = state.status === id ? '' : id; render(); }

  document.addEventListener('click', function (e) {
    var c = e.target.closest('[data-status]');
    if (c && (counts.contains(c) || sf.contains(c))) { setStatus(c.getAttribute('data-status')); return; }
    var ch = e.target.closest('[data-chip]');
    if (ch) {
      var id = ch.getAttribute('data-chip');
      var l = CRM.all().filter(function (x) { return x.id === id; })[0];
      if (!l) return;
      var next = ST[(ST.findIndex(function (s) { return s.id === l.status; }) + 1) % ST.length].id;
      CRM.update(id, { status: next });
      render();
      if (state.open === id) renderDrawer();
      return;
    }
    var op = e.target.closest('[data-open]');
    if (op) { openDrawer(op.getAttribute('data-open')); }
  });

  $('#q').addEventListener('input', function () { state.q = this.value; renderRows(); });
  $('#sourceFilter').addEventListener('change', function () { state.source = this.value; renderRows(); });

  /* CSV: разделитель «;» и BOM, чтобы Excel открыл кириллицу */
  $('#csv').addEventListener('click', function () {
    var cell = function (v) { v = String(v == null ? '' : v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var lines = [['Имя', 'Телефон', 'Услуга', 'Комментарий', 'Источник', 'Статус', 'Желаемое время', 'Получена', 'Заметка'].join(';')];
    filtered().forEach(function (l) {
      lines.push([l.name, l.phone, l.service, l.comment, CRM.SOURCES[l.source], label(l.status), l.slot ? fmtFull(l.slot) : '', fmtFull(l.createdAt), l.note].map(cell).join(';'));
    });
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'lumis-crm-zayavki.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });

  $('#reset').addEventListener('click', function () {
    CRM.reset(); state.open && closeDrawer(); render(); toast('Демо-данные восстановлены');
  });

  /* Панель деталей */
  var drawer = $('#drawer'), scrim = $('#scrim'), lastFocus = null, saveT;
  function lead(id) { return CRM.all().filter(function (x) { return x.id === id; })[0]; }
  function openDrawer(id) {
    state.open = id; lastFocus = document.activeElement;
    renderDrawer();
    drawer.hidden = false; scrim.hidden = false;
    drawer.classList.remove('is-in'); void drawer.offsetWidth; drawer.classList.add('is-in');
    $('#dClose').focus();
    renderRows();
  }
  function closeDrawer() {
    state.open = null; drawer.hidden = true; scrim.hidden = true;
    renderRows();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function renderDrawer() {
    var l = lead(state.open);
    if (!l) { closeDrawer(); return; }
    $('#dName').textContent = l.name;
    $('#dSub').textContent = l.phone;
    $('#dStatuses').innerHTML = ST.map(function (s) {
      return '<button class="fbtn" type="button" data-dset="' + s.id + '" aria-pressed="' + (l.status === s.id) + '">' + s.label + '</button>';
    }).join('');
    var rowsD = [
      ['Услуга', esc(l.service)],
      ['Источник', CRM.SOURCES[l.source]],
      ['Получена', fmtFull(l.createdAt)]
    ];
    if (l.slot) rowsD.push(['Желаемое время', fmtSlot(l.slot)]);
    rowsD.push(['Комментарий', l.comment ? esc(l.comment) : '<span style="color:var(--muted)">Нет</span>']);
    $('#dList').innerHTML = rowsD.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('');
    var tel = '+' + digits(l.phone);
    $('#dActions').innerHTML =
      '<a class="btn btn--sm" href="tel:' + tel + '">Позвонить</a>' +
      '<a class="btn btn--ghost btn--sm" target="_blank" rel="noopener" href="https://wa.me/' + digits(l.phone) + '">WhatsApp</a>';
    if (document.activeElement !== $('#dNote')) $('#dNote').value = l.note || '';
    $('#dSaved').textContent = '';
  }
  $('#dStatuses').addEventListener('click', function (e) {
    var b = e.target.closest('[data-dset]');
    if (!b) return;
    CRM.update(state.open, { status: b.getAttribute('data-dset') });
    render(); renderDrawer();
  });
  $('#dNote').addEventListener('input', function () {
    var id = state.open, v = this.value;
    clearTimeout(saveT);
    saveT = setTimeout(function () { CRM.update(id, { note: v }); $('#dSaved').textContent = 'Заметка сохранена'; }, 350);
  });
  $('#dClose').addEventListener('click', closeDrawer);
  scrim.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !drawer.hidden) closeDrawer();
    if (e.key === 'Tab' && !drawer.hidden) {
      var f = drawer.querySelectorAll('button, a, textarea');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  var toastT;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 3200);
  }

  /* Новая заявка из другой вкладки (лендинг или мини-приложение) */
  var known = {};
  CRM.all().forEach(function (l) { known[l.id] = 1; });
  window.addEventListener('storage', function (e) {
    if (e.key !== CRM.KEY) return;
    var fresh = CRM.all().filter(function (l) { return !known[l.id]; });
    CRM.all().forEach(function (l) { known[l.id] = 1; });
    if (fresh.length) { state.highlight = fresh[0].id; setTimeout(function () { state.highlight = null; }, 2600); }
    render();
    if (fresh.length && !fresh[0].demo) toast('Новая заявка: ' + fresh[0].name);
    if (state.open) renderDrawer();
  });

  render();
  if (state.highlight) {
    var nl = lead(state.highlight);
    if (nl && !nl.demo) toast('Новая заявка: ' + nl.name);
    setTimeout(function () { state.highlight = null; }, 2600);
  }
})();
