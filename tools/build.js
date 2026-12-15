// يعمل تلقائياً على GitHub عند كل رفع:
// 1. يقرأ كل ملفات data/raw/*.json
// 2. يحفظ صور المنشورات في data/images لأن روابط صور فيسبوك مؤقتة
//    ومع الكلمة videos: يحفظ الفيديوهات أيضاً في data/videos بعد تصغيرها
// 3. يكتب data/archive.json الذي يعرضه الموقع
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync, spawn } = require('child_process');
const root = path.join(__dirname, '..');
require('../config.js');
require('../assets/normalize.js');
const cfg = globalThis.CONFIG, { normalize, merge } = globalThis.Archive;
const withVideos = process.argv[2] === 'videos';
const hasFfmpeg = withVideos && spawnSync('ffmpeg', ['-version']).status === 0;
let sharp = null;
try { sharp = require('sharp'); } catch { console.log('sharp غير موجود: تُحفظ الصور بحجمها الأصلي'); }

const at = (...p) => path.join(root, ...p);
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));

async function download(url, type = 'image') {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(type === 'video' ? 300000 : 30000) });
      if (r.ok && (r.headers.get('content-type') || '').startsWith(type + '/')) return Buffer.from(await r.arrayBuffer());
      if (r.status === 403 || r.status === 404 || r.status === 410) return null;
    } catch { /* محاولة جديدة */ }
    await new Promise((ok) => setTimeout(ok, 1000 * (i + 1)));
  }
  return null;
}

const run = (args) => new Promise((ok) => { const c = spawn('ffmpeg', args, { stdio: 'ignore' }); c.on('error', () => ok(false)); c.on('close', (code) => ok(code === 0)); });

// الحجم الكلي محدود لأن GitHub Pages لا يقبل موقعاً أكبر من 1 GB. ما لا يُحفظ يُعرض بمشغّل فيسبوك
async function saveVideos(posts) {
  const dir = at('data', 'videos'), MB = 1048576, max = cfg.maxVideoMB * MB;
  fs.mkdirSync(dir, { recursive: true });
  let total = fs.readdirSync(dir).reduce((a, f) => a + fs.statSync(path.join(dir, f)).size, 0), saved = 0, failed = 0, skipped = 0;
  const todo = posts.filter((p) => p.clip && /^https:/.test(p.clip.src)).sort((a, b) => a.clip.sec - b.clip.sec);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clip-'));
  let k = 0;
  async function worker() {
    while (k < todo.length) {
      const p = todo[k++], rel = `data/videos/${p.id}.mp4`, src = p.clip.src;
      if (total > max) { skipped++; continue; }
      const buf = await download(src, 'video');
      if (!buf) { failed++; continue; }
      const a = path.join(tmp, p.id + '-in.mp4'), b = path.join(tmp, p.id + '.mp4');
      fs.writeFileSync(a, buf);
      const ok = hasFfmpeg && await run(['-y', '-i', a, '-vf', "scale='if(gt(iw,ih),trunc(min(854,iw)/2)*2,-2)':'if(gt(iw,ih),-2,trunc(min(854,ih)/2)*2)'",
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '29', '-maxrate', '600k', '-bufsize', '1200k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', b]);
      const out = ok ? b : a, size = fs.statSync(out).size;
      if (size > 95 * MB || total + size > max) skipped++;
      else { fs.copyFileSync(out, at(rel)); total += size; saved++; p.clip.src = rel; }
      fs.rmSync(a, { force: true }); fs.rmSync(b, { force: true });
      if ((saved + failed + skipped) % 20 === 0) console.log(`فيديو ${saved + failed + skipped} من ${todo.length}`);
    }
  }
  await Promise.all([worker(), worker()]);
  console.log(`فيديوهات جديدة: ${saved}، لم تُحفظ: ${failed}، تجاوزت الحجم: ${skipped}، الحجم الكلي: ${Math.round(total / MB)} MB`);
  if (failed + skipped) console.log(`::warning::${failed + skipped} فيديو لم يُحفظ، ويُعرض بمشغّل فيسبوك.`);
}

async function main() {
  const out = at('data', 'archive.json');
  const old = fs.existsSync(out) ? readJson(out) : [];
  const files = fs.existsSync(at('data', 'raw')) ? fs.readdirSync(at('data', 'raw')).filter((f) => f.endsWith('.json')).sort() : [];
  if (!files.length) { console.log('لا ملفات في data/raw بعد.'); return; }

  let fresh = [];
  for (const f of files) {
    const n = normalize(readJson(at('data', 'raw', f)), cfg);
    console.log(`${f}: ${n.length} منشور`);
    if (!n.length) console.log(`::warning::${f} لا يحتوي منشورات مقروءة. تأكد أنه بصيغة JSON من Apify.`);
    fresh = merge(fresh, n);
  }

  const before = new Map(old.map((p) => [p.id, p]));
  const hidden = new Set(cfg.hidden.map(String));
  const merged = merge(old, fresh), posts = merged.filter((p) => !hidden.has(p.id));
  merged.filter((p) => hidden.has(p.id)).forEach((p) => { for (let i = 1; i <= 20; i++) for (const x of ['webp', 'jpg']) fs.rmSync(at('data', 'images', `${p.id}-${i}.${x}`), { force: true }); fs.rmSync(at('data', 'videos', `${p.id}.mp4`), { force: true }); });
  fs.mkdirSync(at('data', 'images'), { recursive: true });
  let saved = 0, failed = 0;
  const jobs = posts.flatMap((p) => {
    const prev = (before.get(p.id) || {}).images || [];
    return p.images.map((src, i) => async () => {
      if (!/^https:/.test(src)) return;                         // محفوظة سابقاً
      const rel = `data/images/${p.id}-${i + 1}.${sharp ? 'webp' : 'jpg'}`;
      if (fs.existsSync(at(rel))) { p.images[i] = rel; return; }
      const buf = await download(src);
      if (!buf) { failed++; if (prev[i] && !/^https:/.test(prev[i])) p.images[i] = prev[i]; return; }
      try {
        const data = sharp ? await sharp(buf).rotate().resize({ width: cfg.imageWidth, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer() : buf;
        fs.writeFileSync(at(rel), data); p.images[i] = rel; saved++;
      } catch { failed++; }
    });
  });
  let k = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (k < jobs.length) await jobs[k++](); }));

  posts.forEach((p) => { if (p.clip && fs.existsSync(at('data', 'videos', p.id + '.mp4'))) p.clip.src = `data/videos/${p.id}.mp4`; });
  if (withVideos) await saveVideos(posts);
  // لا نترك روابط مؤقتة في الأرشيف
  posts.forEach((p) => { if (p.clip && /^https:/.test(p.clip.src)) p.clip.src = ''; });
  fs.writeFileSync(out, JSON.stringify(posts));
  console.log(`المجموع: ${posts.length} منشور، صور جديدة: ${saved}، صور لم تُحفظ: ${failed}`);
  if (failed) console.log(`::warning::${failed} صورة لم تُحفظ، غالباً لأن رابطها انتهى. أعد تشغيل Apify وارفع ملفاً جديداً.`);
}
main().catch((e) => { console.error(e); process.exit(1); });
