// Extract routing identity from an operator-supplied song pack. This does not
// establish publisher authenticity or replace Android's full installer checks.
const crypto=require('node:crypto');const p=require('./pack-primitives.cjs');
const MAX_BYTES=32*1024*1024,MAX_UNPACKED=64*1024*1024;
function inspectSongPack(bytes,url,language){
 if(!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>MAX_BYTES)throw Error('حجم بسته برای بررسی هویت باید حداکثر ۳۲ مگابایت باشد');
 let u;try{u=new URL(url)}catch{throw Error('لینک بسته معتبر نیست')}
 const m=/^v([0-9]{6,10})-([a-f0-9]{64})\.rdpack$/.exec(u.pathname.split('/').pop());
 if(u.protocol!=='https:'||!u.hostname||u.username||u.password||u.search||u.hash||!m)throw Error('لینک آهنگ باید HTTPS با نام vNNNNNN-sha256.rdpack و بدون query باشد');
 const version=Number(m[1]);if(!Number.isSafeInteger(version)||version<1||version>2147483647||String(version).padStart(6,'0')!==m[1])throw Error('نسخه در نام بسته معتبر نیست');
 const sha=crypto.createHash('sha256').update(bytes).digest('hex');if(sha!==m[2])throw Error('هش فایل انتخاب‌شده با نام لینک بسته یکسان نیست');
 let lesson;try{const decoded=p.decryptPack(bytes,p.embeddedPackKey());if(decoded.keyId!==p.PACK_KEY_ID)throw Error('key');const zip=p.readZipStrict(decoded.plaintext,MAX_UNPACKED);if(!zip.files['lesson.json']||zip.files['lesson.json'].length>4*1024*1024)throw Error('lesson');lesson=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(zip.files['lesson.json']))}catch{throw Error('بسته آهنگ یا lesson.json قابل خواندن نیست')}
 if(!lesson||typeof lesson!=='object'||Array.isArray(lesson)||typeof lesson.songId!=='string'||lesson.songId.length>80||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(lesson.songId)||lesson.targetLanguage!==language)throw Error('شناسه یا زبان داخل بسته با فرم سازگار نیست');
 if(lesson.release!==undefined&&(!lesson.release||lesson.release.contentVersionCode!==version))throw Error('نسخه داخل بسته با نام فایل یکسان نیست');
 return {songId:lesson.songId,packageSha256:sha,packageVersion:version};
}
module.exports={inspectSongPack,MAX_BYTES};
