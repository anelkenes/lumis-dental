(function () {
  'use strict';
  var WA = '77016572256';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var wa = function () { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent('Здравствуйте! Хочу такой сайт'); };

  /* WhatsApp-ссылки с готовым текстом */
  $$('[data-wa]').forEach(function (a) { a.href = wa(a.getAttribute('data-wa')); });

  /* Шапка: тонкая граница после прокрутки */
  var hdr = $('.hdr');
  var onScroll = function () { hdr.classList.toggle('is-stuck', window.scrollY > 8); };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Появление при скролле (IntersectionObserver) */
  var rev = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    // небольшой стаггер внутри одной группы
    $$('.cards, .why__list, .steps__list').forEach(function (g) {
      $$('.reveal', g).forEach(function (el, i) { el.style.setProperty('--d', (i % 3) * 0.08 + 's'); });
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rev.forEach(function (el) { io.observe(el); });
  } else {
    rev.forEach(function (el) { el.classList.add('in'); });
  }

  /* Линия прогресса в «Как проходит приём» */
  var steps = $('#steps'), fill = $('#stepsFill');
  if (steps && fill) {
    var items = $$('.step', steps), ticking = false;
    var update = function () {
      ticking = false;
      var r = steps.getBoundingClientRect();
      var anchor = window.innerHeight * 0.6;
      var p = Math.max(0, Math.min(1, (anchor - r.top) / r.height));
      if (reduce) p = r.top < window.innerHeight ? 1 : 0;
      fill.style.transform = 'scaleY(' + p + ')';
      items.forEach(function (it) {
        var ir = it.getBoundingClientRect();
        it.classList.toggle('is-active', reduce ? true : ir.top + 20 < anchor);
      });
    };
    var req = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    window.addEventListener('load', req);
    update();
  }

  /* FAQ: аккордеон с анимацией высоты (grid 0fr -> 1fr) */
  $$('.qa').forEach(function (qa) {
    var btn = $('button', qa);
    btn.addEventListener('click', function () {
      var open = qa.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  /* Слайдер отзывов: нативный scroll-snap + кнопки и точки */
  var sl = $('#slider');
  if (sl) {
    var cards = $$('.rev', sl), prev = $('#prev'), next = $('#next'), dots = $('#dots');
    var per = function () { return window.innerWidth <= 860 ? 1 : 2; };
    var pages = function () { return Math.ceil(cards.length / per()); };
    var step = function () { return cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : sl.clientWidth; };
    var index = function () {
      var max = sl.scrollWidth - sl.clientWidth;
      if (max > 0 && sl.scrollLeft >= max - 4) return pages() - 1;
      return Math.round(sl.scrollLeft / (step() * per()));
    };
    var build = function () {
      dots.innerHTML = '';
      for (var i = 0; i < pages(); i++) dots.appendChild(document.createElement('i'));
      sync();
    };
    var sync = function () {
      var i = Math.min(index(), pages() - 1);
      $$('i', dots).forEach(function (d, k) { d.classList.toggle('is-on', k === i); });
      prev.disabled = sl.scrollLeft < 4;
      next.disabled = sl.scrollLeft + sl.clientWidth >= sl.scrollWidth - 4;
    };
    var go = function (dir) {
      var target = Math.max(0, Math.min(pages() - 1, index() + dir));
      sl.scrollTo({ left: target * step() * per(), behavior: reduce ? 'auto' : 'smooth' });
    };
    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });
    sl.addEventListener('scroll', function () { window.requestAnimationFrame(sync); }, { passive: true });
    sl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    });
    window.addEventListener('resize', build);
    build();
  }

  /* Форма -> готовое сообщение в WhatsApp */
  var form = $('#form'), err = $('#formErr');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.name, phone = form.elements.phone, service = form.elements.service;
      var okName = name.value.trim().length > 1;
      var okPhone = phone.value.replace(/\D/g, '').length >= 10;
      name.classList.toggle('is-bad', !okName);
      phone.classList.toggle('is-bad', !okPhone);
      err.hidden = okName && okPhone;
      if (!okName || !okPhone) { (okName ? phone : name).focus(); return; }
      var text = 'Здравствуйте! Меня зовут ' + name.value.trim() + '. Хочу записаться: ' +
        service.value.toLowerCase() + '. Мой телефон: ' + phone.value.trim() + '.';
      /* Демо мини-CRM: та же заявка сохраняется и появляется в /admin/ */
      if (window.LumisCRM) {
        try {
          window.LumisCRM.add({ name: name.value, phone: phone.value, service: service.value, source: 'site' });
          if (window.LumisCRM.sendToTelegram) window.LumisCRM.sendToTelegram({ name: name.value, phone: phone.value, service: service.value, source: 'site' });
        } catch (e) {}
      }
      window.open(wa(text), '_blank', 'noopener');
    });
    ['name', 'phone'].forEach(function (n) {
      form.elements[n].addEventListener('input', function () { this.classList.remove('is-bad'); err.hidden = true; });
    });
  }
})();
