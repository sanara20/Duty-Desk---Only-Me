(function () {
  'use strict';
  const IS_APK = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
  const APK_BASE = 'https://sanara20.github.io/Duty-Desk/';
  const apkTxt = (t) => (IS_APK ? t.replace('Google Chrome එකේ දත්ත මැකුවොත්', 'ඇප් එකේ දත්ත (ෆෝන් Settings → Apps → Duty Desk → Storage → Clear data) මැකුවොත්').replace('ෆෝන් එකේ Google Chrome තුළ පමණි', 'ෆෝන් එකේ මේ ඇප් එක තුළ පමණි').replace(/, Google Chrome එකේ දත්ත මැකුවොත් ඇප් එකේ දත්ත නැති වේ/, ', ඇප් එකේ දත්ත මැකුවොත් ඒවා නැති වේ') : t);
  let lnPlugin = null;
  function apkPlugin(n) { try { return window.Capacitor.registerPlugin(n); } catch (e) { return null; } }
  if (window.__BUILD !== '60' || !window.OT || window.OT.BUILD !== '60') { /* mixed cached files: clear caches once and reload */
    try { if (!sessionStorage.getItem('ot.heal')) { sessionStorage.setItem('ot.heal', '1');
      Promise.all([(navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then((rs) => Promise.all(rs.map((r) => r.unregister()))) : 0), (window.caches ? caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))) : 0)]).then(() => location.reload(), () => location.reload()); return; } } catch (e) {}
    const sp = document.getElementById('splash'); if (sp) sp.remove();
    document.body.insertAdjacentHTML('afterbegin', '<div style="padding:24px;font:16px system-ui">ඇප් එක නිවැරදිව load වුණේ නැත. අන්තර්ජාලයට සම්බන්ධ වී පිටුව refresh කරන්න ' + (IS_APK ? '(නැතිනම් ඇප් එක වසා නැවත විවෘත කරන්න).' : '(නැතිනම් Chrome → Settings → Site settings → Clear data කරන්න, ඒ සඳහා කලින් backup ගන්න).') + '</div>');
    return;
  }
  const KEY = 'ot.calc.v1';
  const EN0 = (() => { try { return JSON.parse(localStorage.getItem('ot.calc.v1')).settings.lang === 'en'; } catch (e) { return false; } })();
  const MONTHS_SI = ['ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්'];
  const MONTHS = EN0 ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] : MONTHS_SI;
  const DAYS_SI = ['ඉරිදා', 'සඳුදා', 'අඟහරුවාදා', 'බදාදා', 'බ්‍රහස්පතින්දා', 'සිකුරාදා', 'සෙනසුරාදා'];
  const DAYS = EN0 ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : DAYS_SI;
  const DAYS_S = EN0 ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['ඉරි', 'සඳු', 'අඟ', 'බදා', 'බ්‍රහ', 'සිකු', 'සෙන'];
  const TYPE_NAME = { weekday: 'සතියේ දිනය', sat: 'සෙනසුරාදා', sun: 'ඉරිදා', holiday: 'රජයේ නිවාඩු දිනය' };
  const pad = OT.pad;

  /* ---------- storage ---------- */
  const STATION = 'ශික්‍ෂණ රෝහල, පේරාදෙණිය';
  let DB = load();
  function load() {
    try {
      const j = JSON.parse(localStorage.getItem(KEY));
      if (j) return { settings: fixStation(OT.mergeSettings(j.settings)), entries: j.entries || {}, claims: j.claims || {}, wordsOv: j.wordsOv || {}, leave: j.leave || { types: {}, log: [], prev: [] } };
    } catch (e) { try { const raw = localStorage.getItem(KEY); if (raw && !localStorage.getItem(KEY + '.bad')) localStorage.setItem(KEY + '.bad', raw); } catch (e2) { /* ignore */ } }
    return { settings: OT.mergeSettings(null), entries: {}, claims: {} };
  }
  function ensureLegacy(d) {
    const S = d.settings;
    if (S.legacy === undefined) S.legacy = Object.keys(d.entries || {}).length > 0 || Number(S.baseSalary) > 0 || !!S.name;
  }
  function fixStation(s) { if (!s.stationCustom || !s.station) { s.station = STATION; s.stationCustom = false; } return s; }
  const ADM_HASH = '5b37507124a4389700853b49f531c54bd8999cc9f2ccc61973d014af3a9228fd';
  function isAdmin() { try { return localStorage.getItem('ot.adm') === '1'; } catch (e) { return false; } }
  function stn() { return (DB && DB.settings && DB.settings.stationCustom && DB.settings.station) || STATION; }
  async function sha(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join(''); }
  let vTaps = 0, vTime = 0;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { toast('දත්ත SAVE කිරීමට නොහැකි විය'); }
  }

  /* ---------- helpers ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const APP_VER = 'v60';
  const fmtL = (n) => (n % 1 ? (Math.floor(n) || '') + '½' : String(n));
  let NOTE_SI = 'මෙය අතිකාල / නිවාඩු දින දීමනා ගණනය කිරීම, වවුචර් මුද්‍රණය කර ගැනීම හා නිවාඩු සටහන් තබා ගැනීම පහසු කර ගැනීම සඳහා, මගේ පුද්ගලික භාවිතයට නිර්මාණය කළ ඇප් එකකි. කිහිප දෙනෙකුගේ ඉල්ලීම නිසා තවත් අයෙකුට භාවිතා කිරීමට පහසු වන අයුරින් සකසා ඇත. කැමති කෙනෙකුට එය භාවිතා කළ හැක. ගණනය කිරීම් සහ වවුචර් ආයතනයේ නීති රීතිවලට අනුකූලදැයි භාවිතයට පෙර ඔබම පරීක්ෂා කර ගන්න. මෙම ඇප් එක භාවිතයෙන් මතු විය හැකි කිසිදු නීතිමය හෝ මූල්‍යමය ගැටලුවකට මම වගකියන්නේ නැත; එය භාවිත කරන්නාගේම වගකීමකි.';
  const NOTE_EN = 'This app was created for my own personal use, to make overtime and holiday-duty allowance calculations and voucher preparation easier. Anyone is welcome to use it. It is not an official government application. Please check, before using it, that the calculations and vouchers comply with your own institution\'s rules. The developer accepts no responsibility for any legal or financial issues that may arise from using this app; its use is at the user\'s own responsibility.';
  let logoN = 0;
  function nrLogo(w) { const u = 'l' + (logoN++); return '<svg width="'+w+'" height="'+w+'" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none"><defs><linearGradient id="gd'+u+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6C453"/><stop offset="1" stop-color="#D97706"/></linearGradient><mask id="m'+u+'"><rect width="120" height="120" fill="#fff"/><g transform="translate(60,60) scale(.66) translate(-57,-60)" stroke="#000" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M34 82V38L56 82V38"/><path d="M56 38H68a11 11 0 0 1 0 22H56M66 60L80 82"/></g></mask></defs><rect x="4" y="4" width="112" height="112" rx="28" fill="#0A1931"/><path d="M27.1 41A38 38 0 0 1 89.1 35.6" stroke="#1D4ED8" stroke-width="6" stroke-linecap="round"/><path d="M92.9 79A38 38 0 0 1 30.9 84.4" stroke="#1D4ED8" stroke-width="6" stroke-linecap="round"/><circle cx="95.2" cy="45.8" r="4" fill="#1D4ED8"/><circle cx="24.8" cy="74.2" r="4" fill="#1D4ED8"/><circle cx="60" cy="60" r="29" fill="url(#gd'+u+')" mask="url(#m'+u+')"/></svg>'; }
  const EN_ON = window.OT_DEV === true; /* English UI is still being prepared – only the test build enables it */
  const HELP_READY = true;
  const LANG = () => (EN_ON && DB.settings.lang === 'en' ? 'en' : 'si');
  const lg = (si, en) => (LANG() === 'en' ? en : si);
  const tr = (s) => (LANG() === 'en' && window.I18N ? window.I18N.tr(s) : s);
  const confirmT = (m) => window.confirm(tr(m));
  const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const mon = (i) => MONTHS[i];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const todayStr = () => OT.dateStr(new Date());
  const money = (n) => 'රු. ' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dur = (m) => OT.fmtDur(m);
  const H = () => OT.holidayMap(window.LK_HOLIDAYS, DB.settings);
  const wd = (ds) => OT.parseDate(ds).getDay();
  const monthLabel = (mk) => { const [y, m] = mk.split('-').map(Number); return y + ' ' + MONTHS[m - 1]; };
  const dayNum = (ds) => +ds.slice(8);
  const longDate = (ds) => { const d = OT.parseDate(ds); return d.getFullYear() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + DAYS[d.getDay()]; };
  const hm = (v) => (v ? v : '—');

  let view = { tab: 'home', month: todayStr().slice(0, 7) };
  const SUM = () => OT.summarize(view.month, DB.entries, DB.settings, H());

  let toastT;
  function toast(msg, warn) {
    const t = $('#toast');
    t.textContent = tr(msg); t.className = 'on' + (warn ? ' warn' : '');
    clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, 3200);
  }

  /* ---------- result explanations ---------- */
  function explain(r, type) {
    if (r.uncovered && !r.leave) return { cls: 'warn', t: '<b>ආවරණය නොකළ ප්‍රමාදයක්</b> (සහන ප්‍රමාද මාසයට 2 ක් පමණි). OT නැත.' };
    if (r.uncovered && r.leave === 'half') return { cls: 'bad', t: '<b>ආවරණය නොකළ ප්‍රමාදය</b> – සහන 2 ට පසුව: වරුවක නිවාඩුවක් (දින ½) අඩු වේ. OT නැත.' };
    if (r.uncovered && r.leave === 'short') return { cls: 'warn', t: '<b>ආවරණය නොකළ ප්‍රමාදය කෙටි නිවාඩුවක් ලෙස ගත්තා.</b> (පැය 1½). OT නැත.' };
    switch (r.code) {
      case 'W_BOTH_HALF': return { cls: 'warn', t: '<b>වරුවක නිවාඩුවක් (දින ½)</b><br>ප්‍රමාද වී පැමිණීම සහ කලින් පිටවීම (හෝ රාජකාරි මැදින් සේවය). OT නැත.' };
      case 'W_BOTH_UNDER4': return { cls: 'bad', t: '<b>වරුවක නිවාඩුවක් (දින ½)</b> – ඒත් රාජකාරි මැදින් සේවය පැය 4 ට අඩුයි ⚠ පරීක්ෂා කරන්න. OT නැත.' };
      case 'W_OK':
        return { cls: 'ok', t: '<b>OT ' + dur(r.ot) + '</b><br>උදේ ' + dur(r.morning) + ' + හවස/රාත්‍රි ' + dur(r.evening) + (r.late ? '<br>ප්‍රමාද අඩු කිරීම: විනාඩි ' + r.lateChunk : '') };
      case 'W_BELOW_MIN': return { cls: 'warn', t: 'අවම කොන්දේසි සපුරා නැත (එක් පැත්තකට විනාඩි 30, දවසට පැය 1). OT නැත.' };
      case 'W_FULL_LEAVE': return { cls: 'bad', t: '<b>සේවය පැය 4 ට අඩුයි – දවසම නිවාඩුවක් ලෙස සලකයි (දින 1).</b> OT නැත.' };
      case 'W_LATE_OVER': return { cls: 'bad', t: 'දවසේ සේවය පැය 3½ ට අඩුයි (පෙ.ව. 12.30 ට පසු පැමිණීම). අද OT නැත.' };
      case 'W_LEAVE_OK': return { cls: 'ok', t: '<b>OT ' + dur(r.ot) + '</b><br>' + (r.leave === 'short' ? 'කෙටි නිවාඩුව (පැය 1½ අඩු කළා)' : 'වරුවක නිවාඩුව (පැය 3½ අඩු කළා)') };
      case 'W_LEAVE_BELOW_MIN': return { cls: 'warn', t: (r.leave === 'short' ? 'කෙටි නිවාඩුව (පැය 1½)' : 'වරුවක නිවාඩුව (පැය 3½)') + ' අඩු කළාම OT පැය 1 ට අඩුයි. OT නැත.' };
      case 'W_EARLY_OVER': return { cls: 'bad', t: 'පෙ.ව. 12.00 ට පෙර පිටවීම (සේවය පැය 3½ ට අඩුයි). අද OT නැත.' };
      case 'W_LATE_AND_EARLY': return { cls: 'bad', t: 'ප්‍රමාද වී පැමිණ කලින් පිටවීම. අද OT නැත.' };
      case 'H_ALLOW': return { cls: 'ok', t: '<b>දෛනික දීමනාව + OT ' + dur(r.ot) + '</b>' + (r.allowNext ? '<br>ඊළඟ දවසේ දීමනාවක්ද හිමියි' : '') };
      case 'H_ALLOW_NO_OT': return { cls: 'ok', t: '<b>දෛනික දීමනාව පමණි</b><br>OT නැත (අවම කොන්දේසි සපුරා නැත).' };
      case 'H_NOALLOW_LATE': return { cls: 'warn', t: 'පෙ.ව. 9.00 ට පසු පැමිණීම: දීමනාව නැත.<br><b>සම්පූර්ණ කාලය OT ' + dur(r.ot) + '</b>' };
      case 'H_NOALLOW_EARLY': return { cls: 'warn', t: 'සාමාන්‍ය වේලාවට කලින් පිටවීම: දීමනාව නැත.<br><b>සම්පූර්ණ කාලය OT ' + dur(r.ot) + '</b>' };
      case 'H_NOALLOW_UNCOVERED': return { cls: 'warn', t: 'ප්‍රමාදය හවසින් ආවරණය කර නැත: දීමනාව නැත.<br><b>සම්පූර්ණ කාලය OT ' + dur(r.ot) + '</b>' };
      case 'BAD_RANGE': return { cls: 'bad', t: 'පිටවීම පැමිණීමට පසු වේලාවක් විය යුතුය.' };
      default: return { cls: '', t: '' };
    }
  }

  /* ---------- render ---------- */
  function render() {
    $('#mname').textContent = monthLabel(view.month);
    { const pb = document.querySelector('header.top [data-a=prev]'), mn = minYM(); if (pb) { const off = !!mn && view.month <= mn; pb.disabled = off; pb.style.opacity = off ? '.3' : ''; } }
    document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.t === view.tab));
    const showNav = view.tab === 'home' || view.tab === 'month';
    document.querySelectorAll('header.top .iconbtn,#mname').forEach((e) => { e.style.visibility = showNav ? 'visible' : 'hidden'; });
    $('#ttl').textContent = { home: 'Duty Desk', month: 'මාසික සටහන', leave: 'නිවාඩු', settings: 'SETTINGS', help: 'උදවු' }[view.tab];
    const app = $('#app');
    if (view.tab === 'home') app.innerHTML = renderHome();
    else if (view.tab === 'month') app.innerHTML = renderMonth();
    else if (view.tab === 'leave') app.innerHTML = renderLeaveTab();
    else if (view.tab === 'help') app.innerHTML = renderHelp();
    else app.innerHTML = renderSettings();
  }

  function cellInfo(row) {
    const r = row.res;
    if (r.kind === 'leave') return '<small class="t-mu">නිවාඩු</small>';
    if (r.kind === 'off') return '<small class="t-mu">off</small>';
    if (r.kind === 'cont') return '<small class="t-al">↳රාත්‍රි</small>';
    if (r.kind === 'incomplete') return '<small class="t-bad">?</small>';
    if (r.kind === 'worked') {
      if (!r.valid) return '<small class="t-bad">වැරදියි</small>';
      let s = '';
      if (r.ot > 0) s += '<small class="t-ot">' + dur(r.ot) + '</small>';
      if (r.allowance) s += '<small class="t-al">දීමනා</small>';
      if (!s) s = '<small class="t-mu">✓</small>';
      return s;
    }
    return '';
  }

  function capCard(sm) {
    const cap = sm.capH;
    const own = DB.settings.monthCaps && DB.settings.monthCaps[view.month] != null && DB.settings.monthCaps[view.month] !== '';
    let body;
    if (cap == null) {
      body = '<div class="mute">අතිකාල පැය සීමාවක් නෑ.</div>';
    } else {
      const pct = cap ? Math.min(100, (sm.otMin / (cap * 60)) * 100) : 0;
      const cls = sm.otMin >= cap * 60 ? 'bad' : pct >= 85 ? 'warn' : '';
      body = '<div class="row sb"><div><span class="big">' + dur(sm.otMin) + '</span> <span class="mute">/ ' + cap + ':00</span></div>' +
        (sm.excessMin > 0 ? '<span class="chip bad">ඉක්මවා ඇත ' + dur(sm.excessMin) + '</span>' : '<span class="chip ok">ඉතිරි ' + dur(cap * 60 - sm.otMin) + '</span>') + '</div>' +
        '<div class="bar"><i class="' + cls + '" style="width:' + pct + '%"></i></div>';
    }
    let days = '';
    if (sm.dayCap != null) days = '<div class="row sb" style="margin-top:6px"><span>විවේක දින ගෙවීම</span><span><b>' + sm.allowDays + '</b> / ' + sm.dayCap +
      (sm.excessDays > 0 ? ' <span class="chip bad">ඉක්මවා ' + sm.excessDays + '</span>' : '') + '</span></div>';
    return '<div class="card" style="padding:10px 14px"><h2 style="margin-bottom:6px">මාසික අතිකාල සීමාව</h2>' + body + days +
      (!own && cap != null ? '<div class="mute" style="margin-top:4px;font-size:12px">සීමාව පෙර මාසයෙන් ගත්තකි.</div>' : '') + '</div>';
  }

  function blobB64(b) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(b); }); }
  async function apkShare(blob, name, title) {
    const FS = apkPlugin('Filesystem'), SH = apkPlugin('Share');
    const w = await FS.writeFile({ path: name, data: await blobB64(blob), directory: 'CACHE' });
    await SH.share({ title: title || name, dialogTitle: title || name, files: [w.uri] });
  }
  const apkCancelled = (e) => /cancel|dismiss/i.test(String((e && (e.message || e.errorMessage)) || e));
  function bkName() { const n = new Date(); return pad(n.getHours()) + '.' + pad(n.getMinutes()) + '-' + todayStr() + '-OT-backup'; }
  function backupBlob() { return new Blob([JSON.stringify({ app: 'ot-calc', v: 1, at: new Date().toISOString(), data: DB }, null, 1)], { type: 'application/json' }); }
  function backupBanner() {
    const S = DB.settings;
    if (!S.welcomed) return '';
    if (!S.backupFrom) { S.backupFrom = Date.now(); save(); }
    const last = S.lastBackup || S.backupFrom, days = Math.floor((Date.now() - last) / 86400000);
    if (days < 3 || S.backupSnooze === todayStr()) return '';
    return '<div class="card" style="border:2px solid #e8b53a"><b>⚠ ' + lg('Backup එකක් ගන්න', 'Time to take a backup') + '</b><div class="mute" style="margin:4px 0 8px">' +
      (S.lastBackup ? lg('අන්තිමට Backup කලේ දින ' + days + ' කට කලින්.', 'Last backup ' + days + ' days ago.') : lg('තවම Backup එකක් ගෙන නෑ.', 'No backup taken yet.')) +
      '</div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn gold sm" data-a="backup">💾 Backup to Phone</button><button class="btn alt sm" data-a="backupshare">📤 Share</button><button class="btn alt sm" data-a="backuplater">' + lg('පසුව', 'Later') + '</button></div></div>';
  }
  function renderHome() {
    const sm = SUM();
    const t = todayStr();
    const hol = H();
    const inMonth = t.slice(0, 7) === view.month;
    let out = updCard() + backupBanner() + yearCard();
    // reminder banner
    const te = DB.entries[t];
    const nightWait = !te && nightOpen(OT.addDays(t, -1));
    const pv0 = DB.entries[OT.addDays(t, -1)];
    const contDay = !te && !!pv0 && pv0.status === 'worked' && !!pv0.overnight && !!pv0.in && !!pv0.out;
    const nightPend = !!te && te.status === 'worked' && !!te.overnight && !!te.in && !te.out;
    const partial = !!te && te.status === 'worked' && (!te.in || !te.out) && !nightPend;
    const dueNow = DB.settings.reminderOn && inMonth && (!te || partial) && !nightPend && !contDay && !nightOpen(OT.addDays(t, -1)) && (() => { const n = new Date(); return n.getHours() * 60 + n.getMinutes() >= OT.toMin(DB.settings.reminderTime); })();
    if (dueNow) out += '<div class="banner"><span>' + (partial ? 'අද පිටවීම තවම සටහන් කර නෑ' : 'අද පැමිණීම/පිටවීම තවම සටහන් කර නෑ') + '</span><button class="btn sm gold" data-a="edit" data-d="' + t + '">සටහන් කරන්න</button></div>';
    [String(+t.slice(0, 4) - 1), t.slice(0, 4)].forEach((yy) => { const ic = incDays(yy); if (ic.length) out += '<div class="banner" style="background:var(--warnbg,#fff4d6);color:var(--warn,#7a5200)"><span><b>⚠ ' + yy + ' වසරේ අසම්පූර්ණ දින ' + ic.length + ' ක් ඇත</b> (පැමිණීම හෝ පිටවීම නැත)</span><button class="btn sm gold" data-a="incopen" data-y="' + yy + '">බලන්න ➜</button></div>'; });
    { const un = unrecorded('0000-00-00', OT.addDays(t, -3)).filter((d) => !DB.claims[d.slice(0, 7)]);
      if (un.length) out += '<div class="banner" style="background:var(--warnbg,#fff4d6);color:var(--warn,#7a5200);flex-direction:column;align-items:stretch;gap:6px"><span><b>සටහන් නැති දින ' + un.length + ' ක් ඇත:</b> ' + un.slice(0, 8).map((d) => d.slice(5).replace('-', '/')).join(', ') + (un.length > 8 ? ' …' : '') + '<br>සේවය කළා නම් පැමිණීම / පිටවීම සටහන් කරන්න, නිවාඩු / OFF නම් ඒ බව සටහන් කරන්න.</span><button class="btn sm gold" data-a="gotounrec" data-d="' + un[0] + '">සටහන් කරන්න ➜</button></div>'; }
    { const nm = String(DB.settings.name || '').trim(), dg = String(DB.settings.designation || '').trim(); if (nm || dg) out += '<div class="card" style="padding:10px 14px"><div style="font-weight:700">' + esc(nm) + '</div>' + (dg ? '<div class="mute">' + esc(dg) + '</div>' : '') + '</div>'; }
    { const y = OT.addDays(t, -1); if (nightOpen(y)) out += '<div class="card" style="border-left:4px solid var(--gold,#e8b53a)"><div class="mute">ඊයේ රාත්‍රී සේවය (' + hm(DB.entries[y].in) + ' → N)</div><div style="font-weight:700;margin:4px 0 8px">පිටවීම තවම සටහන් කර නෑ</div><div class="row" style="gap:8px"><button class="btn gold" style="flex:1" data-a="nightout">පිටවීම = දැන්</button><button class="btn alt" style="flex:1" data-a="nightother" data-d="' + y + '">වෙනත් වේලාවක්</button></div></div>'; }
    // today card
    const tt = OT.dayTypeOf(t, hol);
    const tr = sm.rows.find((r) => r.date === t);
    out += '<div class="card"><div class="row sb"><div><div class="mute">අද</div><div style="font-weight:700">' + esc(longDate(t)) + '</div>' +
      '<div class="mute">' + (tt === 'weekday' ? TYPE_NAME[tt] : (tt === 'holiday' ? TYPE_NAME[tt] : 'සති අන්ත නිවාඩු දිනය') + (hol[t] ? '' : '')) + (hol[t] && tt !== 'weekday' ? ' · ' + esc(hol[t]) : (hol[t] ? ' · ' + esc(hol[t]) : '')) + '</div></div>' +
      '<div style="display:flex;flex-direction:column;gap:6px;flex:none">' +
      (nightWait ? '<div class="mute" style="max-width:150px;font-size:13px">ඊයේ රාත්‍රී සේවයේ පිටවීම මුලින් සටහන් කරන්න</div>' : contDay ? '<div class="chip ok" style="align-self:flex-start"><b>N</b> රාත්‍රී සේවයේ දිගුව</div>' : !te ? '<button class="btn gold" data-a="quick" data-f="in">පැමිණීම = දැන්</button>' : (partial && te.in && !te.out ? '<button class="btn gold" data-a="quick" data-f="out">පිටවීම = දැන්</button>' : '')) +
      (nightWait ? '' : contDay ? '<button class="btn alt sm" data-a="edit" data-d="' + t + '">අද තවත් සේවයක් සටහන් කරන්න</button>' : '<button class="btn' + (!te || (partial && te.in && !te.out) ? ' alt sm' : '') + '" data-a="edit" data-d="' + t + '">' + (te && !(partial && te.in && !te.out) ? 'Edit' : 'වෙනත් වේලාවක්') + '</button>') +
      '<button class="btn alt sm" data-a="togcal">' + (view.showCal ? 'දින දර්ශනය වසන්න' : 'වෙනත් දිනයක් තෝරන්න') + '</button></div></div>';
    if (tr && te) {
      const e = explain(tr.res, tt);
      if (te.status === 'worked' && partial) out += '<div class="pv warn" style="margin-bottom:0">පැමිණීම ' + hm(te.in) + ' · පිටවීම ' + hm(te.out) + '<br>' + (te.out ? 'පැමිණීම තවම සටහන් කර නෑ' : 'පිටවන විට "පිටවීම = දැන්" හෝ "වෙනත් වේලාවක්" තෝරන්න') + '</div>';
      else if (nightPend) out += '<div class="pv" style="margin-bottom:0">' + hm(te.in) + ' → <b>N</b> රාත්‍රී සේවය<br><span class="mute">පිටවීම ඊළඟ දවසේ ඇතුළත් කරන්න</span></div>';
      else if (te.status === 'worked') out += '<div class="pv ' + e.cls + '" style="margin-bottom:0">' + hm(te.in) + ' → ' + hm(te.out) + (te.overnight ? ' (ඊළඟ දවසේ)' : '') + '<br>' + e.t + '</div>';
      else out += '<div class="pv" style="margin-bottom:0">' + (te.status === 'leave' ? 'නිවාඩු' : 'off day') + '</div>';
    }
    if (contDay) out += '<div class="pv" style="margin-bottom:0"><b>N</b> → ' + hm(pv0.out) + '<br><span class="mute">' + dayNum(OT.addDays(t, -1)) + ' දින ආරම්භ වූ රාත්‍රී සේවයේ දිගුවකි. ඒ සටහනට ඇතුළත්ය.</span></div>';
    out += '</div>';
    out += capCard(sm);
    // calendar
    const [y, m] = view.month.split('-').map(Number);
    const first = new Date(y, m - 1, 1).getDay();
    let cal = '<div class="cal">' + DAYS_S.map((d) => '<div class="dh">' + d + '</div>').join('');
    for (let i = 0; i < first; i++) cal += '<div class="cell blank"></div>';
    for (const row of sm.rows) {
      const cls = ['cell'];
      if (row.type !== 'weekday') cls.push('hol');
      if (row.date === t) cls.push('today');
      cal += '<div class="' + cls.join(' ') + '" data-a="edit" data-g="1" data-d="' + row.date + '"><span class="n">' + dayNum(row.date) + '</span>' + cellInfo(row) + '</div>';
    }
    cal += '</div><div class="legend"><span><i class="dot" style="background:var(--hol)"></i>සති අන්ත / නිවාඩු</span><span class="t-ot">3:30 = OT</span><span class="t-al">දීමනා = දෛනික දීමනාව</span></div>';
    if (view.showCal) out += '<div class="card"><div class="row sb" style="margin-bottom:10px"><h2 style="margin:0">දිනයක් තෝරන්න</h2>' +
      (inMonth ? '' : '<button class="btn alt sm" data-a="gotoday">අද වෙත</button>') + '</div>' + cal + '</div>';
    // totals
    out += '<div class="card"><h2>මෙම මාසයේ එකතුව</h2><div class="tot">' +
      '<span>OT</span><b>' + money(sm.otAmount) + '</b>' +
      '<span>PH / OFF DAYS</span><b>' + money(sm.allowAmount) + '</b>' +
      (sm.pendDays ? '<span style="color:var(--warn,#b45309)">⚠ තහවුරු වීමට නියමිත (එකතුවට ගෙන නැත)</span><b style="color:var(--warn,#b45309)">' + money(sm.pendAmount) + '</b>' : '') +
      (sm.excessDays > 0 ? '<span style="color:var(--bad)">සීමාව ඉක්මවූ දින (ගෙවන්නේ නැත)</span><b style="color:var(--bad)">' + sm.excessDays + '</b>' : '') +
      '<div class="sep"></div><span><b>TOTAL</b></span><b>' + money(sm.otAmount + sm.allowAmount) + '</b></div>' +
      '<button class="btn alt block" style="margin-top:10px" data-a="viewsum">විස්තර බලන්න</button></div>';
    { const ms = missingFields(REQ_ME); if (ms.length) out += '<div class="banner" style="background:var(--warnbg,#fff4d6);color:var(--warn,#7a5200)"><span>SETTINGS → පුද්ගලික හි අනිවාර්ය තොරතුරු ඇතුළත් කරන්න: ' + ms.map((k) => FLD_LBL[k]).join(', ') + '</span><button class="btn sm" data-a="gotoprofile">SETTINGS</button></div>'; }
    if (!DB.settings.baseSalary) out += '<div class="banner" style="background:var(--badbg);color:var(--bad);flex-direction:column;align-items:stretch;gap:8px"><b>පළමුව මූලික තොරතුරු ඇතුළත් කරන්න</b><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm gold" data-a="gotoprofile">SETTINGS → පුද්ගලික ➜</button></div></div>';
    out += installCard();
    { const by = OT.builtinYears(window.LK_HOLIDAYS), now = new Date(), cy = now.getFullYear(), ex = DB.settings.holidayExtra || {};
      const has = (y) => by[y] || Object.keys(ex).some((d) => d.startsWith(y + '-'));
      const miss = !has(cy) ? cy : (now.getMonth() >= 9 && !has(cy + 1) ? cy + 1 : 0);
      if (miss) out += '<div class="banner" style="background:#fff3cd;color:#6b4e00"><span>' + miss + ' වසරේ පොහොය ඇතුළු නිවාඩු දින ලැයිස්තුව තවම ඇතුළත් කර නැත. SETTINGS → PUBLIC HOLIDAYS වලින් එක් කරන්න, නැතිනම් ඇප් එකේ අලුත් අනුවාදයක් ලැබෙන තෙක් බලන්න.</span><button class="btn sm" data-a="tab" data-t="settings">සැකසුම්</button></div>'; }
    out += '<div style="margin-top:14px;opacity:.9">' + nrLogo(34) + '</div>';
    return out;
  }

  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; if (view.tab === 'home') render(); });
  function installCard() {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (standalone) return '';
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (deferredPrompt) return '<div class="card row sb"><span>ඇප් එකක් ලෙස ෆෝන් එකට දාගන්න</span><button class="btn gold" data-a="install">Install</button></div>';
    if (ios) return '<div class="card mute">iPhone: Safari හි Share බොත්තම → "Add to Home Screen".</div>';
    if (IS_APK) return '';
    return '<div class="card mute">ෆෝන් එකට දාගන්න: Chrome මෙනුව (⋮) → "Install app" / "Add to Home screen".</div>';
  }

  function renderMonth() {
    const sm = SUM();
    let list = '';
    for (const row of sm.rows) {
      const r = row.res;
      const cls = row.type !== 'weekday' ? ' hol' : '';
      let mid = '<span class="mute">සටහනක් නෑ</span>', right = '';
      { const lg0 = !row.entry && lvLogOf(row.date); const it0 = lg0 && logDays(lg0).find((q) => q.d === row.date); if (it0) mid = '<span class="chip mu">නිවාඩු – ' + (LVN[lvTypeOf(row.date)] || 'වර්ගය ?') + ' ' + fmtL(it0.amt) + '</span><br><span class="mute">SETTINGS හි ඇතුළත් කළ නිවාඩුවකි</span>'; }
      if (r.kind === 'worked' && r.valid) {
        const nt = !!(row.entry.overnight && r.splitNext == null && r.night !== undefined);
        mid = nt ? hm(row.entry.in) + ' → <span class="chip ok"><b>N</b></span>' : hm(row.entry.in) + ' → ' + hm(row.entry.out) + (row.entry.overnight ? ' <span class="chip mu">ඊළඟ දවසේ</span>' : '');
        right = (nt ? '<svg style="position:absolute;right:62px;top:50%;bottom:-1px;width:9px;height:50%" viewBox="0 0 10 50" preserveAspectRatio="none"><path d="M0.5 0.5 Q5 0.5 5 8 L5 42 Q5 50 9.5 50" fill="none" stroke="var(--mute)" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>' : r.ot > 0 ? '<b style="color:var(--ok)">' + dur(r.ot) + '</b>' : '<span class="mute">OT නෑ</span>') + (r.allowance ? '<br><span class="chip ok">දීමනා</span>' : '') + (r.splitNext ? '<br><span class="mute">00:00 න් පසු ' + dur(r.splitNext) + ' → ඊළඟ මාසයට</span>' : '');
      } else if (r.kind === 'worked') { mid = '<span style="color:var(--bad)">වැරදි වේලාවක්</span>'; }
      if (r.kind === 'worked' && r.valid) {
        if (r.adjFail) mid += '<br><span class="chip bad">ගෙවන්නේ නැත – ආසන්න වැඩකරන දිනයේ සේවය කර නැත</span>';
        else if (r.adj === 'pending') { mid += '<br><span class="chip warn">⚠ ආසන්න වැඩකරන දිනය තහවුරු කර නැත' + (r.adjHeld ? ' – එකතුවට ඇතුළත් නොවේ' : '') + '</span>'; if (r.adjHeld) right = '<span class="mute">OT ' + dur(r.pendOt) + (r.pendAllow ? ' · දීමනා' : '') + '<br>(තහවුරු වන තුරු නැත)</span>'; }
        if (r.uncovered && !r.leave) mid += '<br><span class="chip warn">ප්‍රමාද (සහන)</span>';
        if (r.leave === 'short') mid += '<br><span class="chip mu">' + (r.leaveSide === 'mid' ? 'කෙටි නිවාඩුව (රාජකාරි මැද)' : 'කෙටි නිවාඩුව') + '</span>';
        else if (r.leave === 'full') mid += '<br><span class="chip mu">දවසම නිවාඩුව' + lvSfx(row.date) + '</span>';
        else if (r.leave === 'half') mid += '<br><span class="chip mu">' + (r.lateHalf ? 'ප්‍රමාද - වරුවක නිවාඩුව' : 'වරුවක නිවාඩුව') + lvSfx(row.date) + '</span>';
        const spTxt = { mshort: 'මැද කෙටි නිවාඩුව', am: 'උදේ OT පමණයි', pm: 'හවස OT පමණයි', comp: 'හිලව් නිවාඩුවට', allot: 'සම්පූර්ණ පැය OT', skip: 'ගන්නේ නෑ', noot: 'OT ගන්නේ නෑ', noallow: 'දීමනා ගන්නේ නෑ' }[r.special];
        if (!spTxt && row.entry.askSp) mid += '<br><span class="chip warn">★ OT/දීමනා – වවුචරයේදී තීරණය කරන්න</span>';
        if (spTxt) mid += '<br><span class="chip mu">★ ' + spTxt + '</span>';
      }
      if (r.kind === 'leave') mid = '<span class="chip mu">නිවාඩු' + lvSfx(row.date) + '</span>';
      else if (r.kind === 'off') mid = '<span class="chip mu">off day</span>';
      else if (r.kind === 'cont') { mid = '<span class="chip ok"><b>N</b></span>'; const pr = r.from && sm.rows.find((q) => q.date === r.from);
        if (pr && pr.entry && pr.entry.out && pr.res.splitNext == null) { mid += ' → <b>' + hm(pr.entry.out) + '</b>'; right = '<svg style="position:absolute;right:62px;top:-1px;bottom:50%;width:9px;height:calc(50% + 1px)" viewBox="0 50 10 50" preserveAspectRatio="none"><path d="M9.5 50 Q5 50 5 58 L5 92 Q5 99.5 0.5 99.5" fill="none" stroke="var(--mute)" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg><b style="position:absolute;right:6px;top:0;transform:translateY(-50%);background:var(--card,#fff);padding:0 4px;color:var(--ok);font-size:17px">' + dur(pr.res.ot) + '</b>'; }
        else { if (r.from) mid += ' <span class="mute">' + dayNum(r.from) + ' සිට</span>'; if (r.ot > 0) right = '<b style="color:var(--ok)">' + dur(r.ot) + '</b>'; } }
      else if (r.kind === 'incomplete') mid = (row.entry && nightPending(row.date)) ? hm(row.entry.in) + ' → <span class="chip ok"><b>N</b></span> ' + (nightOpen(row.date) ? '<span class="mute" style="font-size:13px">පිටවීම බලාපොරොත්තුවෙන්</span>' : '<span style="color:var(--bad);font-size:13px">පිටවීම නැත</span>') : '<span style="color:var(--bad)">අසම්පූර්ණයි</span>';
      list += '<div class="item' + cls + '" style="position:relative" data-a="edit" data-g="1" data-d="' + row.date + '"><div class="d"><b>' + dayNum(row.date) + '</b><span>' + DAYS_S[wd(row.date)] + '</span></div>' +
        '<div class="m">' + mid + (row.holiday ? '<div class="mute">' + esc(row.holiday) + '</div>' : '') + '</div><div class="r">' + right + '</div></div>';
    }
    const claimed = DB.claims[view.month];
    const lb = (a, b) => '<span>' + a + (b ? '<br><small style="color:var(--mute)">' + b + '</small>' : '') + '</span>';
    const dvTxt = '1/' + (DB.settings.allowanceDivisor || 30);
    const dl = (rs) => rs.length ? '<br><small style="color:var(--acc,#b7791f);font-weight:600">' + rs.map((x) => dayNum(x.date)).join(', ') + '</small>' : '';
    const rowsOf = (f) => sm.rows.filter(f);
    const shortR = rowsOf((x) => x.res.leave === 'short');
    const lateR = rowsOf((x) => x.res.uncovered).slice(0, sm.lateFreeCap);
    const lgR = [];
    sm.rows.forEach((x) => { if (x.entry) return; const g = lvLogOf(x.date), it = g && logDays(g).find((q) => q.d === x.date); if (it) lgR.push({ date: x.date, res: { kind: it.amt === 1 ? 'leave' : 'half' } }); });
    const lgDays = lgR.reduce((q, x) => q + (x.res.kind === 'leave' ? 1 : 0.5), 0);
    const takenR = rowsOf((x) => x.res.kind === 'leave' || x.res.leave === 'half' || x.res.leave === 'full').concat(lgR).sort((a, b) => (a.date < b.date ? -1 : 1));
    const offR = rowsOf((x) => x.res.kind === 'off');
    const takenGrp = ['c', 'v', 'p', 'o', 'l', 'q', ''].map((k) => { const rs = takenR.filter((x) => lvTypeOf(x.date) === k); return rs.length ? '<div style="grid-column:1/-1;margin:0 0 4px"><small><b>' + (LVN[k] || 'වර්ගය තෝරා නැත') + '</b></small><br><small style="color:var(--acc,#b7791f);font-weight:600">' + rs.map((x) => dayNum(x.date) + (x.res.kind === 'leave' || x.res.leave === 'full' ? '' : ' (½)') + (k === 'l' && LV().lieu[x.date] ? ' [' + LV().lieu[x.date].slice(5).replace('-', '.') + ']' : '')).join(', ') + '</small></div>' : ''; }).join('');
    const lb2 = (a, rs) => '<span>' + a + dl(rs) + '</span>';
    let out = '<div class="card" id="mSum"><h2>' + monthLabel(view.month) + ' සාරාංශය</h2><div class="tot">' +
      '<span>සේවය කල දින ගණන</span><b>' + sm.workedDays + '</b>' +
      (sm.pendDays ? '<span style="color:var(--warn,#b45309)">⚠ තහවුරු වීමට නියමිත (' + sm.pendDays + ' දින)<br><small>ආසන්න වැඩකරන දිනය සටහන් කළාම එකතුවට එකතු වේ.</small></span><b>' + money(sm.pendAmount) + '</b>' : '') +
      '<div class="sep"></div>' + lb('<b>OT + DAYS PAY</b>') + '<b style="font-size:20px">' + money(sm.otAmount + sm.allowAmount) + '</b></div></div>' +
      '<div class="card"><h2>OT</h2><div class="tot">' +
      '<span>අනුමත උපරිම පැය ගණන</span><b>' + (sm.capH != null ? sm.capH + ':00' : 'සීමාවක් නෑ') + '</b>' +
      lb('ඉටු කර ඇති OT පැය', 'ගණන') + '<b>' + dur(sm.otMin) + '</b>' +
      (sm.excessMin > 0 ? '<span style="color:var(--bad)">ඉක්මවූ පැය (ගෙවන්නේ නැත)</span><b style="color:var(--bad)">' + dur(sm.excessMin) + '</b>' : '') +
      lb('ගෙවිය හැකි OT පැය', 'ගණන') + '<b>' + dur(sm.payMin) + '</b>' +
      '<span>පැයකට ගෙවන මුදල</span><b>' + money(sm.hourly) + '</b>' +
      '<div class="sep"></div><span><b>OT සඳහා මුදල</b></span><b>' + money(sm.otAmount) + '</b></div></div>' +
      '<div class="card"><h2>PH / OFF DAYS</h2><div class="tot">' +
      lb('සේවය කල විවේක දින', 'ගණන') + '<b>' + sm.allowDays + '</b>' +
      (sm.dayCap != null ? '<span>අනුමත දින ගණන</span><b>' + sm.dayCap + '</b>' : '') +
      (sm.excessDays > 0 ? '<span style="color:var(--bad)">ඉක්මවූ දින (ගෙවන්නේ නැත)</span><b style="color:var(--bad)">' + sm.excessDays + '</b>' : '') +
      lb('දීමනා ගෙවිය හැකි දින', 'ගණන') + '<b>' + sm.allowPay + '</b>' +
      '<span>දිනක වැටුප</span><b>' + money(sm.daily) + '</b>' +
      '<div class="sep"></div><span><b>' + dvTxt + ' දීමනාව</b></span><b>' + money(sm.allowAmount) + '</b></div>' +
      (claimed ? '<p class="mute" style="margin:10px 0 0">✅ මෙම මාසය ' + new Date(claimed.at).toLocaleDateString() + ' දින Save කර ඇත. නැවත තහවුරු කළොත් අලුත් අගයන් ආදේශ වේ.</p>' : '') +
      '</div>';
    const hasN = sm.rows.some((q) => q.entry && q.entry.overnight);
    const daysHtml = '<div class="card"><h2>දිනපතා සටහන්</h2>' + (hasN ? '<div class="mute" style="font-size:13px;margin:-4px 0 6px"><b>N</b> = රාත්‍රී සේවය</div>' : '') + list + '</div>';
    out +=
      '<div class="card"><h2>නිවාඩු සාරාංශය</h2><div class="tot">' +
      lb2('කෙටි නිවාඩු' + (sm.midShort ? ' <small>(රාජකාරි මැද ' + sm.midShort + ')</small>' : ''), shortR) + '<b>' + sm.shortLeaves + '</b>' +
      lb2('ආවරණය නොකළ ප්‍රමාද (සහන)', lateR) + '<b>' + Math.min(sm.lateUncovered, sm.lateFreeCap) + '</b>' +
      '<span>ලබාගත් නිවාඩු</span><b>' + fmtL(sm.leaveDays + sm.halfDays / 2 + lgDays) + '</b>' + takenGrp +
      lb2('ලබාගත් OFF / PH', offR) + '<b>' + sm.offDays + '</b></div>' +
      '<button class="btn alt block" style="margin-top:10px" data-a="lvopen">📅 මෙම වසරේ නිවාඩු</button></div>';
    const ms = view.ms || 'sum';
    return '<div class="seg stabs">' + [['sum', 'සාරාංශය'], ['days', 'දිනපතා සටහන්'], ['vch', 'වවුචර්']].map(([k, n]) => '<button class="' + (k === ms ? 'on' : '') + '" data-a="mstab" data-s="' + k + '">' + n + '</button>').join('') + '</div>' + (ms === 'days' ? daysHtml : ms === 'vch' ? renderClaims() : out);
  }

  /* ---------- incomplete days (this year): worked but arrival or departure missing ---------- */
  function nightPending(d) { const e = DB.entries[d]; return !!(e && e.status === 'worked' && e.overnight && e.in && !e.out); }
  function nightOpen(d) { const e = DB.entries[d]; return !!(e && e.status === 'worked' && e.overnight && e.in && !e.out && OT.addDays(d, 1) >= todayStr()); }
  function incDays(year) {
    const t = todayStr(); const y = String(year || t.slice(0, 4));
    return Object.keys(DB.entries).filter((d) => d.slice(0, 4) === y && d < t && DB.entries[d] && DB.entries[d].status === 'worked' && (!DB.entries[d].in || !DB.entries[d].out) && !nightOpen(d)).sort();
  }
  function incPopup(year) {
    const list = incDays(year); let p = document.getElementById('unrec'); if (p) p.remove();
    if (!list.length) return;
    p = document.createElement('div'); p.id = 'unrec';
    p.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px';
    let o = '<div style="background:var(--card);color:var(--ink);border-radius:18px;padding:16px;width:100%;max-width:440px;max-height:92vh;overflow:auto"><b style="font-size:18px">' + list[0].slice(0, 4) + ' – අසම්පූර්ණ දින (' + list.length + ')</b>' +
      '<p class="mute" style="margin:6px 0">මේ දිනවල පැමිණීම හෝ පිටවීම සටහන් කර නෑ. දිනයක් ඔබා අඩුවෙන් ඇති වේලාව ඇතුළත් කරන්න.</p>';
    let cm = '';
    list.forEach((d) => {
      if (d.slice(0, 7) !== cm) { cm = d.slice(0, 7); o += '<div style="font-weight:700;margin-top:10px">' + MONTHS[+cm.slice(5) - 1] + '</div>'; }
      const e = DB.entries[d];
      o += '<div class="row sb" style="padding:6px 0;border-bottom:1px solid var(--line);gap:6px"><span><b>' + dayNum(d) + ' ' + DAYS_S[wd(d)] + '</b> <span class="mute" style="font-size:13px">· ' + (e.in ? 'පැමිණීම ' + e.in : 'පැමිණීම නැත') + ' · ' + (e.out ? 'පිටවීම ' + e.out : 'පිටවීම නැත') + '</span></span><button class="btn sm gold" data-a="' + (nightPending(d) ? 'unrecnight' : 'unrecedit') + '" data-d="' + d + '">' + (nightPending(d) ? 'පිටවීම ඇතුළත් කරන්න' : 'සටහන් කරන්න') + '</button></div>';
    });
    o += '<button class="btn alt block" style="margin-top:10px" data-a="unreccancel">වසන්න</button></div>';
    p.innerHTML = o; document.body.appendChild(p);
  }
  function unrecPopup(un) {
    let p = document.getElementById('unrec'); if (p) p.remove();
    p = document.createElement('div'); p.id = 'unrec';
    p.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px';
    const wk = un.filter((d) => OT.dayTypeOf(d, H()) === 'weekday'), off = un.filter((d) => OT.dayTypeOf(d, H()) !== 'weekday');
    const lab = (d) => dayNum(d) + ' ' + DAYS_S[wd(d)];
    let o = '<div style="background:var(--card);color:var(--ink);border-radius:18px;padding:16px;width:100%;max-width:440px;max-height:92vh;overflow:auto"><b style="font-size:18px">' + monthLabel(view.month) + ' – සටහන් නැති දින</b>' +
      '<p class="mute" style="margin:6px 0">මේ දිනයන් වල කිසිදු සටහනක් නෑ. සේවය කලා නම් පැමිණීම / පිටවීම සටහන් කරන්න, නිවාඩු / OFF නම් ඒ බව සටහන් කරන්න. සියල්ල තහවුරු කළ පසු වවුචරය සැකසිය හැක.</p>';
    if (wk.length) {
      o += '<div style="font-weight:700;margin-top:8px">සතියේ වැඩ කරන දින</div>';
      wk.forEach((d) => { o += '<div class="row sb" style="padding:6px 0;border-bottom:1px solid var(--line);gap:6px"><b>' + lab(d) + '</b><span class="row" style="gap:6px"><button class="btn sm gold" data-a="unrecedit" data-d="' + d + '">සටහන් කරන්න</button><button class="btn sm alt" data-a="unrecleave" data-d="' + d + '">නිවාඩු</button></span></div>'; });
    }
    if (off.length) {
      o += '<div style="font-weight:700;margin-top:10px">මේ OFF දිනවල සටහනක් නැත</div><div class="row" style="flex-wrap:wrap;gap:6px;margin:6px 0">' +
        off.map((d) => '<button class="btn sm alt" data-a="unrecedit" data-d="' + d + '">' + lab(d) + (OT.dayTypeOf(d, H()) === 'holiday' ? ' (PH)' : '') + '</button>').join('') + '</div>' +
        '<div class="mute" style="font-size:13px">සේවය කළ දිනයක් නම් එය තෝරා වේලාවන් සටහන් කරන්න.</div>' +
        '<button class="btn gold block" style="margin-top:8px" data-a="unrecoff">ඉහත සියලු OFF දින, OFF ලෙස තහවුරු කරන්න</button>';
    }
    o += '<button class="btn alt block" style="margin-top:10px" data-a="unreccancel">CANCEL</button></div>';
    p.innerHTML = o; document.body.appendChild(p);
  }
  /* ---------- special days popup (before making vouchers) ---------- */
  const SPN = { mshort: 'රාජකාරි මැද කෙටි නිවාඩුවක් (පැය 1½)', comp: 'හිලව් නිවාඩුවක් සඳහා ඉතිරි කරනවා', allot: 'සම්පූර්ණ පැය ගණනම OT ලෙස', skip: 'මේ දවසේ OT / දීමනා ගන්නේ නෑ', noallow: 'මේ දවසේ දීමනාව ගන්නේ නෑ (OT පමණි)', noot: 'මේ දවසේ OT ගන්නේ නෑ', am: 'OT උදේ පමණයි', pm: 'OT හවස පමණයි' };
  function spRelevant(sm) { return sm.rows.some((r) => r.res.kind === 'worked' && r.res.valid && r.entry && (r.type !== 'weekday' || r.res.leave || r.res.adj === 'pending' || r.entry.special || r.entry.askSp || r.entry.otTo || r.entry.lvOverride || (r.res.ot > 0 && (r.entry.overnight || (r.entry.out && OT.toMin(r.entry.out) > 18 * 60 && OT.cutoffFor(r.date, DB.settings) > 18 * 60))))); }
  function otToOpts(cur) { let o = '<option value="">අනුමත වේලාව දක්වා</option>'; for (let m = 16 * 60 + 30; m <= 22 * 60; m += 15) { const t = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); o += '<option value="' + t + '"' + (cur === t ? ' selected' : '') + '>' + t + '</option>'; } return o; }
  function spPopup(open) {
    const sm = SUM(); let p = document.getElementById('spop'); if (p) p.remove();
    const days = sm.rows.filter((r) => r.res.kind === 'worked' && r.res.valid && r.entry && (view.spAll || r.type !== 'weekday' || r.res.adjHeld || r.res.ot > 0 || r.res.leave || r.res.uncovered || r.entry.special || r.entry.askSp || r.entry.otTo));
    const marked = days.filter((r) => r.entry.special || r.entry.askSp).length;
    if (marked) open = true;
    p = document.createElement('div'); p.id = 'spop';
    p.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px';
    let o = '<div style="background:var(--card);color:var(--ink);border-radius:18px;padding:16px;width:100%;max-width:440px;max-height:92vh;overflow:auto"><b style="font-size:18px">' + monthLabel(view.month) + ' – විශේෂ දින තියෙනවද?</b>';
    if (!open) {
      o += '<p class="mute">රාජකාරි මැද ගත් කෙටි නිවාඩු සලකුණු කිරීම, ආවරණය නොකළ ප්‍රමාද කෙටි නිවාඩු ලෙස ගැනීම, හිලව් නිවාඩුවක් සඳහා දින ඉතිරි කිරීම, දීමනාවක් වෙනුවට සම්පූර්ණ පැය OT ලෙස ගැනීම, OT උදේ/හවස පමණක් ගැනීම, OT අවසන් වේලාව වෙනස් කිරීම හෝ සමහර දවස් වල OT/දීමනා නොගැනීම මෙතනින් තෝරන්න.</p>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn gold" data-a="claimgo">නැහැ, ඉදිරියට</button><button class="btn alt" data-a="spopen">ඔව්, දින තෝරන්න</button><button class="btn alt" data-a="spclose">CANCEL</button></div></div>';
    } else {
      o += '<p class="mute" style="margin:6px 0">දවස් ටික් කරලා පහළින් විකල්පයක් තේරුවම ඒ සියල්ලටම යෙදෙනවා</p>';
      days.forEach((r) => {
        const sp = r.entry.special;
        o += '<label style="display:flex;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)"><input type="checkbox" class="spck" value="' + r.date + '"' + (r.entry.askSp && !sp ? ' checked' : '') + ' style="width:22px;height:22px">' +
          '<span><b>' + dayNum(r.date) + '</b> ' + DAYS_S[wd(r.date)] + (r.type !== 'weekday' ? ' <span class="chip mu">විවේක</span>' : '') + ' <span class="mute">' + hm(r.entry.in) + '→' + hm(r.entry.out) + '</span>' +
          (sp ? '<br><span class="chip warn">★ ' + SPN[sp] + '</span>' : (r.entry.askSp ? '<br><span class="chip warn">★ OT / දීමනා ගන්නේ නැති බව සලකුණු කළා – පහළින් තෝරන්න</span>' : '')) + (r.res.lateHalf ? '<br><span class="chip warn">ආවරණය නොකළ ප්‍රමාදය – කෙටි නිවාඩුවක් ලෙස ගන්නද?</span>' : '') + (r.res.leave ? '<br><select data-c="splv" data-d="' + r.date + '" style="margin-top:4px"><option value="">' + (r.res.leave === 'short' ? 'කෙටි නිවාඩුව' : 'වරුවක නිවාඩුව') + ' (ස්වයංක්‍රීය)</option><option value="short"' + (r.entry.lvOverride === 'short' ? ' selected' : '') + '>කෙටි නිවාඩුවක් ලෙස</option><option value="half"' + (r.entry.lvOverride === 'half' ? ' selected' : '') + '>වරුවක නිවාඩුවක් ලෙස</option></select>' : '') + (r.type === 'weekday' && !r.entry.overnight && r.res.kind === 'worked' ? '<br><select data-c="spot" data-d="' + r.date + '" style="margin-top:4px">' + otToOpts(r.entry.otTo || '') + '</select>' : '') + (r.res.adjFail ? '<br><span class="chip bad">ආසන්න වැඩ කරන දිනයේ සේවයකර නැත – ගෙවන්නේ නැත</span>' : '') + (r.res.adjHeld ? '<br><span class="chip warn">⚠ ආසන්න වැඩකරන දිනය තහවුරු කර නැත – එකතුවට ඇතුළත් නොවේ</span>' : '') + (r.entry.adjInclude ? '<br><span class="chip mu">★ තහවුරුයි ලෙස ඇතුළත් කළා</span>' : '') + '</span></label>';
      });
      o += '<div style="display:grid;gap:6px;margin-top:10px">' + ['comp', 'allot', 'am', 'pm', 'mshort', 'skip', 'noot', 'noallow'].map((k) => '<button class="btn alt sm" data-a="spset" data-v="' + k + '">' + SPN[k] + '</button>').join('') +
        (sm.rows.some((r) => r.res.adjHeld || (r.entry && r.entry.adjInclude)) ? '<button class="btn alt sm" data-a="spset" data-v="adjin">ආසන්න වැඩකරන දිනය තහවුරුයි – එකතුවට ඇතුළත් කරන්න.</button><button class="btn alt sm" data-a="spset" data-v="adjout">ඇතුළත් කිරීම ඉවත් කරන්න (තහවුරු වන තුරු රඳවන්න)</button>' : '') +
        '<button class="btn alt sm" data-a="spset" data-v="">CLEAR (තෝරා ගැනීම ඉවත් කරන්න)</button>' + (view.spAll ? '' : '<button class="btn alt sm" data-a="spall">සියලු වැඩ කළ දවස් පෙන්වන්න</button>') + '</div>' +
        '<div class="mute" style="margin-top:6px">සටහන: "හිලව් නිවාඩුව" සහ "සම්පූර්ණ පැය OT" වලට අදාල වන්නේ විවේක දින (සෙනසුරාදා/ඉරිදා/PH) පමණි.</div>' +
        '<div class="row" style="gap:8px;margin-top:12px"><button class="btn gold" data-a="claimgo">ඉදිරියට – වවුචර් සකසන්න</button><button class="btn alt" data-a="spclose">CANCEL</button></div></div>';
    }
    p.innerHTML = o; document.body.appendChild(p);
  }
  const sumKey = (x) => JSON.stringify([x.otMin, x.payMin, x.allowDays, x.allowPay, x.otAmount, x.allowAmount, x.hourly, x.daily, x.rows.filter((r) => r.res.kind === 'worked').length]);
  function claimStale(k) { const c = DB.claims[k]; return !c || sumKey(c.sum) !== sumKey(OT.summarize(k, DB.entries, DB.settings, H())); }
  function renderClaims() {
    const keys = DB.claims[view.month] ? [view.month] : [];
    const mk = '<div class="card"><h2>' + monthLabel(view.month) + '</h2><button class="btn gold block" data-a="claim">වවුචර් සකසන්න</button></div>';
    if (!keys.length) return mk;
    return keys.map((k) => {
      const c = DB.claims[k];
      if (claimStale(k)) {
        return '<div class="card" style="border:2px solid #e8b53a"><div class="row sb"><b>' + monthLabel(k) + '</b><span class="chip warn">මාසයේ දත්ත වෙනස් වී ඇත</span></div>' +
          '<p class="mute" style="margin:8px 0">SAVE කර ඇති වවුචරයේ මුදල, ගෙවිය යුතු මුදලට නොගැළපේ. නැවත සකසන්න.</p>' +
          '<div class="row" style="flex-wrap:wrap"><button class="btn sm gold" data-a="gotoclaim" data-m="' + k + '">වවුචර් නැවත සකසන්න ➜</button>' +
          '<button class="btn sm alt" data-a="delclaim" data-m="' + k + '">REMOVE</button></div></div>';
      }
      const s = c.sum;
      return '<div class="card"><div class="row sb"><b>' + monthLabel(k) + '</b><span class="mute">' + new Date(c.at).toLocaleDateString() + '</span></div>' +
        '<div class="tot" style="margin:8px 0"><span>ගෙවිය හැකි OT පැය</span><b>' + dur(s.payMin) + '</b><span>OT මුදල</span><b>' + money(s.otAmount) + '</b>' +
        '<span>දෛනික දීමනා (' + (s.allowPay != null ? s.allowPay : s.allowDays) + ')</span><b>' + money(s.allowAmount) + '</b></div>' +
        '<div class="row" style="flex-wrap:wrap"><button class="btn sm" data-a="voucher" data-k="ot" data-m="' + k + '">OT වවුචරය</button>' +
        '<button class="btn sm" data-a="voucher" data-k="al" data-m="' + k + '">දීමනා වවුචරය</button>' +
        '<button class="btn sm alt" data-a="delclaim" data-m="' + k + '">REMOVE</button></div></div>';
    }).join('');
  }

  /* ---------- settings ---------- */
  function fld(label, path, type, extra, pre) {
    const v = path.split('.').reduce((o, k) => (o == null ? o : o[k]), DB.settings);
    if (pre) return '<label class="f"><span>' + label + '</span><span class="pw' + (pre.length > 2 ? ' long' : '') + '"><i>' + pre + '</i><input type="' + type + '" value="' + esc(v == null ? '' : v) + '" data-c="set" data-p="' + path + '"' + (type === 'number' ? ' inputmode="decimal" step="any"' : '') + (extra || '') + '></span></label>';
    return '<label class="f"><span>' + label + '</span><input type="' + type + '" value="' + esc(v == null ? '' : v) + '" data-c="set" data-p="' + path + '"' + (type === 'number' ? ' inputmode="decimal" step="any"' : '') + (extra || '') + '></label>';
  }
  function holidaySection() {
    const yr = view.hy || new Date().getFullYear();
    const S = DB.settings;
    const rows = [];
    for (const [d, n] of Object.entries(window.LK_HOLIDAYS)) if (d.startsWith(yr + '-')) rows.push({ d, n, src: 'b', removed: S.holidayRemoved.includes(d) });
    for (const [d, n] of Object.entries(S.holidayExtra)) if (d.startsWith(yr + '-')) rows.push({ d, n, src: 'x', removed: false });
    rows.sort((a, b) => (a.d < b.d ? -1 : 1));
    const yrs = [new Date().getFullYear(), new Date().getFullYear() + 1, new Date().getFullYear() + 2];
    let h = '<!--YB--><div class="card" style="padding-bottom:10px"><h2>රජයේ ප්‍රසිද්ධ නිවාඩු දින</h2>' +
      '<div class="seg" style="margin-bottom:0">' + yrs.map((y) => '<button class="' + (y === +yr ? 'on' : '') + '" data-a="hy" data-y="' + y + '">' + y + '</button>').join('') + '</div></div><!--/YB--><div class="card">';
    if (!rows.length) h += '<p class="mute">මෙම වසර සඳහා ලැයිස්තුවක් ඇතුළත් කර නෑ. අවශ්‍ය දින පහතින් එක් කරන්න.</p>';
    h += rows.map((r) => '<div class="row sb" style="padding:6px 0;border-bottom:1px solid var(--line);' + (r.removed ? 'opacity:.5;text-decoration:line-through' : '') + '"><div><b>' + r.d.slice(5) + '</b> · ' + DAYS_S[wd(r.d)] + '<br><span class="mute">' + esc(r.n) + (r.src === 'x' ? ' (ඔබ එක් කළ)' : '') + '</span></div>' +
      '<button class="btn alt sm" data-a="' + (r.src === 'x' ? 'delhol' : r.removed ? 'resthol' : 'remhol') + '" data-d="' + r.d + '">' + (r.removed ? 'නැවත' : 'REMOVE') + '</button></div>').join('');
    h += '<div class="grid2" style="margin-top:12px"><label class="f"><span>දිනය</span><input type="date" id="hd"></label><label class="f"><span>නම</span><input type="text" id="hn" placeholder="උදා: විශේෂ නිවාඩුව"></label></div>' +
      '<button class="btn block" data-a="addhol">නිවාඩු දිනයක් එක් කරන්න</button></div>';
    return h;
  }
  const capTxt = (v) => (v == null || v === '' ? '— (පෙර මාසයෙන්)' : v === 'none' ? 'සීමාවක් නෑ' : v);
  function capSection() {
    const S = DB.settings;
    const hc = S.monthCaps || {}, dc = S.monthDayCaps || {};
    const m = view.month;
    const keys = Array.from(new Set(Object.keys(hc).concat(Object.keys(dc)))).sort().reverse();
    let h = '<div class="card"><h2>මාසික අනුමත සීමා</h2><p class="mute" style="margin-top:0">මාසය තෝරා අනුමත අතිකාල පැය සහ විවේක දින (සති අන්ත/නිවාඩු දිනවල ගෙවන දින) ගණන දාන්න. අලුත් සීමාවක් දාන තෙක් පෙර මාසයේ අගයම යෙදේ. <b>සීමාවක් නැත්නම් 0 ඇතුළත් කරන්න (0 = සීමාවක් නෑ).</b> හිස් තැබුවොත් පෙර මාසයේ සීමාව යෙදේ.</p>' +
      '<div class="grid3" style="grid-template-columns:1.7fr 1fr 1fr"><label class="f"><span>මාසය</span><input type="month" id="capm" value="' + m + '"></label>' +
      '<label class="f"><span>OT පැය</span><input type="number" id="caph" inputmode="decimal" step="any" min="0" placeholder="0" value="' + (hc[m] != null ? (hc[m] === 'none' ? 0 : hc[m]) : '') + '"></label>' +
      '<label class="f"><span>විවේක දින</span><input type="number" id="capd" inputmode="numeric" step="1" min="0" placeholder="0" value="' + (dc[m] != null ? (dc[m] === 'none' ? 0 : dc[m]) : '') + '"></label></div>' +
      '<button class="btn block" data-a="addcap">සීමාව SAVE කරන්න</button>' +
      '<div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="btn alt sm" data-a="nocap" data-t="h">OT පැය සීමාව ඉවත් කරන්න</button>' +
      '<button class="btn alt sm" data-a="nocap" data-t="d">විවේක දින සීමාව ඉවත් කරන්න</button></div>';
    if (keys.length) {
      h += '<div style="margin-top:12px">' + keys.map((k) => '<div class="row sb" style="padding:8px 0;border-bottom:1px solid var(--line)"><div><b>' + monthLabel(k) + '</b><br><span class="mute">OT පැය: ' +
        capTxt(hc[k]) + ' · විවේක දින: ' + capTxt(dc[k]) + '</span></div>' +
        '<button class="btn alt sm" data-a="delcap" data-k="' + k + '">DELETE</button></div>').join('') + '</div>';
    }
    return h + '</div>';
  }
  function area(label, path, rows, hint) {
    const v = path.split('.').reduce((o, k) => (o == null ? o : o[k]), DB.settings);
    return '<label class="f"><span>' + label + '</span><textarea rows="' + (rows || 4) + '" data-c="set" data-p="' + path + '">' + esc(v == null ? '' : v) + '</textarea></label>' + (hint ? '<p class="mute" style="margin:-6px 0 8px">' + hint + '</p>' : '');
  }
  const STABS = [['me', 'පුද්ගලික'], ['pay', 'අනුපාත / නීති'], ['lim', 'සීමා'], ['hol', 'PUBLIC HOLIDAYS'], ['lv', 'නිවාඩු'], ['app', 'ඇප්']];
  function renderSettings() {
    const S = DB.settings, st = view.st || 'me';
    const h0 = renderSettings0();
    if (S.locked && typeof S.locked === 'object') S.locked = !!(S.locked.me || S.locked.pay); /* migrate older flag */
    const grp = grpOf(st); const lk = curLocked(st);
    const i = h0.indexOf('</div>') + 6; /* after the tab strip */
    const strip = h0.slice(0, i), full = h0.slice(i), oi = full.indexOf('<!--OUT-->'), body = oi < 0 ? full : full.slice(0, oi), outside = oi < 0 ? '' : full.slice(oi + 10);
    const ybm = body.match(/<!--YB-->([\s\S]*?)<!--\/YB-->/); const yb = ybm ? ybm[1] : '';
    const banner = lk ? '<div style="margin-bottom:12px"><button class="btn alt block" id="unlockBtn" data-a="unlock">🔒 ' + lg('CHANGE SETTINGS', 'Edit settings') + '</button></div>' : '';
    const idx = STABS.findIndex((x) => x[0] === st);
    const arrows = '<div class="row" style="gap:10px;margin-top:10px">' + (false ? '<button class="btn alt" style="flex:1;font-size:22px" data-a="snav" data-d="-1">◀</button>' : '<span style="flex:1"></span>') +
      (false ? '<button class="btn alt" style="flex:1;font-size:22px" data-a="snav" data-d="1">▶</button>' : '<span style="flex:1"></span>') + '</div>';
    const save = (lk || grp === 'app') ? '' : '<button class="btn gold block" id="saveBtn" data-a="savenext">SAVE</button>';
    const helpLn = st === 'me' ? '<p class="mute" style="margin:0 0 10px">' + '<button type="button" data-a="helplens" style="background:none;border:0;padding:0;color:var(--gold,#b8860b);font:inherit;font-weight:700;text-decoration:underline">විස්තර සඳහා උදව් පිටුව බලන්න ➜</button>' + '</p>' : '';
    const ov = lk ? '<div data-a="lockedtap" style="position:absolute;inset:0;z-index:5"></div>' : '';
    return strip + banner + yb + '<div style="position:relative">' + ov + '<fieldset ' + (lk ? 'disabled' : '') + ' style="border:0;padding:0;margin:0;min-width:0">' + body.replace(/<!--YB-->[\s\S]*?<!--\/YB-->/, '') + '</fieldset></div>' + helpLn + outside + save + arrows;
  }
  let DESIGS = ['රාජ්‍ය සෞඛ්‍ය කළමනාකරණ සහකාර', 'සංවර්ධන නිලධාරී'];
  let STATIONS = [STATION];
  function applyCfg(c) {
    if (!c) return;
    if (Array.isArray(c.designations) && c.designations.length) DESIGS = c.designations.map(String);
    if (Array.isArray(c.stations) && c.stations.length) STATIONS = c.stations.map(String);
    if (typeof c.welcome === 'string' && c.welcome.trim()) NOTE_SI = esc(c.welcome.trim()).replace(/\n/g, '<br>');
  }
  try { applyCfg(JSON.parse(localStorage.getItem('ot.cfg'))); } catch (e) { /* ignore */ }
  async function loadCfg() {
    try {
      const r = await fetch((IS_APK ? APK_BASE : '') + 'config.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return; const j = await r.json();
      localStorage.setItem('ot.cfg', JSON.stringify(j)); applyCfg(j);
    } catch (e) { /* offline: keep saved list */ }
  }
  function apptField() {
    if (DB.settings.appointDate && !view.apptEdit) return '<div class="f" data-p="appointDate"><span>' + lg('ස්ථිර මුල් පත්වීමේ දිනය', 'Date of first permanent appointment') + '</span><button type="button" class="btn alt block" style="text-align:left;font-weight:600" data-a="apptedit">' + DB.settings.appointDate.replace(/-/g, '.') + ' &nbsp;✎</button></div>';
    const S = DB.settings, Y = new Date().getFullYear(), cur = S.appointDate ? S.appointDate.split('-').map(Number) : [0, 0, 0], t = view.apptTmp || {};
    const y = cur[0] || t.y || 0, m = cur[1] || t.m || 0, d = cur[2] || t.d || 0;
    let ys = '<option value="">' + lg('වර්ෂය', 'Year') + '</option>'; for (let i = Y; i >= Y - 45; i--) ys += '<option value="' + i + '"' + (i === y ? ' selected' : '') + '>' + i + '</option>';
    let ms = '<option value="">' + lg('මාසය', 'Month') + '</option>'; MONTHS_SI.forEach((n, i) => { ms += '<option value="' + (i + 1) + '"' + (i + 1 === m ? ' selected' : '') + '>' + n + '</option>'; });
    let ds = '<option value="">' + lg('දිනය', 'Day') + '</option>'; for (let i = 1; i <= 31; i++) ds += '<option value="' + i + '"' + (i === d ? ' selected' : '') + '>' + pad(i) + '</option>';
    return '<div class="f" data-p="appointDate"><span>' + lg('ස්ථිර මුල් පත්වීමේ දිනය', 'Date of first permanent appointment') + '</span><div class="row" style="gap:6px"><select data-c="appt" data-k="y" style="width:88px">' + ys + '</select><select data-c="appt" data-k="m" style="flex:1;min-width:0">' + ms + '</select><select data-c="appt" data-k="d" style="width:70px">' + ds + '</select></div><div class="mute" id="apptShow" style="margin-top:4px">' + (S.appointDate ? S.appointDate.replace(/-/g, '.') : '') + '</div></div>';
  }
  function desigField() {
    const d = DB.settings.designation || '', known = DESIGS.indexOf(d) >= 0, other = !known && d !== '';
    let o = '<label class="f"><span>' + lg('තනතුර', 'Designation') + '</span><select data-c="desig"><option value=""' + (d === '' ? ' selected' : '') + '>' + lg('තෝරන්න', 'Select') + '</option>';
    DESIGS.forEach((x) => { o += '<option' + (x === d ? ' selected' : '') + ' value="' + x + '">' + x + '</option>'; });
    o += '<option value="__o"' + (other ? ' selected' : '') + '>' + lg('වෙනත්', 'Other') + '</option></select></label>';
    return o + '<div id="desOther" style="display:' + (other ? 'block' : 'none') + '">' + fld(lg('වෙනත් තනතුර ටයිප් කරන්න', 'Type your designation'), 'designation', 'text') + '</div>';
  }
  function goField(path, msgText) {
    if (view.tab === 'help' && !DB.settings.guideDone) view.guide = true;
    if (view.tab === 'settings' && guardLeave()) return;
    closeSheet(); view.tab = 'settings'; view.st = 'me'; render();
    if (msgText) toast(msgText, true);
    focusField(path);
  }
  function focusField(path) {
    const el = path === 'designation' ? document.querySelector('[data-c=desig]') : document.querySelector('[data-p="' + path + '"]');
    const card = (path === 'payUnit' || path === 'subjectCode' || path === 'workDesc') ? document.getElementById('v35card') : null;
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (el) { if (!card) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.style.outline = '3px solid #dc2626'; setTimeout(() => { el.style.outline = ''; }, 2500); } else if (!card) window.scrollTo(0, 0);
  }
  const FLD_LBL = { name: 'නම', designation: 'තනතුර', baseSalary: 'මූලික වැටුප', salaryNo: 'වැටුප් අංකය', workDesc: 'අතිකාල රාජකාරි විස්තරය', payUnit: 'ගෙවීම් ශාඛාව', appointDate: 'ස්ථිර මුල් පත්වීමේ දිනය' };
  const REQ_ME = ['name', 'designation', 'salaryNo', 'baseSalary'];
  function missingFields(list) {
    const S = DB.settings;
    return list.filter((k) => (k === 'baseSalary' ? !(Number(S.baseSalary) || S.otRate) : !String(S[k] || '').trim()));
  }
  function requireFields(list, first) {
    const miss = missingFields(list); if (!miss.length) return false;
    goField(miss[0], (first ? 'පළමුව මූලික තොරතුරු ඇතුළත් කරන්න: ' : 'වවුචරය සැකසීමට පළමුව ඇතුළත් කරන්න: ') + miss.map((k) => FLD_LBL[k]).join(', '));
    return true;
  }
  function goProfile() { goField(missingFields(REQ_ME)[0] || 'name', ''); }
  /* ---- days with no record at all (every past day needs a record or an explicit OFF/leave confirmation) ---- */
  function unrecStart() {
    const ks = Object.keys(DB.entries).filter((k) => DB.entries[k]).sort(); if (!ks.length) return null;
    const cf = DB.settings.confirmFrom || (DB.settings.confirmFrom = todayStr().slice(0, 8) + '01');
    return ks[0] > cf ? ks[0] : cf;
  }
  function unrecorded(fromDs, toDs) {
    const st = unrecStart(); if (!st) return [];
    const t = todayStr(); let a = fromDs > st ? fromDs : st; const lastOk = OT.addDays(t, -1); let b = toDs < lastOk ? toDs : lastOk;
    const out = []; let g = 0;
    for (let d = a; d <= b && g++ < 400; d = OT.addDays(d, 1)) {
      if (DB.entries[d]) continue;
      { const lg1 = lvLogOf(d); if (lg1 && logDays(lg1).some((q) => q.d === d)) continue; }
      const pv = DB.entries[OT.addDays(d, -1)]; if (pv && pv.status === 'worked' && pv.overnight) continue;
      out.push(d);
    }
    return out;
  }
  function needProfile() { return requireFields(REQ_ME, true); }
  function v35Guard() {
    const miss = missingFields(['name', 'designation', 'baseSalary', 'salaryNo', 'workDesc', 'payUnit']); if (!miss.length) return false;
    A.closeVoucher(); goField(miss[0], 'වවුචරය සේව් / ෂෙයාර් / මුද්‍රණය කිරීමට පෙර SETTINGS → පුද්ගලික හි පහත තොරතුරු ඇතුළත් කරන්න: ' + miss.map((k) => FLD_LBL[k]).join(', ')); return true;
  }
  function capGuard() {
    if (!(view.tab === 'settings' && view.capDirty)) return false;
    const b = document.querySelector('[data-a=addcap]');
    if (b) { b.scrollIntoView({ behavior: 'smooth', block: 'center' }); b.style.outline = '4px solid #dc2626'; setTimeout(() => { b.style.outline = ''; }, 1500); }
    toast(lg('වෙනස්කම් SAVE කරන්න.', 'Press "Save limit" to save the limit first'), true);
    return true;
  }

  /* ---------- leave ledger: DB.leave = { types:{date:'c'|'v'|'o'}, log:[{d,amt,t}], prev:[{y,c,v}] } ---------- */
  const LV = () => { const L = DB.leave = DB.leave || {}; L.types = L.types || {}; L.lieu = L.lieu || {}; L.log = (L.log || []).map((x) => (x.from ? x : { from: x.d, to: x.d, sh: x.amt === 0.5, eh: false, t: x.t })); L.prev = L.prev || []; L.yearOk = L.yearOk || {}; return L; };
  function logDays(x) {
    const H0 = H(), days = [];
    for (let d = x.from; d <= x.to; d = OT.addDays(d, 1)) if (OT.dayTypeOf(d, H0) === 'weekday') days.push(d);
    return days.map((d, i) => {
      let amt = 1, side = '';
      if (days.length === 1) { if (x.sh) { amt = 0.5; side = 'pm'; } else if (x.eh) { amt = 0.5; side = 'am'; } }
      else { if (i === 0 && x.sh) { amt = 0.5; side = 'pm'; } if (i === days.length - 1 && x.eh) { amt = 0.5; side = 'am'; } }
      return { d, amt, side, t: x.t || '' };
    });
  }
  const lvLogOf = (d) => LV().log.find((x) => d >= x.from && d <= x.to);
  const lvTypeOf = (d) => LV().types[d] || (lvLogOf(d) || {}).t || '';
  function dateSel(id, val, yrs, opt) {
    const [y, m, d] = val.split('-').map(Number), now = new Date(), Y = now.getFullYear(), st = 'flex:1;min-width:0';
    yrs = yrs || [Y];
    const cur = yrs.length === 1 && yrs[0] === Y;
    let ms = opt ? '<option value="" selected>— (සිට දිනයම පමණි)</option>' : '';
    MONTHS_SI.forEach((n, i) => { if (cur && i > now.getMonth()) return; ms += '<option value="' + (i + 1) + '"' + (!opt && i + 1 === m ? ' selected' : '') + '>' + n + '</option>'; });
    const ys = yrs.length > 1 ? '<select id="' + id + 'Y" style="width:84px">' + yrs.map((i) => '<option value="' + i + '"' + (i === y ? ' selected' : '') + '>' + i + '</option>').join('') + '</select>' : '<span style="align-self:center;font-weight:700"><input type="hidden" id="' + id + 'Y" value="' + yrs[0] + '">' + yrs[0] + '</span>';
    return '<div class="row" style="gap:6px;align-items:center">' + ys + '<select id="' + id + 'M" style="' + st + '">' + ms + '</select><button type="button" class="tbtn" id="b_' + id + 'D" data-a="dpsel" data-id="' + id + '" style="width:64px">' + d + '</button><input type="hidden" id="' + id + 'D" value="' + d + '"></div>';
  }
  function dateVal(id) {
    if (!document.getElementById(id + 'M').value) return '-';
    const y = +document.getElementById(id + 'Y').value, m = +document.getElementById(id + 'M').value, d = +document.getElementById(id + 'D').value;
    const t = new Date(y, m - 1, d); if (!d || t.getMonth() !== m - 1 || t > new Date()) return '';
    return y + '-' + pad(m) + '-' + pad(d);
  }
  function lvInit() { const L = LV(); if (!L.lieuSince) { L.lieuSince = todayStr(); save(); } }
  const lvSfx = (d) => { const t = lvTypeOf(d); return t && LVN[t] ? ' (' + LVN[t] + ')' : ''; };
  const LVN = { c: 'අනියම්', v: 'විවේක', p: 'පසුගිය වසරේ ඉතිරි විවේක', o: 'රාජකාරි', l: 'හිලව්', q: 'ඉකුත් නිවාඩු' };
  const LVT = ['c', 'v', 'p', 'o', 'l', 'q'];
  const lvSel = (d, t, extra) => '<select data-c="lvtype" data-d="' + d + '" style="' + (extra || '') + '"><option value=""' + (t ? '' : ' selected') + '>' + (t ? '—' : 'තෝරා නැත') + '</option>' + LVT.map((k) => '<option value="' + k + '"' + (t === k ? ' selected' : '') + '>' + LVN[k] + '</option>').join('') + '</select>';
  function halfSide(r) {
    const sd = r.res.leaveSide; if (sd === 'am' || sd === 'pm') return sd;
    const e = DB.entries[r.date]; if (!e || !e.in || !e.out || e.overnight) return '';
    if (e.out <= '14:00') return 'pm'; if (e.in >= '12:00') return 'am'; return '';
  }
  function leaveItems(Y) {
    const items = [], L = LV(), H0 = H(), logInfo = {};
    L.log.forEach((x) => logDays(x).forEach((it) => { logInfo[it.d] = it; }));
    for (let m = 1; m <= 12; m++) {
      const mk = Y + '-' + String(m).padStart(2, '0');
      if (!Object.keys(DB.entries).some((d) => d.slice(0, 7) === mk)) continue;
      OT.summarize(mk, DB.entries, DB.settings, H0).rows.forEach((r) => {
        const amt = (r.res.kind === 'leave' || r.res.leave === 'full') ? 1 : (r.res.leave === 'half' ? 0.5 : 0);
        if (amt) items.push({ d: r.date, amt, t: lvTypeOf(r.date), side: (logInfo[r.date] || {}).side || (amt === 0.5 ? halfSide(r) : ''), auto: true, late: !!r.res.lateHalf, lieu: L.lieu[r.date] || '' });
      });
    }
    Object.keys(logInfo).forEach((d) => { if (d.slice(0, 4) === String(Y) && !DB.entries[d]) items.push({ d, amt: logInfo[d].amt, t: lvTypeOf(d), side: logInfo[d].side, auto: false, lieu: L.lieu[d] || '' }); });
    items.sort((a, b) => (a.d < b.d ? -1 : 1));
    return items;
  }
  function firstWorkDay(Y) { let d = Y + '-01-01'; while (OT.dayTypeOf(d, H()) !== 'weekday') d = OT.addDays(d, 1); return d; }
  function prevAvail(Y) { const r = pastRows(Y).find((q) => q.y === Y - 1); return r ? Math.max(0, 24 - r.v) : 0; }
  function lvViol(Y) { const k = leaveCore(Y), pa = prevAvail(Y); return { y: Y, cEx: Math.max(0, k.cRaw - 21), vEx: Math.max(0, k.vRaw - 24), pEx: Math.max(0, k.pUsed - pa), j: k.jBad, cLeft: Math.max(0, 21 - k.cRaw), vLeft: 24 - k.vRaw, pa: Math.max(0, pa - k.pUsed) }; }
  const lvSnap = (ys) => ys.map(lvViol);
  const lvWorse = (b, a) => a.some((x, i) => x.cEx > b[i].cEx || x.vEx > b[i].vEx || x.pEx > b[i].pEx || x.j.some((d) => b[i].j.indexOf(d) < 0));
  let lvGp = null;
  function lvGuard(dates, mutate, rollback, done) {
    const L = LV(), ys = Array.from(new Set(dates.map((d) => +d.slice(0, 4)))), snap = JSON.stringify({ t: L.types, l: L.log, u: L.lieu });
    const before = lvSnap(ys); mutate();
    if (!lvWorse(before, lvSnap(ys))) { done(); return; }
    lvGp = { ys, before, snap, rollback, done, dates: dates.slice() }; lvFixShow();
  }
  function lvFixShow() {
    const g = lvGp, L = LV(), now = lvSnap(g.ys), worse = lvWorse(g.before, now), msgs = [];
    now.forEach((x, i) => { const b = g.before[i];
      if (x.cEx > b.cEx) msgs.push('අනියම් නිවාඩු 21 ඉවරයි (' + x.y + '). මෙම නිවාඩුවේ වර්ගය වෙනස් කරන්න, නැත්නම් කලින් ගත් නිවාඩුවක වර්ගය වෙනස් කරන්න.');
      if (x.vEx > b.vEx) msgs.push('විවේක නිවාඩු 24 ඉක්මවයි (' + x.y + '). අනියම් නිවාඩු ඉතිරි නම් (දින 6කට වැඩි අඛණ්ඩ නොවන) අනියම් ලෙස ගන්න, නැත්නම් කලින් ගත් විවේකයක් අනියම් කරන්න, නැතහොත් "පසුගිය වසරේ ඉතිරි විවේක" ලෙස ගන්න.');
      if (x.pEx > b.pEx) msgs.push('පසුගිය වසරේ (' + (x.y - 1) + ') ඉතිරි විවේක ප්‍රමාණවත් නැත. ඒ වසරේ නිවාඩු ඉකුත් නිවාඩු වගුවේ (SETTINGS → නිවාඩු) ඇතුළත් කර ඇත්දැයි බලන්න.');
      if (x.j.some((d) => b.j.indexOf(d) < 0)) msgs.push('වසරේ පළමු රාජකාරි දිනය (' + x.j[0].replace(/-/g, '.') + ') උදේ වරුවට නිවාඩු ගත හැක්කේ පසුගිය වසරේ ඉතිරි විවේකයෙන් පමණි (රාජකාරි / හිලව් / ඉකුත් නිවාඩු හැර). හවස් වරුවට පමණක් අනියම් / විවේක ගත හැක.');
    });
    const sel = (d) => '<select data-c="lvfix" data-d="' + d + '" style="width:150px">' + '<option value="">තෝරා නැත</option>' + LVT.map((k) => '<option value="' + k + '"' + (lvTypeOf(d) === k ? ' selected' : '') + '>' + LVN[k] + '</option>').join('') + '</select>';
    const md = (d) => d.replace(/-/g, '.');
    const pend = g.dates.slice().sort().map((d) => '<div class="row sb" style="gap:8px;align-items:center;padding:5px 0;border-top:1px solid var(--line)"><span><b>' + md(d) + '</b></span>' + sel(d) + '</div>').join('');
    const old = []; g.ys.forEach((y) => leaveItems(y).forEach((x) => { if (g.dates.indexOf(x.d) < 0 && (x.t === 'c' || x.t === 'v')) old.push(x); }));
    const oldH = old.map((x) => '<div class="row sb" style="gap:8px;align-items:center;padding:5px 0;border-top:1px solid var(--line)"><span><b>' + md(x.d) + '</b> · ' + fmtL(x.amt) + '</span>' + sel(x.d) + '</div>').join('');
    const info = now.map((x) => x.y + ' → අනියම් ඉතිරි: <b>' + fmtL(Math.max(0, x.cLeft)) + '</b> · විවේක ඉතිරි: <b>' + fmtL(Math.max(0, x.vLeft)) + '</b> · පසුගිය වසරේ ඉතිරි විවේක: <b>' + fmtL(x.pa) + '</b>').join('<br>');
    let m = document.getElementById('lvfix'); if (!m) { m = document.createElement('div'); m.id = 'lvfix'; m.style.cssText = 'position:fixed;inset:0;z-index:95;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px'; document.body.appendChild(m); }
    m.innerHTML = '<div style="background:var(--card);color:var(--ink);border-radius:18px;padding:14px;width:100%;max-width:380px;max-height:90vh;overflow:auto">' +
      (worse ? '<div style="color:#b3261e;font-weight:700;margin-bottom:8px">' + msgs.map(esc).join('<br><br>') + '</div>' : '<div style="color:#15803d;font-weight:700;margin-bottom:8px">✓ දැන් සීමා ඉක්මවීමක් නැත. SAVE කරන්න.</div>') +
      '<div class="mute" style="font-size:12px;margin-bottom:8px">' + info + '</div>' +
      '<b>මෙම නිවාඩුව</b>' + pend +
      '<button class="btn alt block" style="margin:8px 0" data-a="lvfixauto">🔀 ස්වයංක්‍රීයව බෙදන්න (අනියම් → විවේක → පසුගිය වසරේ ඉතිරි)</button>' +
      (oldH ? '<b>කලින් ගත් නිවාඩු (වර්ගය වෙනස් කළ හැක)</b>' + oldH : '') +
      '<div class="row" style="gap:8px;margin-top:12px"><button class="btn gold" style="flex:1' + (worse ? ';opacity:.4' : '') + '" data-a="lvfixok"' + (worse ? ' disabled' : '') + '>SAVE</button><button class="btn alt" style="flex:1" data-a="lvfixno">CANCEL</button></div></div>';
  }
  function leaveCore(Y) {
    const items = leaveItems(Y), H0 = H();
    const wk = items.filter((x) => x.t !== 'o' && x.t !== 'l' && x.t !== 'p' && x.t !== 'q' && OT.dayTypeOf(x.d, H0) === 'weekday');
    const runs = []; let cur = [];
    wk.forEach((x) => {
      if (cur.length) { let n = OT.addDays(cur[cur.length - 1].d, 1); while (OT.dayTypeOf(n, H0) !== 'weekday' && n < x.d) n = OT.addDays(n, 1); if (n === x.d) { cur.push(x); return; } runs.push(cur); }
      cur = [x];
    });
    if (cur.length) runs.push(cur);
    runs.forEach((r) => { if (r.reduce((s, x) => s + x.amt, 0) > 6) r.forEach((x) => { x.forceV = true; }); });
    let c = 0, v = 0, o = 0, unset = 0, pUsed = 0;
    items.forEach((x) => { if (x.t === 'p') { pUsed += x.amt; o += x.amt; } else if (x.t === 'o' || x.t === 'l' || x.t === 'q') o += x.amt; else if (!x.t) unset += x.amt; else if (x.forceV || x.t === 'v') v += x.amt; else c += x.amt; });
    const cRaw = c, vRaw = v, cE = Math.min(c, 21), spill = c - cE; v += spill;
    const fw = firstWorkDay(Y), ap = DB.settings.appointDate;
    const jBad = (ap && ap.slice(0, 4) === String(Y) && ap > fw) ? [] : items.filter((x) => x.d === fw && (x.t === 'c' || x.t === 'v') && !(x.amt === 0.5 && x.side === 'pm')).map((x) => x.d);
    return { items, cRaw, vRaw, pUsed, jBad, c: cE, spill, v, o, unset, cLeft: 21 - cE, vLeft: 24 - v, forced: items.some((x) => x.forceV), prevLeft: 0 };
  }
  function firstYM() {
    const L = LV(), c = [];
    Object.keys(DB.entries).forEach((d) => c.push(d.slice(0, 7)));
    L.log.forEach((x) => c.push(x.from.slice(0, 7)));
    return c.length ? c.sort()[0] : '';
  }
  function needsConfirm(y) {
    const L = LV(); if (L.yearOk[y] === true || L.prev.some((q) => +q.y === y)) return false;
    const f = firstYM(); if (!f || +f.slice(0, 4) !== y || +f.slice(5, 7) <= 1) return false;
    const ap = DB.settings.appointDate; if (ap && ap.slice(0, 4) === String(y) && ap.slice(0, 7) >= f) return false;
    return true;
  }
  function yearCard() {
    if (view.yrLater) return '';
    const y = pastRows(new Date().getFullYear()).filter((r) => r.unc).map((r) => r.y)[0]; if (!y) return '';
    return '<div class="card" style="border:2px solid var(--gold,#e8b53a)"><b>' + y + ' ට නිවාඩු සම්පූර්ණයෙන් ඇතුළත් කළාද?</b><p class="mute" style="margin:6px 0">ජනවාරි සිට ඔබ ගත් සියලු නිවාඩු ඇතුළත් කර ඇත්නම් "ඔව්" තෝරන්න. එවිට මේ වසර ඉතිරි විවේක ගණනයට ගනී.</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn gold sm" data-a="yrok" data-y="' + y + '">ඔව්</button><button class="btn alt sm" data-a="yrfix">නැහැ, ඇතුළත් කරන්න</button><button class="btn alt sm" data-a="yrlater">පසුව</button></div></div>';
  }
  function pastRows(limY) {
    const L = LV(), ys = new Set(), man = {};
    Object.keys(DB.entries).forEach((d) => ys.add(+d.slice(0, 4)));
    L.log.forEach((x) => { ys.add(+x.from.slice(0, 4)); ys.add(+x.to.slice(0, 4)); });
    L.prev.forEach((p) => { if (+p.y > 0) { man[+p.y] = p; ys.add(+p.y); } });
    const out = [];
    Array.from(ys).filter((y) => y && y < limY).sort((a, b) => a - b).forEach((y) => {
      const k = leaveCore(y), m = man[y];
      const pAdd = leaveCore(y + 1).pUsed, live = y + 1 >= limY;
      if (k.items.length || !m) out.push({ y, c: k.c, v: k.v, pAdd, live, auto: true, unc: needsConfirm(y) });
      else out.push({ y, c: +m.c || 0, v: +m.v || 0, pAdd, live, auto: false });
    });
    return out;
  }
  function leaveCalc(Y) {
    const k = leaveCore(Y);
    k.prevLeft = pastRows(Y).filter((r) => !r.unc).reduce((q, r) => q + Math.max(0, 24 - r.v - r.pAdd), 0);
    return k;
  }
  function minYM() {
    const c = [], S = DB.settings, L = LV();
    if (S.appointDate) c.push(S.appointDate.slice(0, 7));
    Object.keys(DB.entries).forEach((d) => c.push(d.slice(0, 7)));
    L.log.forEach((x) => c.push(x.from.slice(0, 7)));
    return c.length ? c.sort()[0] : '';
  }
  function leaveSection() {
    const L = LV();
    let h = '<div class="card"><h2>ඇප් එක භාවිතා කිරීමට පෙර ගත් නිවාඩු</h2><p class="mute" style="margin-top:0">මේ වසරේ ඇප් එක භාවිතා කිරීමට පෙර ගත් නිවාඩු මෙතනින් එක් කරන්න. එක් දවසක් හෝ වරුවක් නම් "සිට" පමණක් ඇතුළත් කරන්න; දින කිහිපයක් එක දිගට ගත්තා නම් "දක්වා" දිනයත් ඇතුළත් කරන්න. සෙනසුරාදා, ඉරිදා, ර.ප්‍ර.නි. ස්වයංක්‍රීයව ඉවත් වේ.</p>' +
      (L.log.length ? L.log.slice().sort((a, b) => (a.from < b.from ? -1 : 1)).map((x) => { const n = logDays(x).reduce((q, i) => q + i.amt, 0); return '<div class="row" style="gap:6px;margin-bottom:8px;align-items:center"><div style="flex:1;min-width:0"><b>' + x.from.slice(5).replace('-', '.') + (x.to !== x.from ? ' – ' + x.to.slice(5).replace('-', '.') : '') + '</b><br><small class="mute">' + (fmtL(n) || '0') + ' ' + (n === 1 ? 'දවස' : 'දින') + (x.sh ? ' · පළමු දවසේ හවස් වරුව' : '') + (x.eh ? ' · අවසන් දවසේ උදේ වරුව' : '') + '</small></div>' + lvSel(x.from, x.t, 'width:110px').replace('data-c="lvtype"', 'data-c="lvtype" data-log="1"') + '<button class="btn alt sm" data-a="lvdel" data-d="' + x.from + '">✕</button></div>'; }).join('') : '') +
      '<div class="f"><span>සිට</span>' + dateSel('lvFrom', todayStr()) + '</div>' +
      '<div class="f"><span>දක්වා (එක් දවසක් හෝ වරුවක් නම් හිස්ව තබන්න)</span>' + dateSel('lvTo', todayStr(), null, true) + '</div>' +
      '<label class="sw"><input type="checkbox" id="lvSh"><span>පළමු දවසේ හවස් වරුව පමණි (උදේ සේවයේ, හවස නිවාඩු)</span></label>' +
      '<label class="sw"><input type="checkbox" id="lvEh"><span>අවසන් දවසේ උදේ වරුව පමණි (උදේ නිවාඩු, හවස සේවයේ)</span></label>' +
      '<label class="f"><span>වර්ගය</span><select id="lvType"><option value="c">අනියම්</option><option value="v">විවේක</option><option value="p">පසුගිය වසරේ ඉතිරි විවේක</option><option value="o">රාජකාරි</option><option value="l">හිලව්</option><option value="q">ඉකුත් නිවාඩු</option></select></label>' +
      '<button class="btn alt block" data-a="lvadd">+ නිවාඩුවක් එක් කරන්න</button></div>';
    h += '<div class="card"><h2>හිලව් නිවාඩු සඳහා ඉතිරි කරගත් දින</h2><p class="mute" style="margin-top:0">ඇප් එක භාවිතා කිරීමට පෙර හිලව් නිවාඩු වෙනුවෙන් ඉතිරි කරගත් සෙනසුරාදා / ඉරිදා / ර.ප්‍ර.නි. දින මෙතැනින් එක් කරන්න.</p>' +
      (L.lieuLog || []).slice().sort((a, b) => (a.d < b.d ? -1 : 1)).map((x) => '<div class="row" style="gap:6px;margin-bottom:8px;align-items:center"><div style="flex:1"><b>' + x.d.replace(/-/g, '.') + '</b> ' + DAYS_S[wd(x.d)] + '</div><button class="btn alt sm" data-a="lvldel" data-d="' + x.d + '">✕</button></div>').join('') +
      '<div class="f"><span>දිනය</span>' + dateSel('lvlDate', todayStr(), [new Date().getFullYear() - 1, new Date().getFullYear()]) + '</div><button class="btn alt block" data-a="lvladd">+ දිනයක් එක් කරන්න</button></div>';
    h += '<div class="card"><h2>පසුගිය වර්ෂවල ගත් නිවාඩු</h2><p class="mute" style="margin-top:0">අනිවාර්ය නැත.</p>' +
      (L.prev.length ? '<div class="row" style="gap:6px;margin-bottom:4px"><span class="mute" style="flex:1">වර්ෂය</span><span class="mute" style="flex:1">අනියම්</span><span class="mute" style="flex:1">විවේක</span><span style="width:40px"></span></div>' : '') +
      L.prev.map((p, i) => '<div class="row" style="gap:6px;margin-bottom:6px"><input type="number" style="flex:1;min-width:0" value="' + esc(p.y) + '" data-c="lvprev" data-i="' + i + '" data-f="y"><input type="number" step="0.5" style="flex:1;min-width:0" value="' + esc(p.c) + '" data-c="lvprev" data-i="' + i + '" data-f="c"><input type="number" step="0.5" style="flex:1;min-width:0" value="' + esc(p.v) + '" data-c="lvprev" data-i="' + i + '" data-f="v"><button class="btn alt sm" data-a="lvprevdel" data-i="' + i + '">✕</button></div>').join('') +
      '<button class="btn alt sm" data-a="lvprevadd">+ වර්ෂයක් එක් කරන්න</button></div>';
    return h;
  }
  function leaveTableHtml(Y0) {
    const Y = Y0, k = leaveCalc(Y), H0 = H();
    const pmn = LV().prev.find((q) => +q.y === Y), manual = !!(pmn && Y < new Date().getFullYear() && !k.items.length);
    const grp = [];
    const nextWd = (a, b) => { let n = OT.addDays(a, 1); while (OT.dayTypeOf(n, H0) !== 'weekday' && n < b) n = OT.addDays(n, 1); return n === b; };
    k.items.forEach((x) => {
      const et = x.forceV ? 'v' : (x.t || '?');
      const g = grp[grp.length - 1];
      if (g && !g.closed && g.et === et && g.last.lieu === x.lieu && nextWd(g.last.d, x.d) && (g.last.amt === 1 || (g.items.length === 1 && g.last.side === 'pm')) && (x.amt === 1 || x.side === 'am')) { g.items.push(x); g.last = x; if (x.amt !== 1) g.closed = true; return; }
      grp.push({ et, items: [x], last: x });
    });
    const md = (d) => d.slice(5).replace('-', '.');
    const cell = 'border:1px solid var(--line);padding:5px 3px;text-align:center;font-size:12px';
    let t = '<table style="border-collapse:collapse;width:100%;table-layout:fixed"><thead><tr style="background:var(--card)"><th style="' + cell + '" colspan="2">දිනය</th><th style="' + cell + ';width:15%" rowspan="2">අනියම්</th><th style="' + cell + ';width:15%" rowspan="2">විවේක</th><th style="' + cell + ';width:15%" rowspan="2">වෙනත්</th><th style="' + cell + ';width:25%" rowspan="2">විස්තරය</th></tr><tr style="background:var(--card)"><th style="' + cell + '">සිට</th><th style="' + cell + '">දක්වා</th></tr></thead><tbody>';
    const hb = (x) => x.amt !== 0.5 ? '' : (x.side === 'am' ? ';background:linear-gradient(to bottom,rgba(245,158,11,.6) 50%,transparent 50%)' : x.side === 'pm' ? ';background:linear-gradient(to bottom,transparent 50%,rgba(37,99,235,.5) 50%)' : ';background:rgba(147,51,234,.4)');
    grp.forEach((g) => {
      const n = g.items.reduce((s, x) => s + x.amt, 0), f = g.items[0], desc = [];
      if (g.et === 'p') desc.push(String(+f.d.slice(0, 4) - 1)); else if (g.et === 'q') desc.push('ඉකුත් නිවාඩු'); else if (g.et === 'o') desc.push('D/L'); else if (g.et === 'l') desc.push('L/L' + (f.lieu ? ' (' + f.lieu.replace(/-/g, '.') + ')' : '')); else if (g.et === '?') desc.push('<span style="color:#d97706;font-weight:600">' + fmtL(n) + ' - වර්ගය ?</span>');
      if (g.items.some((x) => x.late)) desc.push('ප්‍රමාද');
      t += '<tr data-a="lvgrp" data-days="' + g.items.map((x) => x.d + ':' + x.amt).join(',') + '" style="cursor:pointer"><td style="' + cell + hb(f) + '">' + md(f.d) + '</td><td style="' + cell + (g.items.length > 1 ? hb(g.last) : '') + '">' + (g.items.length > 1 ? md(g.last.d) : '') + '</td><td style="' + cell + '">' + (g.et === 'c' ? fmtL(n) : '') + '</td><td style="' + cell + '">' + (g.et === 'v' ? fmtL(n) : '') + '</td><td style="' + cell + '">' + (g.et === 'o' || g.et === 'l' || g.et === 'p' || g.et === 'q' ? fmtL(n) : '') + '</td><td style="' + cell + ';text-align:left;font-size:11px">' + desc.join(' · ') + '</td></tr>';
    });
    if (!grp.length && !manual) t += '<tr><td style="' + cell + '" colspan="6">නිවාඩු සටහන් නැත.</td></tr>';
    t += '<tr><td style="' + cell + ';font-weight:700" colspan="2">එකතුව</td><td style="' + cell + ';color:#dc2626;font-weight:700">' + (fmtL(k.c) || '0') + '</td><td style="' + cell + ';color:#dc2626;font-weight:700">' + (fmtL(k.v) || '0') + '</td><td style="' + cell + '">' + (fmtL(k.o) || '0') + '</td><td style="' + cell + '"></td></tr>' +
      '<tr><td style="' + cell + '" colspan="2">ඉතිරි (21 / 24)</td><td style="' + cell + '">' + (fmtL(k.cLeft) || '0') + '</td><td style="' + cell + '">' + (k.vLeft < 0 ? '-' : '') + (fmtL(Math.abs(k.vLeft)) || '0') + '</td><td style="' + cell + '"></td><td style="' + cell + '"></td></tr></tbody></table>';
    if (manual) {
      const mc = 'border:1px solid var(--line);padding:8px 4px;text-align:center;font-size:14px';
      t = '<div class="mute" style="margin-bottom:6px;font-size:12px">SETTINGS හි ඇතුළත් කළ ගණන</div><table style="border-collapse:collapse;width:100%;table-layout:fixed"><thead><tr style="background:var(--card)"><th style="' + mc + '">අනියම්</th><th style="' + mc + '">විවේක</th><th style="' + mc + ';color:#2563eb">ඉතිරි විවේක</th></tr></thead><tbody><tr><td style="' + mc + ';font-weight:700">' + (fmtL(+pmn.c) || '0') + '</td><td style="' + mc + ';font-weight:700">' + (fmtL(+pmn.v) || '0') + '</td><td style="' + mc + ';font-weight:700;color:#2563eb">' + (fmtL(Math.max(0, 24 - (+pmn.v || 0))) || '0') + '</td></tr></tbody></table>';
      return '<div class="row sb" style="margin-bottom:10px;gap:6px"><span></span><div class="row" style="gap:8px;align-items:center"><button class="btn alt sm" data-a="lvypg" data-d="-1"' + (minYM() && Y <= +minYM().slice(0, 4) ? ' disabled style="opacity:.35"' : '') + '>‹</button><b style="font-size:17px">' + Y + '</b><button class="btn alt sm" data-a="lvypg" data-d="1">›</button></div></div>' + t;
    }
    return '<div class="row sb" style="margin-bottom:10px;gap:6px"><span></span><div class="row" style="gap:8px;align-items:center"><button class="btn alt sm" data-a="lvypg" data-d="-1"' + (minYM() && Y <= +minYM().slice(0, 4) ? ' disabled style="opacity:.35"' : '') + '>‹</button><b style="font-size:17px">' + Y + '</b><button class="btn alt sm" data-a="lvypg" data-d="1">›</button></div></div>' + t +
      (k.spill ? '<p class="mute" style="margin:8px 0 0">අනියම් 21 ඉක්මවූ ' + fmtL(k.spill) + ' විවේකයෙන් අඩු කර ඇත.</p>' : '') +
      (k.vLeft < 0 ? '<p class="mute" style="margin:8px 0 0">' + (k.prevLeft ? 'පෙර වර්ෂවල ඉතිරි විවේක: ' + fmtL(k.prevLeft) + '.' : 'පෙර වර්ෂවල ඉතිරි විවේක ඇත්නම් SETTINGS → නිවාඩු හි ඇතුළත් කරන්න.') + '</p>' : '') +
      '<p class="mute" style="margin:8px 0 0">D/L = රාජකාරි නිවාඩු · L/L = හිලව් නිවාඩු</p><p class="mute" style="margin:4px 0 0;font-size:12px"><span style="display:inline-block;width:14px;height:14px;vertical-align:middle;border:1px solid var(--line);background:linear-gradient(to bottom,rgba(245,158,11,.6) 50%,transparent 50%)"></span> උදේ වරුව (උඩ කොටස) · <span style="display:inline-block;width:14px;height:14px;vertical-align:middle;border:1px solid var(--line);background:linear-gradient(to bottom,transparent 50%,rgba(37,99,235,.5) 50%)"></span> හවස් වරුව (පහළ කොටස) · <span style="display:inline-block;width:14px;height:14px;vertical-align:middle;border:1px solid var(--line);background:rgba(147,51,234,.4)"></span> අතරමඟ / දෙකම</p><p class="mute" style="margin:4px 0 0">👆 පේළියක් තෝරලා ඒ නිවාඩුවේ වර්ගය වෙනස් කල හැක.</p>';
  }
  function lieuList() {
    const L = LV(), H0 = H(), today = todayStr(), since = L.lieuSince || today, out = [];
    Object.keys(DB.entries).sort().forEach((d) => { const e = DB.entries[d]; if (e && e.status === 'worked' && e.special === 'comp' && d >= since) out.push({ d, in: e.in, out: e.out }); });
    (L.lieuLog || []).forEach((x) => { if (!out.some((o) => o.d === x.d)) out.push({ d: x.d, in: '', out: '', manual: true }); });
    out.sort((a, b) => (a.d < b.d ? -1 : 1));
    out.forEach((x) => {
      const ty = OT.dayTypeOf(x.d, H0);
      x.kind = ty === 'sat' ? 'සෙනසුරාදා' : ty === 'sun' ? 'ඉරිදා' : ty === 'holiday' ? 'ර.ප්‍ර.නි. – ' + (H0[x.d] || '') : 'සතියේ දිනය';
      x.used = Object.keys(L.lieu).find((k) => L.lieu[k] === x.d && L.types[k] === 'l') || '';
      x.expired = !x.used && OT.addDays(x.d, 365) < today;
    });
    return out;
  }
  function renderLeaveTab() {
    const ls = view.ls || 'year', L = LV(), thisY = new Date().getFullYear();
    let h = '<div class="seg stabs">' + [['year', String(thisY)], ['past', 'ඉකුත් නිවාඩු'], ['lieu', 'හිලව් ඉතිරි']].map(([k, n]) => '<button class="' + (k === ls ? 'on' : '') + '" data-a="lstab" data-s="' + k + '">' + n + '</button>').join('') + '</div>';
    const cell = 'border:1px solid var(--line);padding:6px 4px;text-align:center;font-size:13px';
    if (ls === 'year') {
      if (!view.lvY) view.lvY = thisY;
      h += '<div class="card" style="padding:10px 6px;overflow-x:auto">' + leaveTableHtml(view.lvY) + '</div>';
    }
    else if (ls === 'past') {
      h += yearCard();
      const rows = pastRows(thisY), tc = rows.reduce((q, r) => q + r.c, 0), tv = rows.reduce((q, r) => q + r.v + r.pAdd, 0), tl = rows.filter((r) => !r.unc).reduce((q, r) => q + Math.max(0, 24 - r.v - r.pAdd), 0);
      const lc = 'color:#2563eb;font-weight:700';
      h += '<div class="card"><h2>ඉකුත් නිවාඩු</h2><table style="border-collapse:collapse;width:100%"><thead><tr style="background:var(--card)"><th style="' + cell + '">වර්ෂය</th><th style="' + cell + '">අනියම්</th><th style="' + cell + '">විවේක</th><th style="' + cell + ';' + lc + '">ඉතිරි විවේක</th></tr></thead><tbody>' +
        (rows.length ? rows.map((p) => '<tr' + (p.auto ? ' data-a="lvyr" data-y="' + p.y + '" style="cursor:pointer"' : '') + '><td style="' + cell + '">' + esc(p.y) + '</td><td style="' + cell + '">' + (fmtL(+p.c) || '0') + '</td><td style="' + cell + '">' + (p.pAdd && p.live ? (fmtL(+p.v) || '0') + ' <b style="color:#2563eb">+' + fmtL(p.pAdd) + '</b>' : (fmtL(+p.v + p.pAdd) || '0')) + '</td><td style="' + cell + ';' + lc + '">' + (p.unc ? '<span style="color:#d97706">?</span>' : (p.pAdd && p.live ? (fmtL(Math.max(0, 24 - p.v)) || '0') + ' <b style="color:#dc2626">−' + fmtL(p.pAdd) + '</b>' : (fmtL(Math.max(0, 24 - p.v - p.pAdd)) || '0'))) + '</td></tr>').join('') + '<tr><td style="' + cell + ';font-weight:700">එකතුව</td><td style="' + cell + ';font-weight:700">' + (fmtL(tc) || '0') + '</td><td style="' + cell + ';font-weight:700">' + (fmtL(tv) || '0') + '</td><td style="' + cell + ';' + lc + '">' + (fmtL(tl) || '0') + '</td></tr>' : '<tr><td style="' + cell + '" colspan="4">සටහන් නැත.</td></tr>') + '</tbody></table>' +
        '<p class="mute" style="margin:10px 0 0">ඇප් එකේ සටහන් ඇති වර්ෂ ස්වයංක්‍රීයව ගණනය වේ (පේළියක් තෝරා ඒ වර්ෂයේ සියලු නිවාඩු බලන්න). ඒවා හැර පෙර වර්ෂවල ගත් නිවාඩු SETTINGS → නිවාඩු පිටුවෙන් ඇතුළත් කරන්න.</p><button class="btn alt block" style="margin-top:8px" data-a="lvgoset">SETTINGS → නිවාඩු ➜</button></div>';
    } else {
      const li = lieuList();
      h += '<div class="card"><h2>හිලව් නිවාඩු සඳහා ඉතිරි කරගත් දින</h2><table style="border-collapse:collapse;width:100%"><thead><tr style="background:var(--card)"><th style="' + cell + '">දිනය</th><th style="' + cell + '">පැමිණීම</th><th style="' + cell + '">පිටවීම</th><th style="' + cell + '">නිවාඩුව</th></tr></thead><tbody>' +
        (li.length ? li.map((x) => { const g = x.used || x.expired ? 'color:var(--mute);' : ''; return '<tr style="' + g + '"><td style="' + cell + '">' + x.d.replace(/-/g, '.') + '</td><td style="' + cell + '">' + (x.in ? hm(x.in) : '') + '</td><td style="' + cell + '">' + (x.out ? hm(x.out) : '') + '</td><td style="' + cell + ';font-size:12px">' + esc(x.kind) + (x.used ? '<br><small>භාවිතා කළා (' + x.used.replace(/-/g, '.') + ')</small>' : x.expired ? '<br><small style="color:var(--bad)">අවලංගුයි (වසරක් ඉක්මවා ඇත)</small>' : '') + '</td></tr>'; }).join('') : '<tr><td style="' + cell + '" colspan="4">ඉතිරි කරගත් දින නෑ.</td></tr>') + '</tbody></table>' +
        '<p class="mute" style="margin:10px 0 0">වවුචරය සකසද්දී "හිලව් නිවාඩුවට" තේරූ දින මෙහි එකතු වෙයි. කලින් ඉතිරි කළ දින SETTINGS → නිවාඩු හි ඇතුළත් කළ හැක.</p></div>';
    }
    return h;
  }
  function grpOf(st) { return st === 'app' ? 'app' : (st === 'me' || !st ? 'me' : 'x'); }
  function curLocked(st) {
    st = st || view.st || 'me'; const g = grpOf(st), S = DB.settings;
    if (g === 'app') return false;
    return g === 'me' ? S.locked === true : S.lockedX !== false;
  }
  function guardLeave() {
    if (capGuard()) return true;
    if (!(view.tab === 'settings' && view.dirty && grpOf(view.st || 'me') !== 'app' && !curLocked())) return false;
    const b = document.getElementById('saveBtn');
    if (b) { b.scrollIntoView({ behavior: 'smooth', block: 'center' }); b.style.outline = '4px solid #dc2626'; setTimeout(() => { b.style.outline = ''; }, 1500); }
    toast(lg('මෙම පිටුවේ වෙනස්කම් SAVE කරන්න', 'Please SAVE your changes first'), true);
    return true;
  }
  function renderSettings0() {
    const S = DB.settings, st = view.st || 'me';
    let h = '<div class="seg stabs">' + STABS.map(([k, n]) => '<button class="' + (k === st ? 'on' : '') + '" data-a="stab" data-s="' + k + '">' + n + '</button>').join('') + '</div>';
    if (st === 'me') {
      if (!Number(DB.settings.baseSalary) && !DB.settings.name && !Object.keys(DB.entries || {}).length && !Object.keys(DB.claims || {}).length) h += '<div class="card" style="border:2px solid #e8b53a"><p style="margin:0"><b>කලින් ගත් Backup File එකක් තියෙනවා නම් එයින් </b><button class="btn gold sm" data-a="restorepick" style="display:inline-block;vertical-align:baseline">Restore කරන්න</button></p></div>';
      h += '<div class="card"><h2>පුද්ගලික තොරතුරු</h2>' + fld('නම', 'name', 'text') + desigField() + apptField() + (isAdmin() ? fld('සේවා ස්ථානය (Admin)', 'station', 'text') : STATIONS.length > 1 ? '<label class="f"><span>සේවා ස්ථානය</span><select data-c="stn">' + STATIONS.map((x) => '<option value="' + esc(x) + '"' + (x === stn() ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></label>' : '<label class="f"><span>සේවා ස්ථානය</span><input type="text" value="' + esc(stn()) + '" readonly disabled></label>') + fld('වැටුප් අංකය', 'salaryNo', 'text') + fld('මූලික වැටුප (රු.)', 'baseSalary', 'number') + '</div>';
      h += '<div class="card" id="v35card"><h2>පොදු 35 අ වවුචරය</h2>' + fld('ගෙවීම් ශාඛාව', 'payUnit', 'text') +
        fld('විෂය සංකේතය (උදා: AA, AB)', 'subjectCode', 'text') +
        '<label class="sw"><input type="checkbox" ' + (S.printUnits ? 'checked' : '') + ' data-c="units"><span>වවුචරයේ "මාසයට අදාල වැඩ ඒකක සියල්ල අවසන් කර ඇත." වාක්‍යය මුද්‍රණය කරන්න</span></label>' +
        area('අතිකාල රාජකාරි විස්තරය', 'workDesc', 6, 'දිගු විස්තරයක් නම් කොටස් වශයෙන් අනු අංක යටතේ ලියන්න (1. ... 2. ...). Enter ඔබා නව පේළියක් ආරම්භ කරන්න. හිස් නම් වවුචරයේ විෂය සංකේත වාක්‍යය පමණක් මුද්‍රණය වේ. අතින් ටයිප් නොකර, මුද්‍රිත ලැයිස්තුව Google Lens එකෙන් Copy කරලා මෙතනට Paste කරන්නත් පුළුවන්.') + '</div>';
    } else if (st === 'pay') {
      h += '<div class="card"><h2>OT සහ PH ගණනය කිරීමේ අනුපාත</h2>' +
        fld('OT පැයක අනුපාතය', 'otDivisor', 'number', '', 'මූලික වැටුප ÷') + fld('දෛනික දීමනාව', 'allowanceDivisor', 'number', '', 'මූලික වැටුප ÷') +
        fld('OT පැයකට ගෙවන්නේ රේට් එකක් නම්, එම මුදල', 'otRate', 'number') + '</div>';
      h += '<div class="card"><h2>සාමාන්‍ය රාජකාරි වේලාවන්</h2>' +
        [['weekday', 'සතියේ දින (සඳුදා–සිකුරාදා)'], ['sat', 'සෙනසුරාදා'], ['sun', 'ඉරිදා'], ['holiday', 'රජයේ ප්‍රසිද්ධ නිවාඩු දින']].map(([k, n]) =>
          '<div style="margin-bottom:6px"><div class="mute">' + n + '</div><div class="grid2">' + fld('ආරම්භය', 'duty.' + k + '.s', 'time') + fld('අවසානය', 'duty.' + k + '.e', 'time') + '</div></div>').join('') + '</div>';
      h += '<div class="card"><h2>OT නීති</h2><div class="grid2">' + fld('උදේ OT ගණන් ගන්නා වේලාව', 'morningFrom', 'time') + fld('ප්‍රමාද වීමේ සහනය (විනාඩි)', 'graceMin', 'number') +
        fld('වටයන කොටස (විනාඩි)', 'chunk', 'number') + fld('එක් පැත්තකට අවම (විනාඩි)', 'minSide', 'number') + fld('දවසකට අවම (විනාඩි)', 'minDay', 'number') + '</div></div>';
    } else if (st === 'lim') {
      h += capSection();
      h += '<div class="card"><h2>OT ගෙවන අවසාන වේලාව</h2><p class="mute" style="margin-top:0">මෙම වේලාවෙන් පසු රැඳී සිටි කාලයට ගෙවීම් නොකෙරේ. එයින් පසුව ගෙවන කාල සීමා තිබේ නම් පහතින් එක් කරන්න.</p>' +
        fld('සාමාන්‍ය අවසාන වේලාව', 'defaultCutoff', 'time') +
        '<div class="mute" style="margin:6px 0">විශේෂ කාල සීමා (සිට / දක්වා / වේලාව)</div>' +
        (S.limits || []).map((p, i) => '<div class="limrow"><label class="f" style="margin:0"><span>' + lg('සිට', 'From') + '</span><input type="date" value="' + esc(p.from) + '" data-c="lim" data-i="' + i + '" data-f="from"></label><label class="f" style="margin:0"><span>' + lg('දක්වා', 'To') + '</span><input type="date" value="' + esc(p.to) + '" data-c="lim" data-i="' + i + '" data-f="to"></label><label class="f" style="margin:0"><span>' + lg('අවසාන වේලාව', 'Cut-off time') + '</span><input type="time" value="' + esc(p.time) + '" data-c="lim" data-i="' + i + '" data-f="time"></label><button class="iconbtn" style="background:var(--badbg);color:var(--bad)" data-a="dellim" data-i="' + i + '">✕</button></div>').join('') +
        '<button class="btn alt sm" data-a="addlim">+ කාල සීමාවක් එක් කරන්න</button></div>';
    } else if (st === 'hol') {
      h += holidaySection();
    } else if (st === 'lv') {
      h += leaveSection();
    } else {
      if (EN_ON) h += '<div class="card"><h2>භාෂාව / Language</h2><div class="seg"><button class="' + (LANG() === 'si' ? 'on' : '') + '" data-a="setlang" data-l="si">සිංහල</button><button class="' + (LANG() === 'en' ? 'on' : '') + '" data-a="setlang" data-l="en">English</button></div></div>';
      h += '<div class="card"><h2>REMINDERS</h2><label class="sw"><input type="checkbox" ' + (S.reminderOn ? 'checked' : '') + ' data-c="rem"><span>දිනපතා පැමිණිම / පිටවීම සටහන් කරන්න මතක් කරන්න</span></label>' +
        '<div class="f"><span>මතක් කල යුතු වේලාව</span>' + tsel('rem', S.reminderTime || '20:00') + '</div>' +
        '<button class="btn alt sm" data-a="notif">ALLOW NOTIFICATIONS</button>' +
        '<p class="mute" style="margin-bottom:0">' + (IS_APK ? 'ඇප් එක වසා තිබුණත් නියමිත වේලාවට දැනුම්දීමක් පෙන්වයි.' : 'ඇප් එක විවෘතව තිබෙන විට වේලාව පැමිණි විට දැනුම්දීමක් සහ බැනරයක් පෙන්වයි.') + '</p></div>';
      h += '<div class="card" id="bkcard"><h2>DATA BACKUP/RESTORE</h2><div class="row" style="flex-wrap:wrap"><button class="btn sm" data-a="backup">BACKUP</button>' +
        '<label class="btn alt sm" style="cursor:pointer">RESTORE FROM BACKUP FILE<input type="file" accept="application/json,.json,text/plain,.txt" id="restore" hidden></label></div>' +
        apkTxt('<p class="mute" style="margin-bottom:0">Google Chrome එකේ දත්ත මැකුවොත් ඇප් එකේ දත්ත නැති වේ, ඒ නිසා දින 03කට වතාවක්වත් BACKUP එකක් ගන්න.</p></div>');
      h += '<!--OUT-->';
      h += '<div class="card" style="text-align:center;margin-top:12px"><div style="display:flex;justify-content:center;margin-bottom:10px">' + nrLogo(72) + '</div>' +
        '<button class="btn block" data-a="aboutapp">About App</button><div id="aboutAppBox" style="display:none;margin:10px 0;text-align:left"><div style="font-weight:700" data-a="vtap">Duty Desk · Version 3.0' + (isAdmin() ? ' · 🔓' : '') + '</div><div class="mute" style="font-size:12px">අතිකාල · දීමනා · නිවාඩු</div><div class="mute" style="margin-top:6px;line-height:1.6">' + lg(NOTE_SI, NOTE_EN) + '<div style="font-weight:700;margin-top:14px;text-align:center;color:#D97706">Made by Nalin Ranasinghe</div><div style="font-size:11px;text-align:center;color:#3B82F6;font-weight:600">with Claude.ai</div></div></div>';
    }
    return h;
  }

  /* ---------- help ---------- */
  function renderHelp() {
    let tipsH = '', rulesH = '';
    const isRule = (t) => /^(1\. ගණනය|2\. කෙටි|3\. සති)/.test(t);
    const sec = (title, body) => { const r = secRaw(title, body); if (isRule(title)) rulesH += r; else tipsH += r; return ''; };
    const secRaw = (title, body) => HELP_READY ? '<details class="card help"' + (view.helpOpen && title.indexOf(view.helpOpen) >= 0 ? ' open' : '') + '><summary><b>' + title + '</b></summary><div class="hb">' + body + '</div></details>' : '<div class="card help" data-a="helpna" style="cursor:pointer"><b>' + title + '</b></div>';
    const STK = { 'නිවාඩු': 'lv', 'පුද්ගලික': 'me', 'වැටුප / නීති': 'pay', 'වැටුප් / නීති': 'pay', 'අනුපාත / නීති': 'pay', 'සීමා': 'lim', 'PUBLIC HOLIDAYS': 'hol', 'ඇප්': 'app' };
    const TABK = { 'මුල් පිටුව': 'home', 'මාසය': 'month', 'වවුචර්': 'month' };
    const lk = (t, st, label) => '<a class="hl" data-a="hgo" data-t="' + t + '"' + (st ? ' data-st="' + st + '"' : '') + '>' + label + '</a>';
    const linkHelp = (x) => x
      .replace(/SETTINGS → පුද්ගලික → "අතිකාල රාජකාරි විස්තරය"/g, () => lk('settings', '', 'SETTINGS') + ' → ' + lk('settings', 'me', 'පුද්ගලික') + ' → "<a class="hl" data-a="hgofield" data-f="workDesc">අතිකාල රාජකාරි විස්තරය</a>"')
      .replace(/SETTINGS → (පුද්ගලික|නිවාඩු|වැටුප් \/ නීති|වැටුප \/ නීති|අනුපාත \/ නීති|සීමා|PUBLIC HOLIDAYS|ඇප්)/g, (m, k) => lk('settings', '', 'SETTINGS') + ' → ' + lk('settings', STK[k], k))
      .replace(/Notifications Allow/g, '<a class="hl" data-a="hgonotif">Notifications Allow</a>')
      .replace(/"(මුල් පිටුව|මාසය|වවුචර්)"/g, (m, k) => '"' + lk(TABK[k], k === 'වවුචර්' ? 'vch' : '', k) + '"');
    const li = (arr) => '<ul>' + arr.map((x) => '<li>' + linkHelp(x) + '</li>').join('') + '</ul>';
    let h = '<div class="row sb" style="margin-bottom:10px"><b>' + lg('භාවිතයට උපදෙස්', 'User guide') + '</b>' + (EN_ON ? '<div class="seg" style="margin:0;width:170px"><button class="' + (LANG() === 'si' ? 'on' : '') + '" data-a="setlang" data-l="si">සිංහල</button><button class="' + (LANG() === 'en' ? 'on' : '') + '" data-a="setlang" data-l="en">English</button></div>' : '') + '</div>';
    h += sec(lg('1. ආරම්භ කිරීම', '1. Getting started'), li([].concat(DB.settings.viaBrowser && !(window.matchMedia && matchMedia('(display-mode: standalone)').matches) && navigator.standalone !== true ? [lg('Chrome වල ⋮ Menu → "ඇප් එකක් ලෙස ෆෝන් එකට දාගන්න (Install app)" තෝරන්න. එවිට ඇප් එක ෆෝන් එකේ අයිකනයක් ලෙස එයි, අන්තර්ජාලය නැතිවත් ක්‍රියා කරයි.', 'In Chrome open the ⋮ menu and tap "Install app". The app is added to your home screen and works offline.')] : [], [
      lg('නම, තනතුර, මුල් පත්වීමේ දිනය, සේවා ස්ථානය සහ වැටුප් අංකය ඇතුළත් කරන්න. (වවුචරයට මුද්‍රණය වේ). SETTINGS → පුද්ගලික', 'Settings → Personal: enter your name, designation, date of first appointment, service station and salary number (printed on the vouchers).'),
      lg('මූලික වැටුප, OT සහ දීමනා ගණනය කරන අනුපාත (÷200/240, ÷30) සහ රාජකාරි වේලාවන් පරීක්ෂා කරන්න. SETTINGS → වැටුප් / නීති', 'Settings → Pay / Rules: set your basic salary, the OT and allowance divisors (÷200/240, ÷30/20) and the normal duty times.'),
      lg('SETTINGS → පුද්ගලික → "අතිකාල රාජකාරි විස්තරය" ඇතුලත් කරන්න. අවශ්‍ය නම් අතින් ටයිප් නොකර මුද්‍රිත ලැයිස්තුවක් Copy කර Paste කළ හැක. [ෆෝන් එකේ Google Lens (හෝ Google ඇප්) මඟින් අවශ්‍ය කොටස "Copy text" කර "අතිකාල රාජකාරි විස්තරය" කොටුවේ "Paste" කරන්න. අවශ්‍ය නම් වෙනස් කර SAVE කරන්න.]', 'Settings → Personal: enter the overtime work description. You may copy and paste a printed list instead of typing (Google Lens → Copy text → Paste, then SAVE).')])) + (Number(DB.settings.baseSalary) ? '' : '<button class="btn gold block" data-a="gotoprofile" style="margin-top:8px">SETTINGS → පුද්ගලික ➜</button>'));
    h += sec(lg('2. දිනපතා සටහන් කිරීම', '2. Daily entries'), li([
      lg('"මුල් පිටුව": රාජකාරියට පැමිණි විට "පැමිණීම = දැන්", පිටවන විට "පිටවීම = දැන්" තෝරන්න. වෙනත් වේලාවක් නම් "වෙනත් වේලාවක්" තෝරා වෙලාව ඇතුලත් කරන්න.', 'On the Home tab tap "Arrival = now" when you arrive and "Departure = now" when you leave. For another time tap "Other time".'),
      lg('එක් වේලාවක් පමණක් ඇතුළත් කර SAVE කරන්නත්, අනෙක් වේලාව පසුව ඇතුලත් කරන්නත් පුළුවන් (අසම්පූර්ණ දින ලකුණු වේ).', 'You may save only one time and add the other later (such days are marked incomplete).'),
      lg('පෙර දිනයක් සඳහා "වෙනත් දිනයක් තෝරන්න" හෝ "මාසය" පිටුවෙන් දිනය CLICK කර වේලාවන් ඇතුළත් කරන්න. සේවයට නොපැමිණි දිනයක සාමාන්‍ය දවසක නම් "නිවාඩු" හෝ විවේක දිනයක නම් "OFF DAY" ලෙස සලකුණු කරන්න.', 'For an earlier date tap "Pick another date" or open the Month tab and tap the day. Mark leave days as "Leave".'),
      lg('රාත්‍රී සේවය නම් "රාත්‍රී සේවය" ඔන් කර, පිටවීම ඊළඟ දවසේ වේලාව ඇතුළත් කරන්න.', 'For overnight duty switch on "Overnight duty" and enter the departure time of the next day.'),
      lg('රාත්‍රී සේවයේ පිටවීම පසුව ඇතුළත් කළ හැක: ඊයේ පැමිණීම දාලා "රාත්‍රී සේවය" ටික් කර පිටවීම හිස්ව SAVE කරන්න. පසුවදා මුල් පිටුවේ එන "පිටවීම = දැන්" (හෝ "වෙනත් වේලාවක්") මගින් පිටවීම ඇතුළත් කරන්න. ඊළඟ දවසේ සටහනේ පිටවීම පමණක් ඇතුළත් කළත් එය ඒ රාත්‍රී සේවයට සම්බන්ධ වේ.', 'For night duty you may save the arrival now with "Overnight duty" ticked and add the departure the next day from the Home page ("Departure = now" or "Other time").'),
      lg('රාත්‍රී සේවයක් "මාසය" පිටුවේ දිනපතා සටහන්වල සහ පොදු 35 අ වවුචරයේ දින දෙකට එක් සඟල වරහනකින් බැඳ, මුළු අතිකාල පැය ගණන සමඟ පෙන්වයි. මාසය පිටුවේ ඒ දින දෙකේම N ලකුණ පෙනේ (N = රාත්‍රී සේවය).', 'An overnight duty is shown across both days with one brace and the total OT hours, marked N (N = night duty).'),
      lg('සුරැකි දවසක් "මාසය" පිටුවෙන් හෝ දින දර්ශනයෙන් නැවත ඔබන විට "මේ දවසේ සටහන් දැනටමත් Save වී ඇත. වෙනස් කරන්න අවශ්‍යද?" කියා අසයි. වෙනස් කරන්න නම් Yes තෝරන්න.', 'සුරැකි දවසක් "මාසය" පිටුවෙන් හෝ දින දර්ශනයෙන් නැවත ඔබන විට "මේ දවසේ සටහන් දැනටමත් Save වී ඇත. වෙනස් කරන්න අවශ්‍යද?" කියා අසයි. වෙනස් කරන්න නම් Yes තෝරන්න.'),
      lg('පැමිණීම / පිටවීම වේලාව තෝරන කවුළුවේ ඉහළින් දිනය (උදා: Nov 28) පෙන්වයි. පළමුව පැය තෝරන්න, ඉන්පසු විනාඩි කවුළුවට යයි; නැවත යාමට "‹ පැය" හෝ "විනාඩි ›" තෝරන්න.', 'පැමිණීම / පිටවීම වේලාව තෝරන කවුළුවේ ඉහළින් දිනය (උදා: Nov 28) පෙන්වයි. පළමුව පැය තෝරන්න, ඉන්පසු විනාඩි කවුළුවට යයි; නැවත යාමට "‹ පැය" හෝ "විනාඩි ›" තෝරන්න.'),
      lg('යම් දවසක OT හෝ දීමනා ගන්නේ නැත්නම් දවසේ කවුළුවේ "අද OT / දීමනා ගන්නේ නැත" ටික් කරන්න. වවුචර් සකසන විට විශේෂ දින කවුළුවේ ඒ දවස ටික් වී පෙනේ; එහිදී උදේ OT පමණක්, හවස OT පමණක්, දීමනාව නොගැනීම, OT / දීමනා දෙකම නොගැනීම හෝ හිලව් නිවාඩුවකට ඉතිරි කිරීම තෝරන්න.', 'යම් දවසක OT හෝ දීමනා ගන්නේ නැත්නම් දවසේ කවුළුවේ "අද OT / දීමනා ගන්නේ නැත" ටික් කරන්න. වවුචර් සකසන විට විශේෂ දින කවුළුවේ ඒ දවස ටික් වී පෙනේ; එහිදී උදේ OT පමණක්, හවස OT පමණක්, දීමනාව නොගැනීම, OT / දීමනා දෙකම නොගැනීම හෝ හිලව් නිවාඩුවකට ඉතිරි කිරීම තෝරන්න.'),
      lg('දිනපතා පැමිණීම / පිටවීම සටහන් කිරීමට මතක් කල යුතු වේලාව තෝරා Notifications Allow කරන්න.', 'Choose the daily reminder time and tap Notifications Allow.')]) + (view.guideBtn ? '<button class="btn gold block" data-a="guidehome" style="margin-top:10px">' + lg('මුල් පිටුවට යන්න', 'Go to Home') + '</button>' : ''));
    h += sec(lg('1. ගණනය කරන නීති (සාරාංශය)', '3. Calculation rules (summary)'), li([
      lg('සතියේ දින රාජකාරිය 08:30–16:15. උදේ OT 07:00 සිට. මිනිත්තු 15 කොටස් වලට පහළට වටයයි.', 'Weekday duty is 08:30–16:15. Morning OT counts from 07:00. Time is rounded down to 15-minute blocks.'),
      lg('ප්‍රමාද: 08:31 – 09:00 අතර පැමිණියහොත් ප්‍රමාදය (මිනිත්තු 15 ක් දක්වා නම් 15, 16–30 නම් 30) හවසින් 16:45 දක්වා ආවරණය කළ යුතුය. ආවරණය කළ දවසක ප්‍රමාදයක් හෝ OT නැත. 16:45 න් පසු සේවය කළ කාලය OT වේ (ප්‍රමාද වූ කාලය අඩු කර).', 'Late arrival: up to 15 min deducts 15 min of evening OT, 16–30 min deducts 30 min. Arrival after 09:00 earns no OT.'),
      lg('ආවරණය නොකර 16:15 ට පිටවීමේ අවස්ථා දෙකක් මාසයකට හිමිය (OT නැත). 3 වැනි ප්‍රමාදයේ සිට ආවරණය නොකළ සෑම ප්‍රමාදයකටම වරුවක (දින ½) නිවාඩුවක් සලකුණු වේ. ඉතිරි කෙටි නිවාඩුවක් තිබේ නම් ඒ ප්‍රමාදය කෙටි නිවාඩුවක් ලෙස ගත හැක (වවුචරය සකසන විට අසයි).', 'Two uncovered late arrivals a month are allowed; from the 3rd each counts as a half-day leave (or a short leave if one is left).'),
      lg('එක් පැත්තකට අවම විනාඩි 30, දවසට අවම පැය 1.', 'Each side needs at least 30 min and the day at least 1 hour. If one side is 1 hour or more and the other is under 30 min, only the larger side is paid.'),
      lg('සති අන්ත / ර.ප්‍ර. නිවාඩු දිනවල සාමාන්‍ය රාජකාරි වේලාව සඳහා දෛනික දීමනාවක් ලැබේ (වැටුප ÷30 ). ඊට අමතර කාලය OT වේ. අවශ්‍ය නම් (වවුචරය සකසන විට) සම්පූර්ණ පැය ගණනම OT ලෙස ගත හැක.', 'Normal hours on weekends and public holidays earn a daily allowance (salary ÷30 or ÷20). Extra hours are OT.'),
      lg('OT ගෙවන්නේ අවසාන වේලාව (සාමාන්‍යයෙන් 18:00, 2026 නොවැම්බර්–දෙසැම්බර් 22:00) දක්වා පමණි. SETTINGS → සීමා වලින් වෙනස් කළ හැක.', 'OT is paid only until the cut-off time (default 18:00; 22:00 for Nov–Dec 2026). Change it in Settings → Limits.'),
      lg('රාත්‍රි සේවය: 16:15 සිට පසුදින 08.30 දක්වා සියල්ල OT. මාසයේ අන්තිම දවසේ නම් රාත්‍රී 12.00 දක්වා ඒ මාසයටත්, 12.00 න් පසු අලුත් මාසයටත් ගණනය වේ.', 'Overnight duty: everything from 16:15 until the next duty start is OT. If it starts on the last day of a month, time until midnight counts to that month and time after midnight counts to the next month.')]));
    h += sec(lg('3. මාසික සීමා', '4. Monthly limits'), li([
      lg('SETTINGS → සීමා: මාසය තෝරා අනුමත OT පැය සහ විවේක දින ගණන දාන්න. නව සීමාවක් දාන තෙක් පෙර මාසයේ අගයම යෙදේ.', 'Settings → Limits: choose a month and enter the approved OT hours and rest-day count. The previous month value applies until you enter a new one.'),
      lg('සීමාව ඉක්මවූ පැය වවුචරයේ මුළු එකතුවේ පෙන්වයි, ඒත් ගෙවන්නේ අනුමත ප්‍රමාණයට පමණි.', 'Hours above the limit stay in the voucher total but only the approved amount is paid.')]));
    h += sec(lg('4. ඉල්ලීම් සහ වවුචර්', '5. Claims and vouchers'), li([
      lg('මාසය අවසන් වූ විට "මාසය" පිටුවේ "වවුචර්" කොටසෙන් "වවුචර් සකසන්න" CLICK කරන්න. ඉන්පසු වවුචර් විවෘත කරන්න.', 'At month end tap "Save claim" on the Home or Month tab, then open the vouchers from the Claims tab.'),
      lg('පොදු 35 අ = අතිකාල දීමනා වවුචරය, පොදු 35 = සති අන්ත / නිවාඩු දින දීමනා වවුචරය. දෙකම හිස් A4 කඩදාසියක ෆෝරමයත් සමඟ සම්පූර්ණයෙන් මුද්‍රණය වේ.', 'Gen 35a is the overtime voucher, Gen 35 is the weekend / holiday allowance voucher. Both print the complete form on a blank A4 sheet.'),
      lg('වවුචරය විවෘත කර "📄 PDF SAVE කරන්න (A4)" තෝරන්න. වවුචරය A4 PDF එකක් ලෙස ෆෝන් එකේ Downloads වලට සුරැකේ. ඒ ගොනුව print කරන්න (Scale 100%, "Fit to page" නොවේ). ෆෝන් එකට printer එකක් සම්බන්ධ කර ඇත්නම් "PRINT" ඔබා A4, Margins = None, Scale = 100%, "Background graphics" ඔන් කර Print කරන්න.', 'To print tap "Print / PDF", then in the Chrome print dialog choose paper size A4, Margins = None, Scale = 100% and tick "Background graphics". Choose "Save as PDF" to make a PDF.'),
      lg('35 අ වගුවේ දිනයට මුලින් SA (සෙනසුරාදා), SU (ඉරිදා), PH (රජයේ නිවාඩු) ලකුණු කෙරේ. පේළි 31 ක් දක්වා එක පිටුවේ ඇතුළත් වේ, ඊට වැඩි නම් දෙවන පිටුවක් එකතු වේ.', 'In the Gen 35a table dates are prefixed SA (Saturday), SU (Sunday) or PH (public holiday). Up to 31 rows fit on one page; more rows continue on a second page.'), lg('වවුචරය විවෘත කර "📤 Share" තෝරා PDF එක WhatsApp වැනි ඇප් වලට යැවිය හැක.', 'වවුචරය විවෘත කර "📤 Share" තෝරා PDF එක WhatsApp වැනි ඇප් වලට යැවිය හැක.')]));
    h += sec(lg('5. PUBLIC HOLIDAYS', '6. Holidays'), li([
      lg('2026 සහ 2027 රජයේ ප්‍රසිද්ධ නිවාඩු දින ඇතුළත්ය. ඉන් පසු වසර වල සිංහල අවුරුදු (අප්‍රේල් 13, 14), මැයි 1, නත්තල, පෙබරවාරි 4 ස්වයංක්‍රීයව ඇතුළත් වේ; පොහොය දින ඇතුළු අනෙක් දින එක් කළ යුතුය.', 'Public holidays for 2026 and 2027 are built in. After that only fixed-date holidays (Apr 13/14, May 1, Feb 4, Dec 25) are added automatically; add Poya days and others yourself.'),
      lg('අමතර නිවාඩුවක් ප්‍රකාශයට පත් වුවහොත් SETTINGS → PUBLIC HOLIDAYS වලින් එක් කරන්න, අනවශ්‍ය දිනයක් ඉවත් කරන්න. නැතිනම් ඇප් එකේ අලුත් අනුවාදයක් ලැබෙන තෙක් බලන්න.', 'If the government announces an extra holiday, add it in Settings → Public holidays; you can also remove a day.')]));
    h += sec(lg('6. දත්ත ආරක්ෂාව සහ යාවත්කාලීන කිරීම', '7. Data safety and updating'), li([
      lg(apkTxt('ඔබේ දත්ත ඇත්තේ ෆෝන් එකේ Google Chrome තුළ පමණි, Google Chrome එකේ දත්ත මැකුවොත් ඇප් එකේ දත්ත නැති වේ. වරින් වර SETTINGS → ඇප් → "BACKUP එකක් ගන්න" මගින් දින 03කට වතාවක්වත් BACKUP එකක් ගන්න. එසේ නැතිනම් දින 03කට වතාවක් මුල් පිටුවේ එන "Backup එකක් ගන්න පණිවිඩය" අනුව පහත පරිදි කටයුතු කරන්න.'), 'Your data is stored only inside Chrome on this phone. Take a backup regularly from Settings → App, or follow the Home-page backup reminder as below.'),
      lg('Backup to Phone : Phone → Downloads වලට Save වේ. අලුත්ම 5ක් පමණ තබාගෙන පරණ ඒවා අතින් මකන්න.', 'Backup to Phone: saved to Downloads. Keep about the newest 5 and delete old ones by hand.'),
      lg('Share : WhatsApp, Google Drive, email, Telegram වගේ තැනකට කෙලින්ම යවන්න පුළුවන් share කවුළුව විවෘත වෙනවා, ෆෝන් එක නැති වුණොත් හෝ reset කළොත් Downloads වල ගොනුවත් නැති වෙනවා. ඒ නිසා ගොනුව වෙන තැනකටත් යවන එක ආරක්ෂිතයි.', 'Share: opens the share sheet so you can send the file to WhatsApp, Google Drive, email or Telegram; a copy outside the phone is safer.'),
      lg('ඇප් එකේ අලුත් අනුවාදයක් එකතු කලොත් දැනට තිබෙන දත්ත වෙනසක් නොවී පවතී. දත්ත හිස් උනොත් ආසන්නතම BACKUP FILE එකකින් RESTORE කරගන්න.', 'Upload new versions of the app to the same site (the Deploys page on Netlify). A new site shows empty data; if that happens restore your backup file.'), lg('Backup file නමේ මුලින් වෙලාව සහ දිනය ඇත (උදා: 09.33-2026-11-28-OT-backup). එබැවින් අලුත්ම එක පහසුවෙන් හඳුනාගත හැක.', 'Backup file නමේ මුලින් වෙලාව සහ දිනය ඇත (උදා: 09.33-2026-11-28-OT-backup). එබැවින් අලුත්ම එක පහසුවෙන් හඳුනාගත හැක.')]));
    h += sec(lg('7. විශේෂ දින (හිලව් නිවාඩු, OT/දීමනා නොගැනීම)', '8. Special days'), li([
      lg('සටහන් නැති දින: පළමු සටහන දැමූ දිනයේ සිට ඉදිරියට, පසුගිය හැම දවසකටම සටහනක් (වේලාවන්, නිවාඩු හෝ OFF) තිබිය යුතුය. දින 3කට වඩා පරණ සටහන් නැති දින තිබේ නම් මුල් පිටුවේ මතක් කෙරේ. වවුචරය සකසද්දී සටහන් නැති දින ඇත්නම් ඒවා ලැයිස්තුවක් ලෙස පෙන්වයි; සතියේ දින තනි තනිව සටහන් කරන්න, සෙනසුරාදා / ඉරිදා / PH ලැයිස්තුව බලා එකවර OFF ලෙස තහවුරු කළ හැක.', 'Every past day needs a record or a confirmation before vouchers can be made.'),
      lg('මාසය අවසානයේ "මාසය" පිටුවේ "වවුචර්" කොටසෙන් "වවුචර් සකසන්න" ඔබන විට, විශේෂ තීරණයක් ගැනීමට අවශ්‍ය දවසක් (සති අන්ත / නිවාඩු දිනයක වැඩ කිරීම, නිවාඩුවක් සමඟ OT තිබීම, OT 18:00 ට පසුවත් ගන්නා දවසක් වැනි) තිබේ නම් පමණක් "විශේෂ දින" කවුළුවක් එයි. නැතිනම් කෙලින්ම වවුචරයට යයි.', 'A special-days window appears only when needed.'),
      lg('වවුචරය සකසද්දී විශේෂ දින කවුළුවේ මේවාත් අසයි: (අ) රාජකාරි මැදදී ගත් කෙටි නිවාඩු ඇත්නම් ඒ දවස් සලකුණු කිරීම; (ආ) ආවරණය නොකළ ප්‍රමාද තිබී කෙටි නිවාඩු ඉතිරිව ඇත්නම්, ඒවා කෙටි නිවාඩු ලෙස ගන්නද යන්න.', 'The special-days window also asks about mid-day short leaves and uncovered lates.'),
      lg('දවස් ටික් කර පහළින් විකල්පයක් තෝරන්න. එය ටික් කළ සියලු දවස් වලට එකවර යෙදේ:', 'Tick days, then choose an option.'),
      lg('<b>හිලව් නිවාඩුවක් සඳහා ඉතිරි කරනවා</b> – විවේක දිනයක සාමාන්‍ය රාජකාරි වේලාවේ වැඩ කළ දවස දීමනාවක් වෙනුවට හිලව් නිවාඩුවකට ඉතිරි කරයි (දීමනාව ගෙවන්නේ නැත). සාමාන්‍ය රාජකාරි වේලාවට අමතර වැඩ කළ කාලයට OT ගෙවයි.', 'Save for compensatory leave.'),
      lg('<b>සම්පූර්ණ පැය ගණනම OT ලෙස</b> – දීමනාවක් වෙනුවට වැඩ කළ සියලු පැය OT ලෙස ගණනය කරයි.', 'Count all hours as OT.'),
      lg('<b>OT උදේ / හවස පමණයි</b> – සතියේ දවසක උදේ OT පමණක් හෝ හවස OT පමණක් ගනී.', 'Morning-only or evening-only OT.'),
      lg('<b>මේ දවසේ OT / දීමනා ගන්නේ නෑ</b> – ඒ දවස ගෙවීමෙන් ඉවත් කරයි.', 'Skip the day.'),
      lg('<b>OT අවසන් වේලාව:</b> OT 22:00 දක්වා අනුමත වී ඇතත්, යම් දවසක ඊට වෙනස් වෙලාවක් (උදා: 18.00) දක්වා පමණක් OT ගන්නේ නම්, ඒ දවසේ පේළියේ ඇති වේලා තේරීමෙන් එය තෝරන්න. 35 අ වවුචරයේ පෙන්වන්නේ ඔබ තෝරාගත් වේලාවයි.', 'Choose an OT end time per day.'),
      lg('"CLEAR" මඟින් තෝරා ගැනීම ඉවත් කළ හැක.', 'CLEAR removes the choice.')
    ])); 
    h += sec(lg('2. කෙටි නිවාඩු සහ වරුවක නිවාඩු', '9. Short leave and half-day leave'), li([
      lg('දවසේ නියමිත රාජකාරි කාලය සම්පූර්ණ කළ යුතුය. ප්‍රමාදයක් හෝ කෙටි / වරුවක නිවාඩුවක් නිසා අඩු වූ කාලය ඒ දවසේ කළ මුළු OT කාලයෙන් (උදේ + හවස + රාත්‍රි) අඩු කර, ඉතිරි කාලයට පමණක් ගෙවයි. ඉතිරි කාලයටත් අවම නීති (එක් පැත්තකට විනාඩි 30, දවසට පැය 1, විනාඩි 15 කොටස්) යෙදේ. උදා: OT පැය 2¼ න් කෙටි නිවාඩුවක් (1½) අඩු කළ විට ඉතිරි විනාඩි 45 යි; එය පැය 1 ට අඩු නිසා ගෙවන්නේ නැත. ඒ නිසා මෙය ප්‍රායෝගිකව බලපාන්නේ රාත්‍රි සේවය හෝ 18:00 ට පසුවත් OT ගන්නා විශේෂ කාල සීමා වලදීයි.', 'Late arrival or early departure on weekdays is treated as leave.'),
      lg('<b>කෙටි නිවාඩුව</b> – එක දිගට පැය 1½ යි; මාසයකට 2 ක් පමණි. පැමිණීම 09:01–10:00 අතර, පිටවීම 14:45–16:14 අතර, හෝ රාජකාරි අතරමැද ගත හැක. අතරමැද ගත් එක වවුචරය සකසද්දී විශේෂ දින කවුළුවේ සලකුණු කරන්න.', 'Short leave deducts 1½ hours.'),
      lg('<b>වරුවක නිවාඩුව</b> – උදේ හෝ හවස රාජකාරි වේලාව ඇතුළත අවම පැය 3½ ක් සේවය කර ගත හැක: පැමිණීම 10:01–12:30 අතර, හෝ පිටවීම 12:00–14:44 අතර. නැතිනම් දෙකෙළවරින් පිටත, රාජකාරි මැදින් අවම පැය 4 ක් සේවය කර උදේ / හවස අඩු කොටස් වරුවක නිවාඩුවක් ලෙස ගත හැක (OT නැත). එක දවසක ප්‍රමාදයත් කලින් පිටවීමත් (කොටස් දෙකක්) තිබුණොත් එය වරුවක නිවාඩුවකි.', 'Half-day leave deducts 3½ hours.'),
      lg('<b>දවසම නිවාඩුව</b> – දවසේ සේවය පැය 4 ට අඩු නම් (පැමිණීම පෙ.ව. 12:30 ට පසු, පිටවීම පෙ.ව. 12:00 ට පෙර, නැතහොත් ප්‍රමාදයත් කලින් පිටවීමත් එකතුව පැය 4 ට අඩු) එය දින 1 ක නිවාඩුවක් ලෙස සලකයි, OT නැත. නිවාඩුවේ වර්ගය (අනියම් / විවේක …) දිනපතා සටහනෙන් හෝ නිවාඩු පිටුවෙන් තෝරන්න. සති අන්ත / ර.ප්‍ර.නි. දිනවලට මෙය අදාල නොවේ.', 'Under 4 hours of service counts as a full-day leave.'),
      lg('"මාසය" පිටුවේ මාසික සාරාංශයට පහළින් ඇති "නිවාඩු සාරාංශය" කොටසෙන් ඒ මාසයේ කෙටි නිවාඩු, ආවරණය නොකළ ප්‍රමාද (සහන), ලබාගත් නිවාඩු (වරු සහ සම්පූර්ණ දින) සහ ලබාගත් OFF / PH බලාගන්න. අදාල දිනයන් ඒ යටින් පෙන්වයි.', 'Use the Leave summary at the bottom of the Month page to check the month\'s leave.'),
      lg('"මාසය" පිටුවේ දිනය යටතේ "කෙටි නිවාඩුව" / "වරුවක නිවාඩුව" ලෙස පෙන්වයි. ඒවා වෙනස් කිරීමට විශේෂ දින කවුළුවේ ඒ දවසේ පේළියෙන් තෝරන්න.', 'Shown as chips in the month list.'),
      
    ])); 
    h += sec(lg('3. සති අන්ත / නිවාඩු දිනවල වැඩ කිරීම', '10. Working on weekends and holidays'), li([
      lg('සති අන්ත හෝ රජයේ නිවාඩු දිනයක දීමනාව සහ OT ගෙවීමට, ඊට ආසන්නම සතියේ දිනයක (නිවාඩු දින පෙළට කලින් හෝ පසු) සේවය කර තිබිය යුතුය. උදා: සිකුරාදා 12:30 ට පෙර සිට 16:15 දක්වා, හෝ සඳුදා 09:00 ට පෙර සිට 12:00 දක්වා. එක් පැත්තක් සම්පූර්ණ කළත් ප්‍රමාණවත්.', 'Weekend/holiday pay needs an adjacent weekday to be worked.'),
      lg('ආසන්න දවස නිවාඩුවක් හෝ හිලව් නිවාඩුවක් නම් එය සේවය කළ දවසක් ලෙස ගණන් නොවේ.', 'A leave day does not count.'),
      lg('ආසන්න වැඩ කරන දිනය තවම සටහන් කර නැත්නම් ඒ සති අන්ත / නිවාඩු දිනයේ OT සහ දීමනාව එකතුවට, වවුචරයට ඇතුළත් නොවී "තහවුරු වීමට නියමිත" ලෙස වෙනම පෙන්වයි. ආසන්න දිනය සටහන් කළාම ස්වයංක්‍රීයව එකතු වේ. ඔබට තහවුරුයි කියා විශ්වාස නම් වවුචරය සකසද්දී විශේෂ දින කවුළුවෙන් ඒ දිනය ඇතුළත් කරන්න.', 'Weekend/holiday days waiting for the adjacent working day are shown separately and are not in the totals.'),
      lg('ආසන්න දවසේ වේලාවන් තවම ඇතුළත් කර නැත්නම් ⚠ සලකුණක් පෙන්වයි. ඒවා ඇතුළත් කළාම ස්වයංක්‍රීයව තහවුරු වේ.', 'A warning shows if the adjacent day has no entry yet.')
    ])); 
    h += sec(lg('8. වවුචරයේ මුදල අකුරින් පරීක්ෂා කිරීම', '11. Checking the amount in words'), li([
      lg('වවුචරය විවෘත කළ පසු "🔍 මුදල අකුරෙන් තිබෙන ආකාරය පරීක්ෂා කරන්න" තේරූ විට මුදල අකුරින් ලියා ඇති ආකාරය පෙනෙයි.', 'Tap the check button on the voucher.'),
      lg('නිවැරදි නම් "✔ නිවැරදියි" තෝරන්න. වැරදි තිබේ නම් "✎ වෙනස් කරන්න" තෝරා නිවැරදි කර SAVE කරන්න. මුදල වෙනස් වුවහොත් නැවත පරීක්ෂා කළ යුතුය.', 'Correct or edit the words.')
    ])); 
    h += sec(lg('9. නිවාඩු සටහන් කිරීම', 'Recording leave'), li([
      lg('දිනපතා සටහන් කරද්දී "නිවාඩු" තේරුවාම අනියම් / විවේක / රාජකාරි / හිලව් තෝරන්න. හිලව් නම් ඉතිරි කරගත් දින ලැයිස්තුවෙන් සේවය කළ දිනයත් තෝරන්න. වරුවක නිවාඩුවක වර්ගයත් එම දිනය එබීමෙන් තෝරන්න. පසුව "මාසය → දිනපතා සටහන්" වල නිවාඩු දිනය එබීමෙන් වර්ගය වෙනස් කළ හැක.', 'Choose the leave type when marking a day as leave.'),
      lg('ඇප් එක භාවිතා කිරීමට පෙර මේ වර්ෂයේ ගත් නිවාඩු SETTINGS → නිවාඩු පිටුවේ "+ නිවාඩුවක් එක් කරන්න" වලින් ඇතුළත් කර SAVE කරන්න. එක් දවසක් හෝ වරුවක් නම් "සිට" පමණක්, එක දිගට දින කිහිපයක් නම් "දක්වා" දිනයත් ඇතුළත් කරන්න (සෙනසුරාදා, ඉරිදා, ර.ප්‍ර.නි. ස්වයංක්‍රීයව ඉවත් වේ). පළමු දවසේ හවස් වරුව පමණක් හෝ අවසන් දවසේ උදේ වරුව පමණක් ගත්තා නම් ඒ කොටු ලකුණු කරන්න. ඉන්පසු අනියම් / විවේක / රාජකාරි / හිලව් තෝරන්න.', 'Add leave taken before using the app in Settings → Leave and SAVE.'),
      lg('පෙර වර්ෂවල ගත් අනියම් සහ විවේක නිවාඩු ගණන SETTINGS → නිවාඩු පිටුවේ "පසුගිය වර්ෂවල ගත් නිවාඩු" වගුවේ (වර්ෂය / අනියම් / විවේක) ඇතුළත් කරන්න.', 'Past years: enter casual and vacation leave taken per year.'),
      lg('"නිවාඩු" පිටුවේ මේ වර්ෂයේ ගත් සියලු නිවාඩු (සිට / දක්වා / අනියම් / විවේක / වෙනත් / විස්තරය) වගුවක් ලෙසත්, අනියම් (21) සහ විවේක (24) හි එකතුව සහ ඉතිරි ප්‍රමාණයත් පෙනේ. "ඉකුත් නිවාඩු" හි පෙර වර්ෂවල ගත් නිවාඩු පෙනේ.', 'The Leave tab shows the leave table of the year and past years.'),
      lg('වවුචරය සකසද්දී "හිලව් නිවාඩුවට" තේරූ දින "නිවාඩු → හිලව් ඉතිරි" හි පෙනේ. වසරක් ඉක්මවූ දින "අවලංගුයි" ලෙස පෙනේ. කලින් ඉතිරි කළ දින SETTINGS → නිවාඩු හි ඇතුළත් කළ හැක.', 'Days saved for lieu leave appear under Leave → Lieu; they expire after a year.'),
      lg('<b>සීමා:</b> අනියම් 21 සහ විවේක 24 ඉක්මවන නිවාඩුවක් සුරැකීමට නොහැක. පණිවිඩයක් පෙන්වා මේ නිවාඩුවේ වර්ගය වෙනස් කිරීමට හෝ කලින් ගත් නිවාඩුවක වර්ගය වෙනස් කිරීමට ඉඩ දෙයි ("ස්වයංක්‍රීයව බෙදන්න" බොත්තමෙන් අනියම් → විවේක → පසුගිය වසරේ ඉතිරි විවේක පිළිවෙළට බෙදයි). දින 6කට වැඩි අඛණ්ඩ නිවාඩු සියල්ල විවේකයි.', 'Casual 21 and vacation 24 cannot be exceeded.'),
      lg('<b>පසුගිය වසරේ ඉතිරි විවේක</b> = (පසුගිය වසරේ 24 − එහි ගත් විවේක). එය භාවිතා කිරීමට පසුගිය වසරේ නිවාඩු SETTINGS → නිවාඩු වගුවේ හෝ ඇප් එකේ සටහන් වී තිබිය යුතුය. ඊට පෙර වසරවල ඉතිරි සඳහා "ඉකුත් නිවාඩු" වර්ගය (ගණනයට ඇතුළත් නොවේ) පසුව වෙනම ක්‍රමයකින් හසුරුවයි. වසරේ පළමු රාජකාරි දිනයේ (ජනවාරි 1 වැනි) උදේ වරුවට නිවාඩු ගත හැක්කේ පසුගිය වසරේ ඉතිරි විවේකයෙන් (හෝ රාජකාරි / හිලව් / ඉකුත්) පමණි.', 'Previous-year leftover vacation.')]));
    h += sec(lg('10. SAVE SETTINGS', '12. Saving settings'), li([
      lg('SETTINGS පිටුව SAVE කල විට ලොක් වේ. වෙනස් කිරීමට "CHANGE SETTINGS"  වෙතින් අවශ්‍ය වෙනස්කම් කර SAVE කරන්න.', 'Settings lock after saving.'),
      lg('SAVE නොකර වෙනත් අනු පිටුවකට හෝ ප්‍රධාන පිටුවකට යාමට නොහැක; අනතුරු ඇඟවීමක් එයි. "SETTINGS → සීමා" වල අලුත් සීමාවක් ඇතුළත් කළ විට "සීමාව SAVE කරන්න" ද කල යුතුය.', 'You cannot leave unsaved settings.')
    ])); 
    h += sec(lg('11. අදහස් හා යෝජනා', '13. Ideas and suggestions'), li([
      lg('ඇප් එකේ නම (Duty Desk), උප මාතෘකාව: (අතිකාල · දීමනා · නිවාඩු) වෙනස් කිරීම සඳහා, වචන වෙනස් කිරීම,  ඇප් එක වැඩිදියුණු කිරීම සඳහා සහ සංශෝධනය කිරීම සඳහා ඔබේ අදහස් කියන්න.', 'Tell us your ideas to improve and refine the app.')
    ]) + '<a class="btn gold" style="display:block;text-align:center;margin:10px 0;text-decoration:none" href="https://forms.gle/NbWA8BRLE2uy38TAA" target="_blank" rel="noopener">📝 අදහසක් යවන්න</a>');
    const hs = view.hs || 'tips';
    return h + '<div class="seg stabs">' + [['tips', 'භාවිතයට උපදෙස්'], ['rules', 'ගණනය කරන නීති']].map(([k, n]) => '<button class="' + (k === hs ? 'on' : '') + '" data-a="hstab" data-s="' + k + '">' + n + '</button>').join('') + '</div>' + (hs === 'rules' ? '<p class="mute" style="margin:0 0 10px">රාජ්‍ය සේවයේ පොදු නීති සහ ඇප් එක ගණනය කරන ආකාරය.</p>' + rulesH : tipsH);
  }

  /* ---------- editor sheet ---------- */
  let draft = null, draftDate = null;
  let tpTarget = 'tin', tpStage = 'h', nightExitOnly = '';
  function tsel(id, v) {
    return '<button type="button" class="tbtn" id="b_' + id + '" data-a="tpsel" data-id="' + id + '">' + (v ? esc(v) : '--:--') + '</button><input type="hidden" id="' + id + '" value="' + esc(v || '') + '">';
  }
  function tpanel() { return ''; }
  function tpClose() { const p = document.getElementById('tpop'); if (p) p.remove(); }
  function tpRender() {
    let p = document.getElementById('tpop');
    if (!p) { p = document.createElement('div'); p.id = 'tpop'; p.style.cssText = 'position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px'; document.body.appendChild(p); }
    const hid = document.getElementById(tpTarget), cur = (hid ? hid.value : '') || '', [hh, mm] = cur.split(':');
    const hd = (tpTarget === 'tout' && draft && draft.overnight) ? OT.addDays(draftDate, 1) : draftDate;
    const who = tpTarget === 'rem' ? lg('මතක් කරන වේලාව', 'Reminder time') : ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+hd.slice(5, 7) - 1] + ' ' + dayNum(hd) + ' · ' + (tpTarget === 'tin' ? lg('පැමිණීම', 'Arrival') : lg('පිටවීම', 'Departure'));
    let o = '<div style="background:var(--card);color:var(--ink);border-radius:18px;padding:14px;width:100%;max-width:380px;max-height:90vh;overflow:auto"><div class="row sb" style="margin-bottom:8px"><b>' + who + ' - ' + (tpStage === 'h' ? lg('පැය තෝරන්න', 'Select hour') : (hh || '--') + ' : ' + lg('විනාඩි තෝරන්න', 'Select minutes')) + '</b><button type="button" class="btn alt sm" data-a="tpclose">✕</button></div>';
    if (tpStage === 'h') {
      o += '<div class="tg h">';
      for (let k = 1; k <= 24; k++) { const i = k % 24; o += '<button type="button" data-a="tph" data-v="' + pad(i) + '" class="' + (hh === pad(i) ? 'on' : '') + '">' + pad(i) + '</button>'; }
      o += '</div><div style="margin-top:8px;text-align:right"><button type="button" class="btn alt sm" data-a="tpfwd">' + lg('විනාඩි', 'Minutes') + ' ›</button></div>';
    } else {
      o += '<div class="tg m6">';
      for (let k = 1; k <= 60; k++) { const i = k % 60; o += '<button type="button" data-a="tpm" data-v="' + pad(i) + '" class="' + (mm === pad(i) ? 'on' : '') + '">' + pad(i) + '</button>'; }
      o += '</div><div style="margin-top:8px"><button type="button" class="btn alt sm" data-a="tpback">‹ ' + lg('පැය', 'Hour') + '</button></div>';
    }
    o += '<div style="margin-top:10px;border-top:1px solid var(--line);padding-top:8px"><div class="mute" style="font-size:12px;margin-bottom:4px">' + lg('✎ අතින් ටයිප් කරන්න (උදා: 08.30)', '✎ Or type the time (e.g. 08.30)') + '</div><div class="row" style="gap:6px"><input id="tpTyped" type="text" inputmode="numeric" maxlength="5" placeholder="08.30" style="flex:1;min-width:0" value=""><button type="button" class="btn sm" data-a="tptype">OK</button></div><div id="tpErr" style="color:#b3261e;font-size:12px;margin-top:4px"></div></div>';
    p.innerHTML = o + (tpTarget === 'rem' ? '</div>' : '<div style="margin-top:8px"><button type="button" class="btn alt sm" data-a="tpclear">' + lg('මෙම වේලාව මකන්න', 'Clear this time') + '</button></div></div>');
  }
  function tpRefresh() { if (document.getElementById('tpop')) tpRender(); }
  function setT(id, v) {
    $('#' + id).value = v; $('#b_' + id).textContent = v || '--:--';
    if (id === 'rem') { if (v) { setPath('reminderTime', v); view.dirty = true; save(); scheduleNative(); } return; }
    if (draft) { if (id === 'tin') draft.in = v; else draft.out = v; refreshPreview(); }
  }
  function tpCur(id) { const v = $('#' + id).value; return v ? v.split(':') : ['', '']; }
  function openEditor(ds) {
    const sm = OT.summarize(ds.slice(0, 7), DB.entries, DB.settings, H());
    const row = sm.rows.find((r) => r.date === ds);
    draftDate = ds; tpTarget = 'tin'; tpClose();
    if (row.res.kind === 'cont') {
      sheetHTML('<h3>' + esc(longDate(ds)) + '</h3><div class="pv ok">මෙම දවස ' + esc(longDate(row.res.from)) + ' දින ආරම්භ වූ රාත්‍රි සේවයේ දිගුවකි. එහි ගණනය ඒ දවසේ සටහනට ඇතුළත්ය.</div>' +
        '<button class="btn block" data-a="edit" data-d="' + row.res.from + '">ඒ දවස සංස්කරණය කරන්න</button>');
      return;
    }
    const cur = DB.entries[ds];
    draft = cur ? JSON.parse(JSON.stringify(cur)) : { status: 'worked', in: '', out: '' };
    renderSheet();
  }
  function sheetHTML(html) { $('#sheet').innerHTML = html; $('#sheet').classList.add('on'); $('#scrim').classList.add('on'); }
  function closeSheet() { nightExitOnly = ''; $('#sheet').classList.remove('on'); $('#scrim').classList.remove('on'); }
  function renderSheet() {
    const ds = draftDate, S = DB.settings, hol = H();
    const type = OT.dayTypeOf(ds, hol);
    const wdy = type === 'weekday';
    const off = wdy ? 'leave' : 'off';
    const d = S.duty[type];
    let h = '<h3>' + esc(longDate(ds)) + '</h3><div class="mute" style="margin-bottom:10px">' + TYPE_NAME[type] + (hol[ds] ? ' · ' + esc(hol[ds]) : '') + ' · රාජකාරි ' + d.s + '–' + d.e + ' · OT ' + OT.fmtTime(OT.cutoffFor(ds, S)) + ' දක්වා</div>';
    h += '<div class="seg"><button data-a="st" data-s="worked" class="' + (draft.status === 'worked' ? 'on' : '') + '">සේවය කළා</button>' +
      '<button data-a="st" data-s="' + off + '" class="' + (draft.status === off ? 'on' : '') + '">' + (wdy ? 'නිවාඩු' : 'off day') + '</button></div>';
    if (draft.status === 'worked') {
      const pe0 = DB.entries[OT.addDays(ds, -1)], blk = !!(pe0 && pe0.status === 'worked' && pe0.overnight && pe0.in && !pe0.out && !(DB.entries[ds] && DB.entries[ds].in) && !draft.in);
      const xo = (nightExitOnly === ds && draft.overnight && draft.in) || blk;
      h += '<div class="grid2"><label class="f"><span>පැමිණීම</span>' + (xo ? tsel('tin', draft.in).replace('data-a="tpsel"', 'disabled style="opacity:.55"') : tsel('tin', draft.in)) + '</label>' +
        '<label class="f"><span>පිටවීම' + (draft.overnight ? ' (ඊළඟ දවසේ)' : '') + '</span>' + tsel('tout', draft.out) + '</label></div>' +
        '<div class="row" style="margin:-4px 0 6px">' + (xo ? '' : '<button class="btn alt sm" data-a="now" data-f="in">පැමිණීම = දැන්</button>') + '<button class="btn alt sm" data-a="now" data-f="out">පිටවීම = දැන්</button></div>' + tpanel() +
        '<label class="sw"><input type="checkbox" id="ovn" ' + (draft.overnight ? 'checked' : '') + '><span>රාත්‍රී සේවය (පිටවීම ඊළඟ දවසේ)</span></label>' +
        '<label class="sw"><input type="checkbox" id="asp" ' + (draft.askSp ? 'checked' : '') + '><span>අද OT / දීමනා ගන්නේ නැත</span></label>' +
        '<label class="sw"><input type="checkbox" id="nol" ' + (draft.noLimit || draft.overnight ? 'checked' : '') + (draft.overnight ? ' disabled' : '') + '><span>අද OT වේලාව සීමාවක් නැත</span></label>' +
        '<div class="pv" id="pv"></div>';
    }
    { const L = LV(); let isLv = wdy && draft.status === 'leave';
      if (!isLv && draft.status === 'worked' && draft.in && draft.out) { const rr = OT.calcDay(draft, type, S, { cutoff: OT.cutoffFor(ds, S), nextType: 'weekday' }); isLv = rr.valid && (rr.leave === 'half' || rr.leave === 'full'); }
      if (isLv) h += '<div class="card" style="margin:8px 0;padding:10px"><div class="mute" style="margin-bottom:6px">' + (draft.status === 'leave' ? 'නිවාඩු' : 'වරුවක / දවසම නිවාඩුව') + ' වර්ගය</div>' + lvSel(ds, lvTypeOf(ds), 'width:100%').replace('data-c="lvtype"', 'data-c="lvtype" data-sh="1"') +
        (lvTypeOf(ds) === 'l' ? (() => { const av = lieuList().filter((x) => (!x.used && !x.expired) || x.used === ds); return '<label class="f" style="margin-top:8px"><span>සේවය කළ දිනය (හිලව් වෙනුවෙන්)</span>' + (av.length ? '<select data-c="lvlieu" data-d="' + ds + '" data-sh="1"><option value="">— තෝරන්න —</option>' + av.map((x) => '<option value="' + x.d + '"' + (L.lieu[ds] === x.d ? ' selected' : '') + '>' + x.d.replace(/-/g, '.') + ' ' + esc(x.kind) + '</option>').join('') + '</select>' : '<div class="mute">ඉතිරි කරගත් දින නෑ. වවුචරයේදී "හිලව් නිවාඩුවට" තේරූ දින හෝ SETTINGS → නිවාඩු හි ඇතුළත් කළ දින මෙහි පෙනේ.</div>') + '</label>'; })() : '') + '</div>'; }
    h += '<div class="row" style="margin-top:6px"><button class="btn" style="flex:1" data-a="savedraft">SAVE</button>' +
      (DB.entries[ds] ? '<button class="btn alt" data-a="cleardraft">DELETE</button>' : '') + '<button class="btn alt" data-a="closeSheet">CLOSE</button></div>';
    sheetHTML(h);
    if (draft.status === 'worked') refreshPreview();
  }
  function refreshPreview() {
    const pv = $('#pv'); if (!pv) return;
    const ds = draftDate, hol = H();
    const type = OT.dayTypeOf(ds, hol);
    const r = OT.calcDay(draft, type, DB.settings, { cutoff: OT.cutoffFor(ds, DB.settings), nextType: OT.dayTypeOf(OT.addDays(ds, 1), hol) });
    if (r.kind === 'incomplete') { pv.className = 'pv'; pv.innerHTML = '<span class="mute">' + (draft.in || draft.out ? 'දැනට එක් වේලාවක් පමණයි. SAVE කරන්න, අනෙක් වේලාව පසුව ඇතුළත් කරන්න පුළුවන්.' : 'පැමිණීම සහ/හෝ පිටවීම ඇතුළත් කරන්න') + '</span>'; return; }
    const e = explain(r, type);
    pv.className = 'pv ' + e.cls;
    let extra = '';
    if (draft.overnight) extra += '<br><span class="mute">රාත්‍රි/දිගු කාලය: ' + dur(r.night) + ' (ඊළඟ දවස: ' + OT.dayTypeOf(OT.addDays(ds, 1), hol) .replace('weekday', 'සතියේ දිනය').replace('sat', 'සෙනසුරාදා').replace('sun', 'ඉරිදා').replace('holiday', 'නිවාඩු දිනය') + ')</span>';
    if (r.limited) extra += '<br><span class="mute">' + OT.fmtTime(OT.cutoffFor(ds, DB.settings)) + ' ට පසු කාලය ගණන් නොගනී.</span>';
    pv.innerHTML = e.t + extra;
  }
  function checkCapAlert(mk) {
    const sm = OT.summarize(mk, DB.entries, DB.settings, H());
    if (sm.dayCap != null && sm.allowDays > sm.dayCap) notify('විවේක දින සීමාව ඉක්මවා ඇත', 'අනුමත දින ' + sm.dayCap + ' ඉක්මවූ ' + sm.excessDays + ' දිනකි. ගෙවීම් කරන්නේ නැත.', true);
    if (sm.capMin == null) return;
    if (sm.otMin >= sm.capMin) notify('අතිකාල සීමාව සම්පූර්ණයි', 'අනුමත ' + sm.capH + ' පැය ඉක්මවා ඇත. ඉක්මවූ ' + dur(sm.excessMin) + ' ගෙවීම් නොකෙරේ.', true);
    else if (sm.otMin >= sm.capMin * 0.9) notify('අතිකාල සීමාවට ආසන්නයි', 'ඉතිරි ' + dur(sm.capMin - sm.otMin) + ' පමණි.', true);
  }
  /* Native (APK built with Capacitor): real daily reminder, works even when the app is closed. */
  /* ---- update / notice card (version.json) ---- */
  let UPD = null, updHide = false, updAt = 0;
  const myPlat = () => (IS_APK ? 'apk' : (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : (/Android/.test(navigator.userAgent) ? 'android-web' : 'desktop-web')));
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } };
  async function checkUpdate() {
    updAt = Date.now();
    try {
      const r = await fetch((IS_APK ? APK_BASE : '') + 'version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return; const j = await r.json(); let u = null;
      if (+j.build > +window.OT.BUILD) u = { kind: 'build', j };
      else if (j.notice && j.notice.id && lsGet('ot.nd') !== String(j.notice.id)) {
        const f = j.notice.for || ['all']; if (f.indexOf('all') >= 0 || f.indexOf(myPlat()) >= 0) u = { kind: 'notice', n: j.notice, j };
      }
      UPD = u; if (u && view.tab === 'home') render();
    } catch (e) { /* offline – ignore */ }
  }
  function updImg(o) {
    let u = o && o.image ? String(o.image).trim() : '';
    if (!u) return '';
    if (!/^https:\/\//i.test(u)) { if (!/^[\w\-./]+$/.test(u) || /^\/\//.test(u) || u.indexOf('..') >= 0) return ''; u = (IS_APK ? APK_BASE : '') + u; }
    return '<img src="' + esc(u) + '" alt="" loading="lazy" onerror="this.remove()" style="display:block;width:100%;max-height:240px;object-fit:cover;border-radius:10px;margin:8px 0">';
  }
  function updCard() {
    if (!UPD || updHide) return '';
    const j = UPD.j;
    if (UPD.kind === 'build') {
      return '<div class="card" style="border:2px solid var(--gold,#e8b53a)"><b>🔔 අලුත් version එකක් ඇත' + (j.version ? ' (Version ' + esc(String(j.version)) + ')' : '') + '</b>' + updImg(j) + (j.notes ? '<p style="margin:6px 0">' + esc(j.notes) + '</p>' : '') +
        (IS_APK ? (j.apk ? '<a class="btn gold block" href="' + esc(j.apk) + '" target="_blank" rel="noopener" style="text-align:center;text-decoration:none">⬇ අලුත් APK එක download කරන්න</a>' : '') : '<button class="btn gold block" data-a="updnow">දැන් Update කරන්න</button>') +
        '<button class="btn alt sm" style="margin-top:6px" data-a="updlater">පසුව</button></div>';
    }
    const n = UPD.n;
    if (n.imageOnly && n.image && updImg(n)) {
      return '<div class="card" data-a="upddismiss" style="padding:0;position:relative;overflow:hidden;border:2px solid var(--gold,#e8b53a)">' +
        updImg(n).replace('margin:8px 0', 'margin:0').replace('max-height:240px', 'max-height:280px').replace('border-radius:10px', 'border-radius:0').replace('onerror="this.remove()"', 'onerror="this.parentNode.remove()"') +
        '<button data-a="upddismiss" aria-label="close" style="position:absolute;top:8px;right:8px;width:32px;height:32px;border-radius:50%;border:0;background:rgba(0,0,0,.55);color:#fff;font-size:18px;line-height:32px;padding:0">✕</button></div>';
    }
    const its = Array.isArray(n.items) ? n.items.map((it, i) => '<div style="display:flex;gap:8px;align-items:flex-start;margin:8px 0">' + (it.help || it.go ? '<button class="btn alt sm" style="min-width:34px;padding:4px 8px" data-a="helpgo" data-h="' + esc(it.help || '') + '" data-g="' + esc(it.go || '') + '" data-f="' + esc(it.find || '') + '">?</button>' : '<span style="min-width:34px"></span>') + '<div>' + (i + 1) + '. ' + esc(it.text || '') + '</div></div>').join('') : '';
    return '<div class="card" style="border:2px solid var(--gold,#e8b53a)"><b>' + esc(n.title || '🔔 පණිවිඩයක්') + '</b>' + updImg(n) + its + (n.text ? '<p style="margin:6px 0;white-space:pre-line">' + esc(n.text) + '</p>' : '') +
      (n.url ? '<a class="btn gold block" href="' + esc(n.url) + '" target="_blank" rel="noopener" style="text-align:center;text-decoration:none">' + esc(n.label || 'විවෘත කරන්න') + '</a>' : '') +
      '<button class="btn alt sm" style="margin-top:6px" data-a="upddismiss">OK</button></div>';
  }
  function nativeLN() { if (!IS_APK) return null; if (!lnPlugin) lnPlugin = apkPlugin('LocalNotifications'); return lnPlugin; }
  function scheduleNative() {
    const LN = nativeLN(); if (!LN) return;
    try {
      LN.cancel({ notifications: [{ id: 1 }] }).catch(() => {});
      if (!DB.settings.reminderOn) return;
      const t = OT.toMin(DB.settings.reminderTime);
      LN.requestPermissions().then(() => LN.schedule({ notifications: [{ id: 1, title: tr('Duty Desk'), body: tr('අද පැමිණීම / පිටවීම සටහන් කරන්න.'), schedule: { on: { hour: Math.floor(t / 60), minute: t % 60 }, allowWhileIdle: true } }] })).catch(() => {});
    } catch (e) { /* ignore */ }
  }
  function notify(title, body, warn) {
    title = tr(title); body = tr(body);
    toast(title + ': ' + body, warn);
    const LN = nativeLN();
    if (LN) { try { LN.schedule({ notifications: [{ id: 100 + Math.floor(Math.random() * 9000), title, body, schedule: { at: new Date(Date.now() + 1000) } }] }); } catch (e) { /* ignore */ } return; }
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then((r) => r.showNotification(title, { body, icon: 'icons/icon-192.png', tag: 'ot-' + title }));
        else new Notification(title, { body });
      }
    } catch (e) { /* ignore */ }
  }

  /* ---------- vouchers ---------- */
  function snapshotFor(mk, live) {
    if (!live && DB.claims[mk]) return DB.claims[mk];
    const S = DB.settings;
    const sum = OT.summarize(mk, DB.entries, S, H());
    return { at: Date.now(), sum, profile: { name: S.name, designation: S.designation, division: S.division, station: S.station, payUnit: S.payUnit, printUnits: !!S.printUnits, workDesc: S.workDesc, subjectCode: S.subjectCode, salaryNo: S.salaryNo, print: JSON.parse(JSON.stringify(S.print || {})), baseSalary: S.baseSalary, otDivisor: S.otDivisor, allowanceDivisor: S.allowanceDivisor, cutoffs: S.defaultCutoff } };
  }
  function head(title, mk, p) {
    return '<h1>' + title + '</h1><h2>' + monthLabel(mk) + ' මාසය</h2><div class="meta"><b>නම:</b><span>' + esc(p.name || '………………………') + '</span><b>තනතුර:</b><span>' + esc(p.designation || '………………………') +
      '</span><b>සේවා ස්ථානය:</b><span>' + esc(stn()) + '</span><b>මූලික වැටුප:</b><span>' + money(p.baseSalary) + '</span></div>';
  }
  function sigs() {
    return '<div class="sig"><div>අයදුම්කරුගේ අත්සන සහ දිනය</div><div>අනුමත කරන නිලධාරියාගේ අත්සන සහ දිනය</div></div>';
  }
  function otVoucher(c, mk) {
    const s = c.sum, p = c.profile;
    const rows = s.rows.filter((r) => r.res.valid && r.res.kind === 'worked' && r.res.ot > 0);
    let tb = rows.map((r, i) => '<tr><td>' + (i + 1) + '</td><td>' + r.date.slice(5) + '</td><td>' + DAYS_S[wd(r.date)] + '</td><td>' + hm(r.entry.in) + '</td><td>' + hm(r.entry.out) + (r.entry.overnight ? ' (+1)' : '') +
      '</td><td>' + (r.res.morning ? dur(r.res.morning) : '–') + '</td><td>' + (r.res.evening ? dur(r.res.evening) : '–') + '</td><td><b>' + dur(r.res.ot) + '</b></td></tr>').join('');
    if (!rows.length) tb = '<tr><td colspan="8">අතිකාල සටහන් නැත</td></tr>';
    return '<div class="paper">' + head('අතිකාල දීමනා ඉල්ලුම් පත්‍රය', mk, p) +
      '<div class="scroll-x"><table><tr><th>#</th><th>දිනය</th><th>දිනය</th><th>පැමිණීම</th><th>පිටවීම</th><th>උදේ OT</th><th>හවස/රාත්‍රි OT</th><th>එකතුව</th></tr>' + tb +
      '<tr><td colspan="7" class="r"><b>මුළු අතිකාල පැය</b></td><td><b>' + dur(s.otMin) + '</b></td></tr></table></div>' +
      '<table><tr><td class="l">අනුමත මාසික උපරිම පැය</td><td class="r">' + (s.capH != null ? s.capH + ':00' : 'සීමාවක් නැත') + '</td></tr>' +
      (s.excessMin > 0 ? '<tr><td class="l">සීමාව ඉක්මවූ පැය (ගෙවීම් නොකෙරේ)</td><td class="r">' + dur(s.excessMin) + '</td></tr>' : '') +
      '<tr><td class="l"><b>ගෙවිය යුතු අතිකාල පැය</b></td><td class="r"><b>' + dur(s.payMin) + '</b></td></tr>' +
      '<tr><td class="l">පැයක අනුපාතය (' + money(p.baseSalary) + ' ÷ ' + p.otDivisor + ')</td><td class="r">' + money(s.hourly) + '</td></tr>' +
      '<tr><td class="l"><b>ගෙවිය යුතු අතිකාල මුදල</b></td><td class="r"><b>' + money(s.otAmount) + '</b></td></tr></table>' +
      '<div class="note">ඉහත අතිකාල පැය මා විසින් සේවය කරන ලද බවට සහතික කරමි.</div>' + sigs() + '</div>';
  }
  /* ---------- පොදු 35 (Gen 35) voucher: daily allowance for rest days ---------- */
  const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  function below1000(n) {
    let s = '';
    if (n >= 100) { s += ONES[Math.floor(n / 100)] + ' Hundred'; n %= 100; if (n) s += ' and '; }
    if (n >= 20) { s += TENS[Math.floor(n / 10)]; if (n % 10) s += ' ' + ONES[n % 10]; } else if (n > 0) s += ONES[n];
    return s;
  }
  function numWords(n) {
    n = Math.floor(n);
    if (n === 0) return 'Nil';
    const parts = [];
    const m = Math.floor(n / 1e6), t = Math.floor((n % 1e6) / 1000), r = n % 1000;
    if (m) parts.push(below1000(m) + ' Million');
    if (t) parts.push(below1000(t) + ' Thousand');
    if (r) parts.push((m || t) && r < 100 ? 'and ' + below1000(r) : below1000(r));
    return parts.join(' ');
  }

  /* amount in Sinhala words */
  const SI1 = ['', 'එක', 'දෙක', 'තුන', 'හතර', 'පහ', 'හය', 'හත', 'අට', 'නවය', 'දහය', 'එකොළහ', 'දොළහ', 'දහතුන', 'දාහතර', 'පහළොව', 'දහසය', 'දාහත', 'දහඅට', 'දහනවය'];
  const SIt = ['', '', 'විස්ස', 'තිහ', 'හතළිහ', 'පනහ', 'හැට', 'හැත්තෑව', 'අසූව', 'අනූව'];
  const SIts = ['', '', 'විසි', 'තිස්', 'හතළිස්', 'පනස්', 'හැට', 'හැත්තෑ', 'අසූ', 'අනූ'];
  const SIu = ['', 'එක', 'දෙක', 'තුන', 'හතර', 'පහ', 'හය', 'හත', 'අට', 'නවය'];
  const SIh = ['', 'එකසිය', 'දෙසිය', 'තුන්සිය', 'හාරසිය', 'පන්සිය', 'හයසිය', 'හත්සිය', 'අටසිය', 'නවසිය'];
  const SIm = ['', '', 'දෙ', 'තුන්', 'හාර', 'පන්', 'හය', 'හත්', 'අට', 'නව'];
  function siBelow100(n) {
    if (n < 20) return SI1[n];
    const t = Math.floor(n / 10), u = n % 10;
    return u ? SIts[t] + SIu[u] : SIt[t];
  }
  const SIpre = { 10: 'දස', 11: 'එකොළොස්', 12: 'දොළොස්', 13: 'දහතුන්', 14: 'දාහතර', 15: 'පහළොස්', 16: 'දහසය', 17: 'දාහත්', 18: 'දහඅට', 19: 'දහනව' };
  function siPre(n) { /* number as it combines before දහස් / ලක්ෂ */
    if (n < 10) return SIu[n];
    if (n < 20) return SIpre[n];
    const t = Math.floor(n / 10), u = n % 10;
    return SIts[t] + SIu[u];
  }
  function siBelow1000(n) {
    const h = Math.floor(n / 100), r = n % 100;
    if (!h) return siBelow100(r);
    if (!r) return h === 1 ? 'සියය' : SIh[h].replace('සිය', 'සිය');
    return SIh[h] + ' ' + siBelow100(r);
  }
  function siMult(n, unit) { // n of a unit (දහස / ලක්ෂ / මිලියන)
    if (n === 1) return unit === 'දහස' ? 'එක් දහස' : 'එක් ' + unit;
    if (n < 10) return (unit === 'දහස' ? SIm[n] : SIu[n] + ' ') + unit;
    return siBelow1000(n) + ' ' + unit;
  }
  function siWords(n, noYi) {
    n = Math.floor(n);
    if (n === 0) return 'ශූන්‍ය';
    const parts = [];
    const m = Math.floor(n / 1e6), l = Math.floor((n % 1e6) / 1e5), t = Math.floor((n % 1e5) / 1000), r = n % 1000;
    if (m) parts.push(siBelow1000(m) + ' මිලියන');
    if (l) parts.push((l === 1 ? 'එක්' : siPre(l)) + ' ලක්ෂ');
    if (t) parts.push(t < 10 ? (t === 1 ? 'එක් දහස' : SIm[t] + 'දහස') : siPre(t) + (r ? ' දහස්' : ' දහස'));
    if (r) parts.push(siBelow1000(r));
    let w = parts.join(' ');
    return noYi ? w : w + 'යි';
  }
  /* plain form (…සිය → …සියය) and 'ක්' form (එකක්, පනහක්, පන්සියයක්, ලක්ෂයක්, මිලියනයක්) */
  function siPlain(n) { const w = siWords(n, true); return /සිය$/.test(w) ? w + 'ය' : w; }
  function siAk(n) { const w = siWords(n, true); if (/සිය$/.test(w)) return w + 'යක්'; if (/(ලක්ෂ|මිලියන)$/.test(w)) return w + 'යක්'; return w + 'ක්'; }
  const EDA = (css) => { const m = css && /--ed:([a-z0-9]+)/.exec(css); return m ? ' data-w="' + m[1] + '"' : ''; };
  /* saved edits of the amount-in-words text: DB.wordsOv[kind|month] = { amt, v:{key:text} } */
  const wOv = (kind, mk, key, amt, auto) => { const o = (DB.wordsOv || {})[kind + '|' + mk]; return o && o.amt === amt && o.v && o.v[key] != null ? o.v[key] : auto; };
  const g35 = { A: (x, top, txt, css) => '<div class="a"' + EDA(css) + ' style="left:' + x + 'pt;top:' + top + 'pt;' + (css || '') + '">' + esc(txt) + '</div>',
    R: (x0, x1, top, txt, css) => '<div class="a" style="left:' + x0 + 'pt;width:' + (x1 - x0) + 'pt;top:' + top + 'pt;text-align:right;' + (css || '') + '">' + esc(txt) + '</div>' };
  function g35Voucher(c, mk) {
    const s = c.sum, S = DB.settings, p = c.profile || {};
    const station = stn();
    const salNo = p.salaryNo != null ? p.salaryNo : S.salaryNo;
    const pr = Object.assign({ fx: 0, fy: 0, bx: 0, by: 0, rotBack: false }, S.print || {}, p.print || {});
    const [y, m] = mk.split('-').map(Number);
    const cd = new Date(c.at || Date.now());
    const dateTxt = cd.getFullYear() + '.' + pad(cd.getMonth() + 1) + '.';
    const days = s.allowPay != null ? s.allowPay : s.allowDays;
    const amount = OT.round2(days * s.daily);
    const rs = Math.floor(amount), cts = Math.round((amount - rs) * 100); curVoucher.amt = amount;
    const rsTxt = rs.toLocaleString('en-US'), ctsTxt = pad(cts);
    const A = g35.A, R = g35.R;
    const fmt2 = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const srows = s.allowRows || [];
    const isPHd = (ds) => { const w = new Date(ds + 'T00:00:00').getDay(); return w >= 1 && w <= 5 && !!H()[ds]; };
    const hasPH = srows.some((r) => isPHd(r.date)), hasWE = srows.some((r) => !isPHd(r.date)) || !hasPH;
    const kSi = hasPH && hasWE ? 'රජයේ ප්‍රසිද්ධ නිවාඩු දිනයන්හි හා සති අන්ත විවේක දිනයන්හි' : hasPH ? 'රජයේ ප්‍රසිද්ධ නිවාඩු දිනයන්හි' : 'සති අන්ත විවේක දිනයන්හි';
    const kEn = hasPH && hasWE ? 'public holidays and weekend off days' : hasPH ? 'public holidays' : 'weekend off days';
    const cSi = hasPH && hasWE ? 'සති විවේක හා ර.ප්‍ර.නි. දින' : hasPH ? 'ර.ප්‍ර.නි. දින' : 'සති විවේක දින';
    const desc = lg(y + ' ' + MONTHS[m - 1] + ' මස ' + kSi + ' මෙම ආයතනයේ සේවය කිරීම වෙනුවෙන්',
      'For services rendered at this institution on ' + kEn + ' in ' + MONTHS_EN[m - 1] + ' ' + y);
    /* front page (coordinates in pt, measured from the form) */
    const FSH = 108; /* form moved up so only 1.5in stays blank at the top */
    let f = '<img class="bg" src="forms/gen35-front.png" alt="" style="transform:translateY(-' + FSH + 'pt)">';
    f += '<div class="lay" style="transform:translateY(-' + FSH + 'pt)">';
    f += '<div class="a" style="left:0;width:595pt;top:186pt;text-align:center;font-size:11pt;font-weight:700">' + lg('වැටුප් අංකය - ', 'Salary No. - ') + esc(salNo || '') + '</div>';
    f += A(158, 272.3, station || '');
    f += A(118, 302.8, p.name != null ? p.name : S.name);
    f += A(76, 380, dateTxt);
    f += '<div class="a" style="left:124pt;top:378pt;width:199pt;white-space:normal;font-size:8.6pt;line-height:11.5pt">' + esc(desc) + '</div>';
    f += A(167.7, 423.5, lg('විස්තර පසු පිටේ දක්වා ඇත.', 'Details are given overleaf.'));
    f += R(185.8, 311.8, 448, lg('දින ගණන - ', 'No. of days - ') + pad(days));
    f += R(329, 380, 448, s.daily.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
    f += R(386, 456, 448, rsTxt) + R(462, 488, 448, ctsTxt);
    f += R(386, 456, 497, rsTxt, 'font-weight:700') + R(462, 488, 497, ctsTxt, 'font-weight:700');
    if (LANG() === 'en') f += A(140, 641, wOv('al', mk, 'ew1', amount, numWords(rs)), 'font-size:9pt;--ed:ew1') + A(202, 669, wOv('al', mk, 'ew2', amount, cts ? numWords(cts) : 'Nil'), 'font-size:9pt;--ed:ew2');
    else f += A(372, 526, wOv('al', mk, 'sw1', amount, siPlain(rs)), 'font-size:9pt;--ed:sw1') + A(92, 553, wOv('al', mk, 'sw2', amount, cts ? siAk(cts) : '—— ක්'), 'font-size:9pt;--ed:sw2');
    f += '</div>';
    /* back page: table of eligible days, placed in the blank area at the top */
    const alDates = new Set((s.allowRows || []).map((r) => r.date));
    const dot = (v) => String(v).replace(':', '.');
    const isNight = (d, e) => { const q = s.rows.find((x) => x.date === d); return !!(q && q.res && q.res.overnight) || !!(e && e.in && e.out && OT.toMin(e.out) <= OT.toMin(e.in)); };
    const rows = (s.allowRows || []).slice(0, 32).map((r, i) => {
      let tin, tout;
      if (r.cont) {
        const pe = r.contEntry || (s.rows.find((x) => x.date === r.cont) || {}).entry || {};
        tin = (alDates.has(r.cont) ? lg('රාත්‍රී සේවය', 'Night service') : lg('පෙර දින රාත්‍රී සේවය', 'Previous day night service')) + '\n00.00'; tout = dot(hm(pe.out));
      }
      else {
        tin = dot(hm(r.entry && r.entry.in)); tout = dot(hm(r.entry && r.entry.out));
        if (isNight(r.date, r.entry)) tout = alDates.has(OT.addDays(r.date, 1)) ? lg('රාත්‍රී සේවය', 'Night service') + '\n00.00' : '00.00';
      }
      return { n: i + 1, d: r.date.replace(/-/g, '.') + (isPHd(r.date) ? ' (PH)' : ''), tin, tout };
    });
    const exNote = s.excessDays > 0;
    const TTOP = 458;
    const budget = 822 - TTOP - 14 - 4 - 22 - 10;
    const ROW = 19.84; /* 7mm rows */
    const two = rows.length > 0 && Math.min(ROW, budget / (rows.length + 1)) < 16;
    const per = two ? Math.ceil(rows.length / 2) : rows.length;
    const w = two ? [22, 74, 52, 52] : [50, 120, 90, 90];
    /* 1.5in blank at the top, table below it, the printed clauses start right under the table (moved up as far as possible) */
    const rowH = Math.min(ROW, Math.floor((budget / (per + 1)) * 10) / 10);
    const fs = rowH >= 16 ? 9 : Math.max(6.2, Math.round(rowH * 0.5 * 10) / 10);
    const tblH = rows.length ? rowH * (per + 1) : 12;
    const HH = 14 + tblH + 4 + 22 + (exNote ? 10 : 0);
    const BDY = -198.4; /* printed clauses moved up 70mm; table and the two lines go below them */
    const two1 = (t) => t.indexOf('\n') > -1 ? '<div style="line-height:' + ((rowH - 2) / 2).toFixed(1) + 'pt;font-size:' + (fs * (two ? 0.6 : 0.8)).toFixed(1) + 'pt">' + esc(t).replace('\n', '<br>') + '</div>' : esc(t);
    const tbl = (rs2) => '<table class="g35t" style="font-size:' + fs + 'pt;--lh:' + (rowH - 2) + 'pt"><colgroup>' + w.map((x) => '<col style="width:' + x + 'pt">').join('') + '</colgroup><tr><th>' + lg('අනු අංකය', 'Serial No.') + '</th><th>' + lg('දිනය', 'Date') + '</th><th>' + lg('පැමිණීම', 'Arrival') + '</th><th>' + lg('පිටවීම', 'Departure') + '</th></tr>' +
      rs2.map((r) => '<tr><td>' + r.n + '</td><td>' + r.d + '</td><td>' + two1(r.tin) + '</td><td>' + two1(r.tout) + '</td></tr>').join('') + '</table>';
    let b = '<img class="bg" src="forms/gen35-back.png" alt="" style="transform:translateY(' + BDY.toFixed(1) + 'pt)">';
    b += '<div class="lay"><div class="a" style="left:110pt;top:' + TTOP + 'pt;white-space:normal">' +
      '<div style="font-size:8.5pt;font-weight:700;margin-bottom:3pt">' + lg('සේවය කළ දින විස්තරය – ' + y + ' ' + MONTHS[m - 1], 'Details of days worked – ' + MONTHS_EN[m - 1] + ' ' + y) + '</div>' +
      (rows.length ? '<div style="display:flex;gap:10pt;align-items:flex-start">' + (two ? tbl(rows.slice(0, per)) + tbl(rows.slice(per)) : tbl(rows)) + '</div>' : '<div style="font-size:8.5pt">' + lg('දීමනා සඳහා සුදුසු දින නැත', 'No eligible days') + '</div>') +
      '<div style="font-size:8.5pt;line-height:11pt;margin-top:4pt;white-space:nowrap">' + lg('මූලික වැටුප - රු. ', 'Basic salary - Rs. ') + fmt2(p.baseSalary != null ? p.baseSalary : S.baseSalary) + '&emsp;' + lg('දිනක වැටුප - රු. ', 'Daily rate - Rs. ') + fmt2(s.daily) +
      '<br>' + lg('සේවය කල ' + cSi + ' ගණන - ', 'No. of ' + kEn + ' worked - ') + pad(days) + '&emsp;' + lg('ඉල්ලන මුදල - රු. ', 'Amount claimed - Rs. ') + fmt2(amount) + '</div>' +
      (exNote ? '<div style="font-size:7.5pt;margin-top:2pt">' + lg('සේවය කළ දින ', 'Days worked ') + s.allowDays + lg(' · අනුමත දින ', ' · Approved days ') + (s.dayCap != null ? s.dayCap : '') + lg(' (ගෙවන දින ', ' (Days payable ') + days + ')</div>' : '') + '</div></div>';
    return '<div class="pgw"><div class="pg35">' + f + '</div><div class="pg35' + '' + '">' + b + '</div></div>';
  }
  function scaleG35() {
    const z = Math.min(1, (window.innerWidth - 16) / (595.28 * 4 / 3));
    document.querySelectorAll('.pg35').forEach((e) => { e.style.zoom = z; });
  }
  window.addEventListener('resize', scaleG35);

  /* ---------- පොදු 35 අ (Gen 35a) overtime voucher: full form printed on blank A4 ---------- */
  function fmtHrs(min) { return String(Math.round(min / 60 * 100) / 100); }
  function otRows(s) {
    const out = [];
    for (const r of s.rows) {
      const res = r.res;
      if (!res || !res.valid) continue;
      if (res.kind === 'worked') {
        const e = r.entry || {};
        if (res.overnight) {
          const post = res.post || 0;
          const pre = res.splitNext != null ? res.ot : res.ot - post;
          if (res.splitNext == null && post > 0 && res.ot > 0) { out.push({ date: r.date, in: e.in, out: '--', min: res.ot, g: 1 }); out.push({ date: OT.addDays(r.date, 1), in: '--', out: e.out, min: 0, g: 2 }); }
          else {
          if (pre > 0) out.push({ date: r.date, in: e.in, out: '24:00', min: pre });
          if (res.splitNext == null && post > 0) out.push({ date: OT.addDays(r.date, 1), in: '00:00', out: e.out, min: post });
          }
        } else if (res.ot > 0) { const to = e.otTo && OT.toMin(e.otTo) < OT.toMin(e.out) ? e.otTo : e.out; out.push({ date: r.date, in: e.in, out: to, min: res.ot }); }
      } else if (res.kind === 'cont' && res.ot > 0) {
        out.push({ date: r.date, in: '00:00', out: (res.contEntry || {}).out, min: res.ot });
      }
    }
    return out;
  }
  const FM = { TS: 8.28, topcuts: [[164.88, 2.52], [177.12, 3.24], [189.36, 3.24], [324.0, 2.88], [338.76, 2.88]],
    botcuts: [[731.88, 1.8], [743.4, 1.44], [753.12, 1.08], [762.48, 2.52], [783.72, 1.08]], BT: 388.8, BH: 355.32, DBH: 53.64, topTotal: 14.76 };
  const mapTop = (y) => y - FM.TS - FM.topcuts.reduce((a, c) => a + (c[0] <= y ? c[1] : 0), 0);
  const mapBot = (y) => y - FM.TS - FM.topTotal + FM.DBH - FM.botcuts.reduce((a, c) => a + (c[0] <= y ? c[1] : 0), 0);
  function g35aVoucher(c, mk) {
    const s = c.sum, S = DB.settings, p = c.profile || {};
    const [y, m] = mk.split('-').map(Number);
    const hol = H();
    const rows = otRows(s);
    const BT = FM.BT, BH = FM.BH, PER = 31, MINL = 18;
    const A = g35.A;
    const fmt2 = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const tag = (ds) => { const w = new Date(ds + 'T00:00:00').getDay(); return w === 6 ? 'SA' : w === 0 ? 'SU' : hol[ds] ? 'PH' : ''; };
    const station = stn();
    const wdesc = p.workDesc != null ? p.workDesc : S.workDesc;
    const scode = p.subjectCode != null ? p.subjectCode : S.subjectCode;
    const salNo = p.salaryNo != null ? p.salaryNo : S.salaryNo;
    const unitsOn = !!(p.printUnits != null ? p.printUnits : S.printUnits);
    const codeLine = scode ? lg(scode + ' විෂයයට අයත් රාජකාරි', 'Duties under subject ' + scode) : '';
    const payUnit = p.payUnit != null ? p.payUnit : S.payUnit;
    const lastDay = new Date(y, m, 0).getDate();
    const cd = new Date(c.at || Date.now());
    const dateTxt = cd.getFullYear() + '.' + pad(cd.getMonth() + 1) + '.';
    const amount = s.otAmount;
    const rs = Math.floor(amount), cts = Math.round((amount - rs) * 100); curVoucher.amt = amount;
    const C = (x0, x1, top, txt, css) => '<div class="a" style="left:' + x0 + 'pt;width:' + (x1 - x0) + 'pt;top:' + top.toFixed(2) + 'pt;text-align:center;' + (css || '') + '">' + esc(txt) + '</div>';
    const At = (x, y0, txt, css) => A(x, +mapTop(y0).toFixed(2), txt, css);
    const Ab = (x, y0, txt, css) => A(x, +mapBot(y0).toFixed(2), txt, css);
    const chunks = [];
    { let cur = []; rows.forEach((r) => { if (cur.length >= PER || (r.g === 1 && cur.length >= PER - 1)) { chunks.push(cur); cur = []; } cur.push(r); }); if (cur.length || !chunks.length) chunks.push(cur); }
    const pages = chunks.map((ch, ci) => {
      const last = ci === chunks.length - 1;
      const L = Math.max(MINL, ch.length), pitch = BH / L;
      let f = '<img class="bg" src="forms/gen35a-1.png" alt="">';
      f += '<div class="lay">';
      f += C(0, 595, 15, lg('වැටුප් අංකය - ', 'Salary No. - ') + (salNo || ''), 'font-size:11pt');
      if (chunks.length > 1) f += '<div class="a" style="left:430pt;width:120pt;text-align:right;top:10pt;font-size:8pt">' + lg('පිටුව ', 'Page ') + (ci + 1) + ' / ' + chunks.length + '</div>';
      /* A. authorisation */
      f += At(166.5, 78, p.name != null ? p.name : S.name, 'width:165pt;overflow:hidden');
      { const dg = String(p.designation != null ? p.designation : S.designation || ''); const two = dg.length > 20;
        f += two ? At(430, 82, dg, 'width:124pt;white-space:normal;line-height:8.8pt;font-size:8pt;overflow:hidden;height:18pt') : At(430, 83, dg, 'width:122pt;overflow:hidden'); }
      f += At(158, 112, station || '', 'width:170pt;overflow:hidden');
      f += At(412, 110, LANG() === 'en' ? tr(payUnit || '') : (payUnit || ''), 'width:135pt;overflow:hidden');
      f += At(158, 142.5, fmt2(p.baseSalary != null ? p.baseSalary : S.baseSalary));
      f += At(446, 140.5, fmt2(s.hourly));
      const sm = pad(m);
      f += C(47.9, 73.1, mapTop(278), String(y), 'font-size:7.5pt') + C(47.9, 73.1, mapTop(295.5), sm + '.01', 'font-size:7.5pt');
      f += C(73.1, 100.4, mapTop(278), String(y), 'font-size:7.5pt') + C(73.1, 100.4, mapTop(295.5), sm + '.' + pad(lastDay), 'font-size:7.5pt');
      if (s.capH != null) f += C(100.4, 169.9, mapTop(279), String(s.capH));
      if (codeLine) f += C(169.9, 369.7, mapTop(287) - 2.84, codeLine, 'font-size:8.6pt');
      /* 7. table body */
      for (let i = 1; i < L; i++) f += '<div style="position:absolute;left:47.9pt;width:' + (ch[i] && ch[i].g === 2 ? 118.8 : 171) + 'pt;top:' + (BT + i * pitch).toFixed(2) + 'pt;border-top:.6pt dotted #000"></div>';
      const fs = Math.min(9, Math.round(pitch * 0.62 * 10) / 10);
      ch.forEach((r, i) => {
        const top = BT + i * pitch;
        const row = 'top:' + top.toFixed(2) + 'pt;height:' + pitch.toFixed(2) + 'pt;line-height:' + pitch.toFixed(2) + 'pt;font-size:' + fs + 'pt;';
        const cell = (x0, x1, tx) => '<div class="a" style="left:' + x0 + 'pt;width:' + (x1 - x0) + 'pt;text-align:center;' + row + '">' + esc(tx) + '</div>';
        const tg = tag(r.date);
        if (tg) f += '<div class="a" style="left:27pt;width:19.5pt;text-align:right;' + row + '">' + tg + '</div>';
        f += cell(47.9, 96.5, r.date.replace(/-/g, '.')) + cell(96.5, 132.8, r.in === '--' ? '--' : hm(r.in)) + cell(132.8, 166.7, r.out === '--' ? '--' : hm(r.out));
        if (r.g === 1) {
          const gh = 2 * pitch, grow = 'top:' + top.toFixed(2) + 'pt;height:' + gh.toFixed(2) + 'pt;line-height:' + gh.toFixed(2) + 'pt;font-size:' + fs + 'pt;';
          f += '<div class="a" style="left:167.5pt;width:9pt;text-align:center;font-weight:700;' + grow + '">N</div>';
          f += '<svg style="position:absolute;left:177.5pt;top:' + (top + 1).toFixed(2) + 'pt;width:5pt;height:' + (gh - 2).toFixed(2) + 'pt" viewBox="0 0 10 100" preserveAspectRatio="none"><path d="M0.5 0.5 Q5 0.5 5 8 L5 42 Q5 50 9.5 50 Q5 50 5 58 L5 92 Q5 99.5 0.5 99.5" fill="none" stroke="#000" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>';
          f += '<div class="a" style="left:183pt;width:35.9pt;text-align:center;' + grow + '">' + esc(fmtHrs(r.min)) + '</div>';
        } else if (r.g !== 2) f += cell(166.7, 218.9, fmtHrs(r.min));
      });
      /* (d) description once, with a brace spanning all the day rows */
      const dtxt = esc(wdesc || '');
      if (codeLine || dtxt) {
        const bh = Math.max(ch.length, 1) * pitch - 2, cOff = codeLine ? 28.35 : 0;
        f += '<svg style="position:absolute;left:220.5pt;top:' + (BT + 1).toFixed(2) + 'pt;width:6pt;height:' + bh.toFixed(2) + 'pt" viewBox="0 0 10 100" preserveAspectRatio="none"><path d="M0.5 0.5 Q5 0.5 5 8 L5 42 Q5 50 9.5 50 Q5 50 5 58 L5 92 Q5 99.5 0.5 99.5" fill="none" stroke="#000" stroke-width="1.1" vector-effect="non-scaling-stroke"/></svg>';
        if (codeLine) f += '<div class="a" style="left:229pt;top:' + (BT + 2 + 14.17).toFixed(2) + 'pt;width:138pt;white-space:nowrap;font-size:8.2pt;line-height:1.25;font-weight:700">' + esc(codeLine) + '</div>';
        if (dtxt) f += '<div class="a fitbox" data-fit="8.2" style="left:229pt;top:' + (BT + 2 + cOff).toFixed(2) + 'pt;width:138pt;height:' + (BH - 6 - cOff).toFixed(2) + 'pt;white-space:pre-wrap;font-size:8.2pt;line-height:1.25;overflow:hidden">' + dtxt + '</div>';
      }
      /* (e) units sentence, three lines */
      if (unitsOn) f += '<div class="a" style="left:371pt;width:69pt;top:' + (BT + 3).toFixed(2) + 'pt;text-align:center;font-size:7.2pt;line-height:9.4pt">' + lg('මාසයට අදාල<br>වැඩ ඒකක සියල්ල<br>අවසන් කර ඇත', 'All units of work<br>for the month have<br>been completed') + '</div>';
      /* total, 8, 9 */
      const sub = ch.reduce((a, r) => a + r.min, 0);
      if (last && s.payMin < s.otMin) {
        const aw = fmtHrs(s.otMin), pw = fmtHrs(s.payMin);
        f += '<div class="a" style="left:166.7pt;width:52.2pt;top:' + mapBot(717.5).toFixed(2) + 'pt;text-align:center;white-space:nowrap;font-weight:700;font-size:' + ((aw.length + pw.length) > 8 ? 7.4 : 8.6) + 'pt"><span style="text-decoration:line-through;font-weight:400">' + esc(aw) + '</span> ' + esc(pw) + '</div>';
      } else f += C(166.7, 218.9, mapBot(717.5), fmtHrs(last ? s.otMin : sub), 'font-weight:700');
      if (!last) f += Ab(222, 717.5, lg('(ඉදිරියට – ඊළඟ පිටුව බලන්න)', '(continued – see next page)'), 'font-size:8pt');
      else {
        const words = LANG() === 'en' ? 'Rupees ' + numWords(rs) + (cts ? ' and cents ' + numWords(cts) : '') + ' only' : 'රුපියල් ' + (cts ? siPlain(rs) + ' කුත් ශත ' + siAk(cts) : siAk(rs)) + ' පමණයි';
        f += Ab(232, 740, wOv('ot', mk, 'aw', amount, words + '  (' + lg('රු. ', 'Rs. ') + fmt2(amount) + ')'), 'font-size:8.6pt;width:318pt;white-space:nowrap;overflow:hidden;--ed:aw');
        f += Ab(439, 780, dateTxt);
      }
      f += '</div>';
      return '<div class="pg35">' + f + '</div>';
    });
    pages.push('<div class="pg35"><img class="bg" src="forms/gen35a-2.png" alt=""></div>');
    return '<div class="pgw">' + pages.join('') + '</div>';
  }
  function fitAll() {
    document.querySelectorAll('[data-fit]').forEach((el) => {
      let fs = parseFloat(el.dataset.fit) || 8; el.style.fontSize = fs + 'pt';
      let n = 0;
      while (el.scrollHeight > el.clientHeight + 1 && fs > 4.5 && n++ < 40) { fs -= 0.3; el.style.fontSize = fs.toFixed(1) + 'pt'; }
    });
  }

  /* ---------- A4 PDF export (no print dialog needed) ---------- */
  async function toDataURL(url) {
    const r = await fetch(url); const b = await r.blob();
    return await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); });
  }
  async function pageCss() {
    let css = '';
    for (const sh of Array.from(document.styleSheets)) { try { for (const r of Array.from(sh.cssRules)) if (r.type !== 7 || true) css += r.cssText + '\n'; } catch (e) {} }
    const urls = Array.from(new Set((css.match(/url\(["']?(?!data:)[^)"']+["']?\)/g) || [])));
    for (const u of urls) { const p = u.replace(/^url\(["']?/, '').replace(/["']?\)$/, ''); try { css = css.split(u).join('url(' + await toDataURL(p) + ')'); } catch (e) {} }
    return css;
  }
  async function pageToJpeg(pg, css) {
    const cl = pg.cloneNode(true);
    cl.style.cssText = 'width:210mm;height:297mm;margin:0;box-shadow:none;transform:none;zoom:1;position:relative;overflow:hidden;background:#fff';
    cl.querySelectorAll('[contenteditable]').forEach((e) => e.removeAttribute('contenteditable'));
    for (const im of Array.from(cl.querySelectorAll('img'))) { const src = im.getAttribute('src'); if (src && !src.startsWith('data:')) im.setAttribute('src', await toDataURL(src)); }
    const W = 794, Hh = 1123;
    const xml = new XMLSerializer().serializeToString(cl);
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + Hh + '"><foreignObject x="0" y="0" width="' + W + '" height="' + Hh + '"><div xmlns="http://www.w3.org/1999/xhtml"><style><![CDATA[' + css + ']]></style>' + xml + '</div></foreignObject></svg>';
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('render')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = Hh * 2;
    const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
    const b64 = cv.toDataURL('image/jpeg', 0.92).split(',')[1];
    const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return { u8, w: cv.width, h: cv.height };
  }
  function buildPdf(imgs) {
    const enc = new TextEncoder(), parts = [], off = []; let len = 0;
    const put = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
    const obj = (n, body) => { off[n] = len; put(n + ' 0 obj\n'); put(body); put('\nendobj\n'); };
    put('%PDF-1.4\n');
    const N = imgs.length, kids = imgs.map((_, i) => (3 + i * 3) + ' 0 R').join(' ');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [' + kids + '] /Count ' + N + ' >>');
    imgs.forEach((im, i) => {
      const p = 3 + i * 3, c = p + 1, x = p + 2;
      obj(p, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ' + x + ' 0 R >> >> /Contents ' + c + ' 0 R >>');
      const cs = 'q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
      obj(c, '<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream');
      off[x] = len; put(x + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.u8.length + ' >>\nstream\n'); put(im.u8); put('\nendstream\nendobj\n');
    });
    const total = 3 + N * 3, xr = len;
    let t = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (let i = 1; i < total; i++) t += String(off[i]).padStart(10, '0') + ' 00000 n \n';
    put(t + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
  async function savePdf(name, share) {
    toast(lg('PDF සකසමින්… ටිකක් රැඳී සිටින්න', 'Preparing PDF… please wait'));
    try {
      const css = await pageCss();
      const pages = Array.from(document.querySelectorAll('#voucher .pg35')), imgs = [];
      for (const pg of pages) imgs.push(await pageToJpeg(pg, css));
      const blob = buildPdf(imgs);
      if (IS_APK) { try { await apkShare(blob, name, name); } catch (e) { if (!apkCancelled(e)) toast(lg('PDF Share කළ නොහැකි විය', 'Could not share the PDF'), true); } return; }
      if (share) {
        const f = new File([blob], name, { type: 'application/pdf' });
        try {
          if (navigator.share && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return; }
        } catch (e) { if (e && e.name === 'AbortError') return; }
        toast(lg('මේ ෆෝන් එකේ Share කළ නොහැක. "PDF SAVE" භාවිතා කරන්න.', 'Sharing is not available here. Use "Save PDF".'), true); return;
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      toast(lg('PDF SAVED (Downloads)', 'PDF saved (Downloads)'));
    } catch (e) { toast(lg('PDF සෑදීමට නොහැකි විය – "මුද්‍රණය" භාවිතා කරන්න', 'Could not create PDF – use "Print"'), true); }
  }

  let curVoucher = { kind: '', mk: '' };
  function showVoucher(kind, mk, live) {
    curVoucher = { kind, mk, live };
    const c = snapshotFor(mk, live);
    $('#voucher').innerHTML = '<div class="tb"><button class="btn gold sm" data-a="pdf">' + lg('📄 PDF SAVE (A4)', '📄 Save PDF (A4)') + '</button><button class="btn gold sm" data-a="pdfshare">' + lg('📤 Share', '📤 Share') + '</button><button class="btn alt sm" style="color:#fff;border-color:#fff" data-a="print">' + lg('PRINT', '🖨 Print') + '</button>' +
            '<button class="btn alt sm" style="color:#fff;border-color:#fff" data-a="closeVoucher">CLOSE</button></div>' +
      '<div class="edhint"><button class="btn sm" data-a="chkwords">🔍 ' + lg('මුදල අකුරින් තිබෙන ආකාරය පරීක්‍ෂා කරන්න', 'Check how the amount is written') + '</button></div>' +
      (kind === 'ot' ? g35aVoucher(c, mk) : g35Voucher(c, mk));
    $('#voucher').classList.add('on');
    $('#voucher').classList.remove('nobg');
    scaleG35(); fitAll();
  }

  /* ---------- actions ---------- */
  function setPath(path, val) {
    const ks = path.split('.'); let o = DB.settings;
    for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = val;
  }
  function shiftMonth(n) {
    const [y, m] = view.month.split('-').map(Number);
    const d = new Date(y, m - 1 + n, 1);
    view.month = d.getFullYear() + '-' + pad(d.getMonth() + 1);
  }
  function scrollHelp() {
    const go = () => { const d = document.querySelector('details.help[open]'); if (!d) { window.scrollTo(0, 0); return; } const hd = document.querySelector('header.top'), nv = document.getElementById('nav'); const off = (hd ? hd.offsetHeight : 0) + 12; window.scrollTo(0, Math.max(0, d.getBoundingClientRect().top + window.pageYOffset - off)); };
    go(); setTimeout(go, 150); setTimeout(go, 500);
  }
  function goAfterSave() {
    if (!view.guide || DB.settings.guideDone) return false;
    DB.settings.guideDone = true; view.guide = false; view.guideBtn = true; save();
    view.tab = 'help'; view.hs = 'tips'; view.helpOpen = 'දිනපතා සටහන්'; render();
    scrollHelp();
    toast(lg('SAVED. SETTINGS LOCKED.', 'Saved – settings locked')); return true;
  }
  const A = {
    tpsel(el) { tpTarget = el.dataset.id; tpStage = 'h'; tpRender(); },
    tph(el) { const [, m] = tpCur(tpTarget); setT(tpTarget, el.dataset.v + ':' + (m || '00')); tpStage = 'm'; tpRender(); },
    tpm(el) { const [h] = tpCur(tpTarget); setT(tpTarget, (h || '08') + ':' + el.dataset.v); tpClose(); },
    tpback() { tpStage = 'h'; tpRender(); },
    tpfwd() { tpStage = 'm'; tpRender(); },
    tpclose() { tpClose(); },
    tptype() {
      const inp = document.getElementById('tpTyped'), er = document.getElementById('tpErr'), v = (inp ? inp.value : '').trim();
      const m = /^(\d{1,2})\s*[.:]?\s*(\d{2})$/.exec(v), h = m ? +m[1] : -1, mi = m ? +m[2] : -1;
      if (!m || h > 23 || mi > 59) { if (er) er.textContent = lg('වේලාව වැරදියි. උදා: 08.30 හෝ 17.45 (පැය 00–23, විනාඩි 00–59)', 'Invalid time. e.g. 08.30 or 17.45'); return; }
      setT(tpTarget, pad(h) + ':' + pad(mi)); tpClose();
    },
    tpclear() { setT(tpTarget, ''); tpClose(); },
    tab(el) { if (view.tab === 'settings' && guardLeave()) return; if (el.dataset.t !== 'help') view.helpOpen = null; view.apptEdit = false; view.tab = el.dataset.t; closeSheet(); render(); window.scrollTo(0, 0); },
    savenext() {
      if (capGuard()) return;
      const S = DB.settings;
      { const L = LV(), seen = {}; L.prev = L.prev.filter((p) => +p.y > 0).reverse().filter((p) => (seen[+p.y] ? false : (seen[+p.y] = true))).reverse().sort((a, b) => a.y - b.y); view.prevNew = false; view.apptEdit = false; }
      if (grpOf(view.st || 'me') === 'x') { S.lockedX = true; view.dirty = false; save(); if (goAfterSave()) return; view.tab = 'home'; render(); window.scrollTo(0, 0); toast(lg('SAVED. SETTINGS LOCKED.', 'Saved – settings locked')); return; }
      { const ms = missingFields(REQ_ME); if (ms.length) { view.st = 'me'; if (view.tab !== 'settings') { view.tab = 'settings'; render(); } toast('SAVE කිරීමට පෙර ඇතුළත් කරන්න: ' + ms.map((k) => FLD_LBL[k]).join(', '), true); focusField(ms[0]); return; } }
      S.locked = true; view.dirty = false; save(); if (goAfterSave()) return;
      view.tab = 'home'; render(); window.scrollTo(0, 0); toast(lg('SAVED. SETTINGS LOCKED.', 'Saved – settings locked'));
    },
    snav(el) {
      if (guardLeave()) return;
      const i = STABS.findIndex((x) => x[0] === (view.st || 'me')) + Number(el.dataset.d);
      if (i >= 0 && i < STABS.length) { view.st = STABS[i][0]; render(); window.scrollTo(0, 0); }
    },
    dpsel(el) {
      const id = el.dataset.id, y = +document.getElementById(id + 'Y').value, m = +document.getElementById(id + 'M').value, cur = +document.getElementById(id + 'D').value, now = new Date();
      let n = new Date(y, m, 0).getDate(); if (y === now.getFullYear() && m === now.getMonth() + 1) n = now.getDate();
      let p = document.getElementById('dpop'); if (!p) { p = document.createElement('div'); p.id = 'dpop'; p.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px'; document.body.appendChild(p); }
      let o = '<div style="background:var(--card);color:var(--ink);border-radius:18px;padding:14px;width:100%;max-width:340px"><div class="row sb" style="margin-bottom:8px"><b>' + MONTHS_SI[m - 1] + ' – දිනය තෝරන්න</b><button type="button" class="btn alt sm" data-a="dpclose">✕</button></div><div class="tg" style="grid-template-columns:repeat(7,1fr)">';
      for (let i = 1; i <= n; i++) o += '<button type="button" data-a="dpset" data-id="' + id + '" data-v="' + i + '" class="' + (i === cur ? 'on' : '') + '" style="padding:11px 0;font-size:15px">' + i + '</button>';
      p.innerHTML = o + '</div></div>';
    },
    dpset(el) { document.getElementById(el.dataset.id + 'D').value = el.dataset.v; const b = document.getElementById('b_' + el.dataset.id + 'D'); if (b) b.textContent = el.dataset.v; A.dpclose(); },
    lvgrp(el) {
      view.gpDays = el.dataset.days.split(',').map((x) => x.split(':'));
      if (view.gpDays.every(([d]) => !lvTypeOf(d))) { A.lvgrpshow(); return; }
      const p = document.createElement('div'); p.id = 'lockq';
      p.style.cssText = 'position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px';
      p.innerHTML = '<div style="background:var(--card);color:var(--ink);border-radius:18px;padding:16px;width:100%;max-width:340px"><p style="margin:0 0 12px">' + lg('මේ නිවාඩුවේ වර්ගය වෙනස් කරන්න අවශ්‍යද?', 'Do you want to change the type of this leave?') + '</p><div class="row" style="gap:8px"><button class="btn gold" style="flex:1" data-a="lvgrpyes">Yes</button><button class="btn alt" style="flex:1" data-a="lockclose">No</button></div></div>';
      document.body.appendChild(p);
    },
    lvgrpyes() { const p = document.getElementById('lockq'); if (p) p.remove(); A.lvgrpshow(); },
    lvgrpshow() {
      const L = LV(), days = view.gpDays || [], md = (d) => d.slice(5).replace('-', '.');
      const av = lieuList();
      const rows = days.map(([d, a]) => { const t = lvTypeOf(d); let h = '<div style="padding:8px 0;border-top:1px solid var(--line)"><div class="row sb" style="gap:8px;align-items:center"><span><b>' + md(d) + '</b> · ' + fmtL(+a) + '</span>' + lvSel(d, t, 'width:130px').replace('<select data-c="lvtype"', '<select data-gp="1" data-c="lvtype"') + '</div>';
        if (t === 'l') { const o = av.filter((x) => (!x.used && !x.expired) || x.used === d); h += '<div style="margin-top:6px">' + (o.length ? '<select data-gp="1" data-c="lvlieu" data-d="' + d + '" style="width:100%"><option value="">— සේවය කළ දිනය තෝරන්න —</option>' + o.map((x) => '<option value="' + x.d + '"' + (L.lieu[d] === x.d ? ' selected' : '') + '>' + x.d.replace(/-/g, '.') + ' ' + esc(x.kind) + '</option>').join('') + '</select>' : '<span class="mute">ඉතිරි කරගත් දින නෑ.</span>') + '</div>'; }
        return h + '</div>'; }).join('');
      let p = document.getElementById('gpop'); if (!p) { p = document.createElement('div'); p.id = 'gpop'; p.style.cssText = 'position:fixed;inset:0;z-index:85;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px'; document.body.appendChild(p); }
      p.innerHTML = '<div style="background:var(--card);color:var(--ink);border-radius:18px;padding:14px;width:100%;max-width:360px;max-height:88vh;overflow:auto"><b>නිවාඩු වර්ගය වෙනස් කරන්න</b>' + (days.length > 1 ? '<div class="row sb" style="gap:8px;align-items:center;margin:10px 0 4px"><span>සියල්ලටම</span><select data-c="lvgrpall" style="width:130px"><option value="">— තෝරන්න —</option>' + LVT.map((k) => '<option value="' + k + '">' + LVN[k] + '</option>').join('') + '</select></div>' : '') + rows + '<button class="btn gold block" style="margin-top:12px" data-a="lvgrpclose">CLOSE</button></div>';
    },
    lvfixok() { const g = lvGp; if (!g) return; const m = document.getElementById('lvfix'); if (m) m.remove(); lvGp = null; save(); g.done(); },
    lvfixno() { const g = lvGp; if (!g) return; const m = document.getElementById('lvfix'); if (m) m.remove(); lvGp = null; const L = LV(), o = JSON.parse(g.snap); L.types = o.t; L.log = o.l; L.lieu = o.u; g.rollback(); save(); },
    lvfixauto() {
      const g = lvGp; if (!g) return; const L = LV(), pend = g.dates.slice().sort();
      pend.forEach((d) => { L.types[d] = 'q'; delete L.lieu[d]; });
      pend.forEach((d) => { for (const t of ['c', 'v', 'p']) { L.types[d] = t; if (!lvWorse(g.before, lvSnap(g.ys))) return; } });
      lvFixShow();
    },
    lvgrpclose() { const p = document.getElementById('gpop'); if (p) p.remove(); },
    dpclose() { const p = document.getElementById('dpop'); if (p) p.remove(); },
    hstab(el) { view.hs = el.dataset.s; render(); window.scrollTo(0, 0); },
    mstab(el) { view.ms = el.dataset.s; render(); window.scrollTo(0, 0); },
    viewsum() { view.tab = 'month'; view.ms = 'sum'; render(); const e = document.getElementById('mSum'); if (e) e.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0); },
    vtap() {
      const n = Date.now(); vTaps = (n - vTime < 2500) ? vTaps + 1 : 1; vTime = n;
      if (vTaps < 7) return; vTaps = 0;
      const old = document.getElementById('lockq'); if (old) old.remove();
      const p = document.createElement('div'); p.id = 'lockq';
      p.style.cssText = 'position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px';
      p.innerHTML = isAdmin()
        ? '<div style="background:var(--card);color:var(--ink);border-radius:18px;padding:16px;width:100%;max-width:340px"><p style="margin:0 0 12px">Admin mode ඉවත් කරන්නද?</p><div class="row" style="gap:8px"><button class="btn gold" style="flex:1" data-a="admoff">Yes</button><button class="btn alt" style="flex:1" data-a="lockclose">No</button></div></div>'
        : '<div style="background:var(--card);color:var(--ink);border-radius:18px;padding:16px;width:100%;max-width:340px"><p style="margin:0 0 10px">Admin PIN</p><input id="admpin" type="password" inputmode="numeric" style="width:100%;margin-bottom:6px"><div id="admerr" class="mute" style="font-size:12px;min-height:16px;margin-bottom:6px"></div><div class="row" style="gap:8px"><button class="btn gold" style="flex:1" data-a="admok">OK</button><button class="btn alt" style="flex:1" data-a="lockclose">Cancel</button></div></div>';
      document.body.appendChild(p);
    },
    async admok() {
      const i = document.getElementById('admpin'), e = document.getElementById('admerr'); if (!i) return;
      let ok = false; try { ok = (await sha('dutydesk:' + i.value.trim())) === ADM_HASH; } catch (x) { ok = false; }
      if (!ok) { if (e) e.textContent = 'PIN එක වැරදියි'; return; }
      try { localStorage.setItem('ot.adm', '1'); } catch (x) { /* ignore */ }
      const p = document.getElementById('lockq'); if (p) p.remove(); render();
    },
    admoff() { try { localStorage.removeItem('ot.adm'); } catch (x) { /* ignore */ } const p = document.getElementById('lockq'); if (p) p.remove(); render(); },
    aboutapp() { const b = document.getElementById('aboutAppBox'); if (b) b.style.display = b.style.display === 'none' ? 'block' : 'none'; },
    unlock() { if (grpOf(view.st || 'me') === 'x') DB.settings.lockedX = false; else DB.settings.locked = false; view.dirty = true; save(); render(); },
    stab(el) { if (guardLeave()) return; view.st = el.dataset.s; render(); window.scrollTo(0, 0); },
    helpgo(el) {
      if (guardLeave()) return;
      if (el.dataset.g) {
        view.tab = 'settings'; view.st = 'app'; closeSheet(); render();
        const gb = () => { const c = document.getElementById('bkcard'); if (c) { const hd = document.querySelector('header.top'); window.scrollTo(0, Math.max(0, c.getBoundingClientRect().top + window.pageYOffset - (hd ? hd.offsetHeight : 0) - 12)); c.style.outline = '3px solid #e8b53a'; setTimeout(() => { c.style.outline = ''; }, 3000); } };
        gb(); setTimeout(gb, 200); return;
      }
      view.tab = 'help'; view.hs = 'tips'; view.helpOpen = el.dataset.h; closeSheet(); render();
      const f = (el.dataset.f || '').toLowerCase();
      const go = () => {
        const d = document.querySelector('details.help[open]'); if (!d) { window.scrollTo(0, 0); return; }
        let t = d; if (f) { const li = Array.from(d.querySelectorAll('li, p')).find((x) => x.textContent.toLowerCase().indexOf(f) >= 0); if (li) t = li; }
        const hd = document.querySelector('header.top'); window.scrollTo(0, Math.max(0, t.getBoundingClientRect().top + window.pageYOffset - (hd ? hd.offsetHeight : 0) - 12));
        if (t !== d) { t.style.background = 'rgba(245,158,11,.25)'; setTimeout(() => { t.style.background = ''; }, 3000); }
      };
      go(); setTimeout(go, 150); setTimeout(go, 500);
    },
    helpstart() { if (guardLeave()) return; view.tab = 'help'; view.hs = 'tips'; view.helpOpen = 'ආරම්භ කිරීම'; closeSheet(); render(); scrollHelp(); view.helpOpen = null; },
    helplens() { if (guardLeave()) return; view.tab = 'help'; view.hs = 'tips'; view.helpOpen = 'ආරම්භ කිරීම'; closeSheet(); render(); scrollHelp(); view.helpOpen = null; },
    lvopen() { view.lvY = +view.month.slice(0, 4); view.ls = 'year'; view.tab = 'leave'; render(); window.scrollTo(0, 0); },
    lstab(el) { view.ls = el.dataset.s; render(); window.scrollTo(0, 0); },
    lvypg(el) { const n = (view.lvY || new Date().getFullYear()) + +el.dataset.d, mn = minYM(); if (mn && n < +mn.slice(0, 4)) return; view.lvY = n; render(); },
    apptedit() { view.apptEdit = true; render(); },
    yrok(el) { LV().yearOk[+el.dataset.y] = true; save(); render(); },
    yrfix() { view.tab = 'settings'; view.st = 'lv'; render(); window.scrollTo(0, 0); toast('පරණ නිවාඩු SETTINGS → නිවාඩු හි ඇතුළත් කර SAVE කරන්න', true); },
    yrlater() { view.yrLater = true; render(); },
    lvyr(el) { view.lvY = +el.dataset.y; view.ls = 'year'; render(); window.scrollTo(0, 0); },
    lvladd() { const d = dateVal('lvlDate'); if (!d) return toast('වලංගු නොවන දිනයකි', true); const L = LV(); L.lieuLog = L.lieuLog || []; if (L.lieuLog.some((x) => x.d === d)) return toast('මෙම දිනය දැනටමත් ඇතුළත් කර ඇත', true); L.lieuLog.push({ d }); view.dirty = true; save(); render(); toast('එක් කළා'); },
    lvldel(el) { const L = LV(); L.lieuLog = (L.lieuLog || []).filter((x) => x.d !== el.dataset.d); view.dirty = true; save(); render(); },
    lvgoset() { if (view.tab === 'settings' && guardLeave()) return; view.tab = 'settings'; view.st = 'lv'; closeSheet(); render(); window.scrollTo(0, 0); },
    lvadd() {
      const f = dateVal('lvFrom'); let t = dateVal('lvTo'); if (t === '-') t = f; if (!f || !t) return toast('වලංගු නොවන දිනයකි (අනාගත දින ඇතුළත් කළ නොහැක)', true);
      if (t < f) return toast('"දක්වා" දිනය "සිට" දිනයට පෙර විය නොහැක', true);
      const L = LV(), x = { from: f, to: t, sh: document.getElementById('lvSh').checked, eh: document.getElementById('lvEh').checked, t: document.getElementById('lvType').value };
      const days = logDays(x); if (!days.length) return toast('තෝරාගත් දින සියල්ල සති අන්ත / නිවාඩු දින වේ', true);
      if (L.log.some((q) => !(q.to < f || q.from > t))) return toast('මෙම දින දැනටමත් ඇතුළත් කර ඇත', true);
      if (days.some((q) => DB.entries[q.d] && DB.entries[q.d].status === 'leave')) toast('සමහර දින දැනටමත් ඇප් එකේ සටහන් කර ඇත – ඒවා ඇප් සටහනට ප්‍රමුඛතාව ලැබේ');
      lvGuard(days.map((q) => q.d), () => { L.log.push(x); }, () => { render(); }, () => { view.dirty = true; save(); render(); toast('එක් කළා'); });
    },
    lvdel(el) { if (!confirmT('මෙම නිවාඩුව ඉවත් කරන්නද?')) return; const L = LV(); L.log = L.log.filter((x) => x.from !== el.dataset.d); view.dirty = true; save(); render(); },
    lvprevadd() { const L = LV(), last = L.prev[L.prev.length - 1]; L.prev.push({ y: (view.prevNew && last && +last.y > 0) ? +last.y + 1 : '', c: 0, v: 0 }); view.prevNew = true; view.dirty = true; save(); render(); },
    lvprevdel(el) { const L = LV(); L.prev.splice(+el.dataset.i, 1); view.dirty = true; save(); render(); },
    lockedtap() { const b = document.getElementById('unlockBtn'); if (!b) return; b.scrollIntoView({ behavior: 'smooth', block: 'center' }); b.style.outline = '3px solid #dc2626'; setTimeout(() => { b.style.outline = ''; }, 1800); toast(lg('වෙනස් කිරීමට පෙර "CHANGE SETTINGS" තෝරන්න', 'Tap "Edit settings" first'), true); },
    hgonotif() { if (view.tab === 'settings' && guardLeave()) return; view.tab = 'settings'; view.st = 'app'; closeSheet(); render(); const b = document.querySelector('[data-a=notif]'); if (b) { b.scrollIntoView({ behavior: 'smooth', block: 'center' }); b.style.outline = '3px solid #dc2626'; setTimeout(() => { b.style.outline = ''; }, 2500); } },
    hgofield(el) { if (view.tab === 'help' && !DB.settings.guideDone) view.guide = true; goField(el.dataset.f, ''); },
    guidehome() { view.guideBtn = false; view.tab = 'home'; render(); window.scrollTo(0, 0); },
    hgo(el) { if (view.tab === 'settings' && guardLeave()) return; if (view.tab === 'help' && el.dataset.st === 'me' && !DB.settings.guideDone) view.guide = true; view.tab = el.dataset.t; if (el.dataset.st) { if (view.tab === 'month') view.ms = el.dataset.st; else view.st = el.dataset.st; } closeSheet(); render(); window.scrollTo(0, 0); },
    helpna() { toast('සකස් කර අවසන් නැත, පසුව උත්සාහ කරන්න', true); view.tab = 'home'; render(); window.scrollTo(0, 0); },
    setlang(el) { if (!EN_ON) return; DB.settings.lang = el.dataset.l === 'en' ? 'en' : 'si'; save(); location.reload(); },
    prev() { const mn = minYM(); if (mn && view.month <= mn) return; shiftMonth(-1); render(); },
    next() { shiftMonth(1); render(); },
    edit(el) {
      if (needProfile()) return;
      const d = el.dataset.d, e = DB.entries[d];
      if (el.dataset.g && e && ((e.status === 'worked' && e.in && e.out) || e.status === 'leave' || e.status === 'off')) {
        const p = document.createElement('div'); p.id = 'lockq';
        p.style.cssText = 'position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px';
        p.innerHTML = '<div style="background:var(--card);color:var(--ink);border-radius:18px;padding:16px;width:100%;max-width:340px"><b>' + esc(longDate(d)) + '</b><p style="margin:8px 0 12px">' + lg('මේ දවසේ සටහන් දැනටමත් Save වී ඇත. වෙනස් කරන්න අවශ්‍යද?', 'This day is already saved. Do you want to change it?') + '</p><div class="row" style="gap:8px"><button class="btn gold" style="flex:1" data-a="lockedit" data-d="' + d + '">Yes</button><button class="btn alt" style="flex:1" data-a="lockclose">No</button></div></div>';
        document.body.appendChild(p); return;
      }
      openEditor(d);
    },
    lockedit(el) { const p = document.getElementById('lockq'); if (p) p.remove(); openEditor(el.dataset.d); },
    lockclose() { const p = document.getElementById('lockq'); if (p) p.remove(); },
    gotoprofile() { goProfile(); },
    gotoapp() { if (guardLeave()) return; view.tab = 'settings'; view.st = 'app'; render(); window.scrollTo(0, 0); },
    closeSheet,
    togcal() { view.showCal = !view.showCal; render(); },
    gotoday() { view.month = todayStr().slice(0, 7); render(); },
    addcap() {
      const m = $('#capm').value, hv = $('#caph').value, dv = $('#capd').value;
      if (!/^\d{4}-\d{2}$/.test(m)) return toast('මාසයක් තෝරන්න', true);
      const S = DB.settings; S.monthCaps = S.monthCaps || {}; S.monthDayCaps = S.monthDayCaps || {};
      if (hv === '') delete S.monthCaps[m]; else S.monthCaps[m] = Number(hv) === 0 ? 'none' : Number(hv);
      if (dv === '') delete S.monthDayCaps[m]; else S.monthDayCaps[m] = Number(dv) === 0 ? 'none' : Number(dv);
      view.capDirty = false; save(); render(); toast('සීමාව SAVE විය.');
    },
    nocap(el) {
      const m = $('#capm').value;
      if (!/^\d{4}-\d{2}$/.test(m)) return toast('මාසයක් තෝරන්න', true);
      const S = DB.settings; S.monthCaps = S.monthCaps || {}; S.monthDayCaps = S.monthDayCaps || {};
      (el.dataset.t === 'h' ? S.monthCaps : S.monthDayCaps)[m] = 'none';
      view.capDirty = false; save(); render(); toast((el.dataset.t === 'h' ? 'OT පැය' : 'විවේක දින') + ' සීමාව ඉවත් කළා');
    },
    nightother(el) {
      const y = el.dataset.d; nightExitOnly = y; A.edit({ dataset: { d: y } });
      if (document.getElementById('b_tout')) { tpTarget = 'tout'; tpStage = 'h'; tpRender(); }
    },
    nightout() {
      const t = todayStr(), y = OT.addDays(t, -1), n = new Date(), v = pad(n.getHours()) + ':' + pad(n.getMinutes()), e = DB.entries[y];
      if (!nightOpen(y)) return;
      const prev = e.out; e.out = v;
      const r = OT.calcDay(e, OT.dayTypeOf(y, H()), DB.settings, { cutoff: OT.cutoffFor(y, DB.settings), nextType: OT.dayTypeOf(t, H()) });
      if (!r.valid) { e.out = prev; return toast('වේලාවන් නිවැරදි කරන්න – "වෙනත් වේලාවක්" භාවිතා කරන්න', true); }
      save(); render(); toast('SAVED');
    },
    quick(el) {
      if (needProfile()) return;
      if (el.dataset.f === 'in' && !DB.entries[todayStr()] && nightOpen(OT.addDays(todayStr(), -1))) return toast('ඊයේ රාත්‍රී සේවයේ පිටවීම මුලින් සටහන් කරන්න', true);
      const t = todayStr(), n = new Date(), v = pad(n.getHours()) + ':' + pad(n.getMinutes());
      const e = DB.entries[t] || { status: 'worked', in: '', out: '' };
      e.status = 'worked'; e[el.dataset.f] = v;
      if (e.in && e.out) {
        const r = OT.calcDay(e, OT.dayTypeOf(t, H()), DB.settings, { cutoff: OT.cutoffFor(t, DB.settings), nextType: 'weekday' });
        if (!r.valid) return toast('පිටවීම පැමිණීමට පසු වේලාවක් විය යුතුය. රාත්‍රි සේවයක් නම් "වෙනත් වේලාවක්" භාවිතා කරන්න.', true);
      }
      DB.entries[t] = e; save(); render(); toast((el.dataset.f === 'in' ? 'පැමිණීම ' : 'පිටවීම ') + v + ' SAVED');
      checkCapAlert(t.slice(0, 7));
    },
    delcap(el) { delete DB.settings.monthCaps[el.dataset.k]; delete DB.settings.monthDayCaps[el.dataset.k]; save(); render(); },
    st(el) { draft.status = el.dataset.s; if (draft.status !== 'worked') { delete draft.in; delete draft.out; delete draft.overnight; delete draft.noLimit; } renderSheet(); },
    now(el) {
      const n = new Date(); const v = pad(n.getHours()) + ':' + pad(n.getMinutes());
      draft[el.dataset.f] = v; setT(el.dataset.f === 'in' ? 'tin' : 'tout', v);
    },
    savedraft() {
      if (draft.status === 'worked') {
        if (!draft.in && !draft.out) return toast('පැමිණීම හෝ පිටවීම ඇතුළත් කරන්න', true);
        if (draft.in && draft.out) {
          const r = OT.calcDay(draft, OT.dayTypeOf(draftDate, H()), DB.settings, { cutoff: OT.cutoffFor(draftDate, DB.settings), nextType: 'weekday' });
          if (!r.valid) return toast('වේලාවන් නිවැරදි කරන්න', true);
        }
      }
      { const pe1 = DB.entries[OT.addDays(draftDate, -1)]; if (draft.status === 'worked' && draft.in && pe1 && pe1.status === 'worked' && pe1.overnight && pe1.in && !pe1.out && !(DB.entries[draftDate] && DB.entries[draftDate].in)) return toast('ඊයේ රාත්‍රී සේවයේ පිටවීම මුලින් සටහන් කරන්න', true); }
      { // exit-only on the next day of an open night shift -> belongs to that night shift
        const dd0 = draftDate, py = OT.addDays(dd0, -1), pe = DB.entries[py], ce = DB.entries[dd0];
        if (draft.status === 'worked' && !draft.in && draft.out && (!ce || !ce.in) && pe && pe.status === 'worked' && pe.overnight && pe.in && !pe.out) {
          const keep = pe.out; pe.out = draft.out;
          const rr = OT.calcDay(pe, OT.dayTypeOf(py, H()), DB.settings, { cutoff: OT.cutoffFor(py, DB.settings), nextType: OT.dayTypeOf(dd0, H()) });
          if (!rr.valid) { pe.out = keep; return toast('වේලාවන් නිවැරදි කරන්න', true); }
          if (ce) delete DB.entries[dd0];
          save(); closeSheet(); render(); toast('ඊයේ රාත්‍රී සේවයේ පිටවීම ලෙස සුරැකිණි'); checkCapAlert(py.slice(0, 7)); return;
        }
      }
      const dd = draftDate, prevE = DB.entries[dd];
      lvGuard([dd], () => { DB.entries[dd] = draft; }, () => { if (prevE) DB.entries[dd] = prevE; else delete DB.entries[dd]; renderSheet(); }, () => { save(); closeSheet(); render(); toast('SAVED'); checkCapAlert(dd.slice(0, 7)); });
    },
    cleardraft() { delete DB.entries[draftDate]; save(); closeSheet(); render(); },
    claim() { view.spAll = false; if (requireFields(['name', 'designation', 'baseSalary', 'salaryNo', 'workDesc', 'payUnit'], false)) return; { const un = unrecorded(view.month + '-01', view.month + '-31'); if (un.length) { unrecPopup(un); return; } } if (spRelevant(SUM())) spPopup(false); else A.claimgo(); },
    spmanual() { spPopup(true); },
    restorepick() { view.tab = 'settings'; view.st = 'app'; render(); const f = document.getElementById('restore'); if (f) f.click(); },
    gotounrec(el) { const d = el.dataset.d; view.month = d.slice(0, 7); view.tab = 'month'; view.ms = 'days'; render(); setTimeout(() => { const it = document.querySelector('.item[data-d="' + d + '"]'); if (it) { it.scrollIntoView({ behavior: 'smooth', block: 'center' }); it.style.outline = '3px solid #e8b53a'; setTimeout(() => { it.style.outline = ''; }, 2500); } }, 60); },
    unrecnight(el) { const p = document.getElementById('unrec'); if (p) p.remove(); A.nightother(el); },
    unrecedit(el) { const p = document.getElementById('unrec'); if (p) p.remove(); openEditor(el.dataset.d); },
    unrecleave(el) { DB.entries[el.dataset.d] = { status: 'leave' }; save(); render(); A.claim(); },
    unrecoff() {
      const un = unrecorded(view.month + '-01', view.month + '-31');
      un.filter((d) => OT.dayTypeOf(d, H()) !== 'weekday').forEach((d) => { DB.entries[d] = { status: 'off' }; });
      save(); render(); A.claim();
    },
    incopen(el) { incPopup(el && el.dataset ? el.dataset.y : ''); },
    unreccancel() { const p = document.getElementById('unrec'); if (p) p.remove(); },
    claimgo() {
      const p = document.getElementById('spop'); if (p) p.remove();
      const sm = SUM();
      const incL = sm.rows.filter((r) => r.res.kind === 'incomplete').map((r) => dayNum(r.date)); const inc = incL.length;
      if (!confirmT((inc ? '⚠ අසම්පූර්ණ දින ' + inc + ' ක් ඇත (' + incL.join(', ') + ') – පැමිණීම හෝ පිටවීම නැත. ඒවා ගණනයට ඇතුළත් නොවේ.\n\n' : '') + monthLabel(view.month) + ' සඳහා හිමිකම තහවුරු කර SAVE කරන්නද?\nOT ' + dur(sm.payMin) + ' (' + money(sm.otAmount) + '), දීමනා දින ' + sm.allowDays + ' (' + money(sm.allowAmount) + ')')) return;
      DB.claims[view.month] = snapshotFor(view.month, true); save(); toast('ඉල්ලීම සුරැකිණි'); view.tab = 'month'; view.ms = 'vch'; render();
    },
    voucher(el) {
      const k = el.dataset.m;
      if (!el.dataset.live && DB.claims[k] && claimStale(k)) {
        if (!confirmT('කලින් සැකසූ වවුචරයකි, UPDATE කරන්නද?')) return;
        DB.claims[k] = snapshotFor(k, true); save(); render();
      }
      showVoucher(el.dataset.k, k, !!el.dataset.live);
    },
    spopen() { spPopup(true); },
    spclose() { const p = document.getElementById('spop'); if (p) p.remove(); },
    spall() { view.spAll = true; spPopup(true); },
    spset(el) {
      const v = el.dataset.v, ds = Array.from(document.querySelectorAll('#spop .spck:checked')).map((x) => x.value);
      if (!ds.length) return toast('දවස් ටික් කරන්න', true);
      const typ = (d) => OT.dayTypeOf(d, H());
      let skipped = 0;
      ds.forEach((d) => {
        const e = DB.entries[d]; if (!e) return;
        if (v === 'adjin' || v === 'adjout') { if (typ(d) === 'weekday') { skipped++; return; } if (v === 'adjin') e.adjInclude = true; else delete e.adjInclude; return; }
        if ((v === 'comp' || v === 'allot') && typ(d) === 'weekday') { skipped++; return; }
        if ((v === 'am' || v === 'pm' || v === 'mshort') && typ(d) !== 'weekday') { skipped++; return; }
        if (v) e.special = v; else delete e.special;
      });
      save(); render(); spPopup(true);
      if (skipped) toast('සතියේ දවස් වලට මේ විකල්පය අදාල නෑ (' + skipped + ')', true);
    },
    gotoclaim(el) {
      if (el && el.dataset && el.dataset.m) view.month = el.dataset.m;
      view.tab = 'month'; view.ms = 'vch'; render();
      const b = document.querySelector('[data-a=claim]');
      if (b) { b.scrollIntoView({ behavior: 'smooth', block: 'center' }); b.style.outline = '4px solid #e8b53a'; setTimeout(() => { b.style.outline = ''; }, 1800); }
    },
    closeVoucher() { $('#voucher').classList.remove('on'); },
    chkwords() {
      const els = Array.from(document.querySelectorAll('#voucher [data-w]'));
      let p = document.getElementById('wpop'); if (p) p.remove();
      p = document.createElement('div'); p.id = 'wpop';
      p.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:14px';
      const amt = curVoucher.amt || 0;
      let o = '<div style="background:#fff;color:#111;border-radius:18px;padding:16px;width:100%;max-width:420px;max-height:92vh;overflow:auto"><div style="opacity:.6">' + lg('ඉලක්කමෙන්', 'In figures') + '</div><div style="font-size:34px;font-weight:800;margin:2px 0 12px">' + lg('රු. ', 'Rs. ') + Number(amt).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</div><div style="opacity:.6">' + lg('අකුරින්', 'In words') + '</div>';
      els.forEach((e) => { o += '<div class="wtx" data-k="' + e.dataset.w + '" style="font-size:21px;line-height:1.5;font-weight:600;margin:4px 0 8px;padding:8px;border:1px solid #ccc;border-radius:10px">' + e.innerText.replace(/\s+/g, ' ').trim().replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</div>'; });
      o += '<div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn gold" data-a="wok">✔ ' + lg('නිවැරදියි', 'Correct') + '</button><button class="btn alt" data-a="wedit">✎ ' + lg('වෙනස් කරන්න', 'Edit') + '</button></div></div>';
      p.innerHTML = o; document.body.appendChild(p);
    },
    wok() { const p = document.getElementById('wpop'); if (p) p.remove(); },
    wedit() {
      document.querySelectorAll('#wpop .wtx').forEach((d) => { const t = document.createElement('textarea'); t.dataset.k = d.dataset.k; t.rows = 2; t.style.cssText = 'width:100%;font-size:18px;margin:4px 0 8px'; t.value = d.textContent; d.replaceWith(t); });
      document.querySelector('#wpop .row').innerHTML = '<button class="btn gold" data-a="wsave">💾 ' + lg('SAVE', 'Save') + '</button><button class="btn alt" data-a="wok">' + lg('CANCEL', 'Cancel') + '</button>';
    },
    wsave() {
      const v = {}; document.querySelectorAll('#wpop textarea').forEach((t) => { v[t.dataset.k] = t.value.replace(/\s+/g, ' ').trim(); });
      DB.wordsOv = DB.wordsOv || {}; DB.wordsOv[curVoucher.kind + '|' + curVoucher.mk] = { amt: curVoucher.amt, v }; save();
      document.getElementById('wpop').remove(); showVoucher(curVoucher.kind, curVoucher.mk, curVoucher.live); toast(lg('SAVED', 'Saved'));
    },
    print() { if (v35Guard()) return; window.print(); },
    pdf() { if (v35Guard()) return; savePdf((curVoucher.kind === 'ot' ? 'Gen35A-' : 'Gen35-') + curVoucher.mk + '.pdf'); },
    pdfshare() { if (v35Guard()) return; savePdf((curVoucher.kind === 'ot' ? 'Gen35A-' : 'Gen35-') + curVoucher.mk + '.pdf', true); },
    togbg() { $('#voucher').classList.toggle('nobg'); },
    delclaim(el) { if (confirmT('මෙම වවුචරය ඉවත් කරන්නද?')) { delete DB.claims[el.dataset.m]; if (DB.wordsOv) { delete DB.wordsOv['ot|' + el.dataset.m]; delete DB.wordsOv['al|' + el.dataset.m]; } save(); render(); } },
    addlim() { DB.settings.limits.push({ from: view.month + '-01', to: view.month + '-28', time: '22:00' }); save(); render(); },
    dellim(el) { DB.settings.limits.splice(+el.dataset.i, 1); save(); render(); },
    hy(el) { view.hy = +el.dataset.y; render(); },
    addhol() {
      const d = $('#hd').value, n = $('#hn').value.trim() || 'විශේෂ නිවාඩු දිනය';
      if (!d) return toast('දිනයක් තෝරන්න', true);
      DB.settings.holidayExtra[d] = n; DB.settings.holidayRemoved = DB.settings.holidayRemoved.filter((x) => x !== d);
      save(); render(); toast('නිවාඩු දිනය එක් කළා');
    },
    delhol(el) { delete DB.settings.holidayExtra[el.dataset.d]; save(); render(); },
    remhol(el) { DB.settings.holidayRemoved.push(el.dataset.d); save(); render(); },
    resthol(el) { DB.settings.holidayRemoved = DB.settings.holidayRemoved.filter((x) => x !== el.dataset.d); save(); render(); },
    install() { if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; } },
    notif() {
      if (IS_APK) { const LN = nativeLN(); if (LN) { LN.requestPermissions().then((r) => { const ok = r && r.display === 'granted'; toast(ok ? 'දැනුම්දීම් සක්‍රියයි' : 'අවසරය ලැබුණේ නෑ', !ok); scheduleNative(); }).catch(() => toast('අවසරය ලැබුණේ නෑ', true)); } return; }
      if (!('Notification' in window)) return toast('මෙම බ්‍රවුසරය දැනුම්දීම් සඳහා සහාය නොදක්වයි', true);
      Notification.requestPermission().then((p) => toast(p === 'granted' ? 'දැනුම්දීම් සක්‍රියයි' : 'අවසරය ලැබුණේ නෑ', p !== 'granted'));
    },
    async backup() {
      if (IS_APK) { try { await apkShare(backupBlob(), bkName() + '.json', 'Duty Desk Backup'); DB.settings.lastBackup = Date.now(); save(); toast(lg('පෙන්වන ලැයිස්තුවෙන් "Files" / Google Drive වැනි තැනක BACKUP FILE එක SAVE කරන්න.', 'Choose Files / Google Drive to save the backup file.')); render(); } catch (e) { if (!apkCancelled(e)) toast(lg('BACKUP කළ නොහැකි විය', 'Could not back up'), true); } return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(backupBlob());
      a.download = bkName() + '.json'; document.body.appendChild(a); a.click(); a.remove();
      DB.settings.lastBackup = Date.now(); save();
      toast(lg('BACKUP FILE එක Downloads වල SAVE විය. පරණ BACKUP FILE අතින් මකන්න (අලුත්ම 5ක් පමණක් තබා ගන්න).', 'Backup saved to Downloads. Delete old backup files by hand (keep only the newest 5).'));
      render();
    },
    async backupshare() {
      const nm = bkName();
      const blob = backupBlob();
      if (IS_APK) { try { await apkShare(blob, nm + '.json', 'Duty Desk Backup'); DB.settings.lastBackup = Date.now(); save(); render(); } catch (e) { if (!apkCancelled(e)) toast(lg('Share කළ නොහැකි විය', 'Could not share'), true); } return; }
      try {
        const f = new File([blob], nm + '.txt', { type: 'text/plain' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: nm }); DB.settings.lastBackup = Date.now(); save(); render(); return; }
        if (navigator.share) { await navigator.share({ title: nm, text: await blob.text() }); DB.settings.lastBackup = Date.now(); save(); render(); return; }
        toast(lg('මේ ෆෝන් එකේ Share කළ නොහැක. "Backup to Phone" භාවිතා කරන්න.', 'Sharing is not available here. Use "Backup to Phone".'), true);
      } catch (e) { if (e && e.name !== 'AbortError') toast(lg('Share කළ නොහැකි විය. "Backup to Phone" භාවිතා කරන්න.', 'Could not share. Use "Backup to Phone".'), true); }
    },
    updnow() {
      Promise.all([(navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then((rs) => Promise.all(rs.map((r) => r.unregister()))) : 0), (window.caches ? caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))) : 0)]).catch(() => {}).then(() => location.reload());
    },
    updlater() { updHide = true; render(); },
    upddismiss() { if (UPD && UPD.n) lsSet('ot.nd', String(UPD.n.id)); UPD = null; render(); },
    backuplater() { DB.settings.backupSnooze = todayStr(); save(); render(); },
  };

  (function () {
    let sx = 0, sy = 0, ok = false;
    const blocked = (t) => {
      if (document.querySelector('#sheet.on, #welcomeScreen, #splash, .fullscreen, .overlay')) return true;
      for (let n = t; n && n !== document.body; n = n.parentElement) {
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName) || n.isContentEditable) return true;
        if (n.scrollWidth > n.clientWidth + 4 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return true;
      }
      return false;
    };
    document.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) { ok = false; return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; ok = !blocked(e.target);
    }, { passive: true });
    document.addEventListener('touchend', (e) => {
      if (!ok) return; ok = false;
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 2) return;
      const tabs = [...document.querySelectorAll('[data-a=tab]')].map((b) => b.dataset.t).filter((x, i, a) => a.indexOf(x) === i);
      const i = tabs.indexOf(view.tab), j = i + (dx < 0 ? 1 : -1);
      if (i >= 0 && j >= 0 && j < tabs.length) A.tab({ dataset: { t: tabs[j] } });
    }, { passive: true });
  })();
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]');
    if (el && A[el.dataset.a]) { e.preventDefault(); A[el.dataset.a](el); }
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'restore') {
      const f = el.files[0]; if (!f) return;
      f.text().then((t) => {
        try {
          const j = JSON.parse(t); const d = j.data || j;
          if (!d.entries && !d.settings) throw new Error('bad');
          if (!confirmT('දැනට ඇති දත්ත BACKUP FILE එකෙන් ආදේශ කරන්නද?')) return;
          DB = { settings: fixStation(OT.mergeSettings(d.settings)), entries: d.entries || {}, claims: d.claims || {}, wordsOv: d.wordsOv || {}, leave: d.leave || { types: {}, log: [], prev: [] } }; ensureLegacy(DB); lvInit(); DB.settings.locked = true; DB.settings.lockedX = true; view.dirty = false; view.capDirty = false; save(); render(); toast('RESTORE COMPLETED');
        } catch (err) { toast('ගොනුව වැරදියි', true); }
      });
      return;
    }
    if (el.id === 'capm') {
      const S = DB.settings, k = el.value;
      $('#caph').value = S.monthCaps && S.monthCaps[k] != null ? S.monthCaps[k] : '';
      $('#capd').value = S.monthDayCaps && S.monthDayCaps[k] != null ? (S.monthDayCaps[k] === 'none' ? 0 : S.monthDayCaps[k]) : '';
      view.capDirty = false;
      return;
    }
    const c = el.dataset.c;
    if (c === 'set') {
      let v = el.value;
      if (el.type === 'number') v = v === '' ? 0 : Number(v);
      if (el.type === 'checkbox') v = el.checked;
      setPath(el.dataset.p, v);
      if (el.dataset.p === 'station') { DB.settings.stationCustom = !!String(v).trim() && String(v).trim() !== STATION; if (!DB.settings.stationCustom) DB.settings.station = STATION; }
      if (el.dataset.p === 'otRate') {
        const S = DB.settings, dv = document.querySelector('[data-p=otDivisor]');
        if (v > 0) { if (S.otDivisor) S.otDivisorPrev = S.otDivisor; S.otDivisor = 0; } else if (!S.otDivisor) S.otDivisor = S.otDivisorPrev || 240;
        if (dv) dv.value = S.otDivisor;
      }
      view.dirty = true; save();
      if (el.dataset.p === 'reminderTime') scheduleNative();
    } else if (c === 'units') {
      DB.settings.printUnits = !!el.checked; view.dirty = true; save();
    } else if (c === 'appt') {
      const S = DB.settings, cu = S.appointDate ? S.appointDate.split('-').map(Number) : [0, 0, 0], t = view.apptTmp || {};
      const o = { y: cu[0] || t.y || 0, m: cu[1] || t.m || 0, d: cu[2] || t.d || 0 }; o[el.dataset.k] = +el.value; view.apptTmp = o;
      let v = '';
      if (o.y && o.m && o.d) { const dt = new Date(o.y, o.m - 1, o.d); if (dt.getMonth() === o.m - 1 && dt <= new Date()) v = o.y + '-' + pad(o.m) + '-' + pad(o.d); else toast(lg('වලංගු නොවන දිනයක්', 'Invalid date'), true); }
      S.appointDate = v; const sh = document.getElementById('apptShow'); if (sh) sh.textContent = v.replace(/-/g, '.'); view.dirty = true; save();
    } else if (c === 'stn') {
      DB.settings.station = el.value; DB.settings.stationCustom = el.value !== STATION; view.dirty = true; save();
    } else if (c === 'desig') {
      const o = el.value === '__o'; document.getElementById('desOther').style.display = o ? 'block' : 'none';
      if (!o) setPath('designation', el.value); else if (DESIGS.indexOf(DB.settings.designation) >= 0) { setPath('designation', ''); const i = document.querySelector('[data-p=designation]'); if (i) i.value = ''; }
      view.dirty = true; save();
    } else if (c === 'lim') { DB.settings.limits[+el.dataset.i][el.dataset.f] = el.value; view.dirty = true; save(); }
    else if (c === 'spot' || c === 'splv') { const e = DB.entries[el.dataset.d]; if (e) { const k = c === 'spot' ? 'otTo' : 'lvOverride'; if (el.value) e[k] = el.value; else delete e[k]; save(); render(); spPopup(true); } }
    else if (c === 'lvfix') { const L = LV(), d = el.dataset.d; if (el.value) L.types[d] = el.value; else delete L.types[d]; if (el.value !== 'l') delete L.lieu[d]; if (lvGp) lvFixShow(); }
    else if (c === 'lvtype') {
      const L = LV(), d = el.dataset.d, x = L.log.find((q) => q.from === d), isLog = !!(x && el.dataset.log);
      const apply = () => { if (isLog) { x.t = el.value; view.dirty = true; } else if (el.value) L.types[d] = el.value; else delete L.types[d]; if (el.value !== 'l') delete L.lieu[d]; };
      const ui = () => { if (el.dataset.sh) renderSheet(); else { render(); if (el.dataset.gp) A.lvgrpshow(); } };
      if (el.dataset.sh && !DB.entries[d]) { apply(); save(); ui(); }
      else lvGuard(isLog ? logDays(x).map((i) => i.d) : [d], apply, ui, () => { save(); ui(); });
    }
    else if (c === 'lvgrpall') {
      if (!el.value) return; const L = LV(), ds = (view.gpDays || []).map(([d]) => d);
      lvGuard(ds, () => { ds.forEach((d) => { L.types[d] = el.value; if (el.value !== 'l') delete L.lieu[d]; }); }, () => { render(); A.lvgrpshow(); }, () => { save(); render(); A.lvgrpshow(); });
    }
    else if (c === 'lvlieu') { const L = LV(); if (el.value) L.lieu[el.dataset.d] = el.value; else delete L.lieu[el.dataset.d]; save(); if (el.dataset.sh) renderSheet(); else if (el.dataset.gp) { render(); A.lvgrpshow(); } }
    else if (c === 'lvprev') { LV().prev[+el.dataset.i][el.dataset.f] = (el.dataset.f === 'y' && el.value === '') ? '' : +el.value; view.dirty = true; save(); }
    else if (c === 'rem') { DB.settings.reminderOn = el.checked; view.dirty = true; save(); scheduleNative(); }
  });
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id === 'caph' || el.id === 'capd') view.capDirty = true;
    if (!draft) return;
    if (el.dataset && el.dataset.tp) {
      const w = el.parentNode, hv = w.querySelector('[data-tp=h]').value, mv = w.querySelector('[data-tp=m]').value;
      const v = hv ? hv + ':' + mv : '';
      w.querySelector('input[type=hidden]').value = v;
      if (el.dataset.f === 'tin') draft.in = v; else draft.out = v;
      refreshPreview(); return;
    }
    if (el.id === 'tin') { draft.in = el.value; refreshPreview(); }
    else if (el.id === 'tout') { draft.out = el.value; refreshPreview(); }
    else if (el.id === 'ovn') { draft.overnight = el.checked; if (el.checked) draft.noLimit = true; renderSheet(); }
    else if (el.id === 'asp') { if (el.checked) draft.askSp = true; else delete draft.askSp; }
    else if (el.id === 'nol') { draft.noLimit = el.checked; refreshPreview(); }
  });

  /* ---------- reminders (while app is open) ---------- */
  let lastRem = '';
  function reminderTick() {
    const S = DB.settings;
    if (!S.reminderOn) return;
    const n = new Date(); const t = todayStr();
    if (DB.entries[t]) return;
    if (n.getHours() * 60 + n.getMinutes() >= OT.toMin(S.reminderTime) && lastRem !== t) {
      lastRem = t;
      notify('Duty Desk', 'අද පැමිණීම / පිටවීම සටහන් කරන්න.');
      if (view.tab === 'home') render();
    }
  }
  setInterval(reminderTick, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { reminderTick(); if (view.tab === 'home') render(); } });


  /* ---------- English UI: translate rendered text (vouchers are generated in the chosen language directly) ---------- */
  if (LANG() === 'en') {
    document.documentElement.lang = 'en';
    const ATTRS = ['placeholder', 'title', 'aria-label'];
    const skip = (n) => { for (let e = n.nodeType === 3 ? n.parentNode : n; e; e = e.parentNode) { if (e.nodeType === 1 && (e.classList.contains('pg35') || e.tagName === 'SCRIPT' || e.tagName === 'STYLE' || e.tagName === 'TEXTAREA')) return true; } return false; };
    const attrFix = (e) => ATTRS.forEach((a) => { if (e.hasAttribute && e.hasAttribute(a)) { const v = e.getAttribute(a), w = tr(v); if (w !== v) e.setAttribute(a, w); } });
    const doTree = (root) => {
      if (root.nodeType === 3) { if (!skip(root)) { const v = root.nodeValue, w = tr(v); if (w !== v) root.nodeValue = w; } return; }
      if (root.nodeType !== 1 || skip(root)) return;
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const arr = []; let n;
      while ((n = tw.nextNode())) arr.push(n);
      arr.forEach((x) => { if (!skip(x)) { const v = x.nodeValue, w = tr(v); if (w !== v) x.nodeValue = w; } });
      attrFix(root); root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(attrFix);
    };
    new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') doTree(m.target); else m.addedNodes.forEach(doTree); } }).observe(document.body, { childList: true, subtree: true, characterData: true });
    doTree(document.body);
    document.title = tr(document.title);
  }

  if (IS_APK) { if (navigator.serviceWorker) navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {}); }
  else if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  /* ---- install + welcome flow (after the language is chosen) ---- */
  let deferredInstall = null;
  const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; window.__bip = e; });
  const BS = 'width:90%;max-width:320px;padding:15px;font-size:17px;border-radius:12px;border:0;background:#e8b53a;color:#0f172a;font-weight:700;';
  function fullScreen(id, html) {
    const old = document.getElementById(id); if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = id;
    ov.style.cssText = 'position:fixed;inset:0;z-index:98;background:#0f172a;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;overflow:auto';
    ov.innerHTML = html; document.body.appendChild(ov); return ov;
  }
  function toDetails() { DB.settings.welcomed = true; save(); view.tab = 'settings'; view.st = 'me'; render(); window.scrollTo(0, 0); }
  function showDetails() {
    const S = DB.settings;
    if (S.welcomed) return;
    const ov = fullScreen('detailsScreen', '<div style="font-size:42px">👤</div>' +
      '<button id="wNew" style="' + BS + '">New User ➜</button>' +
      '<button id="wOld" style="' + BS + 'background:transparent;color:#e2e8f0;border:1px solid #64748b;font-weight:600">Existing User ➜</button>');
    ov.querySelector('#wNew').onclick = () => { ov.remove(); DB.settings.welcomed = true; save(); A.helpstart(); };
    ov.querySelector('#wOld').onclick = () => { ov.remove(); toDetails(); };
  }
  function showWelcome() {
    const S = DB.settings;
    const ov = fullScreen('welcomeScreen', '<div style="font-size:42px">👋</div>' +
      '<div style="font-size:24px;font-weight:700">' + lg('ආයුබෝවන්!', 'Welcome!') + '</div>' +
      '<div style="opacity:.9;font-size:16px;max-width:330px;line-height:1.6">' + lg(NOTE_SI, NOTE_EN) + '</div>' +
      '<button id="wNext" style="' + BS + '">' + lg('තේරුම් ගත්තා, ඉදිරියට ➜', 'I understand, continue ➜') + '</button>');
    ov.querySelector('#wNext').onclick = () => { S.welcomeSeen = true; S.noticeSeen = true; save(); ov.remove(); startFlow(); };
  }
  function showNotice() {
    const S = DB.settings;
    const ov = fullScreen('noticeScreen', '<div style="font-size:38px">ℹ️</div><div style="font-size:20px;font-weight:700">' + lg('දැනුම්දීමක්', 'Notice') + '</div>' +
      '<div style="opacity:.92;font-size:15px;max-width:330px;line-height:1.65;text-align:left">' + lg(NOTE_SI, NOTE_EN) + '</div>' +
      '<button id="nOk" style="' + BS + '">' + lg('තේරුම් ගත්තා', 'I understand') + '</button>');
    ov.querySelector('#nOk').onclick = () => { S.noticeSeen = true; save(); ov.remove(); };
  }
  function showInstallScreen() {
    const bs = BS;
    const ov = fullScreen('instScreen', '<div style="font-size:42px">📲</div>' +
      '<button id="instBtn" style="' + bs + '">' + lg('📲 Install කරන්න', '📲 Install') + '</button>' +
      '<div style="opacity:.8;font-size:16px">' + lg('හෝ', 'or') + '</div>' +
      '<button id="instSkip" style="' + bs + 'background:transparent;color:#cbd5e1;border:1px solid #475569;font-size:15px;font-weight:400">' + lg('Browser එකෙන් ඉදිරියට යන්න', 'Continue in the browser') + '</button>');
    let finished = false, instTimer = null;
    const success = () => {
      if (finished) return; finished = true;
      DB.settings.onboarded = true; DB.settings.installed = true; save();
      ov.innerHTML = '<div style="font-size:42px">✅</div><div style="font-size:19px;font-weight:700;max-width:320px;line-height:1.6">' +
        lg('සාර්ථක ලෙස ඇප් එක install විය. දැන් Chrome එක close කර, ෆෝන් එකේ ඇප් අයිකනය ඔබා ඇප් එක විවෘත කරන්න.', 'The app was installed successfully. Now close Chrome and open the app from its icon on your phone.') + '</div>' +
        '<button id="instClose" style="' + bs + '">' + lg('Close', 'Close') + '</button><div id="instNote" style="opacity:.9;font-size:15px;max-width:310px;line-height:1.6">' +
        lg('ස්වයංක්‍රීයව Chrome වැසෙන්නේ නැත්නම් එය Close කරන්න.', 'If Chrome does not close by itself, close it yourself.') + '</div>';
      ov.querySelector('#instClose').onclick = () => { try { window.close(); } catch (e) {} };
    };
    ov.querySelector('#instSkip').onclick = () => { DB.settings.onboarded = true; DB.settings.viaBrowser = true; save(); ov.remove(); showDetails(); };
    ov.querySelector('#instBtn').onclick = async () => {
      let bip = deferredInstall || window.__bip;
      if (!bip) { await new Promise((r) => setTimeout(r, 1500)); bip = deferredInstall || window.__bip; }
      if (bip) { bip.prompt(); let r = null; try { r = await bip.userChoice; } catch (e) {} deferredInstall = window.__bip = null; if (r && r.outcome === 'accepted') { ov.innerHTML = '<div style="font-size:42px">⏳</div><div style="font-size:19px;font-weight:700;max-width:320px;line-height:1.6">' + lg('ඇප් එක Install වෙමින් පවතී… කරුණාකර රැඳී සිටින්න.', 'Installing the app… please wait.') + '</div><div style="opacity:.85;font-size:15px;max-width:310px;line-height:1.6">' + lg('Install අවසන් වූ පසු මෙතනින් දැනුම් දෙනු ඇත.', 'You will be told here when it is finished.') + '</div>'; instTimer = setTimeout(success, 25000); const bd = document.createElement('button'); bd.style.cssText = BS + 'background:transparent;color:#cbd5e1;border:1px solid #475569;font-size:15px;font-weight:400'; bd.textContent = lg('Install වී අවසන් නම් මෙතන Click කරන්න.', 'Tap here when installing is finished'); bd.onclick = success; ov.appendChild(bd); } }
      else toast(lg('මේ මොහොතේ Install කළ නොහැක. "Browser එකෙන් ඉදිරියට යන්න" තෝරන්න.', 'Cannot install right now. Tap "Continue in the browser".'), true);
    };
    window.addEventListener('appinstalled', () => { if (!instTimer) instTimer = setTimeout(success, 25000); }, { once: true });
  }
  function startFlow() {
    const S = DB.settings;
    if (!S.lang) return;
    if (!S.welcomed && (Number(S.baseSalary) > 0 || S.name)) { S.welcomed = S.welcomeSeen = S.onboarded = true; save(); if (!S.noticeSeen) showNotice(); return; } /* existing user */
    if (S.welcomed) { if (!S.noticeSeen) showNotice(); return; }
    if (!S.welcomeSeen) return showWelcome();
    if (!S.onboarded && !S.installed && !isStandalone() && !IS_APK) return showInstallScreen();
    showDetails();
  }
  ensureLegacy(DB); lvInit();
  if (!DB.settings.lang) { DB.settings.lang = 'si'; save(); } else save(); /* language chooser removed – Sinhala only */
  startFlow();
  { const sp = document.getElementById('splash'); if (sp) setTimeout(() => { sp.style.opacity = '0'; setTimeout(() => sp.remove(), 450); }, Math.max(0, 2500 - performance.now())); }
  window.addEventListener('beforeunload', (e) => { if (view.tab === 'settings' && (view.dirty || view.capDirty) && grpOf(view.st || 'me') !== 'app' && !curLocked()) { e.preventDefault(); e.returnValue = ''; } });
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }
  { const hd = document.querySelector('header.top'); if (hd) document.documentElement.style.setProperty('--hh', hd.offsetHeight + 'px'); }
  render();
  scheduleNative();
  setTimeout(reminderTick, 1500);
  setTimeout(checkUpdate, 2000);
  loadCfg();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - updAt > 1800000) checkUpdate(); });
})();
