/* =====================================================================
   admin.js — yönetim paneli: passcode, randevu onayı, hizmet/çalışan
   yönetimi, ayarlar. (oturum sessionStorage'da tutulur)
   ===================================================================== */
(function () {
  'use strict';
  var Store = window.Store, UI = window.UI;
  Store.ensureDemo();
  UI.mountNav('admin');

  var root = document.getElementById('adminRoot');
  var logoutBtn = document.getElementById('adminLogout');
  var SKEY = 'macko_admin_ok';
  var state = { tab: 'appts', apptFilter: 'all' };

  var SESSION_MS = 2 * 60 * 60 * 1000;   // panel oturumu 2 saat sonra kendiliğinden kilitlenir

  logoutBtn.addEventListener('click', function () {
    sessionStorage.removeItem(SKEY); UI.toast('Panel kilitlendi.', 'success'); render();
  });

  function unlock() { sessionStorage.setItem(SKEY, String(Date.now() + SESSION_MS)); }
  function isUnlocked() {
    var until = +sessionStorage.getItem(SKEY);
    if (until > Date.now() && Store.hasAdminPassword()) return true;
    sessionStorage.removeItem(SKEY);
    return false;
  }
  // süre dolduysa açık sekmede de kilitle
  setInterval(function () {
    if (!isUnlocked() && root.querySelector('.admin-tabs')) { UI.toast('Oturum süresi doldu, panel kilitlendi.', 'error'); render(); }
  }, 60000);

  function render() {
    if (!isUnlocked()) { logoutBtn.style.display = 'none'; renderGate(); }
    else { logoutBtn.style.display = ''; renderPanel(); }
    UI.initReveal();
  }

  /* =====================================================================
     PASSCODE
     ===================================================================== */
  function renderGate() {
    if (!Store.hasAdminPassword()) { renderSetup(); return; }
    root.innerHTML =
      '<form class="passcode card reveal" id="gateForm" novalidate>' +
        '<span class="lock">' + UI.icon('lock', 30) + '</span>' +
        '<h2 class="h-sec" style="font-size:1.8rem">Yönetim Erişimi</h2>' +
        '<p class="lead" style="margin:.6rem auto 1.6rem">Devam etmek için panel şifresini gir.</p>' +
        '<div class="field" style="margin-bottom:1rem;text-align:left">' +
          '<label for="pass">Şifre</label>' +
          '<input class="input" id="pass" type="password" autocomplete="current-password" />' +
        '</div>' +
        '<p id="gateMsg" role="alert" style="min-height:1.2em;margin-bottom:.8rem;color:var(--danger);font-size:.9rem"></p>' +
        '<button class="btn btn--block" id="passBtn" type="submit">Giriş Yap</button>' +
        (Store.isDemoMode() ? '<p style="margin-top:1rem;color:var(--muted-2);font-size:.8rem">Demo şifresi: <b style="color:var(--brass-bright)">1234</b></p>' : '') +
      '</form>';
    var inp = document.getElementById('pass'), msg = document.getElementById('gateMsg'), btn = document.getElementById('passBtn');
    function refreshLock() {
      var left = Store.adminLockRemaining();
      btn.disabled = inp.disabled = left > 0;
      if (left > 0) msg.textContent = 'Çok fazla hatalı deneme. ' + Math.ceil(left / 60000) + ' dakika sonra tekrar dene.';
      return left;
    }
    if (refreshLock() > 0) {
      var timer = setInterval(function () { if (!document.body.contains(btn) || refreshLock() === 0) { clearInterval(timer); msg.textContent = ''; inp.focus(); } }, 5000);
    }
    document.getElementById('gateForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var res = Store.checkAdminPassword(inp.value);
      if (res.ok) { unlock(); UI.toast('Hoş geldin!', 'success'); render(); return; }
      msg.textContent = res.error; inp.value = '';
      if (res.locked) renderGate(); else inp.focus();
    });
    inp.focus();
  }

  // İlk açılış: henüz şifre yoksa salon sahibi kendi şifresini oluşturur (varsayılan şifre yok)
  function renderSetup() {
    root.innerHTML =
      '<form class="passcode card reveal" id="setupForm" novalidate>' +
        '<span class="lock">' + UI.icon('lock', 30) + '</span>' +
        '<h2 class="h-sec" style="font-size:1.8rem">Panel Şifresi Oluştur</h2>' +
        '<p class="lead" style="margin:.6rem auto 1.6rem">İlk kurulum. En az 8 karakter, en az bir harf ve bir rakam içeren bir şifre belirle.</p>' +
        '<div class="field" style="margin-bottom:1rem;text-align:left">' +
          '<label for="newPass">Yeni şifre</label>' +
          '<input class="input" id="newPass" type="password" autocomplete="new-password" minlength="8" />' +
        '</div>' +
        '<div class="field" style="margin-bottom:1rem;text-align:left">' +
          '<label for="newPass2">Yeni şifre (tekrar)</label>' +
          '<input class="input" id="newPass2" type="password" autocomplete="new-password" minlength="8" />' +
        '</div>' +
        '<p id="setupMsg" role="alert" style="min-height:1.2em;margin-bottom:.8rem;color:var(--danger);font-size:.9rem"></p>' +
        '<button class="btn btn--block" type="submit">Şifreyi Kaydet ve Gir</button>' +
      '</form>';
    var p1 = document.getElementById('newPass'), p2 = document.getElementById('newPass2'), msg = document.getElementById('setupMsg');
    document.getElementById('setupForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (p1.value !== p2.value) { msg.textContent = 'Şifreler birbiriyle aynı değil.'; p2.focus(); return; }
      var res = Store.createAdminPassword(p1.value);
      if (!res.ok) { msg.textContent = res.error; p1.focus(); return; }
      unlock(); UI.toast('Panel şifresi oluşturuldu.', 'success'); render();
    });
    p1.focus();
  }

  /* =====================================================================
     PANEL ŞABLON
     ===================================================================== */
  function renderPanel() {
    var pending = Store.getAppointments({ status: 'pending' }).length;
    var tabs = [
      { key: 'appts', label: 'Randevular', badge: pending },
      { key: 'services', label: 'Hizmetler' },
      { key: 'staff', label: 'Çalışanlar' },
      { key: 'settings', label: 'Ayarlar' }
    ];
    root.innerHTML =
      '<div class="admin-tabs">' + tabs.map(function (t) {
        return '<button class="admin-tab' + (state.tab === t.key ? ' is-active' : '') + '" data-tab="' + t.key + '">' +
          t.label + (t.badge ? '<span class="badge">' + t.badge + '</span>' : '') + '</button>';
      }).join('') + '</div>' +
      '<div id="tabBody"></div>';

    root.querySelectorAll('.admin-tab').forEach(function (b) {
      b.addEventListener('click', function () { state.tab = b.dataset.tab; renderPanel(); });
    });

    var body = document.getElementById('tabBody');
    if (state.tab === 'appts') renderAppts(body);
    if (state.tab === 'services') renderServices(body);
    if (state.tab === 'staff') renderStaff(body);
    if (state.tab === 'settings') renderSettings(body);
  }

  /* =====================================================================
     RANDEVULAR
     ===================================================================== */
  function renderAppts(body) {
    var filters = [
      { k: 'all', l: 'Tümü' }, { k: 'pending', l: 'Onay Bekleyen' },
      { k: 'confirmed', l: 'Onaylanan' }, { k: 'done', l: 'Tamamlanan' }, { k: 'cancelled', l: 'İptal' }
    ];
    var all = Store.getAppointments();
    var list = state.apptFilter === 'all' ? all : all.filter(function (a) { return a.status === state.apptFilter; });

    // bugünden eskiler altta; yaklaşan üstte
    list = list.slice().sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });

    body.innerHTML =
      '<div class="toolbar reveal">' +
        '<div class="toolbar__filters">' + filters.map(function (f) {
          var cnt = f.k === 'all' ? all.length : all.filter(function (a) { return a.status === f.k; }).length;
          return '<button class="chip-btn' + (state.apptFilter === f.k ? ' is-active' : '') + '" data-f="' + f.k + '">' + f.l + ' (' + cnt + ')</button>';
        }).join('') + '</div>' +
      '</div>' +
      (list.length ? '<div class="table-wrap reveal" data-delay="1"><table class="table"><thead><tr>' +
        '<th>Tarih / Saat</th><th>Müşteri</th><th>Hizmet</th><th>Çalışan</th><th>Tutar</th><th>Durum</th><th>İşlem</th>' +
        '</tr></thead><tbody>' + list.map(apptRow).join('') + '</tbody></table></div>'
        : '<div class="empty-state card" style="background:transparent">' + UI.icon('calendar', 60) + '<p>Bu filtrede randevu yok.</p></div>');

    body.querySelectorAll('.chip-btn').forEach(function (b) {
      b.addEventListener('click', function () { state.apptFilter = b.dataset.f; renderAppts(body); });
    });
    bindApptRowActions(body);
  }

  function apptRow(a) {
    var staff = Store.getStaffById(a.staffId) || { name: '—' };
    var svc = a.serviceIds.map(function (id) { var s = Store.getService(id); return s ? s.name : '—'; }).join(', ');
    var acts = '';
    if (a.status === 'pending') {
      acts += iconBtn('approve', a.id, 'check', 'good', 'Onayla');
      acts += iconBtn('reject', a.id, 'x', 'danger', 'Reddet');
    }
    if (a.status === 'confirmed') {
      acts += iconBtn('done', a.id, 'star', 'good', 'Tamamlandı');
      acts += iconBtn('reject', a.id, 'x', 'danger', 'İptal');
    }
    acts += iconBtn('delete', a.id, 'trash', 'danger', 'Sil');

    return '<tr>' +
      '<td><b style="color:var(--brass-bright)">' + a.time + '</b><br><span style="color:var(--muted);font-size:.8rem">' + shortDate(a.date) + '</span></td>' +
      '<td>' + UI.esc(a.customerName) + '<br><span style="color:var(--muted);font-size:.8rem">' + UI.esc(a.phone) + '</span></td>' +
      '<td style="max-width:200px">' + UI.esc(svc) + '<br><span style="color:var(--muted-2);font-size:.74rem">' + a.code + ' · ' + a.durationMin + ' dk</span></td>' +
      '<td>' + UI.esc(staff.name) + '</td>' +
      '<td>' + UI.money(a.price) + '</td>' +
      '<td><span class="pill pill--' + a.status + '">' + UI.statusLabel(a.status) + '</span></td>' +
      '<td><div class="act">' + acts + '</div></td>' +
    '</tr>';
  }

  function bindApptRowActions(body) {
    body.querySelectorAll('[data-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.id, act = b.dataset.act;
        if (UI.demoBlocked()) return;
        if (act === 'approve') { Store.setStatus(id, 'confirmed'); UI.toast('Randevu onaylandı.', 'success'); }
        else if (act === 'reject') { Store.setStatus(id, 'cancelled'); UI.toast('Randevu iptal edildi.', 'success'); }
        else if (act === 'done') { Store.setStatus(id, 'done'); UI.toast('Randevu tamamlandı olarak işaretlendi.', 'success'); }
        else if (act === 'delete') {
          confirmModal('Randevuyu sil', 'Bu randevu kalıcı olarak silinecek. Emin misin?', function () {
            Store.deleteAppointment(id); UI.toast('Randevu silindi.', 'success'); renderPanel();
          }); return;
        }
        renderPanel();
      });
    });
  }

  /* =====================================================================
     HİZMETLER
     ===================================================================== */
  function renderServices(body) {
    var list = Store.getServices();
    body.innerHTML =
      '<div class="toolbar reveal"><h3 class="h-sec" style="font-size:1.4rem">' + list.length + ' Hizmet</h3>' +
        '<button class="btn btn--sm" id="addSvc">' + UI.icon('plus', 16) + ' Yeni Hizmet</button></div>' +
      '<div class="admin-grid reveal" data-delay="1">' + list.map(function (s) {
        return '<div class="mini-card card">' +
          '<div class="corner">' + iconBtn('editSvc', s.id, 'edit', '', 'Düzenle') + iconBtn('delSvc', s.id, 'trash', 'danger', 'Sil') + '</div>' +
          '<span class="svc__icon" style="margin-bottom:.8rem">' + UI.icon(s.icon, 26) + '</span>' +
          '<h4>' + UI.esc(s.name) + '</h4>' +
          '<p>' + UI.esc(s.desc) + '</p>' +
          '<div class="row"><span class="tag">' + UI.esc(s.category) + ' · ' + s.durationMin + ' dk</span><b>' + UI.money(s.price) + '</b></div>' +
        '</div>';
      }).join('') + '</div>';

    document.getElementById('addSvc').addEventListener('click', function () { svcModal(null); });
    body.querySelectorAll('[data-act="editSvc"]').forEach(function (b) {
      b.addEventListener('click', function () { svcModal(Store.getService(b.dataset.id)); });
    });
    body.querySelectorAll('[data-act="delSvc"]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (UI.demoBlocked()) return;
        confirmModal('Hizmeti sil', 'Bu hizmet silinecek ve çalışan uzmanlıklarından çıkarılacak.', function () {
          Store.deleteService(b.dataset.id); UI.toast('Hizmet silindi.', 'success'); renderPanel();
        });
      });
    });
  }

  function svcModal(svc) {
    svc = svc || { name: '', desc: '', durationMin: 30, price: 200, category: 'Saç', icon: 'scissors' };
    var icons = ['scissors', 'razor', 'combo', 'kid', 'color', 'wash', 'face', 'brow'];
    var m = UI.modal(
      '<h3>' + (svc.id ? 'Hizmeti Düzenle' : 'Yeni Hizmet') + '</h3>' +
      '<div class="form-grid">' +
        field('Hizmet Adı', '<input class="input" id="fName" value="' + UI.esc(svc.name) + '" placeholder="Saç Kesimi">') +
        field('Açıklama', '<textarea class="textarea" id="fDesc" placeholder="Kısa açıklama">' + UI.esc(svc.desc) + '</textarea>') +
        '<div class="two">' +
          field('Süre (dk)', '<input class="input" id="fDur" type="number" min="5" step="5" value="' + svc.durationMin + '">') +
          field('Fiyat (₺)', '<input class="input" id="fPrice" type="number" min="0" step="10" value="' + svc.price + '">') +
        '</div>' +
        field('Kategori', '<input class="input" id="fCat" value="' + UI.esc(svc.category) + '" placeholder="Saç / Sakal / Bakım">') +
        field('İkon', '<div class="day-toggles" id="iconPick">' + icons.map(function (ic) {
          return '<span class="day-toggle' + (svc.icon === ic ? ' on' : '') + '" data-ic="' + ic + '">' + UI.icon(ic, 20) + '</span>';
        }).join('') + '</div>') +
      '</div>' +
      '<div style="display:flex;gap:.8rem;justify-content:flex-end;margin-top:1.6rem">' +
        '<button class="btn btn--ghost" id="svcCancel">Vazgeç</button>' +
        '<button class="btn" id="svcSave">Kaydet</button></div>');

    var pickedIcon = svc.icon;
    m.host.querySelectorAll('#iconPick .day-toggle').forEach(function (t) {
      t.addEventListener('click', function () {
        m.host.querySelectorAll('#iconPick .day-toggle').forEach(function (x) { x.classList.remove('on'); });
        t.classList.add('on'); pickedIcon = t.dataset.ic;
      });
    });
    m.host.querySelector('#svcCancel').addEventListener('click', m.close);
    m.host.querySelector('#svcSave').addEventListener('click', function () {
      var name = m.host.querySelector('#fName').value.trim();
      if (UI.demoBlocked()) return;
      if (name.length < 2) { UI.toast('Hizmet adı gerekli.', 'error'); return; }
      Store.saveService({
        id: svc.id, name: name,
        desc: m.host.querySelector('#fDesc').value.trim(),
        durationMin: Math.max(5, +m.host.querySelector('#fDur').value || 30),
        price: Math.max(0, +m.host.querySelector('#fPrice').value || 0),
        category: m.host.querySelector('#fCat').value.trim() || 'Genel',
        icon: pickedIcon
      });
      m.close(); UI.toast('Hizmet kaydedildi.', 'success'); renderPanel();
    });
  }

  /* =====================================================================
     ÇALIŞANLAR
     ===================================================================== */
  function renderStaff(body) {
    var list = Store.getStaff(false);
    body.innerHTML =
      '<div class="toolbar reveal"><h3 class="h-sec" style="font-size:1.4rem">' + list.length + ' Çalışan</h3>' +
        '<button class="btn btn--sm" id="addStaff">' + UI.icon('plus', 16) + ' Yeni Çalışan</button></div>' +
      '<div class="admin-grid reveal" data-delay="1">' + list.map(function (st) {
        var ini = st.name.split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
        var days = st.days.slice().sort().map(function (d) { return Store.DAYS_TR[d]; }).join(', ');
        var svcCount = st.specialties.length;
        return '<div class="mini-card card" style="' + (st.active ? '' : 'opacity:.6') + '">' +
          '<div class="corner">' + iconBtn('editStaff', st.id, 'edit', '', 'Düzenle') + iconBtn('delStaff', st.id, 'trash', 'danger', 'Sil') + '</div>' +
          '<div style="display:flex;gap:.9rem;align-items:center;margin-bottom:.8rem">' +
            '<span class="ava" style="width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-family:var(--display);font-size:1.1rem;color:var(--brass-bright);background:var(--panel-3);border:1px solid var(--line-strong)">' + ini + '</span>' +
            '<div><h4 style="margin:0">' + UI.esc(st.name) + '</h4><p style="margin:0">' + UI.esc(st.title) + '</p></div>' +
          '</div>' +
          '<p style="font-size:.82rem">Çalışma: ' + (days || '—') + '</p>' +
          '<div class="row"><span class="tag">' + svcCount + ' hizmet</span>' +
            '<span class="pill pill--' + (st.active ? 'confirmed' : 'cancelled') + '">' + (st.active ? 'Aktif' : 'Pasif') + '</span></div>' +
        '</div>';
      }).join('') + '</div>';

    document.getElementById('addStaff').addEventListener('click', function () { staffModal(null); });
    body.querySelectorAll('[data-act="editStaff"]').forEach(function (b) {
      b.addEventListener('click', function () { staffModal(Store.getStaffById(b.dataset.id)); });
    });
    body.querySelectorAll('[data-act="delStaff"]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (UI.demoBlocked()) return;
        confirmModal('Çalışanı sil', 'Bu çalışan silinecek. Mevcut randevuları etkilenmez.', function () {
          Store.deleteStaff(b.dataset.id); UI.toast('Çalışan silindi.', 'success'); renderPanel();
        });
      });
    });
  }

  function staffModal(st) {
    st = st || { name: '', title: '', specialties: [], days: [1, 2, 3, 4, 5], active: true };
    var services = Store.getServices();
    var m = UI.modal(
      '<h3>' + (st.id ? 'Çalışanı Düzenle' : 'Yeni Çalışan') + '</h3>' +
      '<div class="form-grid">' +
        '<div class="two">' +
          field('Ad Soyad', '<input class="input" id="sName" value="' + UI.esc(st.name) + '" placeholder="Emre Kılıç">') +
          field('Ünvan', '<input class="input" id="sTitle" value="' + UI.esc(st.title) + '" placeholder="Usta Berber">') +
        '</div>' +
        field('Yaptığı Hizmetler', '<div class="day-toggles" id="specPick">' + services.map(function (s) {
          var on = st.specialties.indexOf(s.id) !== -1;
          return '<span class="day-toggle' + (on ? ' on' : '') + '" data-id="' + s.id + '">' + UI.esc(s.name) + '</span>';
        }).join('') + '</div>') +
        field('Çalışma Günleri', '<div class="day-toggles" id="dayPick">' + [1, 2, 3, 4, 5, 6, 0].map(function (d) {
          var on = st.days.indexOf(d) !== -1;
          return '<span class="day-toggle' + (on ? ' on' : '') + '" data-d="' + d + '">' + Store.DAYS_TR[d] + '</span>';
        }).join('') + '</div>') +
        field('Durum', '<div class="day-toggles" id="activePick">' +
          '<span class="day-toggle' + (st.active ? ' on' : '') + '" data-v="1">Aktif</span>' +
          '<span class="day-toggle' + (!st.active ? ' on' : '') + '" data-v="0">Pasif</span></div>') +
      '</div>' +
      '<div style="display:flex;gap:.8rem;justify-content:flex-end;margin-top:1.6rem">' +
        '<button class="btn btn--ghost" id="stCancel">Vazgeç</button>' +
        '<button class="btn" id="stSave">Kaydet</button></div>');

    // çok-seçim toggle (hizmet & gün)
    m.host.querySelectorAll('#specPick .day-toggle, #dayPick .day-toggle').forEach(function (t) {
      t.addEventListener('click', function () { t.classList.toggle('on'); });
    });
    // tek-seçim toggle (durum)
    var active = st.active;
    m.host.querySelectorAll('#activePick .day-toggle').forEach(function (t) {
      t.addEventListener('click', function () {
        m.host.querySelectorAll('#activePick .day-toggle').forEach(function (x) { x.classList.remove('on'); });
        t.classList.add('on'); active = t.dataset.v === '1';
      });
    });

    m.host.querySelector('#stCancel').addEventListener('click', m.close);
    m.host.querySelector('#stSave').addEventListener('click', function () {
      var name = m.host.querySelector('#sName').value.trim();
      if (UI.demoBlocked()) return;
      if (name.length < 2) { UI.toast('Çalışan adı gerekli.', 'error'); return; }
      var specs = [].map.call(m.host.querySelectorAll('#specPick .day-toggle.on'), function (x) { return x.dataset.id; });
      var days = [].map.call(m.host.querySelectorAll('#dayPick .day-toggle.on'), function (x) { return +x.dataset.d; });
      if (!specs.length) { UI.toast('En az bir hizmet seç.', 'error'); return; }
      if (!days.length) { UI.toast('En az bir çalışma günü seç.', 'error'); return; }
      Store.saveStaff({
        id: st.id, name: name,
        title: m.host.querySelector('#sTitle').value.trim() || 'Çalışan',
        specialties: specs, days: days, active: active
      });
      m.close(); UI.toast('Çalışan kaydedildi.', 'success'); renderPanel();
    });
  }

  /* =====================================================================
     AYARLAR (dükkan bilgisi + çalışma saatleri)
     ===================================================================== */
  function renderSettings(body) {
    var s = Store.getSettings(), h = Store.getHours();
    body.innerHTML =
      '<div class="reveal" style="display:grid;grid-template-columns:1fr 1fr;gap:1.4rem;align-items:start">' +
        // dükkan bilgisi
        '<div class="card" style="padding:1.8rem">' +
          '<h3 class="h-sec" style="font-size:1.3rem;margin-bottom:1.2rem">Dükkan Bilgisi</h3>' +
          '<div class="form-grid">' +
            '<div class="two">' + field('Salon Adı', '<input class="input" id="setName" value="' + UI.esc(s.salonName) + '">') +
              field('Slogan', '<input class="input" id="setTag" value="' + UI.esc(s.tagline) + '">') + '</div>' +
            field('Adres', '<input class="input" id="setAddr" value="' + UI.esc(s.address) + '">') +
            '<div class="two">' + field('Telefon', '<input class="input" id="setPhone" value="' + UI.esc(s.phone) + '">') +
              field('WhatsApp (90...)', '<input class="input" id="setWa" value="' + UI.esc(s.whatsapp) + '">') + '</div>' +
            '<div class="two">' + field('E-posta', '<input class="input" id="setMail" value="' + UI.esc(s.email) + '">') +
              field('Instagram', '<input class="input" id="setIg" value="' + UI.esc(s.instagram) + '">') + '</div>' +
          '</div>' +
          '<button class="btn btn--block" id="saveSettings" style="margin-top:1.4rem">Bilgileri Kaydet</button>' +
          // şifre değiştirme (mevcut şifre zorunlu, şifre asla ekrana geri yazılmaz)
          '<h3 class="h-sec" style="font-size:1.3rem;margin:2rem 0 1.2rem">Panel Şifresi</h3>' +
          (Store.isDemoMode() ? '<p style="color:var(--muted);font-size:.9rem">Demo modunda panel şifresi <b>1234</b>. Gerçek işletmede salon sahibi kendi şifresini belirler.</p>' : '') +
          '<form class="form-grid" id="passForm" novalidate' + (Store.isDemoMode() ? ' style="display:none"' : '') + '>' +
            field('Mevcut şifre', '<input class="input" id="curPass" type="password" autocomplete="current-password">') +
            '<div class="two">' + field('Yeni şifre', '<input class="input" id="nextPass" type="password" autocomplete="new-password">') +
              field('Yeni şifre (tekrar)', '<input class="input" id="nextPass2" type="password" autocomplete="new-password">') + '</div>' +
            '<p style="color:var(--muted);font-size:.86rem">En az 8 karakter, en az bir harf ve bir rakam.</p>' +
            '<button class="btn btn--ghost btn--block" type="submit">Şifreyi Değiştir</button>' +
          '</form>' +
        '</div>' +
        // çalışma saatleri
        '<div class="card" style="padding:1.8rem">' +
          '<h3 class="h-sec" style="font-size:1.3rem;margin-bottom:1.2rem">Çalışma Saatleri</h3>' +
          field('Randevu Aralığı (dk)', '<select class="select" id="setStep">' +
            [15, 20, 30, 45, 60].map(function (v) { return '<option value="' + v + '"' + (h.slotStep === v ? ' selected' : '') + '>' + v + ' dakika</option>'; }).join('') + '</select>') +
          '<div style="display:grid;gap:.7rem;margin-top:1.2rem" id="hoursRows">' +
            [1, 2, 3, 4, 5, 6, 0].map(function (d) {
              var cfg = h.days[d] || { open: null, close: null };
              var closed = !cfg.open;
              return '<div class="hours-row" data-d="' + d + '" style="display:grid;grid-template-columns:90px 1fr 1fr auto;gap:.6rem;align-items:center">' +
                '<b style="font-size:.86rem">' + Store.DAYS_TR_LONG[d] + '</b>' +
                '<input class="input h-open" type="time" value="' + (cfg.open || '09:00') + '"' + (closed ? ' disabled' : '') + '>' +
                '<input class="input h-close" type="time" value="' + (cfg.close || '20:00') + '"' + (closed ? ' disabled' : '') + '>' +
                '<span class="day-toggle h-closed' + (closed ? ' on' : '') + '" style="white-space:nowrap">Kapalı</span>' +
              '</div>';
            }).join('') + '</div>' +
          '<button class="btn btn--block" id="saveHours" style="margin-top:1.4rem">Saatleri Kaydet</button>' +
        '</div>' +
      '</div>' +
      '<div class="card reveal" data-delay="1" style="padding:1.6rem;margin-top:1.4rem;display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap">' +
        '<div><h4 style="font-size:1rem;color:var(--danger)">Tehlikeli Bölge</h4><p style="color:var(--muted);font-size:.86rem">Tüm verileri (randevular, hizmetler, çalışanlar, ayarlar) sıfırlar. Panel şifresi korunur.</p></div>' +
        '<button class="btn btn--ghost btn--sm" id="resetData" style="border-color:var(--danger);color:var(--danger)">Verileri Sıfırla</button>' +
      '</div>';

    // kapalı toggle davranışı
    body.querySelectorAll('.hours-row').forEach(function (row) {
      var toggle = row.querySelector('.h-closed');
      toggle.addEventListener('click', function () {
        var on = toggle.classList.toggle('on');
        row.querySelector('.h-open').disabled = on;
        row.querySelector('.h-close').disabled = on;
      });
    });

    document.getElementById('saveSettings').addEventListener('click', function () {
      if (UI.demoBlocked()) return;
      Store.saveSettings({
        salonName: val('setName'), tagline: val('setTag'), address: val('setAddr'),
        phone: val('setPhone'), whatsapp: val('setWa').replace(/[^\d]/g, ''),
        email: val('setMail'), instagram: val('setIg').replace('@', '')
      });
      UI.toast('Dükkan bilgileri kaydedildi.', 'success');
    });

    document.getElementById('passForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (UI.demoBlocked()) return;
      var cur = document.getElementById('curPass').value, n1 = document.getElementById('nextPass').value, n2 = document.getElementById('nextPass2').value;
      if (n1 !== n2) { UI.toast('Yeni şifreler birbiriyle aynı değil.', 'error'); return; }
      var res = Store.changeAdminPassword(cur, n1);
      if (!res.ok) {
        UI.toast(res.error, 'error');
        if (Store.adminLockRemaining() > 0) { sessionStorage.removeItem(SKEY); render(); }
        return;
      }
      e.target.reset();
      UI.toast('Panel şifresi değiştirildi.', 'success');
    });

    document.getElementById('saveHours').addEventListener('click', function () {
      if (UI.demoBlocked()) return;
      var newHours = { slotStep: +val('setStep'), days: {} };
      body.querySelectorAll('.hours-row').forEach(function (row) {
        var d = +row.dataset.d;
        var closed = row.querySelector('.h-closed').classList.contains('on');
        newHours.days[d] = closed ? { open: null, close: null }
          : { open: row.querySelector('.h-open').value, close: row.querySelector('.h-close').value };
      });
      Store.saveHours(newHours);
      UI.toast('Çalışma saatleri kaydedildi.', 'success');
    });

    document.getElementById('resetData').addEventListener('click', function () {
      if (UI.demoBlocked()) return;
      confirmModal('Verileri sıfırla', 'TÜM randevular, hizmetler, çalışanlar ve ayarlar silinip varsayılan ayarlara dönülecek' +
        (Store.isDemoMode() ? ' (demo modu açık: örnek randevular yüklenecek)' : '') + '. Emin misin?', function () {
        Store.resetAll(); Store.ensureDemo(); UI.toast('Veriler sıfırlandı.', 'success'); renderPanel();
      });
    });
  }

  /* =====================================================================
     ORTAK YARDIMCILAR
     ===================================================================== */
  function field(label, inner) { return '<div class="field"><label>' + label + '</label>' + inner + '</div>'; }
  function val(id) { return document.getElementById(id).value.trim(); }
  function shortDate(iso) { var d = Store.parseISO(iso); return d.getDate() + ' ' + Store.MONTHS_TR[d.getMonth()] + ', ' + Store.DAYS_TR[d.getDay()]; }
  function iconBtn(act, id, ic, kind, title) {
    return '<button class="icon-btn ' + (kind || '') + '" data-act="' + act + '" data-id="' + id + '" title="' + title + '" aria-label="' + title + '">' + UI.icon(ic, 17) + '</button>';
  }
  function confirmModal(title, msg, onYes) {
    var m = UI.modal('<h3>' + title + '</h3><p class="lead" style="margin-bottom:1.6rem">' + msg + '</p>' +
      '<div style="display:flex;gap:.8rem;justify-content:flex-end">' +
        '<button class="btn btn--ghost" id="cNo">Vazgeç</button>' +
        '<button class="btn" id="cYes" style="--bg:var(--danger);--fg:#fff;box-shadow:none">Evet, Devam</button></div>');
    m.host.querySelector('#cNo').addEventListener('click', m.close);
    m.host.querySelector('#cYes').addEventListener('click', function () { m.close(); onYes(); });
  }

  render();
})();
