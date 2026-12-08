const {test}=require('node:test');const assert=require('node:assert/strict');const {checkLink,publicAddress,permittedUrl}=require('../link-check');
test('link check refuses private, reserved and redirected private addresses',async()=>{
 for(const ip of ['127.0.0.1','10.0.0.1','169.254.169.254','192.168.1.1','::1','fc00::1','::ffff:127.0.0.1'])assert.equal(publicAddress(ip),false,ip);
 assert.equal(publicAddress('8.8.8.8'),true);assert.equal(permittedUrl('http://user:pass@example.com'),null);assert.equal(permittedUrl('http://example.com:8080'),null);
 let requests=0;const lookup=async()=>[{address:'8.8.8.8',family:4}],request=async()=>{requests++;return {status:302,location:'http://127.0.0.1/private'}};
 const result=await checkLink('https://example.com/file','image',{lookup,request});assert.equal(result.state,'blocked');assert.equal(requests,1);
 assert.equal((await checkLink('https://example.com/','audio',{lookup:async()=>[{address:'8.8.8.8',family:4},{address:'10.0.0.1',family:4}],request})).state,'blocked');
});
test('link check distinguishes response, media type and network uncertainty',async()=>{
 const lookup=async()=>[{address:'8.8.8.8',family:4}];let methods=[];
 const request=async(u,r,m)=>{methods.push(m);return m==='HEAD'?{status:405}:{status:206,contentType:'audio/mpeg'}};
 assert.equal((await checkLink('https://example.com/a','audio',{lookup,request})).state,'reachable');assert.deepEqual(methods,['HEAD','GET']);
 assert.equal((await checkLink('https://example.com/a','image',{lookup,request:async()=>({status:200,contentType:'text/html'})})).state,'unexpected_type');
 assert.equal((await checkLink('https://example.com/a','image',{lookup,request:async()=>({status:404})})).state,'unreachable');
 assert.equal((await checkLink('https://example.com/a','image',{lookup:async()=>{throw Error('blocked')},request})).state,'unknown');
});
