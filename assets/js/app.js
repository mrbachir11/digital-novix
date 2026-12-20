/* Digital Novix — client behaviour (no frameworks, no external requests) */
(function () {
  'use strict';
  var D = window.DNX_DATA || { settings: { contact: {}, currency: '$' }, products: [], books: [], categories: [] };
  var S = D.settings || {}, C = S.contact || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var UP = (function () { var m = location.pathname.match(/\/(academy|admin)\/[^\/]*$/); return m ? '../' : ''; })();
  var ICONS = window.DNX_ICONS || {};
  function ic(n, size, cls) { size = size || 20; return '<svg class="' + (cls || 'ic') + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || ICONS.grid || '') + '</svg>'; }
  function money(p) { return (S.currency || '$') + p.price + (p.period ? ' ' + p.period : ''); }
  function waUrl(text) { var num = (C.whatsappCountryCode || '') + String(C.whatsappLocal || '').replace(/\D/g, '').replace(/^0+/, ''); return 'https://wa.me/' + num + (text ? '?text=' + encodeURIComponent(text) : ''); }
  function toast(msg) { var t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2200); }
  window.DNX = { esc: esc, ic: ic, waUrl: waUrl, toast: toast, money: money, UP: UP, $: $, $$: $$ };

  /* ---- storage helpers (safe) ---- */
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  /* ---- apply contact settings to links ---- */
  function applySettings() {
    $$('[data-social="whatsapp"]').forEach(function (a) { var h = a.getAttribute('href') || ''; var m = h.match(/\?text=.*$/); a.setAttribute('href', waUrl('')+(m ? m[0] : '')); });
    $$('[data-social="instagram"]').forEach(function (a) { if (C.instagram) a.setAttribute('href', 'https://instagram.com/' + C.instagram); });
    $$('[data-social="facebook"]').forEach(function (a) { if (C.facebook) a.setAttribute('href', C.facebook); });
    $$('[data-social-off="facebook"]').forEach(function (s) { if (C.facebook) { var a = document.createElement('a'); a.href = C.facebook; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('data-social', 'facebook'); a.innerHTML = s.innerHTML.replace('(قريباً)', ''); s.replaceWith(a); } });
    $$('[data-wa-number]').forEach(function (e) { e.textContent = C.whatsappLocal || ''; });
  }

  /* ---- header ---- */
  var burger = $('#burger'), nav = $('#nav');
  if (burger && nav) {
    burger.addEventListener('click', function () { var o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('click', function (e) { if (nav.classList.contains('open') && !e.target.closest('#nav') && !e.target.closest('#burger')) { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); } });
  }

  /* ---- reveal ---- */
  function reveal() {
    var els = $$('.rv:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---- favorites ---- */
  var FAV_KEY = 'dnx_fav';
  function favs() { return load(FAV_KEY, []); }
  function isFav(id) { return favs().indexOf(id) > -1; }
  function toggleFav(id) { var f = favs(), i = f.indexOf(id); if (i > -1) f.splice(i, 1); else f.push(id); save(FAV_KEY, f); updateFavUI(); toast(i > -1 ? 'أُزيل من المفضلة' : 'أُضيف إلى المفضلة'); return i === -1; }
  function updateFavUI() {
    var n = favs().length, b = $('#fav-count'); if (b) { b.textContent = n || ''; b.setAttribute('data-n', n); }
    $$('[data-fav]').forEach(function (el) { var on = isFav(el.getAttribute('data-fav')); el.setAttribute('aria-pressed', on); var sp = $('span', el); if (sp && el.classList.contains('btn')) sp.textContent = on ? 'في المفضلة' : 'أضف للمفضلة'; });
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-fav]'); if (b) { e.preventDefault(); e.stopPropagation(); toggleFav(b.getAttribute('data-fav')); if ($('#favgrid')) renderFavs(); } });
  function favBtn(id) { return '<button class="fav-btn" type="button" data-fav="' + esc(id) + '" aria-pressed="false" aria-label="المفضلة">' + ic('heart', 18) + '</button>'; }

  /* ---- product / book rendering ---- */
  function catTitle(slug) { var c = (D.categories || []).filter(function (x) { return x.slug === slug; })[0]; return c ? c.title : slug; }
  function catIcon(slug) { var c = (D.categories || []).filter(function (x) { return x.slug === slug; })[0]; return c ? c.icon : 'grid'; }
  function cover(p) {
    if (p.image) return '<img src="' + UP + esc(p.image) + '" alt="غلاف ' + esc(p.title) + '" loading="lazy">';
    return '<div class="dcover" role="img" aria-label="غلاف ' + esc(p.title) + '"><div>' + ic(catIcon(p.category), 54, 'ci') + '<b>' + esc(p.title) + '</b><small>Digital Novix</small></div></div>';
  }
  function pcard(p) {
    return '<article class="card pcard rv" data-id="' + esc(p.id) + '"><div class="cover">' + (p.demo ? '<span class="demo-badge">تجريبي</span>' : '') + favBtn('p:' + p.id) + cover(p) + '</div><div class="body"><span class="chip neon" style="align-self:flex-start">' + esc(catTitle(p.category)) + '</span><h3>' + esc(p.title) + '</h3><p class="desc">' + esc(p.description) + '</p><div class="row"><span class="price-tag">' + esc(money(p)) + '</span><button class="btn sm primary" type="button" data-open="' + esc(p.id) + '">التفاصيل</button></div></div></article>';
  }
  function buyButtons(p) {
    var msg = 'مرحباً بشير، أريد طلب المنتج: ' + p.title + ' (' + money(p) + ')' + (p.demo ? ' — [نموذج تجريبي]' : '');
    var h = '';
    if (p.buyUrl) h += '<a class="btn primary" href="' + esc(p.buyUrl) + '" target="_blank" rel="noopener">' + ic('tag') + ' اشترِ الآن</a>';
    h += '<a class="btn ' + (p.buyUrl ? '' : 'primary') + '" href="' + esc(waUrl(msg)) + '" target="_blank" rel="noopener">' + ic('whatsapp') + ' اطلب عبر واتساب</a>';
    return h;
  }
  function openModal(p) {
    var m = $('#pmodal'), box = $('#pm-box'); if (!m) return;
    box.innerHTML = '<button class="icon-btn x" type="button" data-close aria-label="إغلاق">' + ic('close') + '</button>' +
      '<div class="grid g2" style="align-items:start;margin-top:22px"><div class="cover" style="border-radius:14px;overflow:hidden;aspect-ratio:4/3;border:1px solid var(--line2)">' + cover(p) + '</div><div>' +
      (p.demo ? '<span class="chip warn">منتج تجريبي — لعرض شكل المتجر</span> ' : '') + '<span class="chip neon">' + esc(catTitle(p.category)) + '</span>' +
      '<h2 id="pm-title" style="font-size:1.5rem;margin-top:10px">' + esc(p.title) + '</h2><div class="price-tag" style="font-size:1.8rem">' + esc(money(p)) + '</div><p class="muted" style="margin-top:6px">' + esc(p.format || '') + '</p></div></div>' +
      '<p style="margin-top:18px">' + esc(p.description) + '</p><h3>ماذا ستحصل عليه؟</h3><ul class="checks">' + (p.includes || []).map(function (x) { return '<li>' + ic('check', 18) + '<span>' + esc(x) + '</span></li>'; }).join('') + '</ul>' +
      (p.demo ? '<div class="callout" style="margin-bottom:16px">هذا المنتج نموذج تجريبي ولا يمكن شراؤه بعد. يمكنك التواصل لمعرفة موعد توفره أو لطلب منتج مشابه.</div>' : '') +
      '<div class="cta-row">' + buyButtons(p) + '<button class="btn ghost fav-toggle" type="button" data-fav="p:' + esc(p.id) + '" aria-pressed="false">' + ic('heart') + ' <span>أضف للمفضلة</span></button></div>';
    m.classList.add('open'); updateFavUI(); document.body.style.overflow = 'hidden';
    var cl = $('[data-close]', box); if (cl) cl.focus();
    try { history.replaceState(null, '', '#p=' + encodeURIComponent(p.id)); } catch (e) { }
  }
  function closeModal() { var m = $('#pmodal'); if (m) { m.classList.remove('open'); document.body.style.overflow = ''; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } } }
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]'); if (o) { var p = D.products.filter(function (x) { return x.id === o.getAttribute('data-open'); })[0]; if (p) openModal(p); return; }
    if (e.target.closest('[data-close]') || e.target.id === 'pmodal') closeModal();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeModal(); closeSearch(); } });

  function bcard(b) {
    var prev = (b.previews || []).map(function (s, i) { return '<img src="' + UP + esc(s) + '" alt="معاينة صفحة من كتاب ' + esc(b.title) + ' (' + (i + 1) + ')" loading="lazy" style="border-radius:10px;border:1px solid var(--line2)">'; }).join('');
    return '<article class="card bcard rv"><div style="position:relative">' + favBtn('b:' + b.id) + '<img class="book-cover" src="' + UP + esc(b.cover) + '" alt="غلاف كتاب ' + esc(b.title) + '" width="566" height="800" loading="lazy"></div><div>' +
      '<div class="meta" style="margin:0 0 10px;display:flex;gap:8px;flex-wrap:wrap">' + (b.tags || []).map(function (t) { return '<span class="chip neon">' + esc(t) + '</span>'; }).join('') + '<span class="chip">' + esc(b.format || 'PDF') + '</span>' + (b.pages ? '<span class="chip">' + b.pages + ' صفحة</span>' : '') + '</div>' +
      '<h2 style="font-size:1.5rem;margin-bottom:4px">' + esc(b.title) + '</h2><p class="muted" style="margin-bottom:8px">' + esc(b.subtitle || '') + '</p><p>' + esc(b.description) + '</p>' +
      '<details class="acc" style="margin:14px 0"><summary>محتويات الكتاب</summary><div class="ans"><ol>' + (b.toc || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol></div></details>' +
      (prev ? '<details class="acc" style="margin:0 0 14px"><summary>معاينة صفحات من الكتاب</summary><div class="ans grid g3" style="padding-top:6px">' + prev + '</div></details>' : '') +
      '<div class="cta-row" style="margin-top:6px"><a class="btn primary" href="' + UP + esc(b.file) + '" download>' + ic('download') + ' تحميل PDF مباشر</a><span class="muted" style="align-self:center">المؤلف: ' + esc(b.authorAr || b.author) + '</span></div></div></article>';
  }

  /* ---- Store ---- */
  function initStore() {
    var grid = $('#pgrid'); if (!grid) return;
    var state = { q: '', cat: 'all', sort: 'new' };
    var chips = $('#pchips');
    var used = {}; D.products.forEach(function (p) { used[p.category] = 1; });
    chips.innerHTML = '<button type="button" data-c="all" aria-pressed="true">الكل (' + D.products.length + ')</button>' + (D.categories || []).filter(function (c) { return used[c.slug]; }).map(function (c) { var n = D.products.filter(function (p) { return p.category === c.slug; }).length; return '<button type="button" data-c="' + esc(c.slug) + '" aria-pressed="false">' + esc(c.title) + ' (' + n + ')</button>'; }).join('');
    function draw() {
      var q = norm(state.q);
      var list = D.products.filter(function (p) { return (state.cat === 'all' || p.category === state.cat) && (!q || norm([p.title, p.description, catTitle(p.category), (p.includes || []).join(' ')].join(' ')).indexOf(q) > -1); });
      if (state.sort === 'low') list.sort(function (a, b) { return a.price - b.price; }); if (state.sort === 'high') list.sort(function (a, b) { return b.price - a.price; });
      grid.innerHTML = list.map(pcard).join(''); $('#pempty').hidden = list.length > 0; updateFavUI(); reveal();
    }
    chips.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; state.cat = b.getAttribute('data-c'); $$('button', chips).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); draw(); });
    $('#pq').addEventListener('input', function (e) { state.q = e.target.value; draw(); });
    $('#psort').addEventListener('change', function (e) { state.sort = e.target.value; draw(); });
    var allDemo = D.products.length && D.products.every(function (p) { return p.demo; });
    var hasBuy = D.products.some(function (p) { return p.buyUrl; });
    var note = $('#store-notice'); if (note) note.textContent = (allDemo ? 'جميع المنتجات الحالية تجريبية (موسومة بـ«تجريبي») لعرض شكل المتجر. ' : 'المنتجات الموسومة بـ«تجريبي» عينات لعرض شكل المتجر. ') + (hasBuy ? 'المنتجات التي تحمل زر «اشترِ الآن» تُدفع عبر رابط الدفع الخاص بها، وغيرها يُطلب عبر واتساب.' : 'لا توجد بوابة دفع مفعّلة؛ الطلب عبر واتساب إلى أن يُفعَّل الدفع الإلكتروني.');
    draw();
    var m = location.hash.match(/p=([^&]+)/); if (m) { var p = D.products.filter(function (x) { return x.id === decodeURIComponent(m[1]); })[0]; if (p) openModal(p); }
  }

  /* ---- Library ---- */
  function initLibrary() {
    var g = $('#bgrid'); if (!g) return;
    function draw(q) { q = norm(q || ''); var l = D.books.filter(function (b) { return !q || norm([b.title, b.subtitle, b.description, (b.tags || []).join(' ')].join(' ')).indexOf(q) > -1; }); g.innerHTML = l.map(bcard).join(''); $('#bempty').hidden = l.length > 0; updateFavUI(); reveal(); }
    $('#bq').addEventListener('input', function (e) { draw(e.target.value); }); draw();
  }

  /* ---- Home products / related ---- */
  function initHomeProducts() {
    var h = $('#home-products'); if (h) { h.innerHTML = D.products.slice(0, parseInt(h.getAttribute('data-limit') || '3', 10)).map(pcard).join(''); updateFavUI(); reveal(); }
    var r = $('#related-grid'); if (r) { var l = D.products.filter(function (p) { return p.category === r.getAttribute('data-cat'); }); if (l.length) { r.innerHTML = l.map(pcard).join(''); updateFavUI(); reveal(); } else { r.remove(); var e = $('#related-empty'); if (e) e.hidden = false; } }
  }

  /* ---- Academy filter ---- */
  function initAcademy() {
    var f = $('#cat-filter'); if (!f) return;
    f.addEventListener('input', function () { var q = norm(f.value), n = 0; $$('#cat-grid > a').forEach(function (a) { var ok = !q || norm(a.textContent).indexOf(q) > -1; a.style.display = ok ? '' : 'none'; if (ok) n++; }); $('#cat-empty').hidden = n > 0; });
  }

  /* ---- Favorites page ---- */
  function renderFavs() {
    var g = $('#favgrid'); if (!g) return;
    var f = favs(), out = [];
    f.forEach(function (id) {
      var t = id.slice(0, id.indexOf(':')), k = id.slice(id.indexOf(':') + 1);
      if (t === 'p') { var p = D.products.filter(function (x) { return x.id === k; })[0]; if (p) out.push(pcard(p)); }
      if (t === 'b') { var b = D.books.filter(function (x) { return x.id === k; })[0]; if (b) out.push('<article class="card rv"><div style="position:relative">' + favBtn(id) + '<img class="book-cover" src="' + UP + esc(b.cover) + '" alt="غلاف ' + esc(b.title) + '" style="max-width:200px;margin:0 auto 14px"></div><h3>' + esc(b.title) + '</h3><p>' + esc(b.subtitle || '') + '</p><div class="cta-row"><a class="btn primary sm" href="' + UP + esc(b.file) + '" download>' + ic('download', 18) + ' تحميل PDF</a></div></article>'); }
      if (t === 'cat') { var c = (D.categories || []).filter(function (x) { return x.slug === k; })[0]; if (c) out.push('<a class="card rv" href="' + UP + 'academy/' + esc(c.slug) + '.html" style="position:relative">' + favBtn(id) + '<div class="ico">' + ic(c.icon) + '</div><h3>' + esc(c.title) + '</h3><p>درس في الأكاديمية</p></a>'); }
    });
    g.innerHTML = out.join(''); $('#favempty').hidden = out.length > 0; updateFavUI(); reveal();
  }

  /* ---- Search ---- */
  function norm(s) { return String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').trim(); }
  var sov = $('#sov'), sq = $('#sq');
  function openSearch() { if (!sov) return; sov.classList.add('open'); document.body.style.overflow = 'hidden'; sq.focus(); runSearch(); }
  function closeSearch() { if (sov && sov.classList.contains('open')) { sov.classList.remove('open'); document.body.style.overflow = ''; } }
  function runSearch() {
    var q = norm(sq.value), box = $('#sres'); var items = (window.DNX_SEARCH || []).map(function (x) { return { t: x.t, d: x.d, u: UP + x.u, k: x.k || '', type: x.type }; });
    D.products.forEach(function (p) { items.push({ t: p.title, d: p.description, u: UP + 'store.html#p=' + encodeURIComponent(p.id), k: catTitle(p.category), type: 'منتج' }); });
    D.books.forEach(function (b) { items.push({ t: b.title, d: b.subtitle || b.description, u: UP + 'library.html', k: (b.tags || []).join(' '), type: 'كتاب' }); });
    var res;
    if (!q) res = items.filter(function (i) { return i.type === 'فئة' || i.type === 'درس'; }).slice(0, 6);
    else { var toks = q.split(/\s+/); res = items.map(function (i) { var hay = norm(i.t + ' ' + i.d + ' ' + i.k), sc = 0; toks.forEach(function (t) { if (norm(i.t).indexOf(t) > -1) sc += 5; else if (hay.indexOf(t) > -1) sc += 1; else sc -= 100; }); return { i: i, s: sc }; }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 12).map(function (x) { return x.i; }); }
    box.innerHTML = res.length ? res.map(function (r) { return '<a href="' + esc(r.u) + '"><span class="tp">' + esc(r.type) + '</span><span><b>' + esc(r.t) + '</b><small>' + esc((r.d || '').slice(0, 90)) + '</small></span></a>'; }).join('') : '<div class="empty">لا نتائج لـ «' + esc(sq.value) + '»</div>';
  }
  if (sov) {
    var ob = $('#open-search'); if (ob) ob.addEventListener('click', openSearch);
    $('#close-search').addEventListener('click', closeSearch); sq.addEventListener('input', runSearch);
    sov.addEventListener('click', function (e) { if (e.target === sov) closeSearch(); });
    sov.addEventListener('click', function (e) { if (e.target.closest('.sres a')) closeSearch(); });
    document.addEventListener('keydown', function (e) { if ((e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); openSearch(); } });
  }

  /* ---- Contact form ---- */
  var cf = $('#cform');
  if (cf) cf.addEventListener('submit', function (e) {
    e.preventDefault(); var f = new FormData(cf), name = (f.get('name') || '').toString().trim(), msg = (f.get('msg') || '').toString().trim();
    if (!name || !msg) { toast('أكمل الاسم والرسالة'); return; }
    window.open(waUrl('مرحباً بشير، أنا ' + name + '\nالموضوع: ' + f.get('topic') + '\n' + msg), '_blank', 'noopener');
  });

  /* ---- Lesson: checklist progress + toc highlight ---- */
  var cl = $('[data-checklist]');
  if (cl) {
    var key = 'dnx_proj_' + cl.getAttribute('data-checklist'), st = load(key, []), boxes = $$('input', cl);
    function prog() { var n = boxes.filter(function (b) { return b.checked; }).length; $('#prog').style.width = (n / boxes.length * 100) + '%'; $('#prog-t').textContent = 'أنجزت ' + n + ' من ' + boxes.length + (n === boxes.length ? ' — أحسنت! مشروعك مكتمل.' : ''); }
    boxes.forEach(function (b, i) { b.checked = st.indexOf(i) > -1; b.addEventListener('change', function () { save(key, boxes.map(function (x, j) { return x.checked ? j : -1; }).filter(function (j) { return j > -1; })); prog(); }); }); prog();
  }
  var toc = $('.toc');
  if (toc && 'IntersectionObserver' in window) {
    var links = $$('a', toc), map = {}; links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io2 = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting && map[x.target.id]) { links.forEach(function (l) { l.classList.remove('on'); }); map[x.target.id].classList.add('on'); } }); }, { rootMargin: '-20% 0px -70% 0px' });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) io2.observe(el); });
  }

  /* ---- admin loader ---- */
  if ($('[data-admin]')) { var s = document.createElement('script'); s.src = UP + 'assets/js/admin.js'; document.body.appendChild(s); }

  /* ---- init ---- */
  applySettings(); initStore(); initLibrary(); initHomeProducts(); initAcademy(); renderFavs(); updateFavUI(); reveal();
  var y = $('#yr'); if (y) y.textContent = new Date().getFullYear();
})();
