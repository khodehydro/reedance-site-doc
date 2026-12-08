// SMS credentials are loaded from the server environment, never returned to the browser.
function config(env = process.env) {
 return {
  smsir: { key: env.SMSIR_API_KEY || '', templateId: env.SMSIR_TEMPLATE_ID || '', parameter: env.SMSIR_CODE_PARAMETER || 'Code' },
  melipayamak: { username: env.MELIPAYAMAK_USERNAME || '', key: env.MELIPAYAMAK_API_KEY || '', from: env.MELIPAYAMAK_SENDER || '' }
 };
}
function ready(provider, c) {
 if (provider === 'smsir') return !!(c.smsir.key && /^[1-9]\d{0,9}$/.test(c.smsir.templateId) && /^[a-zA-Z0-9_]{1,30}$/.test(c.smsir.parameter));
 if (provider === 'melipayamak') return !!(c.melipayamak.username && c.melipayamak.key && c.melipayamak.from);
 return false;
}
async function sendOtp(provider, phone, code, {env = process.env, fetcher = fetch} = {}) {
 const c = config(env); if (!ready(provider, c)) throw new Error('تنظیمات سرویس پیامک کامل نیست');
 // Both integrations in this prototype accept Iranian mobile numbers only.
 if (!/^\+989\d{9}$/.test(phone)) throw new Error('فقط شماره همراه ایران پشتیبانی می‌شود');
 const mobile = '0' + phone.slice(3);
 let endpoint, options;
 if (provider === 'smsir') {
  endpoint = 'https://api.sms.ir/v1/send/verify';
  options = {headers:{'Content-Type':'application/json','Accept':'application/json','X-API-KEY':c.smsir.key},body:JSON.stringify({mobile,templateId:Number(c.smsir.templateId),parameters:[{name:c.smsir.parameter,value:code}]})};
 } else {
  endpoint = 'https://rest.payamak-panel.com/api/SendSMS/SendOtp';
  options = {headers:{'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},body:new URLSearchParams({username:c.melipayamak.username,password:c.melipayamak.key,from:c.melipayamak.from,to:mobile,code}).toString()};
 }
 // Never follow redirects with provider credentials and never return provider error bodies.
 let response, result;
 try { response = await fetcher(endpoint,{...options,method:'POST',redirect:'error',signal:AbortSignal.timeout(10000)}); result = await response.json(); } catch { throw new Error('ارسال پیامک ناموفق بود'); }
 if (!response.ok) throw new Error('ارسال پیامک ناموفق بود');
 if (provider === 'smsir') { if (result.status !== 1 || !result.data) throw new Error('سرویس پیامک درخواست را نپذیرفت'); }
 else { const value=String(result.Value ?? result.value ?? ''); if (!/^\d{3,}$/.test(value) || value === '111') throw new Error('سرویس پیامک درخواست را نپذیرفت'); }
}
module.exports={config,ready,sendOtp};
