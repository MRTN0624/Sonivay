import {randomBytes, scrypt, timingSafeEqual, createHash} from 'node:crypto';
import {promisify} from 'node:util';
const derive=promisify(scrypt);
export const digest=t=>createHash('sha256').update(t).digest('hex');
export async function hashPassword(password){const salt=randomBytes(16).toString('hex');return salt+':'+(await derive(password,salt,64)).toString('hex');}
export async function verifyPassword(password,hash){if(typeof hash!=='string'||! /^[a-f0-9]{32}:[a-f0-9]{128}$/.test(hash))return false;const [salt,key]=hash.split(':');return timingSafeEqual(Buffer.from(key,'hex'),await derive(password,salt,64));}
export function credentials(body){const username=typeof body?.username==='string'?body.username.trim().toLowerCase():'';const password=body?.password;return /^[a-z0-9_]{3,40}$/.test(username)&&typeof password==='string'&&password.length>=12&&password.length<=128?{username,password}:null;}
export function token(req){return /(?:^|;\s*)sonivay_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];}
export function createAuth(pool){return {
 async register({username,password}){const hash=await hashPassword(password);const r=await pool.query(`INSERT INTO users(username,password_hash) VALUES($1,$2) RETURNING id,username`,[username,hash]);return r.rows[0];},
 async login({username,password}){const r=await pool.query('SELECT id,username,password_hash FROM users WHERE username=$1',[username]);const u=r.rows[0];const valid=await verifyPassword(password,u?.password_hash||'00000000000000000000000000000000:'+ '00'.repeat(64));return u&&valid?{id:u.id,username:u.username}:null;},
 async issue(id){const t=randomBytes(32).toString('hex');await pool.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '7 days')",[digest(t),id]);return t;},
 async current(t){if(!t)return null;return (await pool.query('SELECT u.id,u.username FROM sessions s JOIN users u ON u.id=s.user_id WHERE token_hash=$1 AND expires_at>now()',[digest(t)])).rows[0]||null;},
 async revoke(t){if(t)await pool.query('DELETE FROM sessions WHERE token_hash=$1',[digest(t)]);}
};}
