// Local prototype admin sessions; not a substitute for production identity infrastructure.
const crypto=require('node:crypto');
const {promisify}=require('node:util');
const scrypt=promisify(crypto.scrypt);
const COOKIE='reedance_admin';
const DUMMY_SALT=Buffer.from('b06ac89091951922e3c9753b04b3ce35','hex');
async function hashPassword(password,salt=crypto.randomBytes(16)){const hash=await scrypt(password,salt,64,{N:16384,r:8,p:1});return {salt:salt.toString('hex'),hash:hash.toString('hex')}}
async function verifyPassword(password,record){const valid=record&&/^[a-f0-9]{32}$/.test(record.salt||'')&&/^[a-f0-9]{128}$/.test(record.hash||'');const salt=valid?Buffer.from(record.salt,'hex'):DUMMY_SALT;const expected=valid?Buffer.from(record.hash,'hex'):Buffer.alloc(64);const actual=await scrypt(typeof password==='string'&&password.length<=256?password:'',salt,64,{N:16384,r:8,p:1});return crypto.timingSafeEqual(actual,expected)&&!!valid}
function cookieToken(req){const found=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='));const token=found?.slice(COOKIE.length+1);return token&&/^[A-Za-z0-9_-]{43}$/.test(token)?token:null}
function sameOrigin(req){try{const origin=req.headers.origin;if(!origin)return false;const parsed=new URL(origin);return ['http:','https:'].includes(parsed.protocol)&&parsed.host===req.headers.host&&parsed.origin===origin}catch{return false}}
function createAdminAuth({read,now=Date.now}){
 const sessions=new Map(),attempts=new Map();
 function prune(){const time=now();for(const [k,v] of sessions)if(v.expires<=time)sessions.delete(k);for(const [k,v] of attempts)if(v.until<=time)attempts.delete(k)}
 function hashToken(t){return crypto.createHash('sha256').update(t).digest('hex')}
 async function login(username,password,ip){prune();const key=String(ip||'unknown');const rate=attempts.get(key);if(rate&&rate.count>=10)throw Error('تلاش بیش از حد؛ بعداً دوباره امتحان کنید');if(!rate)attempts.set(key,{count:1,until:now()+15*60000});else rate.count++;const db=await read();const user=(db.users||[]).find(u=>typeof username==='string'&&u.username.toLowerCase()===username.toLowerCase()&&['owner','content_manager','teacher','comment_manager'].includes(u.role));const credential=user?(db.adminCredentials||{})[user.id]:null;const valid=await verifyPassword(password,credential);if(!valid||!user)throw Error('نام کاربری یا گذرواژه نادرست است');attempts.delete(key);const token=crypto.randomBytes(32).toString('base64url');sessions.set(hashToken(token),{userId:user.id,credentialHash:credential.hash,expires:now()+8*3600000});return {token,user:{id:user.id,displayName:user.displayName,role:user.role}}}
 async function session(req){prune();const token=cookieToken(req);if(!token)return null;const s=sessions.get(hashToken(token));if(!s)return null;const db=await read();const u=(db.users||[]).find(x=>x.id===s.userId);if(!u||!['owner','content_manager','teacher','comment_manager'].includes(u.role)||(db.adminCredentials||{})[u.id]?.hash!==s.credentialHash){sessions.delete(hashToken(token));return null}return {id:u.id,displayName:u.displayName,role:u.role}}
 function revokeUser(id){for(const [token,session] of sessions)if(session.userId===id)sessions.delete(token)}
 function logout(req){const token=cookieToken(req);if(token)sessions.delete(hashToken(token))}
 function setCookie(res,token,secure){res.setHeader('Set-Cookie',`${COOKIE}=${token||''}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${token?28800:0}${secure?'; Secure':''}`)}
 return {login,session,logout,setCookie,revokeUser};
}
module.exports={createAdminAuth,hashPassword,verifyPassword,sameOrigin};
