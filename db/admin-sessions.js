// Only token digests are stored. Experimental backend; login rate limits are
// still process-local and this does not make multi-instance deployment safe.
const SCHEMA='reedance_panel_experimental';
async function createAdminSessionTables(client){
 await client.query(`CREATE TABLE IF NOT EXISTS ${SCHEMA}.admin_sessions (token_hash text PRIMARY KEY, user_id text NOT NULL, credential_hash text NOT NULL, expires_ms bigint NOT NULL)`);
 await client.query(`CREATE TABLE IF NOT EXISTS ${SCHEMA}.admin_login_rates (ip_hash text PRIMARY KEY, attempts integer NOT NULL, expires_ms bigint NOT NULL)`);
 await client.query(`CREATE INDEX IF NOT EXISTS admin_login_rates_expiry_idx ON ${SCHEMA}.admin_login_rates (expires_ms)`);
 await client.query(`CREATE INDEX IF NOT EXISTS admin_sessions_expiry_idx ON ${SCHEMA}.admin_sessions (expires_ms)`);
 await client.query(`CREATE INDEX IF NOT EXISTS admin_sessions_user_idx ON ${SCHEMA}.admin_sessions (user_id)`);
}
async function migrateAdminSessions(client){await client.query('BEGIN');try{await createAdminSessionTables(client);await client.query(`SELECT token_hash,user_id,credential_hash,expires_ms FROM ${SCHEMA}.admin_sessions LIMIT 0`);await client.query(`SELECT ip_hash,attempts,expires_ms FROM ${SCHEMA}.admin_login_rates LIMIT 0`);await client.query('COMMIT')}catch(e){try{await client.query('ROLLBACK')}catch{}throw e}}
function createPgAdminSessions(pool){return {
 async check(){await pool.query(`SELECT token_hash,user_id,credential_hash,expires_ms FROM ${SCHEMA}.admin_sessions LIMIT 0`);await pool.query(`SELECT ip_hash,attempts,expires_ms FROM ${SCHEMA}.admin_login_rates LIMIT 0`)},
 async attempt(ipHash,now){await pool.query(`DELETE FROM ${SCHEMA}.admin_login_rates WHERE expires_ms <= $1`,[now]);const r=await pool.query(`INSERT INTO ${SCHEMA}.admin_login_rates (ip_hash,attempts,expires_ms) VALUES ($1,1,$2::bigint+900000) ON CONFLICT(ip_hash) DO UPDATE SET attempts=CASE WHEN ${SCHEMA}.admin_login_rates.expires_ms <= $2::bigint THEN 1 ELSE LEAST(${SCHEMA}.admin_login_rates.attempts+1,11) END, expires_ms=CASE WHEN ${SCHEMA}.admin_login_rates.expires_ms <= $2::bigint THEN $2::bigint+900000 ELSE ${SCHEMA}.admin_login_rates.expires_ms END RETURNING attempts`,[ipHash,now]);return r.rows[0].attempts<=10},
 async clearAttempts(ipHash){await pool.query(`DELETE FROM ${SCHEMA}.admin_login_rates WHERE ip_hash=$1`,[ipHash])},
 async put(key,session){await pool.query(`INSERT INTO ${SCHEMA}.admin_sessions (token_hash,user_id,credential_hash,expires_ms) VALUES ($1,$2,$3,$4)`,[key,session.userId,session.credentialHash,session.expires])},
 async get(key,now){const r=await pool.query(`SELECT user_id,credential_hash,expires_ms FROM ${SCHEMA}.admin_sessions WHERE token_hash=$1 AND expires_ms>$2`,[key,now]);return r.rows.length?{userId:r.rows[0].user_id,credentialHash:r.rows[0].credential_hash,expires:Number(r.rows[0].expires_ms)}:null},
 async delete(key){await pool.query(`DELETE FROM ${SCHEMA}.admin_sessions WHERE token_hash=$1`,[key])},
 async revokeUser(user){await pool.query(`DELETE FROM ${SCHEMA}.admin_sessions WHERE user_id=$1`,[user])},
 async prune(now){await pool.query(`DELETE FROM ${SCHEMA}.admin_sessions WHERE expires_ms <= $1`,[now]);await pool.query(`DELETE FROM ${SCHEMA}.admin_login_rates WHERE expires_ms <= $1`,[now])}
}}
module.exports={createAdminSessionTables,migrateAdminSessions,createPgAdminSessions};
