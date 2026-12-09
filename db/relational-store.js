// Transitional row-oriented store. Existing application logic still reconstructs
// a full snapshot, so this is NOT a finished scalable relational repository.
const {parseSnapshot}=require('./staging-import');
const S='reedance_panel_rows';
const dedicated={items:'content',users:'users',comments:'comments'};
function table(name){return dedicated[name]||'other_records'}
function stable(value){if(Array.isArray(value))return value.map(stable);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])]));return value}
const eq=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
async function readRows(c){
 const meta=await c.query(`SELECT revision FROM ${S}.metadata WHERE singleton=true`);if(meta.rows.length!==1)throw Error('Row metadata missing');
 const props=await c.query(`SELECT key,payload FROM ${S}.properties ORDER BY key`);
 const lists=await c.query(`SELECT name,record_count FROM ${S}.collections ORDER BY name`);
 const entries=props.rows.map(x=>[x.key,x.payload]);
 for(const [name,t] of Object.entries(dedicated)){if(!lists.rows.some(row=>row.name===name)){const count=await c.query(`SELECT count(*)::integer AS n FROM ${S}.${t}`);if(count.rows[0].n!==0)throw Error('Orphan rows in '+name)}}
 for(const {name,record_count} of lists.rows){const t=table(name);const r=t==='other_records'?await c.query(`SELECT position,payload FROM ${S}.other_records WHERE collection=$1 ORDER BY position`,[name]):await c.query(`SELECT position,payload FROM ${S}.${t} ORDER BY position`);if(r.rows.length!==record_count||r.rows.some((row,i)=>row.position!==i)||entries.some(([k])=>k===name))throw Error('Row store is inconsistent');entries.push([name,r.rows.map(x=>x.payload)])}
 const data=Object.fromEntries(entries);if(!Array.isArray(data.items))throw Error('Row store has invalid content');return data;
}
async function writeRows(c,before,after,partial=false){
 if(!after||typeof after!=='object'||Array.isArray(after)||(!partial&&!Array.isArray(after.items)))throw Error('Invalid state');
 const keys=new Set([...Object.keys(before),...Object.keys(after)]);
 for(const name of keys){const exists=Object.hasOwn(after,name),was=Object.hasOwn(before,name),old=before[name],value=after[name],wasArray=was&&Array.isArray(old),isArray=exists&&Array.isArray(value),t=table(name);
  if(wasArray&&!isArray){if(t==='other_records')await c.query(`DELETE FROM ${S}.other_records WHERE collection=$1`,[name]);else await c.query(`DELETE FROM ${S}.${t}`);await c.query(`DELETE FROM ${S}.collections WHERE name=$1`,[name])}
  if(was&&!wasArray&&(!exists||isArray))await c.query(`DELETE FROM ${S}.properties WHERE key=$1`,[name]);
  if(!exists)continue;
  if(!isArray){if(!was||wasArray||!eq(old,value))await c.query(`INSERT INTO ${S}.properties (key,payload) VALUES ($1,$2::jsonb) ON CONFLICT(key) DO UPDATE SET payload=EXCLUDED.payload`,[name,JSON.stringify(value)]);continue}
  await c.query(`INSERT INTO ${S}.collections (name,record_count) VALUES ($1,$2) ON CONFLICT(name) DO UPDATE SET record_count=EXCLUDED.record_count`,[name,value.length]);
  if(wasArray&&old.length>value.length){if(t==='other_records')await c.query(`DELETE FROM ${S}.other_records WHERE collection=$1 AND position >= $2`,[name,value.length]);else await c.query(`DELETE FROM ${S}.${t} WHERE position >= $1`,[value.length])}
  for(let i=0;i<value.length;i++)if(!wasArray||i>=old.length||!eq(old[i],value[i])){if(t==='other_records')await c.query(`INSERT INTO ${S}.other_records(collection,position,payload) VALUES ($1,$2,$3::jsonb) ON CONFLICT(collection,position) DO UPDATE SET payload=EXCLUDED.payload`,[name,i,JSON.stringify(value[i])]);else await c.query(`INSERT INTO ${S}.${t}(position,payload) VALUES ($1,$2::jsonb) ON CONFLICT(position) DO UPDATE SET payload=EXCLUDED.payload`,[i,JSON.stringify(value[i])])}
 }
}
async function initializeRows(client,text){const source=parseSnapshot(text);await client.query('BEGIN');try{
 await client.query(`CREATE SCHEMA ${S}`);await client.query(`REVOKE ALL ON SCHEMA ${S} FROM PUBLIC`);
 await client.query(`CREATE TABLE ${S}.metadata(singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),revision bigint NOT NULL DEFAULT 0)`);await client.query(`INSERT INTO ${S}.metadata(singleton) VALUES (true)`);
 await client.query(`CREATE TABLE ${S}.properties(key text PRIMARY KEY,payload jsonb NOT NULL)`);await client.query(`CREATE TABLE ${S}.collections(name text PRIMARY KEY,record_count integer NOT NULL CHECK(record_count>=0))`);
 for(const t of ['content','users','comments'])await client.query(`CREATE TABLE ${S}.${t}(position integer PRIMARY KEY CHECK(position>=0),payload jsonb NOT NULL)`);
 await client.query(`CREATE TABLE ${S}.other_records(collection text NOT NULL REFERENCES ${S}.collections(name),position integer NOT NULL CHECK(position>=0),payload jsonb NOT NULL,PRIMARY KEY(collection,position))`);
 await client.query(`CREATE INDEX content_id_idx ON ${S}.content ((payload->>'id'))`);await client.query(`CREATE INDEX users_id_idx ON ${S}.users ((payload->>'id'))`);await client.query(`CREATE INDEX users_phone_idx ON ${S}.users ((payload->>'phone'))`);await client.query(`CREATE INDEX comments_target_status_idx ON ${S}.comments ((payload->>'targetId'),(payload->>'status'))`);await client.query(`CREATE INDEX comments_id_idx ON ${S}.comments ((payload->>'id'))`);await client.query(`CREATE INDEX comments_parent_idx ON ${S}.comments ((payload->>'parentId'),(payload->>'targetId'),(payload->>'status'))`);await client.query(`CREATE INDEX comments_public_page_idx ON ${S}.comments ((payload->>'targetId'),(payload->>'status'),(COALESCE(payload->>'createdAt','') COLLATE "C"),((payload->>'id') COLLATE "C"))`);
 await writeRows(client,{},source);if(!eq(source,await readRows(client)))throw Error('Row migration verification failed');await client.query('COMMIT');return {collections:Object.values(source).filter(Array.isArray).length};
 }catch(e){try{await client.query('ROLLBACK')}catch{}if(e.code==='42P06')throw Error('Row schema already exists; no data was overwritten');throw e}}
function createRowStore(pool){return {
 async publicCommentsPage(target,params){return require('./public-comments').publicCommentsPage(pool,target,params)},
 async read(){const c=await pool.connect();try{await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');try{const data=await readRows(c);await c.query('COMMIT');return data}catch(e){try{await c.query('ROLLBACK')}catch{}throw e}}finally{c.release()}},
 async mutate(fn){const c=await pool.connect();try{await c.query('BEGIN');try{const lock=await c.query(`SELECT revision FROM ${S}.metadata WHERE singleton=true FOR UPDATE`);if(lock.rows.length!==1)throw Error('Row metadata missing');const before=await readRows(c),after=structuredClone(before),result=await fn(after);await writeRows(c,before,after);await c.query(`UPDATE ${S}.metadata SET revision=revision+1 WHERE singleton=true`);await c.query('COMMIT');return result}catch(e){try{await c.query('ROLLBACK')}catch{}throw e}}finally{c.release()}},
 // Used only by the single-user premium grant; the callback cannot access other
 // collections. Global revision locking keeps this compatible with legacy writers.
 async mutateUserById(id,fn){if(typeof id!=='string'||!id)throw Error('Invalid user id');const c=await pool.connect();try{await c.query('BEGIN');try{const lock=await c.query(`SELECT revision FROM ${S}.metadata WHERE singleton=true FOR UPDATE`);if(lock.rows.length!==1)throw Error('Row metadata missing');const row=await c.query(`SELECT position,payload FROM ${S}.users WHERE payload->>'id'=$1 ORDER BY position LIMIT 1`,[id]);const before=row.rows[0],state={users:before?[structuredClone(before.payload)]:[]},result=await fn(state);if(Object.keys(state).some(k=>k!=='users')||!Array.isArray(state.users)||state.users.length!==(before?1:0)||(before&&state.users[0]?.id!==id))throw Error('Invalid targeted user mutation');if(before&&!eq(before.payload,state.users[0]))await c.query(`UPDATE ${S}.users SET payload=$1::jsonb WHERE position=$2`,[JSON.stringify(state.users[0]),before.position]);await c.query(`UPDATE ${S}.metadata SET revision=revision+1 WHERE singleton=true`);await c.query('COMMIT');return result}catch(e){try{await c.query('ROLLBACK')}catch{}throw e}}finally{c.release()}},
 // Explicitly scoped mutations preserve the same global revision lock as legacy
 // writers, but read only the named collections. This is not row-level concurrency.
 async mutateCollections(names,fn){if(!Array.isArray(names)||!names.length||names.some(n=>n!=='users')||new Set(names).size!==names.length)throw Error('Unsupported scoped mutation');const c=await pool.connect();try{await c.query('BEGIN');try{const lock=await c.query(`SELECT revision FROM ${S}.metadata WHERE singleton=true FOR UPDATE`);if(lock.rows.length!==1)throw Error('Row metadata missing');const before={};for(const name of names){const col=await c.query(`SELECT record_count FROM ${S}.collections WHERE name=$1`,[name]);const prop=await c.query(`SELECT payload FROM ${S}.properties WHERE key=$1`,[name]);if(col.rowCount&&prop.rowCount)throw Error('Row store is inconsistent');const rows=await c.query(`SELECT position,payload FROM ${S}.${table(name)} ORDER BY position`);if(col.rowCount){if(rows.rows.length!==col.rows[0].record_count||rows.rows.some((r,i)=>r.position!==i))throw Error('Row store is inconsistent');before[name]=rows.rows.map(r=>r.payload)}else{if(rows.rows.length)throw Error('Orphan rows in '+name);if(prop.rowCount)before[name]=prop.rows[0].payload}}const after=structuredClone(before),result=await fn(after);if(Object.keys(after).some(k=>!names.includes(k)))throw Error('Scoped mutation modified an unsupported collection');await writeRows(c,before,after,true);await c.query(`UPDATE ${S}.metadata SET revision=revision+1 WHERE singleton=true`);await c.query('COMMIT');return result}catch(e){try{await c.query('ROLLBACK')}catch{}throw e}}finally{c.release()}},
 async close(){await pool.end()}
}}
module.exports={initializeRows,createRowStore,readRows};
