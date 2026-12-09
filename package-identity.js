// Extract metadata from an operator-supplied pack; not a full installer validation
// or proof of publisher authenticity. The host file must be checked separately.
const crypto=require('node:crypto');const p=require('./pack-primitives.cjs');
const MAX_BYTES=32*1024*1024,MAX_UNPACKED=64*1024*1024;
function inspectPack(bytes,url,language,kind){
 if(!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>MAX_BYTES)throw Error('حجم بسته برای بررسی هویت باید حداکثر ۳۲ مگابایت باشد');
 let u;try{u=new URL(url)}catch{throw Error('لینک بسته معتبر نیست')}
 const name=u.pathname.split('/').pop(),m=/^v([0-9]{6,10})-([a-f0-9]{64})\.rdpack$/.exec(name);
 if(u.protocol!=='https:'||!u.hostname||u.username||u.password||u.search||u.hash||(!m&&(!/^[a-z0-9][a-z0-9_-]{0,63}\.rdpack$/.test(name)||/^v[0-9]/.test(name))))throw Error('لینک بسته باید HTTPS و نام فایل معتبر rdpack بدون query باشد');
 let nameVersion;if(m){nameVersion=Number(m[1]);if(!Number.isSafeInteger(nameVersion)||nameVersion<1||nameVersion>2147483647||String(nameVersion).padStart(6,'0')!==m[1])throw Error('نسخه در نام بسته معتبر نیست')}
 const sha=crypto.createHash('sha256').update(bytes).digest('hex');if(m&&sha!==m[2])throw Error('هش فایل انتخاب‌شده با نام لینک بسته یکسان نیست');
 let doc;try{const decoded=p.decryptPack(bytes,p.embeddedPackKey());if(decoded.keyId!==p.PACK_KEY_ID)throw Error('key');const zip=p.readZipStrict(decoded.plaintext,MAX_UNPACKED,kind==='reetalk'?'reetalk':'lesson');const json=zip.files[kind==='reetalk'?'dialogue.json':'lesson.json'];if(!json||json.length>4*1024*1024)throw Error('json');doc=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(json))}catch{throw Error('بسته یا اطلاعات داخلی آن قابل خواندن نیست')}
 if(!doc||typeof doc!=='object'||Array.isArray(doc)||doc.targetLanguage!==language)throw Error('شناسه یا زبان داخل بسته با فرم سازگار نیست');
 const version=kind==='reetalk'?doc.contentVersionCode:doc.release?.contentVersionCode;
 // Legacy versioned songs had no embedded release; fixed-name songs must contain it.
 const actual=version===undefined&&kind==='song'&&doc.release===undefined?nameVersion:version;
 if(!Number.isInteger(actual)||actual<1||actual>2147483647)throw Error('نسخه معتبر داخل بسته وجود ندارد');
 if(nameVersion!==undefined&&actual!==nameVersion)throw Error('نسخه داخل بسته با نام فایل یکسان نیست');
 const common={packageSha256:sha,packageVersion:actual};
 if(kind==='song'){
  if(typeof doc.songId!=='string'||doc.songId.length>80||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(doc.songId))throw Error('شناسه یا زبان داخل بسته با فرم سازگار نیست');
  return {songId:doc.songId,...common};
 }
 if(doc.contentType!=='reetalk'||doc.schemaVersion!==1||typeof doc.dialogueId!=='string'||!/^[a-z]{2}-t[0-9]{2}-s[0-9]{2}$/.test(doc.dialogueId)||typeof doc.categoryId!=='string'||!doc.categoryId||doc.categoryId.length>80)throw Error('شناسه یا نوع ری‌تاک داخل بسته معتبر نیست');
 return {dialogueId:doc.dialogueId,categoryId:doc.categoryId,...common,packageSizeBytes:bytes.length};
}
const inspectSongPack=(bytes,url,language)=>inspectPack(bytes,url,language,'song');
module.exports={inspectSongPack,inspectPack,MAX_BYTES};
