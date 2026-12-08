// Offline local backup prototype: the operator must stop all writers first.
const fs=require('node:fs/promises');
const native=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {pipeline}=require('node:stream/promises');
const {Transform}=require('node:stream');
const FORMAT='reedance-offline-backup-v1';
const inside=(base,p)=>p===base||p.startsWith(base+path.sep);
async function regular(p){const stat=await fs.lstat(p);if(!stat.isFile()||stat.isSymbolicLink())throw Error('Not a regular file: '+p);return stat}
async function collect(root,relative=''){let dir;try{dir=await fs.lstat(root)}catch(e){if(e.code==='ENOENT'&&!relative)return [];throw e}if(!dir.isDirectory()||dir.isSymbolicLink())throw Error('Not a safe directory: '+root);const result=[];for(const name of (await fs.readdir(root)).sort()){const file=path.join(root,name),rel=relative?relative+'/'+name:name,st=await fs.lstat(file);if(st.isSymbolicLink())throw Error('Symbolic links are not supported: '+file);if(st.isDirectory())result.push(...await collect(file,rel));else if(st.isFile())result.push({source:file,relative:rel,size:st.size});else throw Error('Unsupported file type: '+file)}return result}
async function shaFile(file){await regular(file);const h=crypto.createHash('sha256');let size=0;for await(const chunk of native.createReadStream(file)){h.update(chunk);size+=chunk.length}return {size,sha256:h.digest('hex')}}
async function copyChecked(source,dest,expectedSize){const before=await regular(source);if(before.size!==expectedSize)throw Error('Source changed before backup');await fs.mkdir(path.dirname(dest),{recursive:true,mode:0o700});const hash=crypto.createHash('sha256');let size=0;const tap=new Transform({transform(chunk,encoding,cb){size+=chunk.length;hash.update(chunk);cb(null,chunk)}});await pipeline(native.createReadStream(source),tap,native.createWriteStream(dest,{flags:'wx',mode:0o600}));const after=await regular(source);if(size!==expectedSize||after.size!==before.size||after.mtimeMs!==before.mtimeMs)throw Error('Source changed during backup');return {size,sha256:hash.digest('hex')}}
async function createBackup({dataFile,libraryDir,exportsDir,destination}){
 dataFile=path.resolve(dataFile);libraryDir=path.resolve(libraryDir);exportsDir=path.resolve(exportsDir);destination=path.resolve(destination);await regular(dataFile);JSON.parse(await fs.readFile(dataFile,'utf8'));
 // The target must not be inside the data directory or either optional source.
 const sources=[path.dirname(await fs.realpath(dataFile))];for(const dir of [libraryDir,exportsDir])try{sources.push(await fs.realpath(dir))}catch(e){if(e.code!=='ENOENT')throw e}
 const parent=await fs.realpath(path.dirname(destination));const target=path.join(parent,path.basename(destination));if(sources.some(root=>inside(root,target)))throw Error('Backup destination must be outside all source directories');
 const entries=[{source:dataFile,relative:'data.json',size:(await regular(dataFile)).size},...(await collect(libraryDir)).map(x=>({...x,relative:'library/'+x.relative})),...(await collect(exportsDir)).map(x=>({...x,relative:'exports/'+x.relative}))];
 await fs.mkdir(target,{mode:0o700});try{const files=[];for(const entry of entries){const result=await copyChecked(entry.source,path.join(target,...entry.relative.split('/')),entry.size);files.push({path:entry.relative,...result})}const manifest={format:FORMAT,createdAt:new Date().toISOString(),files};await fs.writeFile(path.join(target,'backup-manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx',mode:0o600});await verifyBackup(target);return {directory:target,files:files.length}}catch(e){await fs.rm(target,{recursive:true,force:true});throw e}
}
async function verifyBackup(directory){directory=path.resolve(directory);const root=await fs.lstat(directory);if(!root.isDirectory()||root.isSymbolicLink())throw Error('Backup directory is invalid');const manifestPath=path.join(directory,'backup-manifest.json');await regular(manifestPath);const manifest=JSON.parse(await fs.readFile(manifestPath,'utf8'));if(manifest?.format!==FORMAT||!Array.isArray(manifest.files))throw Error('Invalid backup manifest');const found=await collect(directory);const actualPaths=new Set(found.map(x=>x.relative));const names=new Set();for(const entry of manifest.files){const name=entry?.path;if(typeof name!=='string'||!(/^(data\.json|(?:library|exports)\/.+)$/.test(name))||name.includes('\\')||name.split('/').some(x=>!x||x==='.'||x==='..')||names.has(name)||!Number.isSafeInteger(entry.size)||entry.size<0||!/^[a-f0-9]{64}$/.test(entry.sha256||''))throw Error('Invalid backup entry');names.add(name);if(!actualPaths.has(name))throw Error('Backup file missing: '+name);const actual=await shaFile(path.join(directory,...name.split('/')));if(actual.size!==entry.size||actual.sha256!==entry.sha256)throw Error('Backup integrity failure: '+name)}if(!names.has('data.json')||actualPaths.size!==names.size+1||!actualPaths.has('backup-manifest.json'))throw Error('Backup has missing or unexpected files');JSON.parse(await fs.readFile(path.join(directory,'data.json'),'utf8'));return {files:names.size,createdAt:manifest.createdAt}}
// Restore only into a newly created, separate directory; never replace live data.
async function restoreBackup({source,destination}) {
 source=path.resolve(source);
 const sourceStat=await fs.lstat(source);
 if(!sourceStat.isDirectory()||sourceStat.isSymbolicLink())throw Error('Backup directory is invalid');
 source=await fs.realpath(source);
 const requested=path.resolve(destination), parent=await fs.realpath(path.dirname(requested));
 const target=path.join(parent,path.basename(requested));
 if(inside(source,target))throw Error('Restore destination must be outside the backup directory');
 await verifyBackup(source);
 const manifestPath=path.join(source,'backup-manifest.json');
 const manifestText=await fs.readFile(manifestPath,'utf8');
 const manifest=JSON.parse(manifestText);
 // Revalidate paths and contents against this exact manifest before copying.
 // Restore sources are expected to be locally trusted and immutable throughout.
 await fs.mkdir(target,{mode:0o700});
 try {
  const names=new Set();
  for(const entry of manifest.files||[]){
   const name=entry?.path;
   if(typeof name!=='string'||!(/^(data\.json|(?:library|exports)\/.+)$/.test(name))||name.includes('\\')||name.split('/').some(x=>!x||x==='.'||x==='..')||names.has(name)||!Number.isSafeInteger(entry.size)||entry.size<0||!/^[a-f0-9]{64}$/.test(entry.sha256||''))throw Error('Invalid backup entry');
   names.add(name);
   const actual=await copyChecked(path.join(source,...name.split('/')),path.join(target,...name.split('/')),entry.size);
   if(actual.sha256!==entry.sha256)throw Error('Backup integrity failure: '+name);
  }
  await fs.writeFile(path.join(target,'backup-manifest.json'),manifestText,{flag:'wx',mode:0o600});
  await verifyBackup(target);
  await fs.rename(path.join(target,'data.json'),path.join(target,'content.json'));
  await fs.unlink(path.join(target,'backup-manifest.json'));
  return {directory:target,files:names.size};
 }catch(error){await fs.rm(target,{recursive:true,force:true});throw error}
}
module.exports={createBackup,verifyBackup,restoreBackup};
