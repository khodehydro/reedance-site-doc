// Buffer bytes (rather than decoding each chunk) so split UTF-8 sequences survive.
class RequestError extends Error {
 constructor(status,message){super(message);this.status=status}
}
function readJson(req,{limit,optional=false}){
 return new Promise((resolve,reject)=>{
  // Requests may emit an error after an abort even after we stop reading.
  const drain=()=>{req.on('error',()=>{});req.resume()};
  const encoding=req.headers['content-encoding'];
  if(encoding && encoding.toLowerCase()!=='identity'){drain();return reject(new RequestError(415,'فشرده‌سازی بدنه پشتیبانی نمی‌شود'))}
  const length=req.headers['content-length'];
  if(length!==undefined&&(!/^\d+$/.test(length)||!Number.isSafeInteger(Number(length)))){drain();return reject(new RequestError(400,'طول درخواست معتبر نیست'))}
  if(length!==undefined&&Number(length)>limit){drain();return reject(new RequestError(413,'حجم درخواست بیش از حد مجاز است'))}
  const chunks=[];let size=0,settled=false;
  function cleanup(){req.off('data',onData);req.off('end',onEnd);req.off('error',onError);req.off('aborted',onAborted)}
  function fail(error){if(settled)return;settled=true;cleanup();drain();reject(error)}
  function onData(chunk){size+=chunk.length;if(size>limit)return fail(new RequestError(413,'حجم درخواست بیش از حد مجاز است'));chunks.push(chunk)}
  function onEnd(){if(settled)return;settled=true;cleanup();if(optional&&size===0)return resolve({});try{resolve(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,size))))}catch{reject(new RequestError(400,'JSON معتبر نیست'))}}
  function onError(){fail(new RequestError(400,'دریافت درخواست ناموفق بود'))}
  function onAborted(){fail(new RequestError(400,'درخواست ناتمام است'))}
  req.on('data',onData);req.once('end',onEnd);req.once('error',onError);req.once('aborted',onAborted);
 });
}
module.exports={readJson,RequestError};
