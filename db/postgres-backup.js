// Experimental snapshot backup. Operator must stop all application/file writers.
const fs=require('node:fs/promises');const os=require('node:os');const path=require('node:path');const {createBackup}=require('../backup');
const inside=(root,p)=>p===root||p.startsWith(root+path.sep);
async function backupPostgres({store,dataFile,libraryDir,exportsDir,destination}){
 const targetPath=path.resolve(destination),target=path.join(await fs.realpath(path.dirname(targetPath)),path.basename(targetPath));
 const roots=[];
 for(const source of [path.dirname(path.resolve(dataFile)),path.resolve(libraryDir),path.resolve(exportsDir)]){
  try{roots.push(await fs.realpath(source))}catch(e){if(e.code!=='ENOENT')throw e}
 }
 if(roots.some(root=>inside(root,target)))throw Error('Backup destination must be outside all live data directories');
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'reedance-pg-backup-'));
 try{
  const data=await store.read();
  const snapshot=path.join(tmp,'content.json');
  await fs.writeFile(snapshot,JSON.stringify(data),{flag:'wx',mode:0o600});
  return await createBackup({dataFile:snapshot,libraryDir,exportsDir,destination:target});
 }finally{await fs.rm(tmp,{recursive:true,force:true})}
}
module.exports={backupPostgres};
