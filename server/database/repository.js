export function createRepository(pool) {
 return {
  async search(id,q){return (await pool.query("SELECT id,username FROM users WHERE id<>$1 AND password_hash IS NOT NULL AND username LIKE $2 ORDER BY username LIMIT 30",[id,q+'%'])).rows;},
  async list(id){return (await pool.query(`SELECT d.conversation_id AS id,u.username FROM direct_conversations d JOIN users u ON u.id=CASE WHEN d.user_low=$1 THEN d.user_high ELSE d.user_low END WHERE $1 IN(d.user_low,d.user_high) ORDER BY u.username`,[id])).rows;},
  async open(id,other){
   if(id===other)return null;
   const low=Math.min(id,other),high=Math.max(id,other),client=await pool.connect();
   try{await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock($1,$2)',[low,high]);
    const existing=await client.query('SELECT conversation_id AS id FROM direct_conversations WHERE user_low=$1 AND user_high=$2',[low,high]);
    if(existing.rowCount){await client.query('COMMIT');return existing.rows[0];}
    const target=await client.query('SELECT id FROM users WHERE id=$1 AND password_hash IS NOT NULL',[other]);
    if(!target.rowCount){await client.query('ROLLBACK');return null;}
    const {rows:[c]}=await client.query('INSERT INTO conversations(slug) VALUES($1) RETURNING id',[`direct:${low}:${high}`]);
    await client.query('INSERT INTO direct_conversations VALUES($1,$2,$3)',[c.id,low,high]);
    await client.query('INSERT INTO participants VALUES($1,$2),($1,$3)',[c.id,low,high]);await client.query('COMMIT');return c;
   }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  },
  async history(id,cid,limit){
   const allowed=await pool.query('SELECT 1 FROM direct_conversations WHERE conversation_id=$1 AND $2 IN(user_low,user_high)',[cid,id]);if(!allowed.rowCount)return null;
   return (await pool.query(`SELECT * FROM (SELECT id::text AS "messageId",sender_id AS id,conversation_id AS "conversationId",username,content,created_at AS "createdAt" FROM messages WHERE conversation_id=$1 ORDER BY messages.id DESC LIMIT $2) recent ORDER BY "messageId"::bigint`,[cid,limit])).rows.map(r=>({type:'message',...r}));
  },
  async save(id,input){const r=await pool.query(`WITH saved AS (INSERT INTO messages(conversation_id,sender_id,username,content) SELECT conversation_id,$1,$3,$4 FROM direct_conversations WHERE conversation_id=$2 AND $1 IN(user_low,user_high) RETURNING id::text AS "messageId",sender_id AS id,conversation_id AS "conversationId",username,content,created_at AS "createdAt") SELECT saved.*, pg_notify('sonivay_messages',"messageId") FROM saved`,[id,input.conversationId,input.username,input.content]);if(!r.rowCount)return null;const {pg_notify,...message}=r.rows[0];return {type:'message',...message};},
  async message(mid){const r=await pool.query(`SELECT id::text AS "messageId",sender_id AS id,conversation_id AS "conversationId",username,content,created_at AS "createdAt" FROM messages WHERE id=$1`,[mid]);return r.rowCount?{type:'message',...r.rows[0]}:null;},
  async recipients(cid){const r=await pool.query('SELECT user_low,user_high FROM direct_conversations WHERE conversation_id=$1',[cid]);return r.rowCount?[r.rows[0].user_low,r.rows[0].user_high]:[];}
 };
}
