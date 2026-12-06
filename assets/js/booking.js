/* =====================================================================
   booking.js — 4 adımlı randevu sihirbazı
   ===================================================================== */
(function () {
  'use strict';
  var Store = window.Store, UI = window.UI;
  Store.ensureDemo();
  UI.mountNav('randevu');
  UI.mountWhatsApp('Merhaba Maçko, randevu almak istiyorum.');

  /* ----------  Durum  ---------- */
  var state = { step: 1, serviceIds: [], staffId: 'any', date: null, time: null };
  var LAST = 4;

  // DOM
  var stepsEl = document.getElementById('steps');
  var panels = {};
  document.querySelectorAll('.step-panel').forEach(function (p) { panels[p.dataset.panel] = p; });
  var btnPrev = document.getElementById('btnPrev'), btnNext = document.getElementById('btnNext');
  var actions = document.getElementById('wizardActions');
  var summaryEl = document.getElementById('summary');

  /* =====================================================================
     RENDER: hizmetler
     ===================================================================== */
  function renderServices() {
    var grid = document.getElementById('svcOpts');
    grid.innerHTML = Store.getServices().map(function (s) {
      var sel = state.serviceIds.indexOf(s.id) !== -1;
      return '<button type="button" class="opt' + (sel ? ' is-sel' : '') + '" data-id="' + s.id + '">' +
        '<span class="opt__check">' + UI.icon('check', 14) + '</span>' +
        '<h4>' + UI.esc(s.name) + '</h4>' +
        '<p>' + UI.esc(s.desc) + '</p>' +
        '<div class="opt__meta">' +
          '<span>' + UI.icon('clock', 14) + ' ' + s.durationMin + ' dk</span>' +
          '<span>' + UI.money(s.price) + '</span>' +
        '</div></button>';
    }).join('');
    grid.querySelectorAll('.opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.dataset.id, i = state.serviceIds.indexOf(id);
        if (i === -1) state.serviceIds.push(id); else state.serviceIds.splice(i, 1);
        btn.classList.toggle('is-sel');
        // hizmet değişince toplam süre değişir: seçili saat artık geçerli olmayabilir
        state.time = null;
        validateStaffStillValid();
        renderComboWarning();
        renderSummary();
      });
    });
    renderComboWarning();
  }

  // Seçilen hizmetleri tek başına yapabilen usta yoksa uyar
  function comboPossible() {
    return !state.serviceIds.length || Store.staffForServices(state.serviceIds).length > 0;
  }
  function renderComboWarning() {
    var grid = document.getElementById('svcOpts');
    var warn = document.getElementById('svcComboWarn');
    if (!warn) {
      warn = document.createElement('p');
      warn.id = 'svcComboWarn';
      warn.className = 'slots-empty';
      warn.setAttribute('role', 'alert');
      warn.style.marginTop = '1rem';
      grid.parentNode.insertBefore(warn, grid.nextSibling);
    }
    var ok = comboPossible();
    warn.hidden = ok;
    warn.textContent = ok ? '' : 'Bu hizmetleri aynı randevuda tek bir usta yapamıyor. Lütfen hizmetleri ayrı randevular olarak al ya da seçimini değiştir.';
  }

  function validateStaffStillValid() {
    if (state.staffId === 'any') return;
    var st = Store.getStaffById(state.staffId);
    var ok = st && state.serviceIds.every(function (sid) { return st.specialties.indexOf(sid) !== -1; });
    if (!ok) { state.staffId = 'any'; state.time = null; }
  }

  /* =====================================================================
     RENDER: çalışanlar
     ===================================================================== */
  function renderStaff() {
    var grid = document.getElementById('staffOpts');
    var pool = Store.staffForServices(state.serviceIds);
    var initials = function (n) { return UI.esc(n.split(' ').filter(Boolean).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase()); };

    var anyCard = '<button type="button" class="opt opt--staff' + (state.staffId === 'any' ? ' is-sel' : '') + '" data-id="any">' +
      '<span class="opt__check">' + UI.icon('check', 14) + '</span>' +
      '<span class="ava">' + UI.icon('sparkle', 26) + '</span>' +
      '<h4>Fark etmez</h4><p>En uygun ustayı biz atayalım</p></button>';

    var cards = pool.map(function (st) {
      var sel = state.staffId === st.id;
      return '<button type="button" class="opt opt--staff' + (sel ? ' is-sel' : '') + '" data-id="' + st.id + '">' +
        '<span class="opt__check">' + UI.icon('check', 14) + '</span>' +
        '<span class="ava">' + initials(st.name) + '</span>' +
        '<h4>' + UI.esc(st.name) + '</h4><p>' + UI.esc(st.title) + '</p></button>';
    }).join('');

    grid.innerHTML = anyCard + cards;
    if (!pool.length) {
      grid.innerHTML = anyCard + '<p class="slots-empty" style="grid-column:1/-1">Seçtiğin hizmet kombinasyonunu tek ustada birleştiremiyoruz; “Fark etmez” ile devam edebilirsin.</p>';
    }
    grid.querySelectorAll('.opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.staffId = btn.dataset.id; state.time = null;
        grid.querySelectorAll('.opt').forEach(function (b) { b.classList.remove('is-sel'); });
        btn.classList.add('is-sel');
        renderSummary();
      });
    });
  }

  /* =====================================================================
     RENDER: tarih + slot
     ===================================================================== */
  function renderDates() {
    var row = document.getElementById('dateRow');
    var hours = Store.getHours();
    var html = '';
    var today = new Date();
    for (var i = 0; i < 14; i++) {
      var d = new Date(today); d.setDate(today.getDate() + i);
      var iso = Store.isoDate(d);
      var dow = d.getDay();
      var closed = !hours.days[dow] || !hours.days[dow].open;
      var sel = state.date === iso;
      html += '<button type="button" class="date-chip' + (sel ? ' is-sel' : '') + '" data-iso="' + iso + '"' + (closed ? ' disabled' : '') + '>' +
        '<small>' + (i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : Store.DAYS_TR[dow]) + '</small>' +
        '<b>' + d.getDate() + '</b>' +
        '<i>' + Store.MONTHS_TR[d.getMonth()] + '</i></button>';
    }
    row.innerHTML = html;
    row.querySelectorAll('.date-chip').forEach(function (chip) {
      if (chip.disabled) return;
      chip.addEventListener('click', function () {
        state.date = chip.dataset.iso; state.time = null;
        row.querySelectorAll('.date-chip').forEach(function (c) { c.classList.remove('is-sel'); });
        chip.classList.add('is-sel');
        renderSlots(); renderSummary();
      });
    });
  }

  function renderSlots() {
    var wrap = document.getElementById('slotWrap');
    if (!state.date) { wrap.innerHTML = '<div class="slots-empty">Saatleri görmek için önce bir gün seç.</div>'; return; }
    var slots = Store.availableSlots(state.serviceIds, state.staffId, state.date);
    var open = slots.filter(function (s) { return s.available; });
    if (!slots.length) { wrap.innerHTML = '<div class="slots-empty">Bu gün için çalışma saati bulunmuyor. Başka bir gün dene.</div>'; return; }
    if (!open.length) { wrap.innerHTML = '<div class="slots-empty">Bu güne ait uygun saat kalmadı. Lütfen başka bir gün seç.</div>'; return; }

    wrap.innerHTML = '<div class="slots">' + slots.map(function (s) {
      var sel = state.time === s.time;
      return '<button type="button" class="slot' + (sel ? ' is-sel' : '') + '" data-time="' + s.time + '"' + (s.available ? '' : ' disabled') + '>' + s.time + '</button>';
    }).join('') + '</div>';

    wrap.querySelectorAll('.slot').forEach(function (b) {
      if (b.disabled) return;
      b.addEventListener('click', function () {
        state.time = b.dataset.time;
        wrap.querySelectorAll('.slot').forEach(function (x) { x.classList.remove('is-sel'); });
        b.classList.add('is-sel');
        renderSummary();
      });
    });
  }

  /* =====================================================================
     RENDER: onay özeti (adım 4)
     ===================================================================== */
  function renderReview() {
    var box = document.getElementById('review');
    var staffName = state.staffId === 'any' ? 'Fark etmez (otomatik atanır)' : (Store.getStaffById(state.staffId) || {}).name;
    var rows = [
      ['Tarih', state.date ? Store.fmtDateLong(state.date) : '—'],
      ['Saat', state.time || '—'],
      ['Çalışan', UI.esc(staffName || '—')],
      ['Toplam Süre', Store.totalDuration(state.serviceIds) + ' dk'],
      ['Hizmetler', state.serviceIds.map(function (id) { return UI.esc(Store.getService(id).name); }).join(', ') || '—']
    ];
    box.innerHTML = '<div class="card review__card">' + rows.map(function (r) {
      return '<div class="review__line"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>';
    }).join('') + '</div>';
  }

  /* =====================================================================
     RENDER: yan özet (her zaman)
     ===================================================================== */
  function renderSummary() {
    var svc = state.serviceIds.map(function (id) { return Store.getService(id); });
    var staffName = state.staffId === 'any' ? 'Fark etmez' : (Store.getStaffById(state.staffId) || {}).name || '—';
    var dur = Store.totalDuration(state.serviceIds), price = Store.totalPrice(state.serviceIds);

    var svcHtml = svc.length
      ? '<div class="summary__svc">' + svc.map(function (s) {
          return '<div><span>' + UI.esc(s.name) + '</span><b>' + UI.money(s.price) + '</b></div>';
        }).join('') + '</div>'
      : '<p class="summary__empty">Henüz hizmet seçilmedi.</p>';

    summaryEl.innerHTML =
      '<h3>Randevu Özeti</h3>' +
      svcHtml +
      '<div class="summary__row"><span>Çalışan</span><b>' + UI.esc(staffName) + '</b></div>' +
      '<div class="summary__row"><span>Tarih</span><b>' + (state.date ? Store.fmtDateLong(state.date).split(',')[0] : '—') + '</b></div>' +
      '<div class="summary__row"><span>Saat</span><b>' + (state.time || '—') + '</b></div>' +
      '<div class="summary__row"><span>Süre</span><b>' + (dur ? dur + ' dk' : '—') + '</b></div>' +
      '<div class="summary__total"><small>Toplam</small><b>' + UI.money(price) + '</b></div>';
  }

  /* =====================================================================
     ADIM KONTROLÜ
     ===================================================================== */
  function updateSteps() {
    stepsEl.querySelectorAll('.steps__item').forEach(function (it) {
      var n = +it.dataset.step;
      it.classList.toggle('is-active', n === state.step);
      it.classList.toggle('is-done', n < state.step);
    });
  }

  function showStep(step) {
    state.step = step;
    Object.keys(panels).forEach(function (k) { panels[k].classList.remove('is-active'); });
    if (step === 'done') {
      panels['done'].classList.add('is-active');
      actions.style.display = 'none';
      stepsEl.querySelectorAll('.steps__item').forEach(function (it) { it.classList.add('is-done'); it.classList.remove('is-active'); });
      summaryEl.style.display = 'none';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    panels[String(step)].classList.add('is-active');
    actions.style.display = '';
    summaryEl.style.display = '';
    updateSteps();

    // adıma özel render
    if (step === 2) renderStaff();
    if (step === 3) { renderDates(); renderSlots(); }
    if (step === 4) { prefillCustomer(); renderReview(); }

    btnPrev.style.visibility = step === 1 ? 'hidden' : 'visible';
    btnNext.innerHTML = step === LAST ? 'Randevu Talebini Gönder' : 'Devam ' + UI.icon('arrowR', 16);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function validate(step) {
    if (step === 1 && !state.serviceIds.length) { UI.toast('Lütfen en az bir hizmet seç.', 'error'); return false; }
    if (step === 1 && !comboPossible()) { UI.toast('Bu hizmet kombinasyonunu tek usta yapamıyor.', 'error'); return false; }
    if (step === 3 && (!state.date || !state.time)) { UI.toast('Lütfen tarih ve saat seç.', 'error'); return false; }
    if (step === 3 && !Store.resolveStaffForSlot(state.serviceIds, state.staffId, state.date, state.time)) {
      state.time = null; renderSlots(); renderSummary();
      UI.toast('Seçilen saat artık müsait değil. Lütfen başka bir saat seç.', 'error'); return false;
    }
    if (step === 4) {
      var name = document.getElementById('cName').value.trim();
      var phone = document.getElementById('cPhone').value.trim();
      if (name.length < 2) { UI.toast('Lütfen adını gir.', 'error'); return false; }
      if (!Store.isValidPhone(phone)) { UI.toast('Geçerli bir cep telefonu gir (05XX XXX XX XX).', 'error'); return false; }
    }
    return true;
  }

  function prefillCustomer() {
    var phone = Store.currentPhone();
    if (!phone) return;
    var cust = Store.findCustomer(phone);
    if (cust && !document.getElementById('cName').value) document.getElementById('cName').value = cust.name;
    if (!document.getElementById('cPhone').value) document.getElementById('cPhone').value = phone;
  }

  /* =====================================================================
     GÖNDERME
     ===================================================================== */
  function submit() {
    if (UI.demoBlocked(Store.MSG_BOOKING)) return;
    var res = Store.createAppointment({
      serviceIds: state.serviceIds,
      staffId: state.staffId,
      date: state.date,
      time: state.time,
      customerName: document.getElementById('cName').value,
      phone: document.getElementById('cPhone').value,
      note: document.getElementById('cNote').value
    });
    if (!res.ok) {
      UI.toast(res.error, 'error');
      // saat sorunuysa kullanıcıyı saat seçimine geri götür ki güncel slotları görsün
      if (Store.isValidPhone(document.getElementById('cPhone').value)) { state.time = null; showStep(3); renderSummary(); }
      return;
    }

    var a = res.appointment;
    var staffName = (Store.getStaffById(a.staffId) || {}).name || '';
    var s = Store.getSettings();
    var waText = encodeURIComponent('Merhaba ' + s.salonName + ', ' + a.code + ' kodlu randevu talebim: ' +
      Store.fmtDateLong(a.date) + ' ' + a.time + '. Onay bekliyorum.');

    document.getElementById('doneScreen').innerHTML =
      '<div class="seal">' + UI.icon('check', 46) + '</div>' +
      '<span class="eyebrow solo" style="justify-content:center">Talebin alındı</span>' +
      '<h2 class="h-sec" style="margin:.8rem 0">Randevu <em>talebin gönderildi!</em></h2>' +
      '<p class="lead" style="margin:0 auto">Onaylandığında “Randevularım” sayfasında görebilirsin. Aşağıdaki kodu saklamanı öneririz.</p>' +
      '<div class="done-code">' + a.code + '</div>' +
      '<div class="card" style="text-align:left;padding:1.4rem;max-width:420px;margin:0 auto 1.6rem">' +
        '<div class="review__line"><span>Tarih</span><b>' + Store.fmtDateLong(a.date) + '</b></div>' +
        '<div class="review__line"><span>Saat</span><b>' + a.time + '</b></div>' +
        '<div class="review__line"><span>Çalışan</span><b>' + UI.esc(staffName) + '</b></div>' +
        '<div class="review__line"><span>Tutar</span><b>' + UI.money(a.price) + '</b></div>' +
      '</div>' +
      '<div style="display:flex;gap:.8rem;justify-content:center;flex-wrap:wrap">' +
        '<a class="btn" href="hesabim.html">Randevularım</a>' +
        '<a class="btn btn--ghost" target="_blank" rel="noopener" href="https://wa.me/' + s.whatsapp + '?text=' + waText + '">WhatsApp ile bildir</a>' +
      '</div>';

    UI.toast('Randevu talebin alındı, onay bekliyor.', 'success', a.code);
    showStep('done');
  }

  /* =====================================================================
     OLAYLAR
     ===================================================================== */
  btnNext.addEventListener('click', function () {
    if (!validate(state.step)) return;
    if (state.step === LAST) { submit(); return; }
    showStep(state.step + 1);
  });
  btnPrev.addEventListener('click', function () { if (state.step > 1) showStep(state.step - 1); });

  // adım göstergesine tıklayarak geri gitme
  stepsEl.querySelectorAll('.steps__item').forEach(function (it) {
    it.addEventListener('click', function () {
      var n = +it.dataset.step;
      if (n < state.step) showStep(n);
    });
  });

  /* ----------  Başlangıç  ---------- */
  // ?service=ID ile önceden seçim
  var pre = UI.qs('service');
  if (pre && Store.getService(pre)) state.serviceIds.push(pre);

  renderServices();
  renderSummary();
  showStep(1);
})();
