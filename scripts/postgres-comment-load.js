// Disposable benchmark only. Never point this at an existing application database.
const {Pool}=require('pg');
const {performance}=require('node:perf_hooks');
const {initializeRows,createRowStore}=require('../db/relational-store');
const {PAGE_SQL}=require('../db/public-comments');
function config(env,args){
 if(args.join(' ')!=='--disposable --confirm-schema-removal')throw Error('Pass --disposable --confirm-schema-removal');
 const name=env.PGDATABASE;
 if(!name||!/^reedance_load_[a-z0-9_]{1,40}$/.test(name)||env.REEDANCE_LOAD_TEST_DATABASE!==name||!env.PGUSER)throw Error('Set PGUSER, PGDATABASE=reedance_load_<name> and REEDANCE_LOAD_TEST_DATABASE to the same disposable database');
 if(env.LOAD_SHAPE&& !['roots','threads'].includes(env.LOAD_SHAPE))throw Error('Invalid LOAD_SHAPE');
 function integer(key,fallback,min,max){const x=env[key]||String(fallback);if(!/^\d+$/.test(x)||Number(x)<min||Number(x)>max)throw Error('Invalid '+key);return Number(x)}
 return {rows:integer('LOAD_COMMENTS',5000,10,100000),requests:integer('LOAD_REQUESTS',100,1,10000),concurrency:integer('LOAD_CONCURRENCY',4,1,32),shape:env.LOAD_SHAPE||'roots',page:integer('LOAD_PAGE',1,1,100)};
}
async function run(){const cfg=config(process.env,process.argv.slice(2));const pool=new Pool({max:cfg.concurrency+1,connectionTimeoutMillis:5000});let created=false;try{
 const check=await pool.query("SELECT 1 FROM pg_namespace WHERE nspname='reedance_panel_rows'");if(check.rowCount)throw Error('Schema already exists; refusing to touch existing data');
 const c=await pool.connect();try{await initializeRows(c,JSON.stringify({items:[{id:'benchmark-song',type:'songs',status:'published'}],users:[],comments:[]}));created=true}finally{c.release()}
 await pool.query(`INSERT INTO reedance_panel_rows.comments(position,payload)
 SELECT i-1,jsonb_build_object('id',lpad(i::text,10,'0'),'targetId','benchmark-song','status',CASE WHEN i%5=0 THEN 'pending' ELSE 'approved' END,'text','synthetic only','createdAt',to_char(timestamp '2025-01-01' + (i * interval '1 second'),'YYYY-MM-DD"T"HH24:MI:SS"Z"')) || CASE WHEN $2::text='threads' AND (i-1)%4<>0 THEN jsonb_build_object('parentId',lpad((i-1)::text,10,'0')) ELSE '{}'::jsonb END FROM generate_series(1,$1::integer) i`,[cfg.rows,cfg.shape]);
 await pool.query("UPDATE reedance_panel_rows.collections SET record_count=$1 WHERE name='comments'",[cfg.rows]);await pool.query('ANALYZE reedance_panel_rows.comments');
 const store=createRowStore(pool),params=new URLSearchParams('targetId=benchmark-song&limit=20');for(let i=1;i<cfg.page;i++){const prior=await store.publicCommentsPage('benchmark-song',params);if(!prior.nextCursor)throw Error('Requested benchmark page exceeds visible fixtures');params.set('cursor',prior.nextCursor)}const decoded=params.has('cursor')?JSON.parse(Buffer.from(params.get('cursor'),'base64url').toString('utf8')):null;const durations=[];let next=0;const start=performance.now();
 async function worker(){for(;;){const n=next++;if(n>=cfg.requests)return;const t=performance.now(),page=await store.publicCommentsPage('benchmark-song',params);durations.push(performance.now()-t);if(page.error||page.items.length!==20||!page.nextCursor)throw Error('Unexpected page response')}}
 await Promise.all(Array.from({length:cfg.concurrency},worker));const elapsed=performance.now()-start;durations.sort((a,b)=>a-b);const pct=p=>Number(durations[Math.max(0,Math.ceil(durations.length*p)-1)].toFixed(2));
 const explain=await pool.query('EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) '+PAGE_SQL,['benchmark-song',!!decoded,decoded?.time||'',decoded?.id||'',21]);
 console.log(JSON.stringify({configuration:cfg,fixture:'one song; 80% approved; shape '+cfg.shape,elapsedMs:Number(elapsed.toFixed(2)),requestsPerSecond:Number((cfg.requests*1000/elapsed).toFixed(2)),latencyMs:{p50:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1)},clientRssBytes:process.memoryUsage().rss,pageQueryPlan:explain.rows[0]['QUERY PLAN'],warning:'Synthetic single-page test, not a production capacity benchmark; excludes HTTP, writes, authentication and server limits'},null,2));
 }finally{try{if(created)await pool.query('DROP SCHEMA reedance_panel_rows CASCADE')}finally{await pool.end()}}}
if(require.main===module)run().catch(e=>{console.error('Benchmark failed:',e.message);process.exitCode=1});
module.exports={config};
