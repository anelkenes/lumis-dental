/* Lumis CRM · демо. Общее хранилище заявок для лендинга, админки и мини-приложения.
   Данные лежат в localStorage одного браузера, сервера нет. */
(function (global) {
  'use strict';
  var KEY = 'lumis-crm-v1';
  var STATUSES = [
    { id: 'new', label: 'Новая' },
    { id: 'work', label: 'В работе' },
    { id: 'booked', label: 'Записан' },
    { id: 'declined', label: 'Отказ' }
  ];
  var SOURCES = { site: 'Сайт', telegram: 'Telegram' };

  function hoursAgo(h) { return new Date(Date.now() - h * 3600e3).toISOString(); }
  function daysAhead(d, hh, mm) {
    var t = new Date(); t.setDate(t.getDate() + d); t.setHours(hh, mm, 0, 0);
    return t.toISOString();
  }

  function seed() {
    return [
      { id: 'd1', name: 'Айгерим К.', phone: '+7 701 245 18 07', service: 'Профессиональная чистка', comment: 'Удобно после 18:00', source: 'site', status: 'new', note: '', createdAt: hoursAgo(0.4), demo: true },
      { id: 'd2', name: 'Данияр С.', phone: '+7 777 310 56 42', service: 'Имплантация', comment: '', source: 'telegram', status: 'new', note: '', slot: daysAhead(2, 11, 0), createdAt: hoursAgo(1.2), demo: true },
      { id: 'd3', name: 'Мадина Т.', phone: '+7 705 882 03 19', service: 'Отбеливание', comment: 'Перед свадьбой, 12 января', source: 'site', status: 'work', note: 'Перезвонить в обед', createdAt: hoursAgo(3), demo: true },
      { id: 'd4', name: 'Ерлан Б.', phone: '+7 747 190 77 25', service: 'Лечение кариеса', comment: '', source: 'site', status: 'work', note: 'Болит зуб, принять раньше', createdAt: hoursAgo(5), demo: true },
      { id: 'd5', name: 'Алия Н.', phone: '+7 708 634 90 11', service: 'Элайнеры и брекеты', comment: 'Хочет узнать про рассрочку', source: 'telegram', status: 'booked', note: 'Записана к ортодонту', slot: daysAhead(3, 15, 30), createdAt: hoursAgo(22), demo: true },
      { id: 'd6', name: 'Тимур Ж.', phone: '+7 702 451 62 38', service: 'Коронки и виниры', comment: '', source: 'site', status: 'booked', note: '', createdAt: hoursAgo(27), demo: true },
      { id: 'd7', name: 'Сауле М.', phone: '+7 776 028 45 63', service: 'Консультация и осмотр', comment: 'Записать ребёнка, 9 лет', source: 'site', status: 'booked', note: '', createdAt: hoursAgo(46), demo: true },
      { id: 'd8', name: 'Нурлан А.', phone: '+7 700 917 34 50', service: 'Имплантация', comment: 'Уезжает в командировку', source: 'telegram', status: 'declined', note: 'Вернётся весной, написать', createdAt: hoursAgo(70), demo: true }
    ];
  }

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && Array.isArray(data.leads)) return data;
      }
    } catch (e) {}
    var fresh = { leads: seed() };
    write(fresh);
    return fresh;
  }

  function write(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }

  function addLead(p) {
    var data = read();
    var lead = {
      id: 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: (p.name || '').trim(),
      phone: (p.phone || '').trim(),
      service: p.service || '',
      comment: (p.comment || '').trim(),
      source: p.source === 'telegram' ? 'telegram' : 'site',
      status: 'new',
      note: '',
      slot: p.slot || '',
      createdAt: new Date().toISOString(),
      demo: false
    };
    data.leads.unshift(lead);
    write(data);
    try { sessionStorage.setItem('lumis-crm-highlight', lead.id); } catch (e) {}
    return lead;
  }

  function updateLead(id, patch) {
    var data = read();
    data.leads.forEach(function (l) { if (l.id === id) { for (var k in patch) l[k] = patch[k]; } });
    write(data);
  }

  function reset() { write({ leads: seed() }); }

  global.LumisCRM = {
    KEY: KEY, STATUSES: STATUSES, SOURCES: SOURCES,
    all: function () { return read().leads; },
    add: addLead, update: updateLead, reset: reset
  };
})(window);

/* Отправка заявки в Telegram администратору через бэкенд lumis-bot. Не мешает локальной CRM. */
(function (global) {
  'use strict';
  var ENDPOINT = 'https://lumis-bot.vercel.app/api/lead';
  global.LumisCRM.sendToTelegram = function (lead) {
    try {
      var body = {
        name: lead.name, phone: lead.phone, service: lead.service,
        source: lead.source === 'telegram' ? 'telegram' : 'site',
        time: lead.time || '', comment: lead.comment || '',
        tg_name: lead.tg_name || '', tg_username: lead.tg_username || '',
        company: '' // honeypot
      };
      if (lead.test) body.test = true;
      return fetch(ENDPOINT, {
        method: 'POST', mode: 'cors', keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      }).catch(function () {});
    } catch (e) { return null; }
  };
})(window);
