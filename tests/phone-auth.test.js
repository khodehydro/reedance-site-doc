const {test}=require('node:test');
const assert=require('node:assert/strict');
const {sendOtp,ready,config}=require('../sms');
const {createPhoneAuth}=require('../phone-auth');
const env={SMSIR_API_KEY:'test-key',SMSIR_TEMPLATE_ID:'123456',SMSIR_CODE_PARAMETER:'Code',MELIPAYAMAK_USERNAME:'tester',MELIPAYAMAK_API_KEY:'key',MELIPAYAMAK_SENDER:'1000'};
test('both SMS provider requests use fixed HTTPS endpoints and check results',async()=>{
 let seen; const fetcher=async(url,options)=>{seen={url,options};return {ok:true,json:async()=>({status:1,data:{messageId:123},Value:'123456789'})}};
 await sendOtp('smsir','+989121234567','012345',{env,fetcher});assert.equal(seen.url,'https://api.sms.ir/v1/send/verify');assert.equal(seen.options.headers['X-API-KEY'],'test-key');assert.deepEqual(JSON.parse(seen.options.body).parameters,[{name:'Code',value:'012345'}]);assert.equal(seen.options.redirect,'error');
 await sendOtp('melipayamak','+989121234567','012345',{env,fetcher});assert.equal(seen.url,'https://rest.payamak-panel.com/api/SendSMS/SendOtp');const data=new URLSearchParams(seen.options.body);assert.equal(data.get('to'),'09121234567');assert.equal(data.get('password'),'key');assert.equal(data.get('code'),'012345');
 await assert.rejects(sendOtp('smsir','+989121234567','123456',{env,fetcher:async()=>({ok:true,json:async()=>({status:0})})}));
 await assert.rejects(sendOtp('melipayamak','+989121234567','123456',{env,fetcher:async()=>({ok:true,json:async()=>({Value:'2'})})}));
 assert.equal(ready('smsir',config({})),false);
});
test('OTP expiry, rate limit, attempts, replay and sessions',async()=>{
 let now=1000000, code;let users=0;const auth=createPhoneAuth({normalizePhone:p=>p,getProvider:async()=> 'smsir',now:()=>now,send:async(p,phone,c)=>{code=c},createUser:async phone=>({id:String(++users),phone,displayName:'user'})});const phone='+989121234567';
 await auth.request(phone,'ip');await assert.rejects(auth.request(phone,'ip'));await assert.rejects(auth.verify(phone,code==='000000'?'000001':'000000'));
 const result=await auth.verify(phone,code);assert.equal(result.user.id,'1');assert.equal(auth.session(result.token).userId,'1');await assert.rejects(auth.verify(phone,code));
 now+=60000;await auth.request(phone,'ip');now+=300001;await assert.rejects(auth.verify(phone,code));
 now+=86400000;assert.equal(auth.session(result.token),null);
 now+=60000;await auth.request(phone,'ip');const wrong=code==='000000'?'000001':'000000';for(let i=0;i<5;i++)await assert.rejects(auth.verify(phone,wrong));await assert.rejects(auth.verify(phone,code));
});
