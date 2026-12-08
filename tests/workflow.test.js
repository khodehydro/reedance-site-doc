const {test,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const http=require('node:http');
const dir=path.join(os.tmpdir(),`reedance-workflow-${process.pid}`);
process.env.DATA_FILE=path.join(dir,'db.json');
const server=http.createServer(require('../server').handler);
after(async()=>{await new Promise(r=>server.close(r));await fs.rm(dir,{recursive:true,force:true})});
test('album relationships, workflow, validation and revision restoration',async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;
 const req=async(url,method='GET',body)=>{const r=await fetch(base+url,{method,headers:{'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});return [r.status,await r.json()]};
 assert.equal((await req('/api/content','POST',{type:'albums',title:'No artist'}))[0],400);
 assert.equal((await req('/api/content','POST',{type:'artists',title:'Bad',status:'published'}))[0],400);
 const [,artist]=await req('/api/content','POST',{type:'artists',title:'Artist'});const [,other]=await req('/api/content','POST',{type:'artists',title:'Other'});
 const [,album]=await req('/api/content','POST',{type:'albums',title:'Album',artistId:artist.id});assert.equal(album.artistId,artist.id);
 assert.equal((await req('/api/content/'+artist.id,'DELETE'))[0],400);
 assert.equal((await req('/api/content','POST',{type:'songs',title:'Bad',artistId:other.id,albumId:album.id}))[0],400);
 let [,song]=await req('/api/content','POST',{type:'songs',title:'Song',artistId:artist.id,albumId:album.id,language:'en',audioUrl:'https://example.com/song.mp3',lessonJson:require('../contracts/fixtures/lesson.json')});assert.ok(song.id);
 assert.equal((await req('/api/content/'+album.id,'PUT',{type:'albums',title:'Album',artistId:other.id}))[0],400);
 assert.equal((await req('/api/content/'+song.id+'/workflow','POST',{action:'publish'}))[0],400);
 let [,validation]=await req('/api/content/'+song.id+'/validate');assert.equal(validation.errors.length,0);assert.ok(validation.warnings.some(x=>x.includes('لینک خارجی')));
 for(const action of ['submit','approve','publish']){const [status,value]=await req('/api/content/'+song.id+'/workflow','POST',{action,expectedUpdatedAt:song.updatedAt});assert.equal(status,200);song=value}
 assert.equal(song.status,'published');assert.equal((await req('/api/content/'+song.id+'/workflow','POST',{action:'unpublish',expectedUpdatedAt:'stale'}))[0],400);
 const published=song;let [status,edited]=await req('/api/content/'+song.id,'PUT',{...song,title:'Updated',status:'published',expectedUpdatedAt:song.updatedAt});assert.equal(status,200);assert.equal(edited.status,'draft');
 assert.equal((await req('/api/content/'+song.id,'PUT',{...song,expectedUpdatedAt:published.updatedAt}))[0],400);
 let [,history]=await req('/api/content/'+song.id+'/history');assert.ok(history.some(x=>x.action==='publish'));const revision=history.find(x=>x.action==='publish');
 [status,song]=await req('/api/content/'+song.id+'/restore','POST',{revisionId:revision.id,expectedUpdatedAt:edited.updatedAt});assert.equal(status,200);assert.equal(song.title,'Song');assert.equal(song.status,'draft');
 [,history]=await req('/api/content/'+song.id+'/history');assert.equal(history[0].action,'restore');
 [status,song]=await req('/api/content/'+song.id,'PUT',{...song,lessonJson:{lyrics:'not an array'}});assert.equal(status,200);[,validation]=await req('/api/content/'+song.id+'/validate');assert.ok(validation.errors.length);assert.equal((await req('/api/content/'+song.id+'/workflow','POST',{action:'submit'}))[0],400);
 // Rejection, unpublishing and legacy records remain usable without losing history.
 [status,song]=await req('/api/content/'+song.id+'/restore','POST',{revisionId:revision.id});assert.equal(status,200);
 [status,song]=await req('/api/content/'+song.id+'/workflow','POST',{action:'submit'});assert.equal(status,200);
 [status,song]=await req('/api/content/'+song.id+'/workflow','POST',{action:'reject',note:'اصلاح شود'});assert.equal(song.status,'draft');
 for(const action of ['submit','approve','publish','unpublish']){[status,song]=await req('/api/content/'+song.id+'/workflow','POST',{action});assert.equal(status,200)}assert.equal(song.status,'draft');
 [,history]=await req('/api/content/'+song.id+'/history');assert.ok(history.some(h=>h.note==='اصلاح شود'));
 assert.equal((await req('/api/content/'+song.id+'/check-links','POST',{}))[0],403);
 const raw=async(name,bytes)=>{const response=await fetch(base+'/api/library/upload',{method:'POST',headers:{'x-file-name':name},body:bytes});return response.json()};
 const image=await raw('pic.png',await require('sharp')({create:{width:2,height:2,channels:3,background:'#ffffff'}}).png().toBuffer());
 let [,withImage]=await req('/api/content','POST',{type:'artists',title:'With image',imageFileId:image.id});
 [,validation]=await req('/api/content/'+withImage.id+'/validate');assert.equal(validation.errors.length,0);
 [status,withImage]=await req('/api/content/'+withImage.id,'PUT',{type:'artists',title:'Without image',imageFileId:'',imageUrl:''});assert.equal(status,200);
 assert.equal((await req('/api/library/'+image.id,'DELETE'))[0],400); // historical image is retained for recovery
 const corrupt=await raw('corrupt.png',Buffer.from('89504e470d0a1a0a00000000','hex'));const [,invalidImage]=await req('/api/content','POST',{type:'artists',title:'Corrupt',imageFileId:corrupt.id});[,validation]=await req('/api/content/'+invalidImage.id+'/validate');assert.ok(validation.errors.length);assert.equal((await req('/api/content/'+invalidImage.id+'/workflow','POST',{action:'submit'}))[0],400);
 assert.equal((await req('/api/content/'+song.id+'/restore','POST',{revisionId:'missing'}))[0],400);
});
