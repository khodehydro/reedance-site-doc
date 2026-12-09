// Experimental, single-process only. Never expose as a production authentication service.
const crypto = require('node:crypto');
const { sendOtp } = require('./sms');
function createPhoneAuth({ getProvider, normalizePhone, createUser, send=sendOtp, now=Date.now }) {
 const challenges=new Map(), rates=new Map(), sessions=new Map(), key=crypto.randomBytes(32);
 function prune(){const t=now(); for(const [k,v] of challenges)if(v.expires<=t)challenges.delete(k);for(const [k,v] of sessions)if(v.expires<=t)sessions.delete(k);for(const [k,v] of rates)if(v.start+3600000<=t)rates.delete(k)}
 function digest(phone,code){return crypto.createHmac('sha256',key).update(phone+'\0'+code).digest()}
 function checkRate(k,limit,cooldown){const t=now(), r=rates.get(k);if(r && r.start+3600000>t && (r.count>=limit || t-r.last<cooldown))throw new Error('درخواست بیش از حد مجاز است؛ بعداً تلاش کنید');if(r && r.start+3600000>t){r.count++;r.last=t}else rates.set(k,{start:t,last:t,count:1})}
 async function request(phone,ip){prune();phone=normalizePhone(phone);if(!/^\+989\d{9}$/.test(phone))throw new Error('فقط شماره همراه ایران پشتیبانی می‌شود');checkRate('p:'+phone,5,60000);checkRate('i:'+ip,30,0);const code=String(crypto.randomInt(100000,1000000));const record={hash:digest(phone,code),expires:now()+300000,attempts:0,pending:true};challenges.set(phone,record);try{await send(await getProvider(),phone,code);if(challenges.get(phone)===record)record.pending=false}catch{if(challenges.get(phone)===record)challenges.delete(phone);throw new Error('ارسال کد ممکن نشد؛ تنظیمات پیامک را بررسی کنید')};return {ok:true};}
 async function verify(phone,code){prune();phone=normalizePhone(phone);const c=challenges.get(phone);if(!c||c.pending||typeof code!=='string'||!/^\d{6}$/.test(code))throw new Error('کد نامعتبر یا منقضی است');c.attempts++;const equal=crypto.timingSafeEqual(c.hash,digest(phone,code));if(!equal){if(c.attempts>=5)challenges.delete(phone);throw new Error('کد نامعتبر یا منقضی است')}challenges.delete(phone);const user=await createUser(phone);const token=crypto.randomBytes(32).toString('base64url');sessions.set(crypto.createHash('sha256').update(token).digest('hex'),{userId:user.id,expires:now()+86400000});return {token,expiresIn:86400,user:{id:user.id,displayName:user.displayName,phone:user.phone}};}
 function session(token){prune();if(typeof token!=='string'||!/^[-_A-Za-z0-9]{43}$/.test(token))return null;return sessions.get(crypto.createHash('sha256').update(token).digest('hex'))||null}
 function logout(token){if(typeof token==='string'&&/^[-_A-Za-z0-9]{43}$/.test(token))sessions.delete(crypto.createHash('sha256').update(token).digest('hex'))}
 return {request,verify,session,logout};
}
module.exports={createPhoneAuth};
