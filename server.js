// Local development prototype. It has no authentication and must not be exposed in production.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const sms = require('./sms');
const { createPhoneAuth } = require('./phone-auth');
const ROOT = __dirname;
const DATA = process.env.DATA_FILE || path.join(ROOT, 'data', 'content.json');
const LIBRARY = process.env.LIBRARY_DIR || path.join(path.dirname(DATA), 'library');
const types = ['artists', 'albums', 'songs', 'seasons', 'lessons'];
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
let writeQueue = Promise.resolve();
async function read() { try { return JSON.parse(await fs.readFile(DATA, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return { items: [] }; throw e; } }
function send(res, code, body) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosiff' }); res.end(JSON.stringify(body)); }
async function body(req) { let s = ''; for await (const c of req) { s += c; if (Buffer.byteLength(s) > 10 * 1024 * 1024) throw new Error('حجم درخواست بیش از حد مجاز است'); } try { return JSON.parse(s); } catch { throw new Error('JSON معتبر نیست'); } }
function clean(input) {
 if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('داده معتبر نیست');
 const { type, title, subtitle = '', access = 'free', status = 'draft', language = '', description = '', audioUrl = '', lessonJson = null, syncedLyricsJson = null, artistId = '', albumId = '', seasonId = '', imageUrl = '', imageFileId = '' } = input;
 if (!types.includes(type) || typeof title !== 'string' || !title.trim() || title.length > 150) throw new Error('نوع و عنوان معتبر الزامی است');
 if (!['free', 'premium'].includes(access) || !['draft', 'published'].includes(status)) throw new Error('وضعیت یا دسترسی معتبر نیست');
 for (const s of [subtitle, language, description]) if (typeof s !== 'string' || s.length > 5000) throw new Error('متن معتبر نیست');
 if (typeof imageFileId !== 'string' || typeof imageUrl !== 'string' || imageUrl.length > 2048 || (imageUrl && imageFileId)) throw new Error('تصویر معتبر نیست');
 if (imageUrl) { let link; try {link = new URL(imageUrl)} catch {throw new Error('لینک تصویر معتبر نیست')} if (!['http:', 'https:'].includes(link.protocol)||link.username||link.password) throw new Error('لینک تصویر معتبر نیست'); }
 const item = { type, title: title.trim(), subtitle: subtitle.trim(), access, status, language: language.trim(), description: description.trim(), imageUrl, imageFileId };
 if (type === 'songs') {
  if (language && !['en', 'tr', 'es', 'ko', 'de', 'fr', 'ru'].includes(language)) throw new Error('زبان آهنگ معتبر نیست');
  if (typeof audioUrl !== 'string' || audioUrl.length > 2048) throw new Error('لینک پخش معتبر نیست');
  if (audioUrl.trim()) { let link; try { link = new URL(audioUrl.trim()); } catch { throw new Error('لینک پخش معتبر نیست'); } if (!['http:', 'https:'].includes(link.protocol) || link.username || link.password) throw new Error('لینک پخش باید HTTP یا HTTPS باشد'); }
  if (lessonJson !== null && (typeof lessonJson !== 'object' || Array.isArray(lessonJson))) throw new Error('فایل آموزشی باید یک شیء JSON باشد');
  if (lessonJson !== null && Buffer.byteLength(JSON.stringify(lessonJson), 'utf8') > 4 * 1024 * 1024) throw new Error('حجم فایل آموزشی بیش از ۴ مگابایت است');
  if (syncedLyricsJson !== null && typeof syncedLyricsJson !== 'object') throw new Error('فایل لیریک باید یک شیء یا آرایه JSON باشد');
  if (syncedLyricsJson !== null && Buffer.byteLength(JSON.stringify(syncedLyricsJson), 'utf8') > 4 * 1024 * 1024) throw new Error('حجم فایل لیریک بیش از ۴ مگابایت است');
  if (typeof artistId !== 'string' || typeof albumId !== 'string') throw new Error('آرتیست یا آلبوم معتبر نیست');
  item.audioUrl = audioUrl.trim(); item.lessonJson = lessonJson; item.syncedLyricsJson = syncedLyricsJson; item.artistId = artistId; item.albumId = albumId;
 }
 if (type === 'lessons') { if (typeof seasonId !== 'string' || !seasonId) throw new Error('انتخاب فصل برای درس الزامی است'); item.seasonId = seasonId; }
 return item;
}
const userRoles = ['user', 'owner', 'content_manager', 'comment_manager', 'teacher'];
function normalizePhone(value) {
 if (typeof value !== 'string') throw new Error('شماره همراه معتبر نیست');
 let phone = value.trim().replace(/[۰-۹٠-٩]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.includes(c) ? '۰۱۲۳۴۵۶۷۸۹'.indexOf(c) : '٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/[\s()-]/g, '');
 if (phone.startsWith('00')) phone = '+' + phone.slice(2);
 if (/^09\d{9}$/.test(phone)) phone = '+98' + phone.slice(1);
 if (!/^\+[1-9]\d{7,14}$/.test(phone)) throw new Error('شماره همراه را با کد کشور یا به صورت ۰۹ وارد کنید');
 return phone;
}
function cleanUser(input) {
 if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('داده کاربر معتبر نیست');
 const { displayName, username, phone, role = 'user' } = input;
 if (typeof displayName !== 'string' || !displayName.trim() || displayName.length > 100) throw new Error('نام نمایشی معتبر الزامی است');
 if (typeof username !== 'string' || !/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{2,31}$/.test(username)) throw new Error('آیدی باید ۳ تا ۳۲ حرف انگلیسی، عدد یا _ . - باشد');
 if (!userRoles.includes(role)) throw new Error('نقش کاربر معتبر نیست');
 return {displayName:displayName.trim(), username, phone:normalizePhone(phone), role};
}
// Month-based grants use UTC calendar months, clamped to the final day of the target month.
function premiumEnd(currentEnd, duration, now = new Date()) {
 if (!['10days','1month','3months'].includes(duration)) throw new Error('مدت پریمیوم معتبر نیست');
 const previous = Date.parse(currentEnd); const d = new Date(Number.isFinite(previous) && previous > now.getTime() ? previous : now.getTime());
 if (duration === '10days') d.setUTCDate(d.getUTCDate() + 10);
 else { const day = d.getUTCDate(); const months = duration === '1month' ? 1 : 3; d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + months); const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(day,last)); }
 return d.toISOString();
}
function hasPremium(user, now) { const end=Date.parse(user.premiumUntil); return Number.isFinite(end) ? end > now.getTime() : user.membership === 'premium'; }
function ensureUniqueUser(db, user, id) {
 const users = db.users || [];
 if (users.some(x => x.id !== id && x.phone === user.phone)) throw new Error('این شماره همراه قبلاً ثبت شده است');
 if (users.some(x => x.id !== id && x.username.toLowerCase() === user.username.toLowerCase())) throw new Error('این آیدی قبلاً ثبت شده است');
}
function checkRelations(db, item) { if(item.imageFileId && !(db.files||[]).some(f=>f.id===item.imageFileId && f.imageType)) throw new Error('تصویر کتابخانه پیدا نشد'); const refs = item.type === 'songs' ? [['artistId', 'artists', 'آرتیست']] : []; if (item.type === 'songs') refs.push(['albumId', 'albums', 'آلبوم']); if (item.type === 'lessons') refs.push(['seasonId', 'seasons', 'فصل']); for (const [field, type, label] of refs) if (item[field] && !db.items.some(x => x.id === item[field] && x.type === type)) throw new Error(label + ' انتخاب‌شده وجود ندارد'); }
function isReferenced(db, id) { return db.items.some(x => (x.type === 'songs' && (x.artistId === id || x.albumId === id)) || (x.type === 'lessons' && x.seasonId === id)) || (db.comments || []).some(c=>c.targetId===id) || (db.androidSettings?.banners||[]).some(b=>b.targetId===id); }
function mutate(fn) { const next = writeQueue.then(async () => { const db = await read(); const result = fn(db); await fs.mkdir(path.dirname(DATA), { recursive: true }); const tmp = DATA + '.' + crypto.randomUUID() + '.tmp'; await fs.writeFile(tmp, JSON.stringify(db, null, 2)); await fs.rename(tmp, DATA); return result; }); writeQueue = next.catch(() => {}); return next; }
const phoneAuth = createPhoneAuth({ normalizePhone, getProvider: async () => (await read()).smsProvider || 'smsir', createUser: async phone => mutate(db => {
 db.users ||= []; let user=db.users.find(x=>x.phone===phone);
 if (user && user.source !== 'signup') throw new Error('این حساب نیاز به بررسی دارد');
 if (!user) { const id=crypto.randomUUID(); user={id,phone,displayName:'کاربر جدید',username:'u_'+id.replace(/-/g,'').slice(0,20),role:'user',source:'signup',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};db.users.unshift(user); }
 return user;
}) });
function cleanBot(input){if(typeof input?.name!=='string'||!input.name.trim()||input.name.length>100||typeof input.username!=='string'||!/^@?[A-Za-z0-9_]{5,32}$/.test(input.username)||typeof input.purpose!=='string'||input.purpose.length>200||typeof input.envKey!=='string'||!/^[A-Z][A-Z0-9_]{0,30}$/.test(input.envKey))throw new Error('اطلاعات ربات معتبر نیست');return {name:input.name.trim(),username:input.username.replace(/^@/,''),purpose:input.purpose.trim(),envKey:input.envKey};}
function imageType(b){if(b.length>=8&&b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')))return 'image/png';if(b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';if(b.length>=12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return 'image/webp';if(b.length>=6&&['GIF87a','GIF89a'].includes(b.toString('ascii',0,6)))return 'image/gif';return '';}
function validUrl(url){if(typeof url!=='string'||url.length>2048)return false;try{const u=new URL(url);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password}catch{return false}}
function cleanBanner(input,db){if(!input||typeof input!=='object')throw new Error('بنر معتبر نیست');const {title='',type,targetId='',link='',imageUrl='',imageFileId=''}=input;if(typeof title!=='string'||!title.trim()||title.length>150||!['advertisement','songs','artists','seasons','lessons'].includes(type))throw new Error('عنوان یا نوع بنر معتبر نیست');if(typeof targetId!=='string'||typeof link!=='string'||typeof imageUrl!=='string'||typeof imageFileId!=='string'||(imageUrl&&imageFileId))throw new Error('اطلاعات بنر معتبر نیست');if(type==='advertisement'&&link&&!validUrl(link))throw new Error('لینک تبلیغ معتبر نیست');if(type!=='advertisement'&&!(db.items||[]).some(i=>i.id===targetId&&i.type===type))throw new Error('محتوای مقصد معتبر نیست');if(imageUrl&&!validUrl(imageUrl))throw new Error('لینک تصویر معتبر نیست');if(imageFileId&&!(db.files||[]).some(f=>f.id===imageFileId&&f.imageType))throw new Error('تصویر کتابخانه پیدا نشد');return {title:title.trim(),type,targetId:type==='advertisement'?'':targetId,link:type==='advertisement'?link:'',imageUrl,imageFileId};}
async function handler(req, res) {
 try {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
   if(req.method==='GET'&&url.pathname==='/api/library'){await writeQueue;return send(res,200,(await read()).files||[])}
   if(req.method==='POST'&&url.pathname==='/api/library'){const input=await body(req);if(typeof input?.name!=='string'||!input.name.trim()||input.name.length>255||typeof input.data!=='string'||!input.data||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(input.data))throw new Error('فایل معتبر نیست');const bytes=Buffer.from(input.data,'base64');if(bytes.length===0||bytes.length>5*1024*1024)throw new Error('حجم فایل باید حداکثر ۵ مگابایت باشد');const id=crypto.randomUUID(),meta={id,name:input.name.trim(),size:bytes.length,imageType:imageType(bytes),createdAt:new Date().toISOString()};await fs.mkdir(LIBRARY,{recursive:true});const filename=path.join(LIBRARY,id);await fs.writeFile(filename,bytes,{flag:'wx'});try{await mutate(db=>{db.files||=[];db.files.unshift(meta)})}catch(e){await fs.unlink(filename).catch(()=>{});throw e}return send(res,201,meta)}
   const fileMatch=url.pathname.match(/^\/api\/library\/([a-f0-9-]{36})$/);
   if(fileMatch&&req.method==='GET'){await writeQueue;const file=(await read()).files?.find(f=>f.id===fileMatch[1]);if(!file)return send(res,404,{error:'فایل پیدا نشد'});const bytes=await fs.readFile(path.join(LIBRARY,file.id));res.writeHead(200,{'Content-Type':file.imageType||'application/octet-stream','Content-Disposition':file.imageType?'inline':`attachment; filename="${file.id}"`,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Cache-Control':'no-store'});return res.end(bytes)}
   if(fileMatch&&req.method==='DELETE'){const deleted=await mutate(db=>{const i=(db.files||[]).findIndex(f=>f.id===fileMatch[1]);if(i<0)return false;if(db.items.some(x=>x.imageFileId===fileMatch[1])||(db.androidSettings?.banners||[]).some(b=>b.imageFileId===fileMatch[1])||db.androidSettings?.headerIconFileId===fileMatch[1])throw new Error('فایل در محتوا یا تنظیمات استفاده شده است');db.files.splice(i,1);return true});if(deleted)await fs.unlink(path.join(LIBRARY,fileMatch[1])).catch(()=>{});return send(res,deleted?200:404,deleted?{ok:true}:{error:'فایل پیدا نشد'})}
   if(req.method==='GET'&&url.pathname==='/api/settings/bots'){await writeQueue;return send(res,200,((await read()).bots||[]).map(b=>({...b,tokenConfigured:!!process.env['TELEGRAM_BOT_'+b.envKey+'_TOKEN']})))}
   if(req.method==='POST'&&url.pathname==='/api/settings/bots'){const input=await body(req);if(typeof input?.name!=='string'||!input.name.trim()||input.name.length>100||typeof input.username!=='string'||!/^@?[A-Za-z0-9_]{5,32}$/.test(input.username)||typeof input.purpose!=='string'||input.purpose.length>200||typeof input.envKey!=='string'||!/^[A-Z][A-Z0-9_]{0,30}$/.test(input.envKey))throw new Error('اطلاعات ربات معتبر نیست');const bot=await mutate(db=>{db.bots||=[];if(db.bots.some(x=>x.envKey===input.envKey||x.username.toLowerCase()===input.username.replace(/^@/,'').toLowerCase()))throw new Error('شناسه یا کلید محیطی تکراری است');const bot={id:crypto.randomUUID(),name:input.name.trim(),username:input.username.replace(/^@/,''),purpose:input.purpose.trim(),envKey:input.envKey};db.bots.push(bot);return bot});return send(res,201,bot)}
   const botUpdate=url.pathname.match(/^\/api\/settings\/bots\/([a-f0-9-]{36})$/);if(botUpdate&&req.method==='PUT'){const value=cleanBot(await body(req));const bot=await mutate(db=>{const list=db.bots||[];const i=list.findIndex(x=>x.id===botUpdate[1]);if(i<0)return null;if(list.some(x=>x.id!==botUpdate[1]&&(x.envKey===value.envKey||x.username.toLowerCase()===value.username.toLowerCase())))throw new Error('شناسه یا کلید محیطی تکراری است');list[i]={id:botUpdate[1],...value};return list[i]});return bot?send(res,200,bot):send(res,404,{error:'ربات پیدا نشد'})}
   const botMatch=url.pathname.match(/^\/api\/settings\/bots\/([a-f0-9-]{36})$/);if(botMatch&&req.method==='DELETE'){const deleted=await mutate(db=>{const i=(db.bots||[]).findIndex(x=>x.id===botMatch[1]);if(i<0)return false;db.bots.splice(i,1);return true});return send(res,deleted?200:404,deleted?{ok:true}:{error:'ربات پیدا نشد'})}
   if(req.method==='GET'&&url.pathname==='/api/android-settings'){await writeQueue;return send(res,200,(await read()).androidSettings||{banners:[],headerIconFileId:''})}
   if(req.method==='POST'&&url.pathname==='/api/android-settings/banners'){const input=await body(req);const banner=await mutate(db=>{const value=cleanBanner(input,db);db.androidSettings||={banners:[],headerIconFileId:''};const banner={id:crypto.randomUUID(),...value};db.androidSettings.banners.push(banner);return banner});return send(res,201,banner)}
   const bannerUpdate=url.pathname.match(/^\/api\/android-settings\/banners\/([a-f0-9-]{36})$/);if(bannerUpdate&&req.method==='PUT'){const input=await body(req);const banner=await mutate(db=>{const banners=db.androidSettings?.banners||[];const i=banners.findIndex(x=>x.id===bannerUpdate[1]);if(i<0)return null;banners[i]={id:bannerUpdate[1],...cleanBanner(input,db)};return banners[i]});return banner?send(res,200,banner):send(res,404,{error:'بنر پیدا نشد'})}
   const bannerMatch=url.pathname.match(/^\/api\/android-settings\/banners\/([a-f0-9-]{36})$/);if(bannerMatch&&req.method==='DELETE'){const removed=await mutate(db=>{const banners=db.androidSettings?.banners||[];const i=banners.findIndex(b=>b.id===bannerMatch[1]);if(i<0)return false;banners.splice(i,1);return true});return send(res,removed?200:404,removed?{ok:true}:{error:'بنر پیدا نشد'})}
   if(req.method==='PUT'&&url.pathname==='/api/android-settings/header-icon'){const input=await body(req);if(typeof input?.fileId!=='string')throw new Error('آیکون معتبر نیست');await mutate(db=>{if(input.fileId&&!(db.files||[]).some(f=>f.id===input.fileId&&f.imageType))throw new Error('تصویر کتابخانه پیدا نشد');db.androidSettings||={banners:[],headerIconFileId:''};db.androidSettings.headerIconFileId=input.fileId});return send(res,200,{ok:true})}
   if (req.method === 'GET' && url.pathname === '/api/settings/sms') { await writeQueue; const provider=(await read()).smsProvider || 'smsir'; const c=sms.config(); return send(res,200,{provider,enabled:process.env.ENABLE_EXPERIMENTAL_PHONE_AUTH==='1',smsir:{ready:sms.ready('smsir',c),templateId:c.smsir.templateId,parameter:c.smsir.parameter,keyConfigured:!!c.smsir.key},melipayamak:{ready:sms.ready('melipayamak',c),usernameConfigured:!!c.melipayamak.username,keyConfigured:!!c.melipayamak.key,sender:c.melipayamak.from}}); }
   if (req.method === 'PUT' && url.pathname === '/api/settings/sms') { const input=await body(req); if(!['smsir','melipayamak'].includes(input?.provider))throw new Error('سرویس پیامک معتبر نیست'); await mutate(db=>{db.smsProvider=input.provider});return send(res,200,{ok:true}); }
   if (url.pathname.startsWith('/api/auth/')) {
    if(process.env.ENABLE_EXPERIMENTAL_PHONE_AUTH !== '1') return send(res,503,{error:'ثبت‌نام آزمایشی فعال نیست'});
    if(req.method==='POST'&&url.pathname==='/api/auth/request-code'){const input=await body(req);return send(res,200,await phoneAuth.request(input?.phone,req.socket.remoteAddress||'unknown'));}
    if(req.method==='POST'&&url.pathname==='/api/auth/verify-code'){const input=await body(req);try{return send(res,200,await phoneAuth.verify(input?.phone,input?.code))}catch{return send(res,400,{error:'تأیید کد یا ورود ناموفق بود'})}}
    if(req.method==='GET'&&url.pathname==='/api/auth/me'){const token=(req.headers.authorization||'').match(/^Bearer ([A-Za-z0-9_-]+)$/)?.[1];const session=phoneAuth.session(token);if(!session)return send(res,401,{error:'نشست نامعتبر است'});await writeQueue;const user=(await read()).users?.find(u=>u.id===session.userId);return user?send(res,200,{id:user.id,displayName:user.displayName,phone:user.phone}):send(res,401,{error:'نشست نامعتبر است'});}
    return send(res,404,{error:'مسیر پیدا نشد'});
   }
   // Local prototype: management routes are NOT authenticated and must not be exposed publicly.
   if(req.method==='GET' && url.pathname==='/api/comments'){await writeQueue;return send(res,200,(await read()).comments||[])}
   if(req.method==='GET' && url.pathname==='/api/reports'){await writeQueue;return send(res,200,(await read()).reports||[])}
   const moderate=url.pathname.match(/^\/api\/comments\/([a-f0-9-]+)\/(approve|delete)$/);
   if(moderate&&req.method==='POST'){const result=await mutate(db=>{const comment=(db.comments||[]).find(x=>x.id===moderate[1]);if(!comment)return null;if(comment.status==='deleted')throw new Error('کامنت حذف‌شده قابل تغییر نیست');comment.status=moderate[2]==='approve'?'approved':'deleted';comment.updatedAt=new Date().toISOString();return comment});return result?send(res,200,result):send(res,404,{error:'کامنت پیدا نشد'})}
   const review=url.pathname.match(/^\/api\/reports\/([a-f0-9-]+)\/(resolve|dismiss)$/);
   if(review&&req.method==='POST'){const result=await mutate(db=>{const report=(db.reports||[]).find(x=>x.id===review[1]);if(!report)return null;if(report.status!=='open')throw new Error('این گزارش قبلاً بررسی شده است');report.status=review[2]==='resolve'?'resolved':'dismissed';report.reviewedAt=new Date().toISOString();return report});return result?send(res,200,result):send(res,404,{error:'گزارش پیدا نشد'})}
   if(url.pathname.startsWith('/api/community/')) {
    const token=(req.headers.authorization||'').match(/^Bearer ([A-Za-z0-9_-]+)$/)?.[1];const session=phoneAuth.session(token);
    if(req.method==='GET' && url.pathname==='/api/community/comments'){await writeQueue;const db=await read();const target=(db.items||[]).find(i=>i.id===url.searchParams.get('targetId')&&['songs','lessons'].includes(i.type)&&i.status==='published');if(!target)return send(res,404,{error:'محتوا پیدا نشد'});return send(res,200,(db.comments||[]).filter(c=>c.targetId===target.id&&c.status==='approved').map(c=>({id:c.id,text:c.text,createdAt:c.createdAt,author:(db.users||[]).find(u=>u.id===c.authorId)?.displayName||'کاربر'})))}
    if(!session)return send(res,401,{error:'برای این عملیات ورود لازم است'});
    if(req.method==='POST' && url.pathname==='/api/community/comments'){const input=await body(req);if(typeof input?.text!=='string'||!input.text.trim()||input.text.length>2000||typeof input.targetId!=='string')throw new Error('متن یا محتوای کامنت معتبر نیست');const result=await mutate(db=>{if(!(db.users||[]).some(u=>u.id===session.userId))throw new Error('کاربر پیدا نشد');if(!db.items.some(i=>i.id===input.targetId&&['songs','lessons'].includes(i.type)&&i.status==='published'))throw new Error('محتوای منتشرشده پیدا نشد');db.comments||=[];const now=new Date().toISOString();const comment={id:crypto.randomUUID(),targetId:input.targetId,authorId:session.userId,text:input.text.trim(),status:'pending',createdAt:now,updatedAt:now};db.comments.unshift(comment);return comment});return send(res,201,{id:result.id,status:result.status})}
    if(req.method==='POST' && url.pathname==='/api/community/reports'){const input=await body(req);if(typeof input?.commentId!=='string'||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>500)throw new Error('گزارش معتبر نیست');const result=await mutate(db=>{if(!(db.users||[]).some(u=>u.id===session.userId))throw new Error('کاربر پیدا نشد');const comment=(db.comments||[]).find(c=>c.id===input.commentId&&c.status==='approved');if(!comment)throw new Error('کامنت پیدا نشد');if(comment.authorId===session.userId)throw new Error('گزارش کامنت خودتان مجاز نیست');db.reports||=[];if(db.reports.some(r=>r.commentId===comment.id&&r.reporterId===session.userId&&r.status==='open'))throw new Error('گزارش قبلاً ثبت شده است');const report={id:crypto.randomUUID(),commentId:comment.id,reporterId:session.userId,reason:input.reason.trim(),status:'open',createdAt:new Date().toISOString()};db.reports.unshift(report);return report});return send(res,201,{id:result.id,status:result.status})}
    return send(res,404,{error:'مسیر پیدا نشد'});
   }
   if (req.method === 'GET' && url.pathname === '/api/users') { await writeQueue; return send(res, 200, (await read()).users || []); }
   if (req.method === 'POST' && url.pathname === '/api/users') { const value = cleanUser(await body(req)); const user = await mutate(db => { db.users ||= []; ensureUniqueUser(db,value); const user = {id:crypto.randomUUID(), ...value, source:'manual', createdAt:new Date().toISOString(), updatedAt:new Date().toISOString()}; db.users.unshift(user); return user; }); return send(res,201,user); }
   if (req.method === 'POST' && url.pathname === '/api/users/premium-draw') {
    const input=await body(req); const { count, duration, scope, ids, requestId }=input || {};
    if(!Number.isInteger(count)||count<1||count>1000||!['all','selected'].includes(scope)||typeof requestId!=='string'||!/^[-a-f0-9]{36}$/.test(requestId))throw new Error('تنظیمات قرعه‌کشی معتبر نیست');
    if(scope==='selected'&&(!Array.isArray(ids)||!ids.length||ids.length>1000||new Set(ids).size!==ids.length||ids.some(x=>typeof x!=='string'||!/^[a-f0-9-]+$/.test(x))))throw new Error('فهرست کاربران معتبر نیست');
    const result=await mutate(db=>{db.draws ||= []; const previous=db.draws.find(d=>d.requestId===requestId);if(previous)return previous;const now=new Date(),end=premiumEnd(null,duration,now);const all=db.users||[];let pool=scope==='all'?all.slice():ids.map(id=>all.find(u=>u.id===id));if(pool.some(u=>!u))throw new Error('یک یا چند کاربر پیدا نشد');pool=pool.filter(u=>!hasPremium(u,now));if(pool.length<count)throw new Error('تعداد کاربران رایگان واجد شرایط کافی نیست');const available=pool.length;for(let i=0;i<count;i++){const j=crypto.randomInt(i,pool.length);[pool[i],pool[j]]=[pool[j],pool[i]]}const winners=pool.slice(0,count);for(const user of winners){user.premiumUntil=end;user.updatedAt=now.toISOString()}const draw={requestId,createdAt:now.toISOString(),duration,scope,eligibleCount:available,premiumUntil:end,winners:winners.map(u=>({id:u.id,displayName:u.displayName,username:u.username}))};db.draws.unshift(draw);return draw});return send(res,200,result);
   }
   if (req.method === 'POST' && url.pathname === '/api/users/premium-bulk') { const input=await body(req); const ids=input?.ids; const duration=input?.duration; if(!Array.isArray(ids)||ids.length<1||ids.length>1000||ids.some(id=>typeof id!=='string'||!/^[a-f0-9-]+$/.test(id))||new Set(ids).size!==ids.length) throw new Error('فهرست کاربران معتبر نیست'); const result=await mutate(db=>{const now=new Date();const end=premiumEnd(null,duration,now);const users=ids.map(id=>(db.users||[]).find(u=>u.id===id));if(users.some(u=>!u)) throw new Error('یک یا چند کاربر پیدا نشد');if(users.some(u=>hasPremium(u,now))) throw new Error('یک یا چند کاربر از قبل پریمیوم هستند');for(const u of users){u.premiumUntil=end;u.updatedAt=now.toISOString()}return users});return send(res,200,result); }
   const grantMatch = url.pathname.match(/^\/api\/users\/([a-f0-9-]+)\/premium$/);
   if (grantMatch && req.method === 'POST') { const {duration} = await body(req); const user = await mutate(db => { const user = (db.users || []).find(x=>x.id===grantMatch[1]); if (!user) return null; const now=new Date(); if(hasPremium(user,now)) throw new Error('کاربر از قبل پریمیوم است'); const end=premiumEnd(user.premiumUntil,duration,now); user.premiumUntil=end; user.updatedAt=now.toISOString(); return user; }); return user?send(res,200,user):send(res,404,{error:'کاربر پیدا نشد'}); }
   const userMatch = url.pathname.match(/^\/api\/users\/([a-f0-9-]+)$/);
   if (userMatch && req.method === 'PUT') { const value = cleanUser(await body(req)); const user = await mutate(db => { const users=db.users || []; const index=users.findIndex(x=>x.id===userMatch[1]); if(index<0)return null; if(users[index].source !== 'manual') throw new Error('ویرایش این نوع حساب هنوز پشتیبانی نمی‌شود'); ensureUniqueUser(db,value,userMatch[1]); users[index]={...users[index],...value,updatedAt:new Date().toISOString()}; return users[index]; }); return user ? send(res,200,user) : send(res,404,{error:'کاربر پیدا نشد'}); }
   if (req.method === 'GET' && url.pathname === '/api/content') { await writeQueue; return send(res, 200, (await read()).items); }
   if (req.method === 'POST' && url.pathname === '/api/content') { const value = clean(await body(req)); const item = await mutate(db => { checkRelations(db, value); const item = { id: crypto.randomUUID(), ...value, updatedAt: new Date().toISOString() }; db.items.unshift(item); return item; }); return send(res, 201, item); }
   if (req.method === 'POST' && url.pathname === '/api/import') { const payload = await body(req); const values = Array.isArray(payload) ? payload : [payload]; if (!values.length || values.length > 500) throw new Error('بین ۱ تا ۵۰۰ مورد وارد کنید'); const cleanValues = values.map(clean); const items = await mutate(db => { cleanValues.forEach(value => checkRelations(db, value)); const items = cleanValues.map(value => ({ id: crypto.randomUUID(), ...value, updatedAt: new Date().toISOString() })); db.items.unshift(...items); return items; }); return send(res, 201, items); }
   const match = url.pathname.match(/^\/api\/content\/([a-f0-9-]+)$/);
   if (match && req.method === 'PUT') { const input = await body(req); const item = await mutate(db => { const index = db.items.findIndex(i => i.id === match[1]); if (index < 0) return null; const old = db.items[index]; const merged = {...input}; if(!Object.hasOwn(input,'imageUrl')&&!Object.hasOwn(input,'imageFileId')){merged.imageUrl=old.imageUrl||'';merged.imageFileId=old.imageFileId||'';} if(input.type==='songs' && old.type==='songs' && !Object.hasOwn(input,'syncedLyricsJson')) merged.syncedLyricsJson=old.syncedLyricsJson ?? null; if(input.type==='lessons' && old.type==='lessons' && !Object.hasOwn(input,'seasonId')) merged.seasonId=old.seasonId ?? ''; const value=clean(merged); if (db.items[index].type !== value.type && isReferenced(db, match[1])) throw new Error('این محتوا به درس، آهنگ یا کامنت متصل است و نوع آن قابل تغییر نیست'); checkRelations(db, value); db.items[index] = { id: match[1], ...value, updatedAt: new Date().toISOString() }; return db.items[index]; }); return item ? send(res, 200, item) : send(res, 404, {error:'مورد پیدا نشد'}); }
   if (match && req.method === 'DELETE') { const found = await mutate(db => { const i = db.items.findIndex(x => x.id === match[1]); if (i < 0) return false; if (isReferenced(db, match[1])) throw new Error('این محتوا به درس، آهنگ یا کامنت متصل است و قابل حذف نیست'); db.items.splice(i, 1); return true; }); return send(res, found ? 200 : 404, found ? {ok:true} : {error:'مورد پیدا نشد'}); }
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
module.exports = { handler, clean, premiumEnd };
