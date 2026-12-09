// Row-store-only query. A REPEATABLE READ snapshot ties target, revision and
// comment page together. No private fields are returned to callers.
const S='reedance_panel_rows';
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
 const result=await c.query(`WITH RECURSIVE visible AS (
 SELECT c.payload, 0 AS depth FROM ${S}.comments c
 WHERE c.payload->>'targetId'=$1 AND c.payload->>'status'='approved'
 AND COALESCE(c.payload->>'parentId','')='' AND c.payload->>'id' IS NOT NULL
 AND NOT EXISTS (SELECT 1 FROM ${S}.comments n WHERE n.payload->>'id'=c.payload->>'id' AND n.position>c.position)
 UNION ALL
 SELECT child.payload, v.depth+1 FROM visible v JOIN ${S}.comments child ON child.payload->>'parentId'=v.payload->>'id'
 WHERE v.depth<3 AND child.payload->>'targetId'=$1 AND child.payload->>'status'='approved' AND child.payload->>'id' IS NOT NULL
 AND NOT EXISTS (SELECT 1 FROM ${S}.comments n WHERE n.payload->>'id'=child.payload->>'id' AND n.position>child.position)
 ) SELECT v.payload,v.depth,COALESCE(NULLIF(u.payload->>'displayName',''),NULLIF(v.payload->>'authorNameSnapshot',''),'کاربر') AS author
 FROM visible v LEFT JOIN LATERAL (SELECT payload FROM ${S}.users WHERE payload->>'id'=v.payload->>'authorId' ORDER BY position DESC LIMIT 1) u ON true
 WHERE $2::boolean=false OR ((COALESCE(v.payload->>'createdAt','') COLLATE "C"),((v.payload->>'id') COLLATE "C")) > (($3::text COLLATE "C"),($4::text COLLATE "C"))
 ORDER BY COALESCE(v.payload->>'createdAt','') COLLATE "C",(v.payload->>'id') COLLATE "C" LIMIT $5`,[target,!!p.cursor,p.cursor?.time||'',p.cursor?.id||'',p.limit+1]);
 const hasNext=result.rows.length>p.limit,rows=result.rows.slice(0,p.limit);const items=rows.map(({payload:x,depth,author})=>({id:x.id,parentId:x.parentId||null,depth,text:x.text,createdAt:x.createdAt,updatedAt:x.updatedAt||x.createdAt,author,authorKind:x.authorKind==='admin'?'admin':'user'}));let nextCursor=null;if(hasNext){const last=rows[rows.length-1].payload;nextCursor=Buffer.from(JSON.stringify({v:1,rev:revision,target,time:last.createdAt||'',id:last.id})).toString('base64url')}
 await c.query('COMMIT');return {items,nextCursor};
 }catch(e){try{await c.query('ROLLBACK')}catch{}throw e}}finally{c.release()}}
module.exports={publicCommentsPage};
