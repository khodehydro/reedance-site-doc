const fs=require('node:fs/promises');
const crypto=require('node:crypto');
// Reserve capacity for the database and OS; this is not a per-file size limit.
const DEFAULT_RESERVE=128*1024*1024;
function storageReserve(){const n=Number(process.env.LIBRARY_DISK_RESERVE_BYTES);return Number.isSafeInteger(n)&&n>=0?n:DEFAULT_RESERVE}
async function checkDisk(dir,additional=0){let info;try{info=await fs.statfs(dir)}catch{throw new Error('فضای آزاد قابل بررسی نیست؛ آپلود برای محافظت از داده‌ها متوقف شد')}const available=Number(info.bavail)*Number(info.bsize);if(!Number.isFinite(available)||available-additional<storageReserve())throw new Error('فضای آزاد برای آپلود امن کافی نیست');return available}
// A bounded, in-memory supplement to per-account persistent controls. IPs are not stored on disk.
function rateLimiter(now=Date.now){const buckets=new Map();return function allow(key,limit,interval){const time=now();if(buckets.size>10000)for(const [k,b] of buckets)if(b.end<=time)buckets.delete(k);if(buckets.size>20000&&!buckets.has(key))return false;let b=buckets.get(key);if(!b||b.end<=time){b={end:time+interval,count:0};buckets.set(key,b)}if(b.count>=limit)return false;b.count++;return true}}
function normalizeText(value){return value.normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g,'').replace(/\s+/g,' ').trim().toLowerCase()}
function checkAccountRate(db,userId,kind,now=Date.now()){
 const records=kind==='comment'?(db.comments||[]).filter(c=>c.authorId===userId):(db.reports||[]).filter(r=>r.reporterId===userId);
 const recent=records.filter(r=>{const t=Date.parse(r.createdAt);return Number.isFinite(t)&&t>now-600000});
 if(recent.length>=(kind==='comment'?10:5))throw new Error('تعداد درخواست‌ها بیش از حد است؛ بعداً دوباره تلاش کنید');
 if(kind==='comment'&&recent.some(c=>Date.parse(c.createdAt)>now-30000))throw new Error('بین ارسال کامنت‌ها حداقل ۳۰ ثانیه فاصله بگذارید');
}
function visitorCookie(req){const cookie=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('rd_visitor='));const value=cookie?.slice('rd_visitor='.length);return value&&/^[A-Za-z0-9_-]{43}$/.test(value)?value:null}
function newVisitor(){return crypto.randomBytes(32).toString('base64url')}
function visitorHash(secret,token,banner){return crypto.createHmac('sha256',secret).update(banner+'\0'+token).digest('hex')}
function trackVisitor(db,stats,banner,token,event,now=Date.now()){
 db.analyticsSecret||=crypto.randomBytes(32).toString('hex');stats.visitors||={};const cutoff=now-30*86400000;
 for(const [hash,v] of Object.entries(stats.visitors))if(!v||Math.max(v.view||0,v.click||0)<cutoff)delete stats.visitors[hash];
 const key=visitorHash(db.analyticsSecret,token,banner);if(!Object.hasOwn(stats.visitors,key)&&Object.keys(stats.visitors).length>=50000){stats.uniqueTruncated=true;return}const entry=stats.visitors[key]||{};entry[event]=now;stats.visitors[key]=entry;
}
function analyticsSummary(stats,now=Date.now()){const {visitors,...safe}=stats;const cutoff=now-30*86400000,entries=Object.values(visitors||{}),uniqueViews=entries.filter(v=>v&&v.view>=cutoff).length,uniqueClicks=entries.filter(v=>v&&v.click>=cutoff).length;const impressions=stats.impressions||0,clicks=stats.total||0;return {...safe,impressions,uniqueViewers30Days:uniqueViews,uniqueClickers30Days:uniqueClicks,ctr:impressions?clicks/impressions*100:null}}

module.exports={storageReserve,checkDisk,rateLimiter,normalizeText,checkAccountRate,visitorCookie,newVisitor,visitorHash,trackVisitor,analyticsSummary};
