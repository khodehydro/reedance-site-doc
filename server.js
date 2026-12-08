// Local development prototype. It has no authentication and must not be exposed in production.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const ROOT = __dirname;
const DATA = process.env.DATA_FILE || path.join(ROOT, 'data', 'content.json');
const types = ['artists', 'albums', 'songs', 'seasons', 'lessons'];
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
let writeQueue = Promise.resolve();
async function read() { try { return JSON.parse(await fs.readFile(DATA, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return { items: [] }; throw e; } }
function send(res, code, body) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosiff' }); res.end(JSON.stringify(body)); }
async function body(req) { let s = ''; for await (const c of req) { s += c; if (Buffer.byteLength(s) > 5 * 1024 * 1024) throw new Error('حجم درخواست بیش از حد مجاز است'); } try { return JSON.parse(s); } catch { throw new Error('JSON معتبر نیست'); } }
function clean(input) {
 if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('داده معتبر نیست');
 const { type, title, subtitle = '', access = 'free', status = 'draft', language = '', description = '', audioUrl = '', lessonJson = null, artistId = '', albumId = '' } = input;
 if (!types.includes(type) || typeof title !== 'string' || !title.trim() || title.length > 150) throw new Error('نوع و عنوان معتبر الزامی است');
 if (!['free', 'premium'].includes(access) || !['draft', 'published'].includes(status)) throw new Error('وضعیت یا دسترسی معتبر نیست');
 for (const s of [subtitle, language, description]) if (typeof s !== 'string' || s.length > 5000) throw new Error('متن معتبر نیست');
 const item = { type, title: title.trim(), subtitle: subtitle.trim(), access, status, language: language.trim(), description: description.trim() };
 if (type === 'songs') {
  if (language && !['en', 'tr', 'es', 'ko', 'de', 'fr', 'ru'].includes(language)) throw new Error('زبان آهنگ معتبر نیست');
  if (typeof audioUrl !== 'string' || audioUrl.length > 2048) throw new Error('لینک پخش معتبر نیست');
  if (audioUrl.trim()) { let link; try { link = new URL(audioUrl.trim()); } catch { throw new Error('لینک پخش معتبر نیست'); } if (!['http:', 'https:'].includes(link.protocol) || link.username || link.password) throw new Error('لینک پخش باید HTTP یا HTTPS باشد'); }
  if (lessonJson !== null && (typeof lessonJson !== 'object' || Array.isArray(lessonJson))) throw new Error('فایل آموزشی باید یک شیء JSON باشد');
  if (lessonJson !== null && Buffer.byteLength(JSON.stringify(lessonJson), 'utf8') > 4 * 1024 * 1024) throw new Error('حجم فایل آموزشی بیش از ۴ مگابایت است');
  if (typeof artistId !== 'string' || typeof albumId !== 'string') throw new Error('آرتیست یا آلبوم معتبر نیست');
  item.audioUrl = audioUrl.trim(); item.lessonJson = lessonJson; item.artistId = artistId; item.albumId = albumId;
 }
 return item;
}
function checkRelations(db, item) { if (item.type !== 'songs') return; for (const [field, type] of [['artistId', 'artists'], ['albumId', 'albums']]) if (item[field] && !db.items.some(x => x.id === item[field] && x.type === type)) throw new Error(type === 'artists' ? 'آرتیست انتخاب‌شده وجود ندارد' : 'آلبوم انتخاب‌شده وجود ندارد'); }
function isReferenced(db, id) { return db.items.some(x => x.type === 'songs' && (x.artistId === id || x.albumId === id)); }
function mutate(fn) { const next = writeQueue.then(async () => { const db = await read(); const result = fn(db); await fs.mkdir(path.dirname(DATA), { recursive: true }); const tmp = DATA + '.' + crypto.randomUUID() + '.tmp'; await fs.writeFile(tmp, JSON.stringify(db, null, 2)); await fs.rename(tmp, DATA); return result; }); writeQueue = next.catch(() => {}); return next; }
async function handler(req, res) {
 try {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
   if (req.method === 'GET' && url.pathname === '/api/content') { await writeQueue; return send(res, 200, (await read()).items); }
   if (req.method === 'POST' && url.pathname === '/api/content') { const value = clean(await body(req)); const item = await mutate(db => { checkRelations(db, value); const item = { id: crypto.randomUUID(), ...value, updatedAt: new Date().toISOString() }; db.items.unshift(item); return item; }); return send(res, 201, item); }
   if (req.method === 'POST' && url.pathname === '/api/import') { const payload = await body(req); const values = Array.isArray(payload) ? payload : [payload]; if (!values.length || values.length > 500) throw new Error('بین ۱ تا ۵۰۰ مورد وارد کنید'); const cleanValues = values.map(clean); const items = await mutate(db => { cleanValues.forEach(value => checkRelations(db, value)); const items = cleanValues.map(value => ({ id: crypto.randomUUID(), ...value, updatedAt: new Date().toISOString() })); db.items.unshift(...items); return items; }); return send(res, 201, items); }
   const match = url.pathname.match(/^\/api\/content\/([a-f0-9-]+)$/);
   if (match && req.method === 'PUT') { const value = clean(await body(req)); const item = await mutate(db => { const index = db.items.findIndex(i => i.id === match[1]); if (index < 0) return null; if (db.items[index].type !== value.type && isReferenced(db, match[1])) throw new Error('این مورد به آهنگ متصل است و نوع آن قابل تغییر نیست'); checkRelations(db, value); db.items[index] = { id: match[1], ...value, updatedAt: new Date().toISOString() }; return db.items[index]; }); return item ? send(res, 200, item) : send(res, 404, {error:'مورد پیدا نشد'}); }
   if (match && req.method === 'DELETE') { const found = await mutate(db => { const i = db.items.findIndex(x => x.id === match[1]); if (i < 0) return false; if (isReferenced(db, match[1])) throw new Error('این مورد به آهنگ متصل است؛ ابتدا ارتباط آن را حذف کنید'); db.items.splice(i, 1); return true; }); return send(res, found ? 200 : 404, found ? {ok:true} : {error:'مورد پیدا نشد'}); }
   return send(res, 404, {error:'مسیر پیدا نشد'});
  }
  if (req.method !== 'GET') return send(res, 405, {error:'روش مجاز نیست'});
  const file = url.pathname === '/' ? '/index.html' : url.pathname;
  const full = path.resolve(ROOT, 'public', '.' + file);
  if (!full.startsWith(path.join(ROOT, 'public') + path.sep)) return send(res, 403, {error:'دسترسی مجاز نیست'});
  const data = await fs.readFile(full); res.writeHead(200, {'Content-Type': mime[path.extname(full)] || 'application/octet-stream', 'X-Content-Type-Options':'nosniff'}); res.end(data);
 } catch (e) { if (e.code === 'ENOENT') return send(res, 404, {error:'پیدا نشد'}); console.error(e); return send(res, 400, {error: e.message || 'خطا'}); }
}
if (require.main === module) http.createServer(handler).listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('Reedance panel listening on port ' + (process.env.PORT || 3000)));
module.exports = { handler, clean };
