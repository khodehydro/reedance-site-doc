const {validDisplayVersion,validCoverDimensions}=require('./pack-constraints');
// Offline artifact construction prototype. Do not expose as a release endpoint without
// durable version coordination, authorization, artifact storage and Android installation tests.
const crypto=require('node:crypto');
const primitives=require('./pack-primitives.cjs');
const contract=require('./contract-validator.cjs');
const sharp=require('sharp');
const MAX_EXTRACTED=252*1024*1024;
const hash=buf=>crypto.createHash('sha256').update(buf).digest('hex');
async function audioInfo(bytes){
 if(!Buffer.isBuffer(bytes)||bytes.length===0)throw Error('audio bytes required');
 const {fileTypeFromBuffer}=await import('file-type'),type=await fileTypeFromBuffer(bytes);
 const kinds={'audio/mpeg':['mp3','audio/mpeg'],'audio/mp4':['m4a','audio/mp4'],'video/mp4':['m4a','audio/mp4'],'audio/x-m4a':['m4a','audio/mp4'],'audio/wav':['wav','audio/wav'],'audio/x-wav':['wav','audio/wav']};
 const kind=kinds[type?.mime];if(!kind)throw Error('unsupported audio type');
 const {parseBuffer}=await import('music-metadata');const parsed=await parseBuffer(bytes,{mimeType:type.mime},{duration:true,skipCovers:true});
 if(!Number.isFinite(parsed.format.duration)||parsed.format.duration<=0||parsed.format.duration>86400)throw Error('invalid audio duration');
 return {ext:kind[0],mimeType:kind[1],sha256:hash(bytes),durationMs:Math.round(parsed.format.duration*1000)};
}
function assertMedia(declared,actual,prefix){if(!declared||declared.path!==prefix+'.'+actual.ext||declared.mimeType!==actual.mimeType||declared.sha256!==actual.sha256)throw Error(prefix+' media metadata mismatch');if(actual.durationMs!==undefined&&Math.abs(declared.durationMs-actual.durationMs)>1000)throw Error(prefix+' media duration mismatch')}
async function buildSongPack({lesson,audio,cover,story,versionCode,displayVersion='1.0.0',releasedAt=new Date().toISOString()}){
 if(!Number.isInteger(versionCode)||versionCode<1||versionCode>2147483647)throw Error('invalid content version');
 if(!validDisplayVersion(displayVersion))throw Error('invalid display version');
 if(typeof releasedAt!=='string'||!Number.isFinite(Date.parse(releasedAt))||new Date(releasedAt).toISOString()!==releasedAt)throw Error('invalid release date');
 const errors=contract.validateLessonStructure(lesson).filter(i=>i.severity==='error');if(errors.length)throw Error('lesson structure: '+errors.map(e=>`${e.path} ${e.message}`).slice(0,6).join('; '));
 const packedLesson={...lesson,release:{contentVersionCode:versionCode,displayVersion,releasedAt}};
 const lessonBytes=Buffer.from(JSON.stringify(packedLesson,null,2));if(lessonBytes.length>4*1024*1024)throw Error('lesson exceeds 4 MiB');
 if(!Buffer.isBuffer(audio)||[audio,cover,story].filter(Boolean).some(b=>!Buffer.isBuffer(b)))throw Error('media must be buffers');
 if(lessonBytes.length+audio.length+(cover?.length||0)+(story?.length||0)>MAX_EXTRACTED)throw Error('extracted content exceeds 252 MiB');
 if(audio.length>240*1024*1024||(story?.length||0)>240*1024*1024||(cover?.length||0)>8*1024*1024)throw Error('media exceeds Android per-entry size limit');
 const main=await audioInfo(audio);assertMedia(lesson.media.audio,main,'audio');
 const semantics=contract.validateLessonSemantics(lesson,main.durationMs,main.sha256).filter(i=>i.severity==='error');if(semantics.length)throw Error('lesson semantics: '+semantics.map(e=>`${e.path} ${e.message}`).slice(0,6).join('; '));
 const entries=[{name:'lesson.json',data:lessonBytes,compress:true},{name:lesson.media.audio.path,data:audio,compress:true}];
 if(Boolean(lesson.media.storyAudio)!==Boolean(story))throw Error('story audio presence mismatch');
 if(story){const info=await audioInfo(story);assertMedia(lesson.media.storyAudio,info,'story');entries.push({name:lesson.media.storyAudio.path,data:story,compress:true})}
 if(Boolean(lesson.media.cover)!==Boolean(cover))throw Error('cover presence mismatch');
 if(cover){const image=sharp(cover,{limitInputPixels:40000000,failOn:'warning'});const metadata=await image.metadata();const kind={jpeg:['jpg','image/jpeg'],png:['png','image/png'],webp:['webp','image/webp']}[metadata.format];if(!kind||!validCoverDimensions(metadata))throw Error('invalid cover');await image.resize(1,1).raw().toBuffer();assertMedia(lesson.media.cover,{ext:kind[0],mimeType:kind[1],sha256:hash(cover)},'cover');entries.push({name:lesson.media.cover.path,data:cover,compress:true})}
 // Android rejects non-JSON entries with a compression ratio above 100:1.
 // STORE very compressible media rather than emitting a pack the installer rejects.
 let zip=primitives.buildZip(entries);const end=zip.length-22;if(zip.readUInt32LE(end)!==0x06054b50||zip.readUInt16LE(end+20)!==0)throw Error('unexpected ZIP layout');let pos=zip.readUInt32LE(end+16);const count=zip.readUInt16LE(end+10);let rebuild=false;for(let i=0;i<count;i++){if(zip.readUInt32LE(pos)!==0x02014b50)throw Error('unexpected ZIP directory');const compressed=zip.readUInt32LE(pos+20),size=zip.readUInt32LE(pos+24),nameLength=zip.readUInt16LE(pos+28),extraLength=zip.readUInt16LE(pos+30),commentLength=zip.readUInt16LE(pos+32),name=zip.subarray(pos+46,pos+46+nameLength).toString('ascii');const entry=entries.find(e=>e.name===name);if(!entry)throw Error('unexpected ZIP entry');if(name!=='lesson.json'&&size>compressed*100){entry.compress=false;rebuild=true}pos+=46+nameLength+extraLength+commentLength}if(rebuild)zip=primitives.buildZip(entries);
 const pack=primitives.encryptPack(zip,primitives.PACK_KEY_ID,primitives.embeddedPackKey());if(pack.length>256*1024*1024)throw Error('pack exceeds 256 MiB');
 const sha256=hash(pack),fileName=primitives.packFileName(versionCode,sha256);const payload={manifestVersion:1,songId:lesson.songId,targetLanguage:lesson.targetLanguage,contentVersionCode:versionCode,displayVersion,containerVersion:1,lessonSchemaVersion:1,releasedAt,package:{fileName,sizeBytes:pack.length,sha256,encryptionKeyId:primitives.PACK_KEY_ID}};
 const key=primitives.ed25519PrivateKeyFromSeed(primitives.embeddedSigningSeed());const manifest=primitives.signManifest(Buffer.from(JSON.stringify(payload)),primitives.SIGNING_KEY_ID,key);
 const verified=primitives.verifyManifest(manifest,primitives.embeddedSigningPublicKey());if(!verified.ok||verified.payload.package.sha256!==hash(pack))throw Error('manifest verification failed');
 const decoded=primitives.decryptPack(pack,primitives.embeddedPackKey());if(decoded.keyId!==primitives.PACK_KEY_ID)throw Error('pack key mismatch');const extracted=primitives.readZipStrict(decoded.plaintext,MAX_EXTRACTED);for(const entry of entries)if(!extracted.files[entry.name]?.equals(entry.data))throw Error('pack verification failed: '+entry.name);
 return {pack,manifest,payload};
}
module.exports={buildSongPack};
