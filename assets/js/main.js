/**
 * Rock Stone — поведение страницы.
 *
 * Разметка приходит готовой из PHP; скрипт только переключает классы и считает прокрутку:
 * прелоадер, прилипающая шапка, кнопка «наверх», параллакс и появление блоков,
 * сцена видов шпона, вкладки каталога, веер слоёв, карта шоурумов, вопросы, фоновое видео,
 * меню, попап и отправка заявок.
 * Действия привязаны атрибутами data-click / data-enter / data-focus.
 */
(function () {
  'use strict';
  var root = document.querySelector('.rs-page');
  if (!root) return;

  var $ = function (sel, ctx) { return (ctx || root).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || root).querySelectorAll(sel)); };
  var st = { type: 0, layer: 0, shop: 0, open: 0, clip: 0, menu: false, modal: false, up: false, lastPos: null };
  var hasHero = !!$('.hero');

  root.classList.add('is-scroll');

  /* ---------- прокрутка: параллакс, появление блоков, шапка, сцена видов шпона ---------- */
  var lastKey = '', settled = 0;
  function tick() {
    var vh = window.innerHeight, pos = window.scrollY;
    var key = vh + '|' + Math.round(pos) + '|' + document.documentElement.scrollHeight;
    if (key === lastKey && settled > 30) return;
    settled = key === lastKey ? settled + 1 : 0;
    lastKey = key;

    root.style.setProperty('--vh', vh + 'px');
    root.style.setProperty('--hvh', vh + 'px');

    var last = st.lastPos == null ? pos : st.lastPos;
    if (pos < last - 2) st.up = true; else if (pos > last + 2) st.up = false;
    if (pos < vh * 0.8) st.up = false;
    st.lastPos = pos;
    var hdr = $('.hdr');
    if (hdr) hdr.classList.toggle('is-stuck', pos > 40 || !hasHero);
    syncTop();

    $$('[data-parallax]').forEach(function (el) {
      var r = el.parentElement.getBoundingClientRect();
      if (r.top + r.height < -400 || r.top > vh + 400) return;
      var d = r.top + r.height / 2 - vh / 2;
      el.style.setProperty('--py', (-d * parseFloat(el.dataset.parallax)).toFixed(1) + 'px');
      if (el.dataset.rot) el.style.setProperty('--rot', (d * parseFloat(el.dataset.rot)).toFixed(2) + 'deg');
    });
    $$('[data-parallax-x]').forEach(function (el) {
      var r = el.parentElement.getBoundingClientRect();
      if (r.top + r.height < -200 || r.top > vh + 200) return;
      var d = r.top + r.height / 2 - vh / 2;
      el.style.setProperty('--px', (d * parseFloat(el.dataset.parallaxX)).toFixed(1) + 'px');
    });
    $$('[data-anim]:not(.is-in)').forEach(function (el) {
      if (el.getBoundingClientRect().top < vh * 0.92) el.classList.add('is-in');
    });

    // Виды шпона: экран закреплён, прокрутка внутри дорожки переключает три вида
    var track = $('.types__track');
    if (track) {
      var r = track.getBoundingClientRect();
      var span = Math.max(1, r.height - vh);
      var p = Math.min(span, Math.max(0, -r.top)) / span;
      var bar = $('.types__bar');
      if (bar) bar.style.setProperty('--tp', p.toFixed(3));
      var idx = Math.min(2, Math.floor(p * 3));
      if (idx !== st.type) {
        st.type = idx;
        $$('.types__panel').forEach(function (el, i) { el.classList.toggle('is-active', i === idx); });
        $$('.types__dot').forEach(function (el, i) { el.classList.toggle('is-on', i === idx); });
      }
    }
  }
  function loop() { tick(); requestAnimationFrame(loop); }

  function syncTop() {
    var b = $('.totop');
    if (b) b.classList.toggle('is-on', st.up && !st.menu && !st.modal);
  }
  function lockScroll() { document.documentElement.style.overflow = (st.menu || st.modal) ? 'hidden' : ''; }

  /* ---------- меню и попап ---------- */
  function setMenu(on) { st.menu = on; var m = $('.menu'); if (m) m.classList.toggle('is-open', on); lockScroll(); syncTop(); }

  function clearForm(form, wipe) {
    $$('.fl.is-err', form).forEach(function (el) { el.classList.remove('is-err'); });
    var fail = $('.form-fail', form); if (fail) fail.remove();
    if (wipe || form.classList.contains('is-sent')) {
      form.classList.remove('is-sent');
      $$('input[name="name"],input[name="phone"]', form).forEach(function (i) { i.value = ''; });
    }
  }
  function openModal(product) {
    var modal = $('.modal'); if (!modal) return;
    var form = $('.modal__card', modal);
    clearForm(form, false);
    var box = $('.modal__prod', modal), title = $('.js-modal-title', modal);
    if (box) {
      box.hidden = !product;
      var pim = $('img', box); if (product && product.img) pim.src = product.img; else pim.removeAttribute('src');
      var spans = $$('span > span', box);
      if (spans[0]) spans[0].textContent = product ? product.name : '';
      if (spans[1]) spans[1].textContent = product ? product.price : '';
      $('input[name="product"]', box).value = product ? product.name : '';
    }
    if (title) title.textContent = product ? 'Заявка на товар' : 'Оставить заявку';
    st.modal = true; modal.classList.add('is-open'); lockScroll(); syncTop();
  }
  function closeModal() {
    var modal = $('.modal'); if (!modal) return;
    st.modal = false; modal.classList.remove('is-open'); lockScroll(); syncTop();
    setTimeout(function () { clearForm($('.modal__card', modal), false); }, 500);
  }

  /* ---------- отправка заявки ---------- */
  function send(btn) {
    var form = btn.closest('form'); if (!form || form.classList.contains('is-busy')) return;
    var name = $('input[name="name"]', form), tel = $('input[name="phone"]', form);
    var okN = name.value.trim().length >= 2, okT = tel.value.replace(/\D/g, '').length === 12;
    name.closest('.fl').classList.toggle('is-err', !okN);
    tel.closest('.fl').classList.toggle('is-err', !okT);
    if (!okN) { name.focus(); return; }
    if (!okT) { tel.focus(); return; }
    var old = $('.form-fail', form); if (old) old.remove();
    var data = new FormData();
    data.append('action', 'rs_lead');
    data.append('nonce', (window.RS && RS.nonce) || '');
    data.append('name', name.value.trim());
    data.append('phone', tel.value);
    var prod = $('input[name="product"]', form);
    data.append('product', prod ? prod.value : '');
    data.append('source', form.classList.contains('modal__card') ? 'Попап' : 'Форма расчёта');
    form.classList.add('is-busy');
    (window.RS && RS.demo ? new Promise(function (ok) { setTimeout(function () { ok({ success: true }); }, 700); }) : fetch((window.RS && RS.ajax) || '/wp-admin/admin-ajax.php', { method: 'POST', body: data, credentials: 'same-origin' })
      .then(function (r) { return r.json(); }))
      .then(function (res) { if (!res || !res.success) throw new Error((res && res.data && res.data.message) || ''); form.classList.add('is-sent'); })
      .catch(function (err) {
        var em = document.createElement('em');
        em.className = 'fl__err form-fail'; em.style.display = 'block';
        em.textContent = (err && err.message) || 'Не удалось отправить заявку. Позвоните нам, пожалуйста.';
        btn.parentNode.insertBefore(em, btn);
      })
      .then(function () { form.classList.remove('is-busy'); });
  }

  /* ---------- вкладки каталога ---------- */
  function setTab(i) {
    var tabs = $$('.tab');
    tabs.forEach(function (el, k) { el.classList.toggle('is-on', k === i); el.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    $$('.prods').forEach(function (el, k) { el.classList.toggle('is-off', k !== i); });
    var note = $('.js-cat-note'); if (note && tabs[i]) note.textContent = tabs[i].dataset.note || '';
    $$('.js-cat-cta').forEach(function (el) { if (tabs[i]) el.textContent = tabs[i].dataset.cta || ''; });
  }

  /* ---------- состав: список слоёв и веер ---------- */
  function setLayer(i) {
    if (st.layer === i) return;
    st.layer = i;
    $$('.lay').forEach(function (el, k) { el.classList.toggle('is-on', k === i); el.setAttribute('aria-expanded', k === i ? 'true' : 'false'); });
    $$('.fan__sheet').forEach(function (el) {
      var k = parseInt((el.dataset.click || '').replace(/\D/g, ''), 10);
      var rot = -9 * k;
      if (k > i) rot -= 4;
      if (k === i) rot += k === 0 ? 4 : -3;
      el.style.transform = 'rotate(' + rot.toFixed(1) + 'deg)';
      el.classList.toggle('is-on', k === i);
    });
  }

  /* ---------- шоурумы и карта ---------- */
  function setShop(i) {
    st.shop = i;
    $$('.shop').forEach(function (el, k) { el.classList.toggle('is-on', k === i); el.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    var pins = $$('.pin');
    pins.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
    var canvas = $('.map__canvas');
    if (canvas && pins[i]) canvas.style.transform = 'translate(-' + parseFloat(pins[i].style.left) + '%, -' + parseFloat(pins[i].style.top) + '%)';
  }

  /* ---------- вопросы ---------- */
  function toggleFaq(i) {
    st.open = st.open === i ? -1 : i;
    $$('.faq__icon').forEach(function (el, k) { el.classList.toggle('faq__icon--open', k === st.open); });
    $$('.faq__body').forEach(function (el, k) { el.classList.toggle('is-open', k === st.open); });
  }

  /* ---------- действия ---------- */
  function act(name, el, ev) {
    var i = parseInt(el.dataset.i, 10);
    switch (name) {
      case 'openMenu': setMenu(true); break;
      case 'closeMenu': setMenu(false); break;
      case 'consult': ev.preventDefault(); setMenu(false); openModal(null); break;
      case 'openModal': ev.preventDefault(); openModal(null); break;
      case 'closeModal': closeModal(); break;
      case 'send': send(el); break;
      case 'toTop': window.scrollTo({ top: 0, behavior: 'smooth' }); break;
      case 'tab.pick': setTab(i); break;
      case 'sh.pick': setShop(i); break;
      case 'l.pick': setLayer(i); break;
      case 'q.toggle': toggleFaq(i); break;
      case 'p.order':
        var card = el.closest('.prod'), meta = $$('.prod__meta span', card), img = $('.prod__img', card);
        openModal({ name: meta[0] ? meta[0].textContent : '', price: meta[1] ? meta[1].textContent : '', img: img ? img.src : '' });
        break;
      default:
        if (/^fan\d\.pick$/.test(name)) setLayer(parseInt(name.charAt(3), 10));
    }
  }
  root.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-click]');
    if (el && root.contains(el)) act(el.dataset.click, el, ev);
  });
  root.addEventListener('mouseover', function (ev) {
    var el = ev.target.closest('[data-enter]');
    if (el && root.contains(el)) act(el.dataset.enter, el, ev);
  });
  root.addEventListener('focusin', function (ev) {
    var el = ev.target.closest('[data-focus]');
    if (el && root.contains(el)) act(el.dataset.focus, el, ev);
    var t = ev.target;
    if (t && t.type === 'tel' && !t.value) t.value = '+998 ';
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { if (st.modal) closeModal(); else if (st.menu) setMenu(false); }
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('.shop')) { ev.preventDefault(); ev.target.click(); }
  });

  /* ---------- маска телефона: +998 XX XXX-XX-XX ---------- */
  function fmt(v) {
    var d = v.replace(/\D/g, '');
    if (d.indexOf('998') === 0) d = d.slice(3);
    d = d.slice(0, 9);
    var o = '+998';
    if (d.length) o += ' ' + d.slice(0, 2);
    if (d.length > 2) o += ' ' + d.slice(2, 5);
    if (d.length > 5) o += '-' + d.slice(5, 7);
    if (d.length > 7) o += '-' + d.slice(7, 9);
    return o;
  }
  root.addEventListener('input', function (ev) {
    var t = ev.target, fl = t.closest && t.closest('.fl');
    if (fl) fl.classList.remove('is-err');
    if (t.type === 'tel') t.value = fmt(t.value);
  });
  root.addEventListener('focusout', function (ev) {
    var t = ev.target;
    if (t && t.type === 'tel' && t.value.replace(/\D/g, '') === '998') t.value = '';
  });

  /* ---------- фоновое видео: три ролика по очереди с плавной сменой ---------- */
  var clips = $$('.vclip');
  function play(v) { if (!v) return; v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  if (clips.length) {
    /* первый ролик стартует после заставки, чтобы не спорить за канал с картинками */
    if (clips.length > 1) setInterval(function () {
      var cur = st.clip, next = (cur + 1) % clips.length;
      try { clips[next].currentTime = 0; } catch (e) {}
      play(clips[next]);
      st.clip = next;
      clips.forEach(function (v, k) { v.classList.toggle('is-on', k === next); });
      setTimeout(function () { if (st.clip !== cur) clips[cur].pause(); }, 2300);
    }, 7000);
  }

  /* ---------- прелоадер: логотип не меньше 1.6 с и до загрузки страницы, но не дольше 5 с ---------- */
  var pre = $('.pre'), t0 = Date.now(), opened = false;
  function openPre() {
    if (opened) return; opened = true; if (!pre || pre.classList.contains('is-open') || pre.classList.contains('is-done')) { play(clips[0]); return; }
    setTimeout(function () {
      pre.classList.add('is-open'); play(clips[0]);
      setTimeout(function () { pre.classList.remove('is-open'); pre.classList.add('is-done'); }, 3200);
    }, Math.max(0, 2500 - (Date.now() - t0)));
  }
  if (document.readyState === 'complete') openPre(); else window.addEventListener('load', openPre, { once: true });
  setTimeout(openPre, 5000);

  loop();
})();
