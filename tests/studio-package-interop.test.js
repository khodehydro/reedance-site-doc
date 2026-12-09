const {test}=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const http=require('node:http');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');

// Fixture provenance is documented in tests/fixtures/studio-packs/README.md.
test('actual Studio song and ReeTalk updates work with a fixed URL',async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'studio-interop-'));
 process.env.DATA_FILE=path.join(tmp,'content.json');
 const server=http.createServer(require('../server').testHandler);
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base=`http://127.0.0.1:${server.address().port}`;
  async function call(url,method='GET',data){const res=await fetch(base+url,{method,headers:{'content-type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});return [res.status,await res.json()]}
  async function upload(data){const res=await fetch(base+'/api/library/upload',{method:'POST',headers:{'x-file-name':'01.rdpack'},body:data});assert.equal(res.status,201);return (await res.json()).id}
  for(const kind of ['song','reetalk']){
   const versions=await Promise.all([1,2].map(v=>fs.readFile(path.join(__dirname,'fixtures','studio-packs',`${kind}-v${v}`,'01.rdpack'))));
   const fileIds=await Promise.all(versions.map(upload));
   const url=kind==='song'?'https://dl.reedance.ir/songs/en/quiet-step/01.rdpack':'https://dl.reedance.ir/reetalk/en/en-t01-s01/01.rdpack';
   let [status,item]=await call('/api/ready-content','POST',{kind,language:'en',title:'Studio fixture',artist:'Artist',packageUrl:url,packageFileId:fileIds[0],status:'published'});
   assert.equal(status,201,JSON.stringify(item));
   const verify=async(version)=>{
    const [code,catalog]=await call('/api/catalog/v1');assert.equal(code,200);
    const row=catalog.items.find(x=>x.contentId===item.contentId);assert.ok(row);
    assert.equal(row.packageUrl,url);assert.equal(row.packageVersion,version);
    assert.equal(row.packageSizeBytes,versions[version-1].length);
    assert.equal(row.packageSha256,crypto.createHash('sha256').update(versions[version-1]).digest('hex'));
    if(kind==='song')assert.equal(row.songId,'quiet-step');else{assert.equal(row.dialogueId,'en-t01-s01');assert.equal(row.categoryId,'introductions')}
   };
   await verify(1);
   let response=await call('/api/ready-content/'+item.id,'PUT',{...item,packageFileId:fileIds[0],expectedUpdatedAt:item.updatedAt});
   assert.equal(response[0],200,JSON.stringify(response[1]));item=response[1];await verify(1);
   response=await call('/api/ready-content/'+item.id,'PUT',{...item,packageFileId:fileIds[1],expectedUpdatedAt:item.updatedAt});
   assert.equal(response[0],200,JSON.stringify(response[1]));item=response[1];await verify(2);
   response=await call('/api/ready-content/'+item.id,'PUT',{...item,packageFileId:fileIds[0],expectedUpdatedAt:item.updatedAt});
   assert.equal(response[0],400);assert.match(response[1].error,/نسخه/);await verify(2);
  }
 }finally{await new Promise(r=>server.close(r));await fs.rm(tmp,{recursive:true,force:true})}
});
