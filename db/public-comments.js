// Row-store-only query. A REPEATABLE READ snapshot ties target, revision and
// comment page together. No private fields are returned to callers.
const S='reedance_panel_rows';
const PAGE_SQL=`SELECT c.payload, chain.depth, COALESCE(NULLIF(u.payload->>'displayName',''),NULLIF(c.payload->>'authorNameSnapshot',''),'کاربر') AS author
 FROM ${S}.comments c
 JOIN LATERAL (
  WITH RECURSIVE ancestors AS (
   SELECT c.payload, 0 AS depth, ARRAY[c.payload->>'id'] AS visited
   UNION ALL
   SELECT parent.payload, a.depth+1, a.visited || (parent.payload->>'id')
   FROM ancestors a JOIN ${S}.comments parent ON parent.payload->>'id'=a.payload->>'parentId'
   WHERE a.depth<3 AND parent.payload->>'targetId'=$1 AND parent.payload->>'status'='approved'
   AND NOT (parent.payload->>'id'=ANY(a.visited))
   AND NOT EXISTS (SELECT 1 FROM ${S}.comments n WHERE n.payload->>'id'=parent.payload->>'id' AND n.position>parent.position)
  ) SELECT depth FROM ancestors WHERE COALESCE(payload->>'parentId','')='' LIMIT 1
 ) chain ON true
 LEFT JOIN LATERAL (SELECT payload FROM ${S}.users WHERE payload->>'id'=c.payload->>'authorId' ORDER BY position DESC LIMIT 1) u ON true
 WHERE c.payload->>'targetId'=$1 AND c.payload->>'status'='approved' AND c.payload->>'id' IS NOT NULL
 AND NOT EXISTS (SELECT 1 FROM ${S}.comments n WHERE n.payload->>'id'=c.payload->>'id' AND n.position>c.position)
 AND ($2::boolean=false OR ((COALESCE(c.payload->>'createdAt','') COLLATE "C"),((c.payload->>'id') COLLATE "C")) > (($3::text COLLATE "C"),($4::text COLLATE "C")))
 ORDER BY COALESCE(c.payload->>'createdAt','') COLLATE "C",(c.payload->>'id') COLLATE "C" LIMIT $5`;
function paramsOf(params,target){
 const limits=params.getAll('limit'),cursors=params.getAll('cursor');
 if(limits.length!==1||params.getAll('targetId').length!==1||cursors.length>1||!/^[1-9]\d{0,2}$/.test(limits[0])||Number(limits[0])>100)return {status:400,error:'حد صفحه باید عددی از ۱ تا ۱۰۰ باشد'};
 let cursor=null;
 if(cursors.length){try{if(cursors[0].length>1024||!/^[A-Za-z0-9_-]+$/.test(cursors[0]))throw Error();cursor=JSON.parse(Buffer.from(cursors[0],'base64url').toString('utf8'));if(!cursor||cursor.v!==1||typeof cursor.rev!=='string'||!/^\d+$/.test(cursor.rev)||cursor.target!==target||typeof cursor.time!=='string'||cursor.time.length>100||typeof cursor.id!=='string'||!cursor.id||cursor.id.length>200)throw Error()}catch{return {status:409,error:'نشانگر معتبر نیست؛ از صفحه اول شروع کنید'}}}
 return {limit:Number(limits[0]),cursor};
}
async function publicCommentsPage(pool,target,params){const p=paramsOf(params,target);if(p.error)return p;const c=await pool.connect();try{await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');try{
 const meta=await c.query(`SELECT revision::text AS revision FROM ${S}.metadata WHERE singleton=true`);if(meta.rows.length!==1)throw Error('Row metadata missing');const revision=meta.rows[0].revision;
 const targetResult=await c.query(`SELECT EXISTS(SELECT 1 FROM ${S}.content WHERE payload->>'id'=$1 AND payload->>'type' IN ('songs','lessons') AND payload->>'status'='published' UNION ALL SELECT 1 FROM ${S}.other_records WHERE collection='readyContent' AND payload->>'id'=$1 AND payload->>'kind' IN ('song','reetalk') AND payload->>'status'='published') AS ok`,[target]);
 if(!targetResult.rows[0].ok){await c.query('COMMIT');return {status:404,error:'محتوا پیدا نشد'}}
 if(p.cursor&&p.cursor.rev!==revision){await c.query('COMMIT');return {status:409,error:'کامنت‌ها تغییر کرده‌اند؛ از صفحه اول شروع کنید'}}
 const result=await c.query(PAGE_SQL,[target,!!p.cursor,p.cursor?.time||'',p.cursor?.id||'',p.limit+1]);
 const hasNext=result.rows.length>p.limit,rows=result.rows.slice(0,p.limit);const items=rows.map(({payload:x,depth,author})=>({id:x.id,parentId:x.parentId||null,depth,text:x.text,createdAt:x.createdAt,updatedAt:x.updatedAt||x.createdAt,author,authorKind:x.authorKind==='admin'?'admin':'user'}));let nextCursor=null;if(hasNext){const last=rows[rows.length-1].payload;nextCursor=Buffer.from(JSON.stringify({v:1,rev:revision,target,time:last.createdAt||'',id:last.id})).toString('base64url')}
 await c.query('COMMIT');return {items,nextCursor};
 }catch(e){try{await c.query('ROLLBACK')}catch{}throw e}}finally{c.release()}}
module.exports={publicCommentsPage,PAGE_SQL};
