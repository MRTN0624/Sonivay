import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {WebSocket} from 'ws';
import {createPool} from '../server/database/pool.js';
import {createRepository} from '../server/database/repository.js';
import {createAuth} from '../server/auth.js';
import {createApp} from '../server/app.js';
test('register, session, authenticated socket, logout', {timeout:30000},async()=>{
 assert.ok(process.env.TEST_DATABASE_URL && process.env.TEST_DATABASE_URL!==process.env.DATABASE_URL,'Usa una base exclusiva de pruebas');
 const pool=createPool({DATABASE_URL:process.env.TEST_DATABASE_URL});let server,wss,ws;
 try{await pool.query(await readFile(new URL('../server/database/schema.sql',import.meta.url),'utf8'));
 ({server,wss}=createApp({historyLimit:200,maxPayload:16384},createRepository(pool),createAuth(pool)));server.listen(0,'127.0.0.1');await once(server,'listening');const base=`http://127.0.0.1:${server.address().port}`;
 const username='test_'+randomBytes(8).toString('hex');const post=(path,body,cookie)=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)});
 assert.equal((await fetch(base+'/api/users/me')).status,401);
 const r=await post('/api/auth/register',{username,password:'test-password-123'});assert.equal(r.status,201);const user=await r.json();const cookie=r.headers.get('set-cookie').split(';')[0];
 assert.equal((await (await fetch(base+'/api/users/me',{headers:{cookie}})).json()).id,user.id);
 ws=new WebSocket(base.replace('http','ws'),{headers:{cookie,origin:base}});const identity=once(ws,'message');await once(ws,'open');assert.equal(JSON.parse((await identity)[0]).id,user.id);
 const register=async()=>{const r=await post('/api/auth/register',{username:'test_'+randomBytes(8).toString('hex'),password:'test-password-123'});assert.equal(r.status,201);return {user:await r.json(),cookie:r.headers.get('set-cookie').split(';')[0]};};
 const b=await register(),c=await register();const opened=await post('/api/conversations',{userId:b.user.id},cookie);assert.equal(opened.status,200);const {id}=await opened.json();
 assert.equal((await (await post('/api/conversations',{userId:user.id},b.cookie)).json()).id,id);
 const path='/api/conversations/'+id+'/messages';assert.equal((await fetch(base+path,{headers:{cookie:c.cookie}})).status,404);
 const incoming=once(ws,'message');ws.send(JSON.stringify({type:'message',conversationId:id,content:'private test'}));assert.equal(JSON.parse((await incoming)[0]).content,'private test');
 const history=await (await fetch(base+path,{headers:{cookie:b.cookie}})).json();assert.equal(history.at(-1).content,'private test');
 assert.equal((await post('/api/auth/logout',{},cookie)).status,200);assert.equal((await fetch(base+'/api/users/me',{headers:{cookie}})).status,401);
 }finally{ws?.terminate();if(wss)await new Promise(r=>wss.close(r));if(server)await new Promise(r=>server.close(r));await pool.end();}
});
