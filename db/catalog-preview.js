// Offline, immutable preview built from reedance_import_stage. Not a live API store.
const crypto = require('node:crypto');
const {readStage} = require('./staging-import');
const {projectCatalog} = require('../catalog-projection');
const SCHEMA = 'reedance_catalog_preview';
const CURSOR = /^([a-f0-9]{64})\.([1-9]\d{0,14})$/;

async function createCatalogPreview(client) {
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ');
  try {
    const db = await readStage(client);
    const items = projectCatalog(db);
    const version = crypto.createHash('sha256').update(JSON.stringify(items)).digest('hex');
    // Refuse an existing schema, including one owned by somebody else.
    await client.query(`CREATE SCHEMA ${SCHEMA}`);
    await client.query(`REVOKE ALL ON SCHEMA ${SCHEMA} FROM PUBLIC`);
    await client.query(`CREATE TABLE ${SCHEMA}.metadata (singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton), catalog_hash text NOT NULL, item_count integer NOT NULL CHECK (item_count >= 0))`);
    await client.query(`CREATE TABLE ${SCHEMA}.items (position integer PRIMARY KEY CHECK (position >= 0), payload jsonb NOT NULL)`);
    await client.query(`INSERT INTO ${SCHEMA}.metadata (singleton,catalog_hash,item_count) VALUES (true,$1,$2)`, [version,items.length]);
    for (let start=0; start<items.length; start+=200) {
      const args=[];
      const values=items.slice(start,start+200).map((item,i)=>{const n=args.length;args.push(start+i,JSON.stringify(item));return `($${n+1},$${n+2}::jsonb)`});
      await client.query(`INSERT INTO ${SCHEMA}.items (position,payload) VALUES ${values.join(',')}`,args);
    }
    const check = await client.query(`SELECT count(*)::integer AS count FROM ${SCHEMA}.items`);
    if (check.rows[0].count !== items.length) throw Error('Preview item count mismatch');
    await client.query('COMMIT');
    return {items:items.length,version};
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    if (error.code === '42P06') throw Error('Preview schema already exists; no data was overwritten');
    throw error;
  }
}

// One SQL statement returns revision and page from one database snapshot.
async function readCatalogPage(client,{limit,cursor}={}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw Error('limit must be an integer from 1 to 100');
  let match;
  if (cursor !== undefined) {
    if (typeof cursor !== 'string' || !(match=CURSOR.exec(cursor))) throw Error('Invalid cursor');
    if (!Number.isSafeInteger(Number(match[2]))) throw Error('Invalid cursor');
  }
  const offset = match ? Number(match[2]) : 0;
  const result = await client.query(`SELECT m.catalog_hash,m.item_count,p.position,p.payload FROM ${SCHEMA}.metadata m LEFT JOIN LATERAL (SELECT position,payload FROM ${SCHEMA}.items WHERE position >= $1 ORDER BY position LIMIT $2) p ON true WHERE m.singleton = true ORDER BY p.position`,[offset,limit]);
  if (!result.rows.length) throw Error('Preview metadata missing');
  const {catalog_hash:version,item_count:count}=result.rows[0];
  if (match && match[1] !== version) {const error=Error('Catalog changed; restart pagination');error.code='CATALOG_CHANGED';throw error}
  if (match && offset >= count) throw Error('Invalid cursor');
  const rows=result.rows.filter(row=>row.position !== null);
  // Detect damaged or incomplete staging data rather than silently skipping it.
  if (rows.length !== Math.min(limit,Math.max(0,count-offset)) || rows.some((row,i)=>row.position !== offset+i)) throw Error('Preview data is incomplete');
  const nextOffset=offset+rows.length;
  return {catalogVersion:1,items:rows.map(row=>row.payload),nextCursor:nextOffset<count?`${version}.${nextOffset}`:null};
}
module.exports={createCatalogPreview,readCatalogPage};
