// On-demand link inspection: no cookies, credentials, redirects to private hosts or downloaded bodies.
const dns=require('node:dns/promises');
const http=require('node:http');
const https=require('node:https');
const net=require('node:net');
const ipaddr=require('ipaddr.js');
function publicAddress(address){try{const parsed=ipaddr.process(address);return parsed.range()==='unicast'}catch{return false}}
function permittedUrl(value){try{const url=new URL(value);if(!['http:','https:'].includes(url.protocol)||url.username||url.password||!url.hostname||url.href.length>2048)return null;if(url.port&&url.port!==(url.protocol==='http:'?'80':'443'))return null;return url}catch{return null}}
async function checkLink(value,kind,options={}){
 const lookup=options.lookup||dns.lookup,request=options.request||requestHeaders;let url=permittedUrl(value);if(!url)return {state:'blocked',message:'آدرس یا درگاه مجاز نیست.'};
 for(let redirects=0;redirects<=3;redirects++){
  const hostname=url.hostname.replace(/^\[|\]$/g,'');let records;try{records=net.isIP(hostname)?[{address:hostname,family:net.isIP(hostname)}]:await Promise.race([lookup(hostname,{all:true,verbatim:true}),new Promise((_,reject)=>{const t=setTimeout(()=>reject(Error('DNS timeout')),4000);t.unref()})])}catch{return {state:'unknown',message:'نام دامنه بررسی نشد؛ شبکه یا DNS در دسترس نبود.'}}
  if(!records.length||records.some(r=>!publicAddress(r.address)))return {state:'blocked',message:'آدرس خصوصی، رزروشده یا نامعتبر قابل بررسی نیست.'};
  let response;try{response=await request(url,records[0],'HEAD');if([405,501].includes(response.status))response=await request(url,records[0],'GET')}catch{return {state:'unknown',message:'اتصال یا پاسخ مقصد بررسی نشد.'}}
  if([301,302,303,307,308].includes(response.status)){if(!response.location||redirects===3)return {state:'unknown',message:'تغییر مسیر بیش از حد یا نامعتبر است.'};try{url=permittedUrl(new URL(response.location,url).href)}catch{url=null}if(!url)return {state:'blocked',message:'مقصد تغییر مسیر مجاز نیست.'};continue}
  if(response.status===404||response.status===410)return {state:'unreachable',status:response.status,message:'مقصد وجود ندارد یا حذف شده است.'};
  if(response.status<200||response.status>=300)return {state:'unknown',status:response.status,message:'مقصد پاسخ داد اما دسترسی تأیید نشد.'};
  const type=(response.contentType||'').split(';')[0].trim().toLowerCase();if(type&&type!=='application/octet-stream'&&!(kind==='image'?type.startsWith('image/'):type.startsWith('audio/')))return {state:'unexpected_type',status:response.status,contentType:type,message:'نوع اعلام‌شده با نوع رسانه مطابقت ندارد.'};
  return {state:'reachable',status:response.status,contentType:type,message:'مقصد پاسخ موفق داد؛ فایل دانلود یا رمزگشایی نشده است.'};
 }
 return {state:'unknown',message:'مقصد بررسی نشد.'};
}
function requestHeaders(url,record,method){return new Promise((resolve,reject)=>{const client=url.protocol==='https:'?https:http;let settled=false;const req=client.request(url,{method,headers:method==='GET'?{Range:'bytes=0-0','User-Agent':'Reedance-Link-Check/1'}:{'User-Agent':'Reedance-Link-Check/1'},lookup:(host,opts,cb)=>{if(opts.all)cb(null,[record]);else cb(null,record.address,record.family)}},res=>{if(settled)return;settled=true;const result={status:res.statusCode,location:res.headers.location,contentType:res.headers['content-type']};res.destroy();resolve(result)});req.setTimeout(5000,()=>req.destroy(Error('timeout')));const deadline=setTimeout(()=>req.destroy(Error('deadline')),7000);deadline.unref();req.on('close',()=>clearTimeout(deadline));req.on('error',err=>{if(!settled){settled=true;reject(err)}});req.end()})}
module.exports={checkLink,publicAddress,permittedUrl};
