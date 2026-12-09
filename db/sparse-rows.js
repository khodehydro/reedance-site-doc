// Sparse order keys for the experimental row store. Positions remain private;
// snapshots and backups contain only ordered arrays.
const S='reedance_panel_rows',BASE=1n<<48n,STEP=1n<<32n,MAX=(1n<<63n)-1n;
async function layout(client,expected){const result=await client.query(`SELECT to_regclass('${S}.sparse_layout') IS NOT NULL AS enabled`);if(!!result.rows[0].enabled!==expected)throw Error(expected?'Sparse row migration is required':'Sparse row layout requires REEDANCE_SPARSE_ROW_POSITIONS=1');if(expected){const v=await client.query(`SELECT version FROM ${S}.sparse_layout`);if(v.rows.length!==1||v.rows[0].version!==1)throw Error('Unsupported sparse row layout version')}}
function validPositions(rows,sparse){return rows.every((r,i)=>{if(!sparse)return r.position===i;try{const n=BigInt(r.position);return n>=0n&&(i===0||n>BigInt(rows[i-1].position))}catch{return false}})}
async function applySparse(client,{table,name,old,value,wasArray,equal}){
 let prefix=0,suffix=0;const before=wasArray?old:[];while(prefix<before.length&&prefix<value.length&&equal(before[prefix],value[prefix]))prefix++;while(suffix<before.length-prefix&&suffix<value.length-prefix&&equal(before[before.length-1-suffix],value[value.length-1-suffix]))suffix++;
 if(prefix===before.length&&prefix===value.length)return;
 const isOther=table==='other_records',params=isOther?[name]:[],where=isOther?' WHERE collection=$1':'';
 const original=wasArray?(await client.query(`SELECT position::text AS position FROM ${S}.${table}${where} ORDER BY ${table}.position`,params)).rows.map(r=>BigInt(r.position)):[];
 if(original.length!==before.length)throw Error('Sparse collection is inconsistent');
 const oldEnd=before.length-suffix,newEnd=value.length-suffix,removed=original.slice(prefix,oldEnd),count=newEnd-prefix;let positions=[];
 if(removed.length===count){positions=removed}else if(count){const left=prefix?original[prefix-1]:-1n,right=suffix?original[oldEnd]:MAX;
  if(!suffix&&left+STEP*BigInt(count)<MAX){for(let i=1;i<=count;i++)positions.push((prefix?left:BASE-STEP)+STEP*BigInt(i))}
  else if(!prefix&&right-STEP*BigInt(count)>=0n){for(let i=0;i<count;i++)positions.push(right-STEP*BigInt(count-i))}
  else {const gap=(right-left)/BigInt(count+1);if(gap>0n)for(let i=1;i<=count;i++)positions.push(left+gap*BigInt(i))}
 }
 let rebuild=positions.length!==count||positions.some(p=>p<0n||p>=MAX);if(rebuild){if(BASE+STEP*BigInt(value.length)>=MAX)throw Error('Sparse order key capacity exceeded');if(isOther)await client.query(`DELETE FROM ${S}.other_records WHERE collection=$1`,[name]);else await client.query(`DELETE FROM ${S}.${table}`);positions=value.map((_,i)=>BASE+STEP*BigInt(i));prefix=0;suffix=0}
 else if(removed.length!==count&&removed.length){if(isOther)await client.query(`DELETE FROM ${S}.other_records WHERE collection=$1 AND position=ANY($2::bigint[])`,[name,removed.map(String)]);else await client.query(`DELETE FROM ${S}.${table} WHERE position=ANY($1::bigint[])`,[removed.map(String)])}
 const end=value.length-suffix;let batch=[],size=0;
 async function flush(){if(!batch.length)return;const json=JSON.stringify(batch);if(isOther)await client.query(`INSERT INTO ${S}.other_records(collection,position,payload) SELECT $2,(v->>'position')::bigint,v->'payload' FROM jsonb_array_elements($1::jsonb) v ON CONFLICT(collection,position) DO UPDATE SET payload=EXCLUDED.payload`,[json,name]);else await client.query(`INSERT INTO ${S}.${table}(position,payload) SELECT (v->>'position')::bigint,v->'payload' FROM jsonb_array_elements($1::jsonb) v ON CONFLICT(position) DO UPDATE SET payload=EXCLUDED.payload`,[json]);batch=[];size=0}
 for(let i=prefix;i<end;i++){if(!rebuild&&removed.length===count&&equal(before[i],value[i]))continue;const entry={position:String(positions[i-prefix]),payload:value[i]},bytes=Buffer.byteLength(JSON.stringify(entry));if(batch.length&&(batch.length>=200||size+bytes>1048576))await flush();batch.push(entry);size+=bytes}await flush();
}
module.exports={layout,validPositions,applySparse,BASE,STEP};
