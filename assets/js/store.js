/* =====================================================================
   store.js — localStorage veri katmanı (backend yerine)
   Tek kaynak: window.Store
   ===================================================================== */
(function () {
  'use strict';

  var KEY = 'macko_db_v1';

  /* ----------  DEMO KİLİDİ  ----------
     true iken tüm YAZMA işlemleri (randevu, hizmet, çalışan, ayar, saat, şifre, sıfırlama)
     reddedilir; veri değişmez. Gezinme ve okuma serbesttir. Gerçek işletmeye uyarlarken false yap. */
  var DEMO_LOCK = true;
  var MSG_BOOKING = 'Bu bir demo sitedir, randevu oluşturulamaz.';
  var MSG_CHANGE = 'Demo sürümünde değişiklik yapılamaz.';
  function lockRes(msg) { return { ok: false, locked: true, error: msg || MSG_CHANGE }; }

  /* ----------  Varsayılan (seed) veri  ---------- */
  function seed() {
    return {
      settings: {
        salonName: 'Maçko',
        tagline: 'Berber & Kuaför',
        phone: '+90 212 555 04 24',
        whatsapp: '902125550424',
        email: 'merhaba@mackoberber.com',
        instagram: 'mackoberber',
        address: 'Bağdat Cad. No:124, Kadıköy / İstanbul',
        mapsQuery: 'Bağdat Caddesi Kadıköy İstanbul'
        // Panel şifresi burada DEĞİL: ayrı anahtarda, hash'li tutulur (bkz. Admin şifresi bölümü)
      },
      // Çalışma saatleri: gün indeksleri 0=Pazar ... 6=Cumartesi
      hours: {
        slotStep: 30,                       // dakika
        days: {
          0: { open: null,    close: null  },   // Pazar kapalı
          1: { open: '09:00', close: '20:00' },
          2: { open: '09:00', close: '20:00' },
          3: { open: '09:00', close: '20:00' },
          4: { open: '09:00', close: '20:00' },
          5: { open: '09:00', close: '21:00' },
          6: { open: '10:00', close: '21:00' }
        }
      },
      services: [
        { id: 'sv_sac',   name: 'Saç Kesimi',          desc: 'Yıkama, kişiye özel kesim ve şekillendirme.',          durationMin: 30, price: 350, category: 'Saç',    icon: 'scissors' },
        { id: 'sv_sakal', name: 'Sakal Tıraşı',        desc: 'Sıcak havlu, ustura ve bakım yağı ritüeli.',          durationMin: 20, price: 200, category: 'Sakal',  icon: 'razor' },
        { id: 'sv_combo', name: 'Saç + Sakal Combo',   desc: 'Tam bakım: saç kesimi ve sakal şekillendirme.',       durationMin: 45, price: 500, category: 'Combo',  icon: 'combo' },
        { id: 'sv_cocuk', name: 'Çocuk Kesimi',        desc: '12 yaş altı için sabırlı ve eğlenceli kesim.',        durationMin: 25, price: 250, category: 'Saç',    icon: 'kid' },
        { id: 'sv_boya',  name: 'Saç Boyası',          desc: 'Profesyonel renklendirme ve ton ayarı.',             durationMin: 60, price: 750, category: 'Renk',   icon: 'color' },
        { id: 'sv_fon',   name: 'Yıkama & Fön',        desc: 'Derinlemesine yıkama ve şekillendirme.',              durationMin: 20, price: 180, category: 'Bakım',  icon: 'wash' },
        { id: 'sv_cilt',  name: 'Cilt Bakımı',         desc: 'Maske, peeling ve nemlendirme uygulaması.',           durationMin: 40, price: 450, category: 'Bakım',  icon: 'face' },
        { id: 'sv_kas',   name: 'Kaş & Ağda',          desc: 'İp ve ağda ile detaylı yüz şekillendirme.',           durationMin: 15, price: 150, category: 'Bakım',  icon: 'brow' }
      ],
      staff: [
        { id: 'st_emre',  name: 'Emre Kılıç',   title: 'Usta Berber',      specialties: ['sv_sac','sv_sakal','sv_combo','sv_cocuk'], days: [1,2,3,4,5,6], active: true },
        { id: 'st_deniz', name: 'Deniz Aydın',  title: 'Saç Tasarımcısı',  specialties: ['sv_sac','sv_boya','sv_fon','sv_cocuk'],    days: [1,2,3,4,5],   active: true },
        { id: 'st_baris', name: 'Barış Toprak', title: 'Bakım Uzmanı',     specialties: ['sv_sakal','sv_cilt','sv_kas','sv_fon'],    days: [2,3,4,5,6],   active: true }
      ],
      appointments: [],
      customers: [],
      session: { phone: null }
    };
  }

  /* ----------  Düşük seviye okuma / yazma  ---------- */
  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) { var s = seed(); write(s); return s; }
      var db = JSON.parse(raw);
      // ileriye dönük: eksik alanları seed ile tamamla
      var base = seed();
      db.settings = Object.assign({}, base.settings, db.settings || {});
      db.hours    = db.hours || base.hours;
      db.services = db.services || base.services;
      db.staff    = db.staff || base.staff;
      db.appointments = db.appointments || [];
      db.customers    = db.customers || [];
      db.session      = db.session || { phone: null };
      // Eski sürüm: düz metin adminPass -> hash'li ayrı kayda taşı ve sil.
      // Varsayılan '1234' taşınmaz; panel ilk açılışta yeni şifre oluşturmayı ister.
      if (Object.prototype.hasOwnProperty.call(db.settings, 'adminPass')) {
        var legacy = db.settings.adminPass;
        if (legacy && legacy !== '1234' && !hasAdminPassword()) storeAdminHash(legacy);
        delete db.settings.adminPass;
        write(db);
      }
      return db;
    } catch (e) {
      var fresh = seed(); write(fresh); return fresh;
    }
  }
  function write(db) { localStorage.setItem(KEY, JSON.stringify(db)); return db; }
  function update(fn) { if (DEMO_LOCK) return read(); var db = read(); fn(db); write(db); return db; }

  // Yalnızca ilk yükleme örnek verisi (seed) için: kilidi atlar
  function seedUpdate(fn) { var db = read(); fn(db); write(db); return db; }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  /* ----------  Tarih / saat yardımcıları  ---------- */
  var DAYS_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  var DAYS_TR_LONG = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  var MONTHS_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

  function isoDate(d) {                 // Date -> 'YYYY-MM-DD' (yerel)
    var y = d.getFullYear(), m = ('0' + (d.getMonth() + 1)).slice(-2), day = ('0' + d.getDate()).slice(-2);
    return y + '-' + m + '-' + day;
  }
  function parseISO(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function toMin(hhmm) { var p = hhmm.split(':'); return (+p[0]) * 60 + (+p[1]); }
  function toHHMM(min) { return ('0' + Math.floor(min / 60)).slice(-2) + ':' + ('0' + (min % 60)).slice(-2); }
  function fmtDateLong(iso) {
    var d = parseISO(iso);
    return d.getDate() + ' ' + MONTHS_TR[d.getMonth()] + ' ' + d.getFullYear() + ', ' + DAYS_TR_LONG[d.getDay()];
  }

  /* ----------  Hizmet / çalışan erişimcileri  ---------- */
  function getServices() { return read().services; }
  function getService(id) { return read().services.find(function (s) { return s.id === id; }); }
  function getStaff(activeOnly) {
    var list = read().staff;
    return activeOnly ? list.filter(function (s) { return s.active; }) : list;
  }
  function getStaffById(id) { return read().staff.find(function (s) { return s.id === id; }); }
  function getSettings() { return read().settings; }
  function getHours() { return read().hours; }

  function staffForServices(serviceIds) {                // verilen tüm hizmetleri yapabilen aktif çalışanlar
    return getStaff(true).filter(function (st) {
      return serviceIds.every(function (sid) { return st.specialties.indexOf(sid) !== -1; });
    });
  }
  function totalDuration(serviceIds) {
    return serviceIds.reduce(function (sum, id) { var s = getService(id); return sum + (s ? s.durationMin : 0); }, 0);
  }
  function totalPrice(serviceIds) {
    return serviceIds.reduce(function (sum, id) { var s = getService(id); return sum + (s ? s.price : 0); }, 0);
  }

  /* ----------  Randevu çakışması & boş slot hesaplama  ---------- */
  // Belirli çalışan + gün için dolu aralıklar [startMin, endMin)
  function busyIntervals(staffId, isoDay) {
    var blocking = { pending: 1, confirmed: 1 };          // iptal/done blok etmez
    return read().appointments
      .filter(function (a) { return a.staffId === staffId && a.date === isoDay && blocking[a.status]; })
      .map(function (a) { var start = toMin(a.time); return [start, start + a.durationMin]; });
  }

  // staffId 'any' olabilir -> en az bir uygun çalışan bulunabiliyorsa slot açık
  function availableSlots(serviceIds, staffId, isoDay) {
    var hours = getHours();
    var d = parseISO(isoDay);
    var dayCfg = hours.days[d.getDay()];
    if (!dayCfg || !dayCfg.open) return [];               // kapalı gün

    var dur = totalDuration(serviceIds);
    if (dur === 0) return [];

    var openM = toMin(dayCfg.open), closeM = toMin(dayCfg.close), step = hours.slotStep;
    var todayISO = isoDate(new Date());
    var nowMin = (isoDay === todayISO) ? (new Date().getHours() * 60 + new Date().getMinutes()) : -1;

    // hangi çalışanlar değerlendirilecek
    var candidates;
    if (staffId === 'any') {
      candidates = staffForServices(serviceIds);
    } else {
      var st = getStaffById(staffId);
      candidates = st ? [st] : [];
    }
    if (!candidates.length) return [];

    var slots = [];
    for (var t = openM; t + dur <= closeM; t += step) {
      if (nowMin >= 0 && t <= nowMin + 15) continue;       // geçmiş / çok yakın saatleri ele

      var freeStaff = candidates.filter(function (st) {
        if (st.days.indexOf(d.getDay()) === -1) return false;     // çalışan o gün çalışmıyor
        var busy = busyIntervals(st.id, isoDay);
        return busy.every(function (iv) { return t + dur <= iv[0] || t >= iv[1]; });
      });

      slots.push({ time: toHHMM(t), available: freeStaff.length > 0, staffIds: freeStaff.map(function (s) { return s.id; }) });
    }
    return slots;
  }

  // Slotun gönderim anında hâlâ müsait olduğunu doğrular ve ustayı döner.
  // 'any' seçiliyse ilk uygun ustayı atar; belirli ustada o ustanın boş olmasını şart koşar.
  // Geçmiş saat, kapanışı aşan süre ve çakışma availableSlots içinde elenir.
  function resolveStaffForSlot(serviceIds, staffId, isoDay, time) {
    if (!serviceIds || !serviceIds.length || !isoDay || !time) return null;
    var slots = availableSlots(serviceIds, staffId, isoDay);
    var match = slots.find(function (s) { return s.time === time && s.available; });
    if (!match) return null;
    if (staffId === 'any') return match.staffIds[0];
    return match.staffIds.indexOf(staffId) !== -1 ? staffId : null;
  }

  function genCode(existing) {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code;
    do {
      code = 'MK-';
      for (var i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    } while (existing.some(function (a) { return a.code === code; }));
    return code;
  }

  /* ----------  Randevu CRUD  ---------- */
  function createAppointment(payload) {
    // payload: { serviceIds, staffId, date, time, customerName, phone, note }
    if (DEMO_LOCK) return lockRes(MSG_BOOKING);
    if (!isValidPhone(payload.phone)) return { ok: false, error: 'Geçerli bir cep telefonu numarası gir.' };
    var staffId = resolveStaffForSlot(payload.serviceIds, payload.staffId, payload.date, payload.time);
    if (!staffId) return { ok: false, error: 'Seçilen saat artık müsait değil. Lütfen başka bir saat seç.' };

    var code = genCode(read().appointments);
    var appt = {
      id: uid('ap'),
      code: code,
      serviceIds: payload.serviceIds.slice(),
      staffId: staffId,
      date: payload.date,
      time: payload.time,
      durationMin: totalDuration(payload.serviceIds),
      price: totalPrice(payload.serviceIds),
      customerName: payload.customerName.trim(),
      phone: normalizePhone(payload.phone),
      note: (payload.note || '').trim(),
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    update(function (db) {
      db.appointments.push(appt);
      // müşteri kaydı
      var existing = db.customers.find(function (c) { return normalizePhone(c.phone) === appt.phone; });
      if (existing) { existing.name = appt.customerName; }
      else { db.customers.push({ phone: appt.phone, name: appt.customerName }); }
      db.session.phone = appt.phone;
    });
    return { ok: true, appointment: appt };
  }

  function getAppointments(filter) {
    var list = read().appointments.slice();
    if (filter && filter.phone) {
      var fp = normalizePhone(filter.phone);
      list = list.filter(function (a) { return normalizePhone(a.phone) === fp; });
    }
    if (filter && filter.status) list = list.filter(function (a) { return a.status === filter.status; });
    if (filter && filter.date) list = list.filter(function (a) { return a.date === filter.date; });
    // tarih + saate göre sırala
    list.sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
    return list;
  }
  function setStatus(id, status) {
    if (DEMO_LOCK) return lockRes();
    return update(function (db) {
      var a = db.appointments.find(function (x) { return x.id === id; });
      if (a) a.status = status;
    });
  }
  function deleteAppointment(id) {
    if (DEMO_LOCK) return lockRes();
    return update(function (db) {
      db.appointments = db.appointments.filter(function (a) { return a.id !== id; });
    });
  }

  /* ----------  Hizmet yönetimi (admin)  ---------- */
  function saveService(svc) {
    if (DEMO_LOCK) return lockRes();
    return update(function (db) {
      if (svc.id) {
        var i = db.services.findIndex(function (s) { return s.id === svc.id; });
        if (i !== -1) db.services[i] = Object.assign({}, db.services[i], svc);
      } else {
        svc.id = uid('sv');
        svc.icon = svc.icon || 'scissors';
        db.services.push(svc);
      }
    });
  }
  function deleteService(id) {
    if (DEMO_LOCK) return lockRes();
    return update(function (db) {
      db.services = db.services.filter(function (s) { return s.id !== id; });
      db.staff.forEach(function (st) { st.specialties = st.specialties.filter(function (x) { return x !== id; }); });
    });
  }

  /* ----------  Çalışan yönetimi (admin)  ---------- */
  function saveStaff(st) {
    if (DEMO_LOCK) return lockRes();
    return update(function (db) {
      if (st.id && db.staff.some(function (x) { return x.id === st.id; })) {
        var i = db.staff.findIndex(function (x) { return x.id === st.id; });
        db.staff[i] = Object.assign({}, db.staff[i], st);
      } else {
        st.id = uid('st');
        db.staff.push(st);
      }
    });
  }
  function deleteStaff(id) {
    if (DEMO_LOCK) return lockRes();
    return update(function (db) { db.staff = db.staff.filter(function (s) { return s.id !== id; }); });
  }

  /* ----------  Ayarlar & saatler  ---------- */
  function saveSettings(patch) { if (DEMO_LOCK) return lockRes(); return update(function (db) { db.settings = Object.assign({}, db.settings, patch); }); }
  function saveHours(hours) { if (DEMO_LOCK) return lockRes(); return update(function (db) { db.hours = hours; }); }

  /* ----------  Oturum (telefonla basit giriş)  ---------- */
  // Oturum yalnızca telefonu tutar, randevu verisine dokunmaz: demo kilidinden muaf
  function login(phone) { var p = normalizePhone(phone); seedUpdate(function (db) { db.session.phone = p; }); return p; }
  function logout() { seedUpdate(function (db) { db.session.phone = null; }); }
  function currentPhone() { return read().session.phone; }

  // Tek kanonik biçim: 05XXXXXXXXX. '+90 532…', '0532…', '532…' aynı numaraya iner.
  function normalizePhone(p) {
    var d = String(p || '').replace(/\D/g, '');
    if (d.length === 12 && d.indexOf('90') === 0) d = d.slice(2);
    else if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
    return d.length === 10 ? '0' + d : d;
  }
  function isValidPhone(p) { return /^05\d{9}$/.test(normalizePhone(p)); }   // TR cep numarası
  function findCustomer(phone) {
    var p = normalizePhone(phone);
    return read().customers.find(function (c) { return normalizePhone(c.phone) === p; });
  }

  // Randevu henüz başlamadı mı? (tarih + saat birlikte)
  function isUpcoming(a) {
    var d = parseISO(a.date), m = toMin(a.time);
    d.setHours(Math.floor(m / 60), m % 60, 0, 0);
    return d.getTime() > Date.now();
  }

  /* ----------  Demo modu  ----------
     Bu site bir SATIŞ DEMOSU olduğu için demo modu varsayılan olarak AÇIK:
       - örnek randevular dolu gelir
       - Yönetim linki menüde görünür
       - panele '1234' ile girilir (ipucu ekranda yazar)
     Siteyi gerçek bir işletmeye uyarlarken DEMO_DEFAULT = false yap:
       - örnek kayıtlar temizlenir, Yönetim linki gizlenir
       - salon sahibi kendi şifresini oluşturur (hash, deneme sınırı, oturum süresi)
     Adres çubuğunda ?demo=0 / ?demo=1 o tarayıcı oturumu için varsayılanı ezer. */
  var DEMO_DEFAULT = true;
  var DEMO_FLAG = 'macko_demo';
  // Eski sürümün ürettiği sahte numaralar (geriye dönük temizlik için)
  var LEGACY_DEMO_PHONES = ['05321112233', '05334445566', '05357778899', '05368889900'];

  function isDemoMode() {
    try {
      var m = /[?&]demo=([01])/.exec(location.search);
      if (m) sessionStorage.setItem(DEMO_FLAG, m[1]);
      var v = sessionStorage.getItem(DEMO_FLAG);
      return v === null ? DEMO_DEFAULT : v === '1';
    } catch (e) { return DEMO_DEFAULT; }
  }

  function isDemoAppt(a) {
    return a.demo === true || LEGACY_DEMO_PHONES.indexOf(normalizePhone(a.phone)) !== -1;
  }

  function removeDemo() {
    if (DEMO_LOCK) return ;
    var db = read();
    if (!db.appointments.some(isDemoAppt)) return;
    update(function (d) {
      d.appointments = d.appointments.filter(function (a) { return !isDemoAppt(a); });
      d.customers = d.customers.filter(function (c) { return LEGACY_DEMO_PHONES.indexOf(normalizePhone(c.phone)) === -1 && !c.demo; });
      if (d.session.phone && LEGACY_DEMO_PHONES.indexOf(normalizePhone(d.session.phone)) !== -1) d.session.phone = null;
    });
  }

  function ensureDemo() {
    if (!isDemoMode()) { removeDemo(); return; }
    var db = read();
    if (db.appointments.length) return;
    // önümüzdeki açık günleri bul (kapalı günleri atla)
    var hoursCfg = db.hours;
    var openDays = [];
    for (var i = 0; i < 21 && openDays.length < 3; i++) {
      var dd = new Date(); dd.setDate(dd.getDate() + i);
      var cfg = hoursCfg.days[dd.getDay()];
      if (cfg && cfg.open) openDays.push(isoDate(dd));
    }
    var d0 = openDays[0] || isoDate(new Date());
    var d1 = openDays[1] || d0;
    var d2 = openDays[2] || d1;
    // geçmiş açık günler (tamamlanan / iptal edilen örnekler için)
    var pastDays = [];
    for (var j = 1; j < 21 && pastDays.length < 2; j++) {
      var pd = new Date(); pd.setDate(pd.getDate() - j);
      var pcfg = hoursCfg.days[pd.getDay()];
      if (pcfg && pcfg.open) pastDays.push(isoDate(pd));
    }
    var p1 = pastDays[0] || d0, p2 = pastDays[1] || p1;
    // Kurgusal isimler; numaralar 0500 000 00 XX bloğunda, gerçek kişilere ait olamaz
    var demo = [
      { serviceIds: ['sv_combo'],        staffId: 'st_emre',  date: d0, time: '14:00', name: 'Kerem Yıldız',  phone: '05000000001', status: 'confirmed' },
      { serviceIds: ['sv_sac'],          staffId: 'st_emre',  date: d0, time: '17:00', name: 'Burak Şahin',   phone: '05000000005', status: 'pending', note: 'Yanlar kısa, üst uzun kalsın.' },
      { serviceIds: ['sv_sakal'],        staffId: 'st_baris', date: d0, time: '16:30', name: 'Onur Demir',    phone: '05000000002', status: 'pending' },
      { serviceIds: ['sv_sac','sv_fon'], staffId: 'st_deniz', date: d1, time: '11:00', name: 'Selin Kaya',    phone: '05000000003', status: 'pending' },
      { serviceIds: ['sv_cilt'],         staffId: 'st_baris', date: d1, time: '15:00', name: 'Mert Aksoy',    phone: '05000000006', status: 'confirmed' },
      { serviceIds: ['sv_boya'],         staffId: 'st_deniz', date: d2, time: '13:00', name: 'Aslı Çetin',    phone: '05000000004', status: 'confirmed' },
      { serviceIds: ['sv_cocuk'],        staffId: 'st_emre',  date: d2, time: '10:30', name: 'Elif Arslan',   phone: '05000000007', status: 'pending', note: 'Oğlum için, 7 yaşında.' },
      { serviceIds: ['sv_combo'],        staffId: 'st_emre',  date: p1, time: '12:00', name: 'Can Öztürk',    phone: '05000000008', status: 'done' },
      { serviceIds: ['sv_sac'],          staffId: 'st_deniz', date: p1, time: '15:30', name: 'Zeynep Koç',    phone: '05000000009', status: 'done' },
      { serviceIds: ['sv_sakal'],        staffId: 'st_baris', date: p2, time: '11:30', name: 'Emre Polat',    phone: '05000000010', status: 'cancelled' }
    ];
    seedUpdate(function (d) {
      demo.forEach(function (x) {
        d.appointments.push({
          id: uid('ap'), code: genCode(d.appointments),
          serviceIds: x.serviceIds, staffId: x.staffId, date: x.date, time: x.time,
          durationMin: totalDuration(x.serviceIds), price: totalPrice(x.serviceIds),
          customerName: x.name, phone: normalizePhone(x.phone), note: x.note || '', status: x.status,
          createdAt: new Date().toISOString(), demo: true
        });
        if (!d.customers.some(function (c) { return c.phone === normalizePhone(x.phone); }))
          d.customers.push({ phone: normalizePhone(x.phone), name: x.name, demo: true });
      });
    });
  }

  // Panel şifresi ayrı anahtarda tutulduğu için sıfırlamada korunur
  function resetAll() { if (DEMO_LOCK) return lockRes(); localStorage.removeItem(KEY); return read(); }

  /* ----------  Admin şifresi  ----------
     Düz metin saklanmaz: rastgele salt + 10.000 tur SHA-256 ile hash'lenir.
     Varsayılan şifre yoktur; ilk girişte salon sahibi kendi şifresini oluşturur.
     5 hatalı denemede panel 5 dakika kilitlenir.
     NOT: Bu koruma tarayıcı tarafındadır. Gerçek güvenlik için giriş sunucuda
     doğrulanmalıdır (backend eklendiğinde bu bölüm sunucuya taşınmalı). */
  var AUTH_KEY = 'macko_auth_v1';
  var HASH_ROUNDS = 10000, MAX_FAILS = 5, LOCK_MS = 5 * 60 * 1000;

  function sha256(str) {
    var ascii = unescape(encodeURIComponent(str));          // UTF-8 baytları
    function rr(v, n) { return (v >>> n) | (v << (32 - n)); }
    var maxWord = Math.pow(2, 32), i, j, result = '', words = [], bitLen = ascii.length * 8;
    var hash = [], k = [], primeCounter = 0, isComposite = {};
    for (var cand = 2; primeCounter < 64; cand++) {
      if (!isComposite[cand]) {
        for (i = 0; i < 313; i += cand) isComposite[i] = cand;
        hash[primeCounter] = (Math.pow(cand, .5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(cand, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) { j = ascii.charCodeAt(i); words[i >> 2] |= j << ((3 - i) % 4) * 8; }
    words[words.length] = ((bitLen / maxWord) | 0);
    words[words.length] = bitLen;
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), oldHash = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
        var t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] +
          (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(t1 + t2) | 0].concat(hash);
        hash[4] = (hash[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (hash[i] >> (j * 8)) & 255; result += (b < 16 ? '0' : '') + b.toString(16); }
    return result;
  }

  function derive(pw, salt) {
    var h = salt + ':' + pw;
    for (var i = 0; i < HASH_ROUNDS; i++) h = sha256(salt + h);
    return h;
  }
  function randomSalt() {
    var arr = new Uint8Array(16);
    (window.crypto || window.msCrypto).getRandomValues(arr);
    return Array.prototype.map.call(arr, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function readAuth() { try { return JSON.parse(localStorage.getItem(AUTH_KEY)) || {}; } catch (e) { return {}; } }
  function writeAuth(a) { localStorage.setItem(AUTH_KEY, JSON.stringify(a)); }
  function storeAdminHash(pw) {
    if (DEMO_LOCK) return ;
    var salt = randomSalt();
    writeAuth({ salt: salt, hash: derive(pw, salt), fails: 0, lockUntil: 0 });
  }

  // Demo modunda panel sabit '1234' ile açılır: kurulum, deneme sınırı ve şifre değiştirme yok
  var DEMO_ADMIN_PASS = '1234';

  function hasAdminPassword() {
    if (isDemoMode()) return true;
    var a = readAuth(); return !!(a.salt && a.hash);
  }

  function passwordProblem(pw) {
    pw = pw || '';
    if (pw.length < 8) return 'Şifre en az 8 karakter olmalı.';
    if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(pw) || !/\d/.test(pw)) return 'Şifre en az bir harf ve bir rakam içermeli.';
    if (/^(.)\1+$/.test(pw)) return 'Şifre tek bir karakterin tekrarı olamaz.';
    var weak = ['12345678a', 'a12345678', 'sifre123', 'şifre123', 'password1', 'qwerty123', 'macko123', 'maçko123', 'berber123', 'kuafor123', 'kuaför123'];
    if (weak.indexOf(pw.toLowerCase()) !== -1) return 'Bu şifre çok yaygın, daha tahmin edilemez bir şifre seç.';
    return null;
  }

  // İlk kurulum: yalnızca henüz şifre yoksa çalışır
  function createAdminPassword(pw) {
    if (DEMO_LOCK) return lockRes();
    if (hasAdminPassword()) return { ok: false, error: 'Panel şifresi zaten oluşturulmuş.' };
    var err = passwordProblem(pw);
    if (err) return { ok: false, error: err };
    storeAdminHash(pw);
    return { ok: true };
  }

  function adminLockRemaining() {
    if (isDemoMode()) return 0;
    var a = readAuth();
    return Math.max(0, (a.lockUntil || 0) - Date.now());
  }

  function checkAdminPassword(pw) {
    if (isDemoMode()) return pw === DEMO_ADMIN_PASS ? { ok: true } : { ok: false, error: 'Şifre hatalı. Demo şifresi: 1234' };
    var a = readAuth();
    if (!a.salt) return { ok: false, error: 'Panel şifresi henüz oluşturulmadı.' };
    var left = adminLockRemaining();
    if (left > 0) return { ok: false, locked: true, error: 'Çok fazla hatalı deneme. ' + Math.ceil(left / 60000) + ' dakika sonra tekrar dene.' };
    if (derive(pw || '', a.salt) === a.hash) {
      a.fails = 0; a.lockUntil = 0; writeAuth(a);
      return { ok: true };
    }
    a.fails = (a.fails || 0) + 1;
    if (a.fails >= MAX_FAILS) { a.fails = 0; a.lockUntil = Date.now() + LOCK_MS; writeAuth(a); return { ok: false, locked: true, error: 'Çok fazla hatalı deneme. Panel 5 dakika kilitlendi.' }; }
    writeAuth(a);
    return { ok: false, error: 'Şifre hatalı. Kalan deneme: ' + (MAX_FAILS - a.fails) + '.' };
  }

  function changeAdminPassword(current, next) {
    if (DEMO_LOCK) return lockRes();
    if (isDemoMode()) return { ok: false, error: 'Demo modunda panel şifresi değiştirilemez.' };
    var chk = checkAdminPassword(current);
    if (!chk.ok) return { ok: false, error: chk.locked ? chk.error : 'Mevcut şifre hatalı.' };
    var err = passwordProblem(next);
    if (err) return { ok: false, error: err };
    if (current === next) return { ok: false, error: 'Yeni şifre eskisiyle aynı olamaz.' };
    storeAdminHash(next);
    return { ok: true };
  }

  /* ----------  Public API  ---------- */
  window.Store = {
    // sabitler
    DEMO_LOCK: DEMO_LOCK, MSG_BOOKING: MSG_BOOKING, MSG_CHANGE: MSG_CHANGE,
    DAYS_TR: DAYS_TR, DAYS_TR_LONG: DAYS_TR_LONG, MONTHS_TR: MONTHS_TR,
    // tarih yardımcıları
    isoDate: isoDate, parseISO: parseISO, fmtDateLong: fmtDateLong, toHHMM: toHHMM, toMin: toMin,
    // okuyucular
    getServices: getServices, getService: getService, getStaff: getStaff, getStaffById: getStaffById,
    getSettings: getSettings, getHours: getHours,
    staffForServices: staffForServices, totalDuration: totalDuration, totalPrice: totalPrice,
    // slotlar
    availableSlots: availableSlots, resolveStaffForSlot: resolveStaffForSlot,
    // randevular
    createAppointment: createAppointment, getAppointments: getAppointments, setStatus: setStatus, deleteAppointment: deleteAppointment,
    // admin yönetim
    saveService: saveService, deleteService: deleteService,
    saveStaff: saveStaff, deleteStaff: deleteStaff,
    saveSettings: saveSettings, saveHours: saveHours,
    // oturum
    login: login, logout: logout, currentPhone: currentPhone, normalizePhone: normalizePhone,
    isValidPhone: isValidPhone, findCustomer: findCustomer, isUpcoming: isUpcoming,
    // yardımcı
    // admin şifresi
    hasAdminPassword: hasAdminPassword, createAdminPassword: createAdminPassword,
    checkAdminPassword: checkAdminPassword, changeAdminPassword: changeAdminPassword,
    adminLockRemaining: adminLockRemaining, passwordProblem: passwordProblem,
    // yardımcı
    ensureDemo: ensureDemo, isDemoMode: isDemoMode, resetAll: resetAll, _read: read
  };
})();
