// يحوّل ملف Apify (facebook-posts-scraper) إلى شكل بسيط يفهمه الموقع.
// يُستعمل في المتصفح وفي tools/build.js معاً.
globalThis.Archive = (function () {
  function plain(s) {
    return String(s || '').toLowerCase()
      .replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  }
  function https(u) { return typeof u === 'string' && /^https:\/\//i.test(u) ? u : ''; }
  function num(v) { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n) : 0; }

  function imageOf(m) {
    if (!m || typeof m !== 'object') return '';
    const c = [m.photo_image, m.image, m.viewer_image, m.thumbnailImage, m.preferred_thumbnail && m.preferred_thumbnail.image, m.large_share_image]
      .map((x) => x && (x.uri || x.url)).concat([m.thumbnail, m.thumbnailUrl]);
    return c.map(https).find((u) => u && !/^https:\/\/(www\.)?facebook\.com\//.test(u)) || '';
  }

  // رابط ملف الفيديو (مؤقت)، وصفحته على فيسبوك، وأبعاده
  function videoOf(media) {
    const m = media.find((m) => m && m.__typename === 'Video');
    if (!m) return null;
    const l = m.videoDeliveryLegacyFields || {};
    return { src: https(l.browser_native_hd_url) || https(l.browser_native_sd_url), page: https(m.permalink_url) || https(m.url),
      w: num(m.width), h: num(m.height), sec: Math.round(num(m.playable_duration_in_ms) / 1000) };
  }

  function localDate(iso, tz) {
    const p = {};
    new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(iso).forEach((x) => { p[x.type] = x.value; });
    return p.year + '-' + p.month + '-' + p.day;
  }

  // الكلمات الإنجليزية تُطابق كاملة حتى لا تُحسب camp داخل campaign
  function has(t, w) {
    if (!/^[a-z0-9 :]+$/.test(w)) return t.includes(w);
    for (let i = t.indexOf(w); i > -1; i = t.indexOf(w, i + 1)) if (!/[a-z0-9]/.test(t[i - 1] || '') && !/[a-z0-9]/.test((t[i + w.length] || '').replace('s', ''))) return true;
    return false;
  }

  function categoryOf(text, cfg) {
    const t = plain(text);
    const c = cfg.categories.find((c) => c.words.some((w) => has(t, plain(w))));
    return c ? c.id : 'other';
  }

  function titleOf(text) {
    const letters = /[\p{L}\p{N}]/u, skip = /^\P{L}*(العربية|الترجمة|English)\s*(في الأسفل|below)/iu;
    const lines = String(text || '').split('\n').map((l) => l.replace(/https?:\/\/\S+/g, '').trim()).filter((l) => letters.test(l) && !skip.test(l));
    const read = (l) => l.replace(/#(?=[^\s#])/g, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
    // سطر فيه كلام غير الهاشتاغات، وبدون الهاشتاغات المصفوفة في آخره
    const main = lines.map((l) => l.replace(/(\s*#[^\s#]+){2,}\s*$/, '')).find((l) => letters.test(l.replace(/#[^\s#]+/g, '')));
    const line = read(main || lines[0] || '');
    if (line.length <= 90) return line;
    return line.slice(0, 90).replace(/\s+\S*$/, '') + '…';
  }

  function clean(r) {
    const id = String(r.id || '').replace(/[^\w-]/g, '');
    if (!id || !/^\d{4}-\d\d-\d\d$/.test(r.date)) return null;
    return { id, date: r.date, at: String(r.at), text: String(r.text || ''), url: https(r.url), images: r.images.map(String).filter((u) => https(u) || /^data\/images\/[\w.-]+$/.test(u)),
      video: !!r.video, clip: r.clip && typeof r.clip === 'object' ? { src: https(r.clip.src) || (/^data\/videos\/[\w.-]+$/.test(r.clip.src) ? r.clip.src : ''), page: https(r.clip.page), w: num(r.clip.w), h: num(r.clip.h), sec: num(r.clip.sec) } : null, likes: num(r.likes), comments: num(r.comments), shares: num(r.shares) };
  }

  function one(r, cfg) {
    if (!r || typeof r !== 'object') return null;
    if (r.at && r.date && Array.isArray(r.images)) return clean(r); // ملف جاهز من زر «نزّل الملف للرفع»
    const when = r.time ? new Date(r.time) : r.timestamp ? new Date(Number(r.timestamp) * 1000) : null;
    if (!when || isNaN(when)) return null;
    const url = https(r.url) || https(r.topLevelUrl);
    const id = String(r.postId || r.id || url).replace(/[^\w-]/g, '').slice(-60);
    if (!id) return null;
    const shared = r.sharedPost && typeof r.sharedPost === 'object' ? r.sharedPost : null;
    const text = [r.text || r.message, shared && shared.text].filter(Boolean).join('\n\n');
    const media = [].concat(Array.isArray(r.media) ? r.media : [], shared && Array.isArray(shared.media) ? shared.media : []);
    const images = [...new Set(media.map(imageOf).filter(Boolean))].slice(0, cfg.maxImages);
    const video = r.isVideo === true || /\/(reel|videos|watch)\b/.test(url) || media.some((m) => m && /video/i.test(m.__typename || m.mediaType || ''));
    return { id, date: localDate(when, cfg.timeZone), at: when.toISOString(), text, url, images, video, clip: videoOf(media),
      likes: num(r.likes), comments: num(r.comments), shares: num(r.shares) };
  }

  function normalize(raw, cfg) {
    const list = Array.isArray(raw) ? raw : raw && Array.isArray(raw.items) ? raw.items : [];
    return merge([], list.map((r) => one(r, cfg)).filter((p) => p && (p.text || p.images.length || p.video)));
  }

  // الجديد يحلّ محل القديم بنفس الرقم، ولا يُحذف منشور قديم
  function merge(a, b) {
    const m = new Map();
    a.concat(b).forEach((p) => m.set(p.id, p));
    return [...m.values()].sort((x, y) => (x.at < y.at ? -1 : 1));
  }

  return { normalize, merge, plain, categoryOf, titleOf };
})();
