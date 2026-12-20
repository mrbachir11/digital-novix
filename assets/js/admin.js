/* Digital Novix — admin (client-side editor). Produces data/dnx-data.js for upload; nothing is saved on a server. */
(function () {
  'use strict';
  var X = window.DNX, $ = X.$, $$ = X.$$, esc = X.esc, ic = X.ic;
  var root = $('#admin-app'); if (!root) return;
  var KEY = 'dnx_admin_draft';
  var base = JSON.parse(JSON.stringify(window.DNX_DATA));
  var data; try { data = JSON.parse(localStorage.getItem(KEY)) || base; } catch (e) { data = base; }
  var tab = 'products', sel = { products: null, books: null };
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { } }
  function lines(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '-').replace(/^-|-$/g, '') || 'item-' + Date.now(); }
  function download(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); }
  function dataJs() { return '/* Digital Novix data — replace this file to update products, books and contact settings without rebuilding. */\nwindow.DNX_DATA=' + JSON.stringify(data, null, 1) + ';\n'; }

  function tabs() {
    var t = [['products', 'المنتجات'], ['books', 'الكتب المجانية'], ['settings', 'الإعدادات والتواصل'], ['lessons', 'الدروس'], ['export', 'التصدير والنشر']];
    return '<div class="admin-tabs" role="tablist">' + t.map(function (x) { return '<button role="tab" type="button" data-tab="' + x[0] + '" aria-selected="' + (tab === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
  }
  function field(label, name, val, opts) {
    opts = opts || {};
    if (opts.area) return '<label>' + label + '<textarea name="' + name + '" ' + (opts.ph ? 'placeholder="' + esc(opts.ph) + '"' : '') + '>' + esc(val) + '</textarea></label>';
    if (opts.select) return '<label>' + label + '<select name="' + name + '">' + opts.select.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === val ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>';
    return '<label>' + label + '<input name="' + name + '" type="' + (opts.type || 'text') + '" value="' + esc(val) + '" ' + (opts.ph ? 'placeholder="' + esc(opts.ph) + '"' : '') + (opts.dir ? ' dir="ltr"' : '') + '></label>';
  }

  /* ---- Products ---- */
  function viewProducts() {
    var list = data.products, i = sel.products, p = i != null ? list[i] : null;
    var cats = data.categories.map(function (c) { return [c.slug, c.title]; });
    return '<div class="admin-grid"><div><button class="btn primary sm" type="button" data-new="products" style="margin-bottom:12px;width:100%">+ منتج جديد</button><div class="alist">' +
      list.map(function (x, k) { return '<button type="button" data-pick="products:' + k + '"' + (k === i ? ' aria-current="true"' : '') + '>' + esc(x.title) + '<small>' + esc(X.money(x)) + (x.demo ? ' • تجريبي' : '') + '</small></button>'; }).join('') + '</div></div>' +
      '<div>' + (p ? '<form class="card form" data-form="products">' +
        field('اسم المنتج', 'title', p.title) + '<div class="row2">' + field('الفئة', 'category', p.category, { select: cats }) + field('السعر (رقم)', 'price', p.price, { type: 'number' }) + '</div>' +
        '<div class="row2">' + field('الصيغة', 'format', p.format, { ph: 'PDF — 40 صفحة' }) + field('فترة الاشتراك (اختياري)', 'period', p.period || '', { ph: '/شهر' }) + '</div>' +
        field('الوصف', 'description', p.description, { area: 1 }) + field('ماذا سيحصل المشتري؟ (سطر لكل عنصر)', 'includes', (p.includes || []).join('\n'), { area: 1 }) +
        field('رابط الدفع (Payment Link) — اتركه فارغاً للطلب عبر واتساب', 'buyUrl', p.buyUrl || '', { dir: 1, ph: 'https://…' }) +
        field('مسار صورة الغلاف (اختياري) — مثل assets/img/products/x.webp', 'image', p.image || '', { dir: 1 }) +
        '<label style="display:flex;gap:10px;align-items:center;flex-direction:row"><input type="checkbox" name="demo" style="width:auto;min-height:0"' + (p.demo ? ' checked' : '') + '> منتج تجريبي (يُعرض بشارة «تجريبي»)</label>' +
        '<div class="cta-row"><button class="btn primary" type="submit">حفظ التعديلات</button><button class="btn" type="button" data-dup="products">نسخ</button><button class="btn ghost" type="button" data-del="products" style="color:var(--danger)">حذف</button></div></form>' : '<div class="empty">اختر منتجاً من القائمة أو أنشئ منتجاً جديداً.</div>') + '</div></div>';
  }
  /* ---- Books ---- */
  function viewBooks() {
    var list = data.books, i = sel.books, b = i != null ? list[i] : null;
    return '<div class="admin-grid"><div><button class="btn primary sm" type="button" data-new="books" style="margin-bottom:12px;width:100%">+ كتاب جديد</button><div class="alist">' +
      list.map(function (x, k) { return '<button type="button" data-pick="books:' + k + '"' + (k === i ? ' aria-current="true"' : '') + '>' + esc(x.title) + '<small>' + esc(x.file) + '</small></button>'; }).join('') + '</div></div>' +
      '<div>' + (b ? '<form class="card form" data-form="books">' +
        field('عنوان الكتاب', 'title', b.title) + field('العنوان الفرعي', 'subtitle', b.subtitle || '') +
        '<div class="row2">' + field('المؤلف (EN)', 'author', b.author, { dir: 1 }) + field('المؤلف (AR)', 'authorAr', b.authorAr || '') + '</div>' +
        field('الوصف', 'description', b.description, { area: 1 }) +
        '<div class="row2">' + field('عدد الصفحات', 'pages', b.pages || 0, { type: 'number' }) + field('الصيغة', 'format', b.format || 'PDF', { dir: 1 }) + '</div>' +
        field('مسار ملف PDF (ارفعه إلى مجلد downloads)', 'file', b.file, { dir: 1, ph: 'downloads/my-book.pdf' }) + field('مسار الغلاف', 'cover', b.cover, { dir: 1, ph: 'assets/img/my-book-cover.png' }) +
        field('صور المعاينة (مسار لكل سطر)', 'previews', (b.previews || []).join('\n'), { area: 1 }) + field('فهرس الكتاب (سطر لكل فصل)', 'toc', (b.toc || []).join('\n'), { area: 1 }) + field('وسوم (مفصولة بفاصلة)', 'tags', (b.tags || []).join('، '), {}) +
        '<div class="cta-row"><button class="btn primary" type="submit">حفظ التعديلات</button><button class="btn ghost" type="button" data-del="books" style="color:var(--danger)">حذف</button></div></form>' : '<div class="empty">اختر كتاباً أو أنشئ كتاباً جديداً. ثم ارفع ملف PDF وصورة الغلاف إلى الاستضافة بالمسارات المكتوبة.</div>') + '</div></div>';
  }
  /* ---- Settings ---- */
  function viewSettings() {
    var c = data.settings.contact;
    return '<form class="card form" data-form="settings" style="max-width:640px">' +
      field('حساب Instagram (بدون @)', 'instagram', c.instagram, { dir: 1 }) + field('رابط Facebook (اتركه فارغاً لإخفائه)', 'facebook', c.facebook || '', { dir: 1, ph: 'https://www.facebook.com/yourpage' }) +
      '<div class="row2">' + field('رقم واتساب المحلي', 'whatsappLocal', c.whatsappLocal, { dir: 1 }) + field('رمز الدولة (بدون +)', 'whatsappCountryCode', c.whatsappCountryCode, { dir: 1 }) + '</div>' +
      field('رمز العملة', 'currency', data.settings.currency, {}) + '<p class="muted" style="margin:0">رمز الدولة مهم لعمل زر واتساب: تأكد منه (مثلاً 213 للجزائر، 212 للمغرب، 216 لتونس). يظهر الاختبار أدناه الرابط الناتج.</p>' +
      '<p>رابط الاختبار: <a class="code" id="wa-test" href="' + esc(X.waUrl('')) + '" target="_blank" rel="noopener">' + esc(X.waUrl('')) + '</a></p>' +
      '<button class="btn primary" type="submit">حفظ الإعدادات</button></form>';
  }
  /* ---- Lessons ---- */
  var TEMPLATE = { slug: 'new-category', order: 14, icon: 'grid', mockup: 'ebook', title: 'عنوان الفئة', enTitle: 'Category', level: 'مبتدئ', duration: '40 دقيقة', summary: 'وصف مختصر من جملة أو جملتين.', keywords: ['كلمة1', 'كلمة2'], what: { text: '', points: [''] }, whyBuy: [{ t: '', d: '' }], examples: [{ name: '', desc: '', typicalPrice: '' }], tools: [{ name: '', url: '', free: true, use: '' }], steps: [{ title: '', text: '', tip: '' }], design: [{ t: '', d: '' }], practice: { title: '', text: '', steps: [''] }, pricing: { text: '', tiers: [{ name: '', price: '', note: '' }], tip: '' }, marketing: [{ t: '', d: '' }], selling: { text: '', platforms: [{ name: '', url: '', note: '' }] }, firstCustomer: [''], mistakes: [{ t: '', d: '' }], project: { title: '', brief: '', deliverables: [''], checklist: [''] }, video: '' };
  function viewLessons() {
    return '<div class="card"><h3>إضافة وتعديل الدروس</h3><p class="muted">الدروس صفحات ثابتة (للأرشفة في محركات البحث) تُولَّد من ملفات JSON داخل <code>src/data/categories/</code>. هنا تحرّر الملف وتتحقق من صحته ثم تنزّله لتضعه في المجلد وتشغّل <code>npm run build</code>. أيقونات متاحة: book, layout, notebook, palette, table, play, spark, file, clock, growth, printer, repeat, grid. رسوم متاحة (mockup): ebook, template, workbook, canva, sheet, course, ai, summary, planner, growth, printable, membership, notion. لإضافة فيديو ضع معرّف فيديو YouTube مرخّصاً في الحقل <code>video</code>.</p>' +
      '<div class="cta-row"><label class="btn" style="cursor:pointer">فتح ملف فئة موجود<input id="les-file" type="file" accept=".json" hidden></label><button class="btn" type="button" id="les-new">قالب فئة جديدة</button></div>' +
      '<label style="margin-top:14px">محتوى الملف (JSON)<textarea class="json" id="les-json" spellcheck="false" placeholder="افتح ملفاً أو ابدأ بقالب جديد"></textarea></label><p id="les-msg" class="muted"></p>' +
      '<div class="cta-row"><button class="btn primary" type="button" id="les-dl">تحقق وحمّل الملف</button></div></div>';
  }
  /* ---- Export ---- */
  function viewExport() {
    return '<div class="grid g2"><div class="card"><h3>1) تنزيل ملف البيانات</h3><p class="muted">ينتج الملف <code>dnx-data.js</code> بكل ما عدّلته (المنتجات، الكتب، التواصل). استبدل به <code>data/dnx-data.js</code> في مجلد الموقع على الاستضافة.</p><button class="btn primary" type="button" id="ex-js">' + ic('download') + ' تنزيل dnx-data.js</button></div>' +
      '<div class="card"><h3>2) نسخة JSON احتياطية</h3><p class="muted">للحفظ أو الاستيراد لاحقاً على جهاز آخر.</p><div class="cta-row"><button class="btn" type="button" id="ex-json">تنزيل JSON</button><label class="btn" style="cursor:pointer">استيراد JSON<input type="file" id="im-json" accept=".json" hidden></label></div></div>' +
      '<div class="card"><h3>إعادة الضبط</h3><p class="muted">تجاهل مسودتك والعودة إلى البيانات المنشورة حالياً.</p><button class="btn ghost" type="button" id="ex-reset" style="color:var(--danger)">مسح المسودة</button></div>' +
      '<div class="card"><h3>ملاحظة عن الدفع</h3><p class="muted">لا توجد بوابة دفع مفعّلة. لتفعيل البيع ضع رابط الدفع (Payment Link من Gumroad أو Payhip أو Lemon Squeezy أو Stripe…) في حقل «رابط الدفع» لكل منتج، فيظهر زر «اشترِ الآن» تلقائياً.</p></div></div>';
  }

  function render() {
    var v = { products: viewProducts, books: viewBooks, settings: viewSettings, lessons: viewLessons, export: viewExport }[tab]();
    root.innerHTML = tabs() + v;
    if (tab === 'lessons') bindLessons();
  }

  /* ---- events ---- */
  root.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]'); if (t) { tab = t.getAttribute('data-tab'); render(); return; }
    var p = e.target.closest('[data-pick]'); if (p) { var a = p.getAttribute('data-pick').split(':'); sel[a[0]] = +a[1]; render(); return; }
    var n = e.target.closest('[data-new]'); if (n) {
      var k = n.getAttribute('data-new');
      if (k === 'products') data.products.unshift({ id: 'p-' + Date.now(), category: data.categories[0].slug, title: 'منتج جديد', price: 5, demo: false, format: 'PDF', description: 'اكتب وصف المنتج هنا.', includes: ['عنصر 1'], buyUrl: '' });
      else data.books.unshift({ id: 'book-' + Date.now(), title: 'كتاب جديد', subtitle: '', author: 'Bachir Laboukh', authorAr: 'بشير لبوخ', description: 'اكتب وصف الكتاب.', pages: 0, language: 'العربية', format: 'PDF', file: 'downloads/new-book.pdf', cover: 'assets/img/new-book-cover.png', previews: [], toc: [], tags: ['مجاني', 'PDF'] });
      sel[k] = 0; persist(); render(); return;
    }
    var d = e.target.closest('[data-del]'); if (d) { var kk = d.getAttribute('data-del'); if (confirm('هل تريد الحذف فعلاً؟')) { data[kk].splice(sel[kk], 1); sel[kk] = null; persist(); render(); } return; }
    var du = e.target.closest('[data-dup]'); if (du) { var c = JSON.parse(JSON.stringify(data.products[sel.products])); c.id = 'p-' + Date.now(); c.title += ' (نسخة)'; data.products.splice(sel.products + 1, 0, c); sel.products++; persist(); render(); return; }
    if (e.target.closest('#ex-js')) { download('dnx-data.js', dataJs(), 'text/javascript;charset=utf-8'); X.toast('تم التنزيل — ارفعه إلى data/'); }
    if (e.target.closest('#ex-json')) download('dnx-data.json', JSON.stringify(data, null, 2), 'application/json');
    if (e.target.closest('#ex-reset')) { if (confirm('مسح المسودة؟')) { localStorage.removeItem(KEY); data = JSON.parse(JSON.stringify(base)); sel = { products: null, books: null }; render(); X.toast('تمت إعادة الضبط'); } }
  });
  root.addEventListener('change', function (e) {
    if (e.target.id === 'im-json') { var f = e.target.files[0]; if (!f) return; f.text().then(function (t) { try { var j = JSON.parse(t); if (!j.products || !j.books || !j.settings) throw 0; data = j; persist(); X.toast('تم الاستيراد'); render(); } catch (x) { alert('ملف غير صالح'); } }); }
  });
  root.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
    var k = f.getAttribute('data-form'), fd = new FormData(f), g = function (n) { return (fd.get(n) || '').toString().trim(); };
    if (k === 'products') { var p = data.products[sel.products]; p.title = g('title'); p.category = g('category'); p.price = parseFloat(g('price')) || 0; p.format = g('format'); if (g('period')) p.period = g('period'); else delete p.period; p.description = g('description'); p.includes = lines(fd.get('includes')); p.buyUrl = g('buyUrl'); if (g('image')) p.image = g('image'); else delete p.image; p.demo = !!fd.get('demo'); }
    if (k === 'books') { var b = data.books[sel.books]; ['title', 'subtitle', 'author', 'authorAr', 'description', 'format', 'file', 'cover'].forEach(function (n) { b[n] = g(n); }); b.pages = parseInt(g('pages'), 10) || 0; b.previews = lines(fd.get('previews')); b.toc = lines(fd.get('toc')); b.tags = g('tags').split(/[,،]/).map(function (x) { return x.trim(); }).filter(Boolean); }
    if (k === 'settings') { var c = data.settings.contact; c.instagram = g('instagram').replace(/^@/, ''); c.facebook = g('facebook'); c.whatsappLocal = g('whatsappLocal'); c.whatsappCountryCode = g('whatsappCountryCode').replace(/\D/g, ''); data.settings.currency = g('currency') || '$'; }
    persist(); X.toast('تم الحفظ في المسودة — نزّل dnx-data.js للنشر'); render();
  });
  function bindLessons() {
    var ta = $('#les-json'), msg = $('#les-msg');
    $('#les-new').addEventListener('click', function () { ta.value = JSON.stringify(TEMPLATE, null, 2); msg.textContent = 'قالب جديد: غيّر slug إلى اسم إنجليزي فريد بلا مسافات.'; });
    $('#les-file').addEventListener('change', function (e) { var f = e.target.files[0]; if (f) f.text().then(function (t) { ta.value = t; msg.textContent = 'تم فتح ' + f.name; }); });
    $('#les-dl').addEventListener('click', function () {
      try {
        var j = JSON.parse(ta.value), need = ['slug', 'order', 'icon', 'mockup', 'title', 'enTitle', 'level', 'duration', 'summary', 'what', 'whyBuy', 'examples', 'tools', 'steps', 'design', 'practice', 'pricing', 'marketing', 'selling', 'firstCustomer', 'mistakes', 'project'];
        var miss = need.filter(function (k) { return !(k in j); }); if (miss.length) throw new Error('حقول ناقصة: ' + miss.join(', '));
        if (!/^[a-z0-9-]+$/.test(j.slug)) throw new Error('slug يجب أن يكون إنجليزياً بأحرف صغيرة وأرقام وشرطات فقط');
        download(j.slug + '.json', JSON.stringify(j, null, 2), 'application/json'); msg.textContent = '✔ صالح. ضع الملف في src/data/categories/ ثم شغّل npm run build'; 
      } catch (err) { msg.textContent = '✖ ' + err.message; msg.style.color = 'var(--danger)'; return; } msg.style.color = '';
    });
  }
  render();
})();
