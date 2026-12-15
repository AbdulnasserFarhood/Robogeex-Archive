// يرسم الأرشيف ويحرّك البطاقات. لا تحتاج لتعديله عادةً: الإعدادات في config.js
(function () {
  const CFG = globalThis.CONFIG, A = globalThis.Archive;
  const $ = (s) => document.querySelector(s);
  const app = $('#app'), qBox = $('#q'), viewer = $('#viewer');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const MONTHS = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const ICONS = {
    robot: 'M12 8V4H8 M4 8h16v12H4z M2 14h2 M20 14h2 M9 13v2 M15 13v2',
    trophy: 'M8 21h8 M12 17v4 M7 4h10v5a5 5 0 0 1-10 0z M7 6H4v1a3 3 0 0 0 3 3 M17 6h3v1a3 3 0 0 1-3 3',
    cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9z M12 12l8-4.5 M12 12v9 M12 12L4 7.5',
    horn: 'M3 11v3l14 4V6z M17 9a3 3 0 0 1 0 6 M7 15v3a2 2 0 0 0 4 0v-2',
    people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1 M16 4.3a3.5 3.5 0 0 1 0 6.4 M18 14.4a5 5 0 0 1 3.5 4.6v1',
    star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
    book: 'M12 6v14 M12 6C10 4.5 7 4 3 4v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2',
    bulb: 'M9 18h6 M10 21h4 M8.5 14.5A6 6 0 1 1 15.5 14.5c-.6.6-.8 1.5-.8 2.5H9.3c0-1-.2-1.9-.8-2.5z',
    all: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
    note: 'M5 4h14v16H5z M9 9h6 M9 13h6'
  };
  const CATS = CFG.categories.concat([{ id: 'other', label: CFG.otherLabel, icon: 'note' }]);
  const catOf = (id) => CATS.find((c) => c.id === id) || CATS[CATS.length - 1];

  let all = [], shown = [], byDay = new Map(), years = [], cat = 'all', yearNow = null, limit = 24;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const two = (n) => String(n).padStart(2, '0');
  const dim = (y, m) => new Date(y, m, 0).getDate();
  const weekday = (y, m, d) => DAYS[new Date(y, m - 1, d).getDay()];
  const weekOf = (d) => Math.min(4, Math.ceil(d / 7));
  // أربعة أسابيع لكل شهر: الرابع من 22 إلى آخر الشهر
  const weekDays = (y, m, w) => range(w * 7 - 6, w === 4 ? dim(y, m) : w * 7);
  const dayPosts = (y, m, d) => byDay.get(y + '-' + two(m) + '-' + two(d)) || [];
  const weekPosts = (y, m, w) => weekDays(y, m, w).flatMap((d) => dayPosts(y, m, d));
  const monthPosts = (y, m) => range(1, dim(y, m)).flatMap((d) => dayPosts(y, m, d));
  const count = (n) => n === 0 ? 'لا منشورات' : n === 1 ? 'منشور واحد' : n === 2 ? 'منشوران' : n % 100 >= 3 && n % 100 <= 10 ? n + ' منشورات' : n % 100 < 3 ? n + ' منشور' : n + ' منشوراً';
  const level = (n, max) => n === 0 ? 'l0' : n / max > .66 ? 'l3' : n / max > .33 ? 'l2' : 'l1';
  const bg = (key) => `<i class="bg" data-k="${key}"></i>`;
  const ymd = (p) => p.date.split('-').map(Number);
  const dayHref = (p) => { const [y, m, d] = ymd(p); return `#${y}-${m}-${weekOf(d)}-${d}`; };
  const link = (p) => `${dayHref(p)}-${p.id}`;
  /* زر «سجّل بالنشاط الجاي»: تحت منشورات النوادي والدورات، ما عدا إعلانات التوظيف.
     للتغيير أضف داخل config.js: whatsapp: `96171171119` أو signup: [`clubs`, `courses`, `fusion`] */
  const PHONE = String(CFG.whatsapp || '96171171119').replace(/\D/g, ''), JOIN = CFG.signup || ['clubs', 'courses'];
  const canJoin = (p) => JOIN.includes(p.cat) && !/\bhiring\b/i.test(p.text);
  const joinBtn = (p) => {
    if (!canJoin(p)) return '';
    const msg = `مرحبا RoboGeex 👋\nبدي سجّل بالنشاط الجاي.\n\nشفت هالمنشور على «ذاكرة روبوغيكس»:\n${p.title}\n${location.origin}${location.pathname}${link(p)}\n\nاسم المشترك وعمره: `;
    return `<a class="btn join" href="https://wa.me/${PHONE}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8.3 19z M8.5 11h7 M8.5 14h4"/></svg><span>سجّل بالنشاط الجاي<small>عبر واتساب</small></span></a>`;
  };
  const longDate = (p) => { const [y, m, d] = ymd(p); return `${weekday(y, m, d)} ${d} ${MONTHS[m - 1]} ${y}`; };
  const cardTag = (n, href, cls, inner) => n ? `<a class="card ${cls}" href="${href}">${inner}</a>` : `<div class="card off ${cls}">${inner}</div>`;
  const icon = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[catOf(p.cat).icon] || ICONS.note}"/></svg>`;
  const dir = (t) => /[\u0600-\u06FF]/.test(t) || !/[A-Za-z]/.test(t) ? 'rtl' : 'ltr';
  const img = (src) => src ? `<img src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '';

  function index() {
    shown = cat === 'all' ? all : all.filter((p) => p.cat === cat);
    byDay = new Map();
    shown.forEach((p) => { if (!byDay.has(p.date)) byDay.set(p.date, []); byDay.get(p.date).push(p); });
    years = [...new Set(all.map((p) => +p.date.slice(0, 4)))].sort((a, b) => b - a);
  }

  /* ---------- الشاشات ---------- */
  const chips = () => {
    const have = CATS.filter((c) => all.some((p) => p.cat === c.id));
    return have.length < 2 ? '' : `<label class="pick"><span>الموضوع</span><select data-catpick>${[{ id: 'all', label: 'كل المنشورات' }, ...have].map((c) => `<option value="${esc(c.id)}" ${cat === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select></label>`;
  };
  const bar = (parts) => `<div class="bar"><nav class="crumbs" aria-label="مسار التصفح">${[['كل السنوات', '#home'], ...parts].map(([t, h], i, a) => i === a.length - 1 ? `<span aria-current="page">${t}</span>` : `<a href="${h}">${t}</a>`).join('')}</nav>${chips()}</div>`;
  const head = (key, cls, title, sub) => `<div class="card head ${cls}">${bg(key)}<div class="c"><h1>${title}</h1><span>${sub}</span></div></div>`;

  // الاسم والشعار. لتغييرهما: أضف brand بنفس الشكل داخل config.js
  const BRAND = { en: 'RoboGeex Mem', ar: 'ذاكرة روبوغيكس', taglineEn: 'Preserving the Past. Inspiring the Future.', taglineAr: 'نوثّق الماضي، ونُلهم المستقبل.', ...CFG.brand };
  const OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  function yearCard(y) {
    const c = range(1, 12).map((m) => monthPosts(y, m).length), max = Math.max(...c, 1), n = c.reduce((a, b) => a + b, 0);
    return cardTag(n, `#${y}`, 'year', `${bg('y' + y)}<div class="c"><b>${y}</b><span class="n">${count(n)}</span>${n ? `<span class="open">افتح السنة${OPEN}</span>` : ''}</div>
      <div class="tiles">${c.map((k, i) => `<div class="tile ${level(k, max)}">${bg(`m${y}-${i + 1}`)}<span>${MONTHS[i]}</span><span class="k">${k || '–'}</span></div>`).join('')}</div>`);
  }
  // الصفحة الرئيسية: كل الأقسام على نفس الحافتين
  function viewYears() {
    const have = CATS.filter((c) => all.some((p) => p.cat === c.id));
    const cats = [{ id: 'all', label: 'كل المنشورات', icon: 'all', n: all.length }, ...have.map((c) => ({ ...c, n: all.filter((p) => p.cat === c.id).length }))];
    return `<section class="hero"><div class="brand"><h1><span class="en" dir="ltr">${esc(BRAND.en)}</span><span class="ar">${esc(BRAND.ar)}</span></h1><p><span class="en" dir="ltr">${esc(BRAND.taglineEn)}</span><span class="ar">${esc(BRAND.taglineAr)}</span></p></div><img class="mascot" src="assets/mascot.png" alt=""></section>
      <section class="deck">
        <div class="picker" role="group" aria-label="اختر السنة" style="--n:${years.length}">${years.map((y) => `<button type="button" data-year="${y}" aria-pressed="${y === yearNow}">${y}</button>`).join('')}</div>
        ${yearCard(yearNow)}
      </section>
      ${have.length < 2 ? '' : `<section class="cats"><h2>تصفّح حسب الموضوع</h2><div class="cat-grid" role="group" aria-label="التصنيف">${cats.map((c) => `<button type="button" data-cat="${esc(c.id)}" aria-pressed="${cat === c.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[c.icon] || ICONS.note}"/></svg><span>${esc(c.label)}</span><b>${c.n}</b></button>`).join('')}</div></section>`}`;
  }
  /* ---------- إنجازاتنا (القائمة في assets/achievements.js) ---------- */
  const TYPES = { gold: ['ذهب / مركز أول', 'trophy'], silver: ['فضة', 'trophy'], bronze: ['برونز / مركز ثالث', 'trophy'], award: ['جائزة', 'star'], record: ['رقم قياسي', 'star'], patent: ['براءة اختراع', 'bulb'], nominee: ['ترشيح', 'star'] };
  const achievements = () => (globalThis.ACHIEVEMENTS || []).map((a) => ({ ...a, p: all.find((p) => p.id === String(a.post)) })).filter((a) => a.p).sort((a, b) => (a.p.at < b.p.at ? 1 : -1));
  const badge = (t) => { const [label, ic] = TYPES[t] || TYPES.award; return `<span class="badge b-${TYPES[t] ? t : 'award'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[ic]}"/></svg>${label}</span>`; };
  const achImg = (a) => img(a.p.images[(a.photo || 1) - 1] || a.p.images[0]).replace('<img ', /^[\d% ]+$/.test(a.focus || '') ? `<img style="object-position:${a.focus}" ` : '<img ');
  // البطاقات الكبيرة أولاً، وإذا بقيت بطاقة وحيدة في آخر السنة تأخذ العرض كله، فلا يبقى فراغ
  const arrange = (l) => { const big = l.filter((a) => a.star), rest = l.filter((a) => !a.star); return [...big, ...rest.map((a, i) => ({ ...a, wide: rest.length % 2 === 1 && i === rest.length - 1 }))]; };
  function viewAchievements() {
    const list = achievements(), ys = [...new Set(list.map((a) => a.p.date.slice(0, 4)))];
    return `<nav class="crumbs" aria-label="مسار التصفح"><a href="#home">الرئيسية</a><span aria-current="page">إنجازاتنا</span></nav>
      <header class="ach-head"><h1>إنجازاتنا</h1><p>جوائز وميداليات وبراءات اختراع من ${ys[ys.length - 1]} إلى ${ys[0]}. كل إنجاز مربوط بالمنشور الذي يوثّقه.</p></header>
      ${ys.map((y) => `<section class="ach-year"><h2>${y}</h2><div class="ach-list">${arrange(list.filter((a) => a.p.date.startsWith(y))).map((a) => `<a class="card ach ${a.star ? 'star' : a.wide ? 'wide' : ''}" href="${link(a.p)}">${bg('a' + a.p.id)}
        <span class="pic"><i class="bg"></i>${icon(a.p)}${achImg(a)}</span>
        <span class="info">${badge(a.type)}<strong dir="${dir(a.title)}">${esc(a.title)}</strong><span class="more-t">${esc(a.text)}</span><span class="when">${longDate(a.p)}</span></span></a>`).join('')}</div></section>`).join('')}`;
  }
  /* بطاقة الإنجازات: تطلّ من طرف الشاشة في الصفحة الرئيسية فقط، وتكبر لتصير الصفحة كلها عند الضغط */
  const side = document.createElement('a');
  side.className = 'side'; side.href = '#achievements'; side.hidden = true; side.setAttribute('aria-label', 'إنجازاتنا');
  let sideTimer;
  const tuck = () => { clearTimeout(sideTimer); side.classList.remove('peek', 'enter'); };
  function sideCard(home) {
    const l = home ? achievements() : [];
    if (!l.length) { side.hidden = true; tuck(); return; }
    if (!side.firstChild) {
      side.innerHTML = `<span class="s-tab"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS.trophy}"/></svg><b>إنجازاتنا</b></span>
        <span class="s-in"><span class="fan">${l.filter((a) => a.star).slice(0, 3).map((a) => `<span>${achImg(a)}</span>`).join('')}</span><strong>إنجازاتنا</strong><span>من ${l[l.length - 1].p.date.slice(0, 4)} إلى اليوم</span><span class="open">شاهدها كلها${OPEN}</span></span>`;
      document.body.append(side);
      // أول مرة فقط: تدخل، تعرّف عن نفسها، ثم ترجع إلى الطرف
      if (!reduce.matches) { side.classList.add('enter'); sideTimer = setTimeout(() => { side.classList.add('peek'); sideTimer = setTimeout(tuck, 2800); }, 1500); }
    }
    side.hidden = false;
  }
  // الانتقال بين الرئيسية والإنجازات: الصفحة تفتح من مكان البطاقة، وتنغلق إليه عند الرجوع
  function morph(opening, change) {
    const clip = () => { const b = side.getBoundingClientRect(); return `inset(${Math.max(b.top, 0)}px ${Math.max(innerWidth - b.right, 0)}px ${Math.max(innerHeight - b.bottom, 0)}px ${Math.max(b.left, 0)}px round 0 20px 20px 0)`; };
    const full = 'inset(0px 0px 0px 0px round 0px)', from = opening ? clip() : '';
    doc.classList.toggle('closing', !opening);
    const t = document.startViewTransition(change);
    t.ready.then(() => doc.animate({ clipPath: opening ? [from, full] : [full, clip()] }, { duration: 620, easing: 'cubic-bezier(.6, 0, .15, 1)', fill: 'both', pseudoElement: `::view-transition-${opening ? 'new' : 'old'}(root)` })).catch(() => {});
    t.finished.finally(() => doc.classList.remove('closing'));
  }
  // أبرز لحظات السنة: الأعلى بمجموع الإعجابات والتعليقات والمشاركات
  const score = (p) => p.likes + p.comments + p.shares;
  function topMoments(y) {
    const l = shown.filter((p) => p.date.startsWith(y + '-')); if (l.length < 8) return '';
    const won = new Map(achievements().map((a) => [a.p.id, a.title]));
    const top = [...l].sort((a, b) => score(b) - score(a)).slice(0, 3).map((p) => ({ ...p, title: won.get(p.id) || p.title }));
    return `<section class="tops"><h2>أبرز لحظات ${y}</h2><div>${top.map((p) => `<a class="card top-m" href="${link(p)}">${bg('p' + p.id)}<span class="pic"><i class="bg"></i>${icon(p)}${img(p.images[0])}</span><span class="info"><strong dir="${dir(p.title)}">${esc(p.title)}</strong><span class="when">${score(p)} تفاعل · ${MONTHS[ymd(p)[1] - 1]}</span></span></a>`).join('')}</div></section>`;
  }
  function viewMonths(y) {
    const max = Math.max(1, ...range(1, 12).flatMap((m) => range(1, 4).map((w) => weekPosts(y, m, w).length)));
    const total = range(1, 12).reduce((a, m) => a + monthPosts(y, m).length, 0);
    return bar([[y]]) + head('y' + y, '', y, count(total)) + topMoments(y) + `<div class="months">${range(1, 12).map((m) => {
      const n = monthPosts(y, m).length;
      return cardTag(n, `#${y}-${m}`, 'month', `${bg(`m${y}-${m}`)}<div class="c"><strong>${MONTHS[m - 1]}</strong><small>${count(n)}</small></div>
        <div class="strips">${range(1, 4).map((w) => { const k = weekPosts(y, m, w).length; return `<div class="strip ${level(k, max)}">${bg(`w${y}-${m}-${w}`)}<span>أسبوع ${w}</span><span>${k || ''}</span></div>`; }).join('')}</div>`);
    }).join('')}</div>`;
  }
  const span = (y, m, w) => { const d = weekDays(y, m, w); return `${d[0]}–${d[d.length - 1]} ${MONTHS[m - 1]}`; };
  function viewWeeks(y, m) {
    return bar([[y, `#${y}`], [MONTHS[m - 1]]]) + head(`m${y}-${m}`, 'light', `${MONTHS[m - 1]} ${y}`, count(monthPosts(y, m).length)) +
      `<div class="weeks">${range(1, 4).map((w) => {
        const n = weekPosts(y, m, w).length;
        return cardTag(n, `#${y}-${m}-${w}`, 'week', `${bg(`w${y}-${m}-${w}`)}<div class="c"><strong>الأسبوع ${w}</strong><small>${span(y, m, w)} · ${count(n)}</small></div>
          <div class="dots">${weekDays(y, m, w).map((d) => `<div class="dot ${level(dayPosts(y, m, d).length, 2)}">${bg(`d${y}-${m}-${d}`)}<b>${d}</b><span>${weekday(y, m, d)}</span></div>`).join('')}</div>`);
      }).join('')}</div>`;
  }
  function viewDays(y, m, w) {
    const days = weekDays(y, m, w), busy = days.filter((d) => dayPosts(y, m, d).length), idle = days.filter((d) => !dayPosts(y, m, d).length);
    return bar([[y, `#${y}`], [MONTHS[m - 1], `#${y}-${m}`], [`الأسبوع ${w}`]]) + head(`w${y}-${m}-${w}`, 'pink', `الأسبوع ${w} من ${MONTHS[m - 1]} ${y}`, `${span(y, m, w)} · ${count(weekPosts(y, m, w).length)}`) +
      (busy.length ? `<div class="days">${busy.map((d) => {
        const p = dayPosts(y, m, d), top = p.find((x) => x.images.length) || p[0];
        return cardTag(1, `#${y}-${m}-${w}-${d}`, 'day', `${bg(`d${y}-${m}-${d}`)}<div class="c"><b>${d}</b><span>${weekday(y, m, d)}</span></div>
          <div class="pics"><div class="pic">${bg('p' + top.id)}${icon(top)}${img(top.images[0])}${top.clip ? '<span class="go"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></span>' : ''}</div></div>
          <small dir="${dir(top.title)}">${esc(top.title)}</small>${p.length > 1 ? `<span class="tag">${count(p.length)}</span>` : ''}`);
      }).join('')}</div>` : '<p class="empty">لا منشورات في هذا الأسبوع.</p>') +
      (busy.length && idle.length ? `<p class="rest">بدون منشورات: ${idle.map((d) => `${weekday(y, m, d)} ${d}`).join('، ')}</p>` : '');
  }
  function postCard(p, hit) {
    const s = [[p.likes, 'إعجاب'], [p.comments, 'تعليق'], [p.shares, 'مشاركة']].filter((x) => x[0]);
    const play = p.clip && (p.clip.src || p.clip.page);
    const len = p.clip && p.clip.sec ? `${Math.floor(p.clip.sec / 60)}:${two(p.clip.sec % 60)}` : '';
    const main = play ? `<button type="button" class="pic play" data-play="${esc(p.id)}" aria-label="شغّل الفيديو">${bg('p' + p.id)}${icon(p)}${img(p.images[0])}<span class="go"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>${len}</span></button>` : p.images[0] ? `<button type="button" class="pic" data-zoom="${esc(p.images[0])}" aria-label="تكبير الصورة">${bg('p' + p.id)}${icon(p)}${img(p.images[0])}</button>` : `<div class="pic">${bg('p' + p.id)}${icon(p)}</div>`;
    return `<article class="card post ${hit ? 'hit' : ''}" id="post-${esc(p.id)}"><i class="bg"></i><div>${main}${p.images.length > 1 ? `<div class="thumbs">${p.images.slice(1).map((u) => `<button type="button" class="pic" data-zoom="${esc(u)}" aria-label="تكبير الصورة"><i class="bg"></i>${img(u)}</button>`).join('')}</div>` : ''}</div>
      <div class="body"><span class="tag">${esc(catOf(p.cat).label)}${p.video ? ' · فيديو' : ''}</span>
      <p class="text cut" dir="${dir(p.text)}">${esc(p.text || 'منشور بدون نص')}</p><button type="button" class="more" hidden>اقرأ المزيد</button>
      ${s.length ? `<div class="stats">${s.map((x) => `<span>${x[0]} ${x[1]}</span>`).join('')}</div>` : ''}
      <div class="cta">${joinBtn(p)}${p.url ? `<a class="btn ${canJoin(p) ? 'ghost' : ''}" href="${esc(p.url)}" target="_blank" rel="noopener">المنشور الأصلي على فيسبوك</a>` : ''}</div></div></article>`;
  }
  function viewDay(y, m, w, d, hit) {
    const p = dayPosts(y, m, d);
    return bar([[y, `#${y}`], [MONTHS[m - 1], `#${y}-${m}`], [`الأسبوع ${w}`, `#${y}-${m}-${w}`], [`${weekday(y, m, d)} ${d}`]]) + head(`d${y}-${m}-${d}`, 'light', `${weekday(y, m, d)} ${d} ${MONTHS[m - 1]} ${y}`, count(p.length)) +
      (p.length ? `<div class="posts">${p.map((x) => postCard(x, x.id === hit)).join('')}</div>` : '<p class="empty">لا منشورات في هذا اليوم.</p>');
  }
  function viewSearch(q) {
    const words = A.plain(q).split(/\s+/).filter(Boolean);
    const r = shown.filter((p) => words.every((w) => p.find.includes(w))).reverse();
    return `<div class="bar"><h1 style="font-size:28px">نتائج «${esc(q)}» · ${count(r.length)}</h1>${chips()}</div>` +
      (r.length ? `<div class="results">${r.slice(0, limit).map((p) => `<a class="card res" href="${dayHref(p)}-${esc(p.id)}">${bg('p' + p.id)}<div class="pic"><i class="bg"></i>${icon(p)}${img(p.images[0])}</div><strong dir="${dir(p.title)}">${esc(p.title)}</strong><span>${longDate(p)}</span></a>`).join('')}</div>
      ${r.length > limit ? '<div class="center"><button type="button" class="btn" data-more>عرض المزيد</button></div>' : ''}` : '<p class="empty">لا نتائج. جرّب كلمة أقصر أو غيّر التصنيف.</p>');
  }

  /* ---------- الرسم والحركة ----------
     كل بطاقة لها اسم (data-k). عند الانتقال، البطاقة التي كانت صغيرة داخل بطاقة أكبر
     تطير من مكانها القديم وتكبر إلى مكانها الجديد، وبالعكس عند الرجوع. */
  function route() {
    if (location.hash === '#achievements' && achievements().length) return { html: viewAchievements, lv: 6 };
    const [y, m, w, d, ...rest] = location.hash.slice(1).split('-'), id = rest.join('-');
    const n = [y, m, w, d].map(Number);
    if (!years.includes(n[0])) return { html: viewYears, lv: 0 };
    yearNow = n[0];
    if (!(n[1] >= 1 && n[1] <= 12)) return { html: () => viewMonths(n[0]), lv: 1 };
    if (!(n[2] >= 1 && n[2] <= 4)) return { html: () => viewWeeks(n[0], n[1]), lv: 2 };
    if (!weekDays(n[0], n[1], n[2]).includes(n[3])) return { html: () => viewDays(n[0], n[1], n[2]), lv: 3 };
    return { html: () => viewDay(n[0], n[1], n[2], n[3], id), lv: 4, id };
  }
  // الفيديو المحفوظ يعمل من الموقع، وإلا فمشغّل فيسبوك
  function fbPlayer(p) {
    const f = document.createElement('iframe'), tall = p.clip.h > p.clip.w;
    f.src = 'https://www.facebook.com/plugins/video.php?show_text=false&autoplay=true&href=' + encodeURIComponent(p.clip.page);
    f.className = 'player'; f.title = 'فيديو على فيسبوك'; f.allowFullscreen = true; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.style.aspectRatio = p.clip.w && p.clip.h ? `${p.clip.w} / ${p.clip.h}` : '16 / 9'; if (tall) f.classList.add('tall');
    return f;
  }
  function playClip(b) {
    const p = all.find((x) => x.id === b.dataset.play); if (!p) return;
    if (!p.clip.src) return b.replaceWith(fbPlayer(p));
    const v = document.createElement('video');
    v.className = 'player'; v.controls = true; v.playsInline = true; v.autoplay = true; if (p.images[0]) v.poster = p.images[0];
    if (p.clip.h > p.clip.w) v.classList.add('tall');
    v.addEventListener('error', () => { if (p.clip.page) v.replaceWith(fbPlayer(p)); }, { once: true });
    v.src = p.clip.src; b.replaceWith(v); v.focus(); v.play().catch(() => {});
  }
  let running = [], view = -1;
  function render(opts = {}) {
    const old = new Map();
    app.querySelectorAll('[data-k]').forEach((e) => { const s = getComputedStyle(e); old.set(e.dataset.k, { r: e.getBoundingClientRect(), b: s.backgroundColor, o: s.borderRadius }); });
    running.forEach((a) => a.cancel()); running = [];
    const q = qBox.value.trim(), v = q ? { html: () => viewSearch(q), lv: 5 } : route();
    app.innerHTML = v.html(); view = v.lv; sideCard(view === 0); doc.classList.toggle('home', view === 0);
    if (!opts.still) footer();
    if (!opts.stay) window.scrollTo(0, 0);
    app.querySelectorAll('.text').forEach((t) => { if (t.scrollHeight > t.clientHeight + 4) t.nextElementSibling.hidden = false; else t.classList.remove('cut'); });
    if (v.id) { const t = document.getElementById('post-' + v.id); if (t) t.scrollIntoView({ block: 'center' }); }
    if (reduce.matches || opts.still || opts.calm) return;
    if (opts.slide) {
      app.querySelectorAll('.year .c > *, .year .tile').forEach((e, k) => running.push(e.animate([{ transform: `translateX(${opts.slide * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: k * 18, easing: 'cubic-bezier(.3,1.25,.5,1)', fill: 'backwards' })));
      return;
    }
    let i = 0;
    const items = [...app.querySelectorAll('[data-k]')].map((e) => ({ e, n: e.getBoundingClientRect(), o: old.get(e.dataset.k), s: getComputedStyle(e).backgroundColor, rad: getComputedStyle(e).borderRadius }));
    const moved = items.some((x) => x.o);
    items.forEach(({ e, n, o, s, rad }) => {
      if (n.top > innerHeight + 200 && !(o && o.r.top < innerHeight)) return;
      const delay = Math.min(i++, 24) * 14;
      if (o && n.width) {
        running.push(e.animate([
          { inset: 'auto', left: o.r.left - n.left + 'px', top: o.r.top - n.top + 'px', width: o.r.width + 'px', height: o.r.height + 'px', backgroundColor: o.b, borderRadius: o.o },
          { inset: 'auto', left: '0px', top: '0px', width: n.width + 'px', height: n.height + 'px', backgroundColor: s, borderRadius: rad }
        ], { duration: 560, delay, easing: 'cubic-bezier(.3,1.12,.4,1)', fill: 'backwards' }));
      } else running.push(e.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, delay: (moved ? 260 : 0) + delay, easing: 'cubic-bezier(.34,1.4,.64,1)', fill: 'backwards' }));
    });
    app.querySelectorAll('.card > .c, .tile > span, .strip > span, .dot > b, .dot > span, .pic > img, .pic > svg, .day > small, .day > .tag, .body, .thumbs, .res > strong, .res > span, .card > .info, .shots').forEach((e, k) => {
      running.push(e.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: (moved ? 200 : 120) + Math.min(k, 40) * 8, easing: 'ease-out', fill: 'backwards' }));
    });
  }

  /* ---------- الفوتر ----------
     خريطة كل الأشهر، ذكريات هذا الأسبوع، منشور عشوائي، والتواصل.
     لتغيير بيانات التواصل: أضف contact بنفس الشكل داخل config.js */
  const CONTACT = CFG.contact || {
    address: 'شتورا، الطريق العام، خلف مختبر HDC',
    links: [['واتساب', `https://wa.me/${PHONE}`, PHONE.replace(/^(961)(\d\d)(\d{3})(\d{3})$/, '+$1 $2 $3 $4')], ['البريد', 'mailto:info@robogeex.com', 'info@robogeex.com'], ['الموقع', 'https://www.robogeex.com', 'robogeex.com'], ['فيسبوك', 'https://www.facebook.com/robogeexacademy', 'robogeexacademy']]
  };
  function memories() {
    const now = new Date(), m = now.getMonth() + 1, w = weekOf(now.getDate()), best = (l) => [...l].sort((a, b) => (b.images.length > 0) - (a.images.length > 0) || b.likes - a.likes)[0];
    const past = years.filter((y) => y < now.getFullYear());
    const week = past.map((y) => best(weekPosts(y, m, w))).filter(Boolean);
    return week.length ? ['في مثل هذا الأسبوع', week.slice(0, 3)] : ['في مثل هذا الشهر', past.map((y) => best(monthPosts(y, m))).filter(Boolean).slice(0, 3)];
  }
  let footSeen = false;
  function footer() {
    const [y0, m0] = location.hash.slice(1).split('-').map(Number), f = $('#foot');
    const max = Math.max(1, ...years.flatMap((y) => range(1, 12).map((m) => monthPosts(y, m).length)));
    const [memTitle, mem] = memories(), last = all[all.length - 1];
    const note = cat === 'all' ? 'مرّر على أي شهر، واضغط لتفتحه' : `التصنيف: ${esc(catOf(cat).label)}`;
    f.innerHTML = `<section class="f-map"><h2>كل الأرشيف بنظرة</h2><p class="f-read" aria-live="polite" data-note="${note}">${note}</p>
      <div class="map"><i></i>${range(1, 12).map((m) => `<span class="mo" aria-hidden="true">${m}</span>`).join('')}${years.map((y) => `<a class="yr" href="#${y}">${y}</a>${range(1, 12).map((m) => {
        const n = monthPosts(y, m).length, t = `${MONTHS[m - 1]} ${y}: ${count(n)}`;
        return n ? `<a class="cell bg-${level(n, max)}" href="#${y}-${m}" data-t="${t}" aria-label="${t}" ${y === y0 && m === m0 ? 'aria-current="true"' : ''}></a>` : `<span class="cell bg-l0" data-t="${t}"></span>`;
      }).join('')}`).join('')}</div></section>
      <section class="f-mem"><h2>${mem.length ? memTitle : 'اكتشف الأرشيف'}</h2>${mem.map((p) => `<a class="mem" href="${link(p)}"><span class="pic"><i class="bg"></i>${icon(p)}${img(p.images[0])}</span><span><b>${p.date.slice(0, 4)}</b><span dir="${dir(p.title)}">${esc(p.title)}</span></span></a>`).join('')}
        <button type="button" class="btn" data-random>افتح منشوراً عشوائياً</button></section>
      <section class="f-con"><h2>تواصل معنا</h2><ul>${CONTACT.links.map(([t, h, v]) => `<li><span>${esc(t)}</span><a href="${esc(h)}" target="_blank" rel="noopener" dir="ltr">${esc(v)}</a></li>`).join('')}</ul><p>${esc(CONTACT.address)}</p></section>
      <div class="f-end"><span>${esc(CFG.footer)} · ${count(all.length)}، آخرها ${longDate(last)}</span><span class="acts"><button type="button" data-copy>انسخ رابط هذه الصفحة</button><button type="button" data-top>إلى الأعلى</button></span></div>`;
    if (!footSeen && !reduce.matches) {
      const io = new IntersectionObserver((e) => {
        if (!e.some((x) => x.isIntersecting)) return;
        io.disconnect(); footSeen = true;
        f.querySelectorAll('.cell').forEach((c, i) => c.animate([{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 320, delay: (i % 12 + Math.floor(i / 12)) * 28, easing: 'cubic-bezier(.34,1.5,.64,1)', fill: 'backwards' }));
      }, { threshold: .3 });
      io.observe(f.querySelector('.map'));
    }
  }
  const foot = $('#foot');
  const read = (e) => { const r = foot.querySelector('.f-read'), c = e.target.closest('.cell'); if (r) r.textContent = c && e.type !== 'pointerleave' ? c.dataset.t : r.dataset.note; };
  ['pointerover', 'focusin', 'pointerleave', 'focusout'].forEach((t) => foot.addEventListener(t, read));
  foot.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) { const a = e.target.closest('a[href^="#"]'); if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); qBox.value = ''; render(); } return; }
    if ('top' in b.dataset) window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
    else if ('random' in b.dataset) { const pool = shown.filter((p) => link(p) !== location.hash); if (pool.length) location.hash = link(pool[Math.floor(Math.random() * pool.length)]); }
    else if ('copy' in b.dataset) {
      let ok = true; try { await navigator.clipboard.writeText(location.href); } catch { ok = false; }
      b.textContent = ok ? 'تم نسخ الرابط' : 'انسخه من شريط العنوان'; setTimeout(() => { b.textContent = 'انسخ رابط هذه الصفحة'; }, 2200);
    }
  });

  /* ---------- الأحداث ---------- */
  function goYear(y) {
    if (!years.includes(y) || y === yearNow) return;
    const dir = y < yearNow ? -1 : 1; yearNow = y; render({ slide: dir, stay: true });
    const b = app.querySelector(`.picker [data-year="${y}"]`); if (b) b.focus({ preventScroll: true });
  }
  addEventListener('hashchange', () => {
    const go = (o) => { qBox.value = ''; render(o); app.focus({ preventScroll: true }); };
    const to = route().lv, between = (view === 0 && to === 6) || (view === 6 && to === 0);
    if (between && document.startViewTransition && !reduce.matches) morph(to === 6, () => go({ calm: true })); else go();
  });
  app.addEventListener('change', (e) => {
    if (!('catpick' in e.target.dataset)) return;
    cat = e.target.value; index(); render({ stay: true }); const f = app.querySelector('[data-catpick]'); if (f) f.focus({ preventScroll: true });
  });
  let timer;
  qBox.addEventListener('input', () => { clearTimeout(timer); limit = 24; timer = setTimeout(() => render({ still: true }), 160); });
  app.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) { const a = e.target.closest('a[href^="#"]'); if (a && a.getAttribute('href') === location.hash) { qBox.value = ''; render(); } return; }
    if (b.dataset.cat) { cat = b.dataset.cat; index(); render({ stay: true }); const f = app.querySelector(`[data-cat="${cat}"]`); if (f) f.focus({ preventScroll: true }); }
    else if (b.dataset.year) goYear(+b.dataset.year);
    else if (b.dataset.play) playClip(b);
    else if (b.dataset.zoom) { viewer.querySelector('img').src = b.dataset.zoom; viewer.showModal(); }
    else if (b.classList.contains('more')) { b.previousElementSibling.classList.remove('cut'); b.remove(); }
    else if ('more' in b.dataset) { limit += 24; render({ still: true, stay: true }); }
  });
  $('.logo').addEventListener('click', () => { if (qBox.value && /^#?(home)?$/.test(location.hash)) { qBox.value = ''; render(); } });
  viewer.addEventListener('click', (e) => { if (e.target.tagName !== 'IMG') viewer.close(); });
  app.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.remove(); }, true); // صورة مفقودة: تظهر أيقونة التصنيف
  // البوسترات الطولية تظهر كاملة بدل أن تُقص
  app.addEventListener('load', (e) => { const t = e.target; if (t.tagName === 'IMG' && t.closest('.ach') && t.naturalHeight > t.naturalWidth * 1.05) t.classList.add('whole'); }, true);
  let x0 = null;
  app.addEventListener('touchstart', (e) => { x0 = e.target.closest('.deck') ? e.touches[0].clientX : null; }, { passive: true });
  app.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, i = years.indexOf(yearNow); x0 = null;
    if (Math.abs(dx) > 60) goYear(years[i + (dx > 0 ? 1 : -1)]);
  }, { passive: true });
  addEventListener('keydown', (e) => {
    if (!app.querySelector('.deck') || e.target === qBox || viewer.open) return;
    const i = years.indexOf(yearNow);
    if (e.key === 'ArrowLeft') goYear(years[i + 1]); else if (e.key === 'ArrowRight') goYear(years[i - 1]);
  });

  /* ---------- الوضع الفاتح والداكن ---------- */
  const doc = document.documentElement, themeBtn = $('#theme');
  function setTheme(t) { doc.dataset.theme = t; themeBtn.setAttribute('aria-label', t === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'); themeBtn.title = themeBtn.getAttribute('aria-label'); }
  setTheme(doc.dataset.theme === 'dark' ? 'dark' : 'light');
  themeBtn.addEventListener('click', () => {
    const t = doc.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', t); } catch { /* يبقى الاختيار حتى إغلاق الصفحة */ }
    if (!document.startViewTransition || reduce.matches) return setTheme(t);
    const r = themeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(() => setTheme(t)).ready.then(() => doc.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 480, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => { let saved = null; try { saved = localStorage.getItem('theme'); } catch { /* لا شيء محفوظ */ } if (!saved) setTheme(e.matches ? 'dark' : 'light'); });

  /* ---------- البيانات ---------- */
  function start(posts) {
    const hide = new Set(CFG.hidden.map(String));
    all = posts.filter((p) => !hide.has(p.id)).map((p) => {
      const c = A.categoryOf(p.text, CFG), [y, m] = p.date.split('-').map(Number);
      return { ...p, cat: c, title: A.titleOf(p.text.replace(/^[^\p{L}]*(خبر\s+)?عاجل\s*[!.:،]*\s*/u, '')) || (p.video ? 'فيديو' : p.images.length ? 'صورة' : 'منشور'), find: A.plain(`${p.text} ${catOf(c).label} ${MONTHS[m - 1]} ${y}`) };
    });
    cat = 'all'; index(); yearNow = years[0]; render();
  }
  async function getJson(u) { try { const r = await fetch(u, { cache: 'no-cache' }); return r.ok ? await r.json() : null; } catch { return null; } }
  (async function () {
    if (location.protocol !== 'file:') {
      const ready = await getJson('data/archive.json');
      if (Array.isArray(ready) && ready.length) return start(ready);
      const raw = await getJson('data/raw/posts.json');
      const posts = raw ? A.normalize(raw, CFG) : [];
      if (posts.length) return start(posts);
    }
    await new Promise((ok) => { const t = document.createElement('script'); t.src = 'assets/preview.js'; t.onload = t.onerror = ok; document.head.append(t); });
    start(A.normalize(globalThis.PREVIEW, CFG));
  })();
})();
