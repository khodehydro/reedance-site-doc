// Transitional, single-process experimental store. It does NOT provide a
// scalable relational model or transactional filesystem writes.
const {parseSnapshot}=require('./staging-import');
const {createAdminSessionTables}=require('./admin-sessions');
const {createPhoneTables}=require('./phone-auth');
const SCHEMA='reedance_panel_experimental';
async function initialize(client,text){
 const data=parseSnapshot(text);
 await client.query('BEGIN');
 try{
  await client.query(`CREATE SCHEMA ${SCHEMA}`);
  await client.query(`REVOKE ALL ON SCHEMA ${SCHEMA} FROM PUBLIC`);
  await client.query(`CREATE TABLE ${SCHEMA}.state (singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton), payload jsonb NOT NULL, revision bigint NOT NULL DEFAULT 0 CHECK (revision >= 0))`);
  await createAdminSessionTables(client);
  await createPhoneTables(client);
  await client.query(`INSERT INTO ${SCHEMA}.state (singleton,payload) VALUES (true,$1::jsonb)`,[JSON.stringify(data)]);
  const result=await client.query(`SELECT payload FROM ${SCHEMA}.state WHERE singleton = true`);
  if(!result.rows[0] || JSON.stringify(sortKeys(result.rows[0].payload))!==JSON.stringify(sortKeys(data)))throw Error('Initial state verification failed');
  await client.query('COMMIT');
 }catch(e){try{await client.query('ROLLBACK')}catch{}if(e.code==='42P06')throw Error('Experimental schema already exists; no data was overwritten');throw e}
}
function sortKeys(value){if(Array.isArray(value))return value.map(sortKeys);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,sortKeys(value[k])]));return value}
function state(result){if(result.rows.length!==1)throw Error('Experimental PostgreSQL state is missing');const value=result.rows[0].payload;if(!value||typeof value!=='object'||Array.isArray(value)||!Array.isArray(value.items))throw Error('Experimental PostgreSQL state is invalid');return value}
function createSnapshotStore(pool){
 return {
  async read(){return state(await pool.query(`SELECT payload FROM ${SCHEMA}.state WHERE singleton = true`))},
  async mutate(fn){const client=await pool.connect();try{await client.query('BEGIN');try{const db=state(await client.query(`SELECT payload FROM ${SCHEMA}.state WHERE singleton = true FOR UPDATE`));const result=await fn(db);await client.query(`UPDATE ${SCHEMA}.state SET payload=$1::jsonb, revision=revision+1 WHERE singleton = true`,[JSON.stringify(db)]);await client.query('COMMIT');return result}catch(e){try{await client.query('ROLLBACK')}catch{}throw e}}finally{client.release()}},
  async close(){await pool.end()}
 };
}
module.exports={initialize,createSnapshotStore};
