import express from 'express';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createChatService, validId } from './chat-service.js';
import { attachWebSocket } from './websocket.js';
import { credentials,token } from './auth.js';
export function createApp(config, repository, auth, events) {
 const app=express(); const server=createServer(app);
 const secure=process.env.NODE_ENV==='production';
 const origin=config.publicOrigin;
 if(secure && !origin)throw new Error('Configura PUBLIC_ORIGIN en producción');
 const cookie={httpOnly:true,sameSite:'strict',secure,path:'/'};
 const attempts=new Map();
 app.disable('x-powered-by');
 app.use((req,res,next)=>{if(process.env.VERCEL&&req.url.startsWith('/api/ws?')){const u=new URL(req.url,'http://localhost');const path=u.searchParams.get('__route');if(path&&/^(auth\/(register|login|logout)|users(\/me)?|conversations(\/[0-9]+\/messages)?)$/.test(path)){u.searchParams.delete('__route');req.url='/api/'+path+(u.searchParams.size?'?'+u.searchParams.toString():'');}}next();});
 app.use((req,res,next)=>{res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"});if(secure)res.set('Strict-Transport-Security','max-age=31536000');next();});
 app.use('/api',express.json({limit:'8kb'}));
 app.use('/api',(req,res,next)=>{res.set('Cache-Control','no-store');if(req.method==='POST' && (!req.is('application/json') || (req.headers.origin && req.headers.origin!==(origin||`http://${req.headers.host}`))))return res.sendStatus(403);next();});
 const wss=attachWebSocket(server,createChatService(repository,config.historyLimit),config,auth,secure,events);
 for(const action of ['register','login']) app.post('/api/auth/'+action,async(req,res)=>{
  const key=req.socket.remoteAddress;const now=Date.now();for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);const a=attempts.get(key)||{count:0,until:now+60000};if(!attempts.has(key)&&attempts.size>=10000)return res.sendStatus(429);attempts.set(key,a);if(++a.count>10)return res.status(429).json({error:'Demasiados intentos.'});
  const input=credentials(req.body);if(!input)return res.status(400).json({error:'Usuario: 3–40 letras ASCII, números o _. Contraseña: 12–128 caracteres.'});
  try {const user=await auth[action](input);if(!user)return res.status(401).json({error:'Credenciales incorrectas.'});const old=token(req);await auth.revoke(old);for(const ws of wss.clients)if(old&&ws.sessionToken===old)ws.close(1008);const t=await auth.issue(user.id);res.cookie('sonivay_session',t,{...cookie,maxAge:604800000}).status(action==='register'?201:200).json(user);}catch(e){if(e.code==='23505')return res.status(409).json({error:'Usuario no disponible.'});throw e;}
 });
 app.post('/api/auth/logout',async(req,res)=>{const t=token(req);await auth.revoke(t);for(const ws of wss.clients)if(t&&ws.sessionToken===t)ws.close(1008);res.clearCookie('sonivay_session',cookie).json({ok:true});});
 app.get('/api/users/me',async(req,res)=>{const user=await auth.current(token(req));if(!user)return res.sendStatus(401);res.json(user);});
 app.use('/api',async(req,res,next)=>{req.user=await auth.current(token(req));if(!req.user)return res.sendStatus(401);next();});
 app.get('/api/users',async(req,res)=>{const q=typeof req.query.q==='string'?req.query.q.trim().toLowerCase():'';if(!/^[a-z0-9_]{1,40}$/.test(q))return res.json([]);res.json(await repository.search(req.user.id,q));});
 app.get('/api/conversations',async(req,res)=>res.json(await repository.list(req.user.id)));
 app.post('/api/conversations',async(req,res)=>{if(!validId(req.body?.userId))return res.sendStatus(400);const c=await repository.open(req.user.id,req.body.userId);if(!c)return res.sendStatus(404);res.json(c);});
 app.get('/api/conversations/:id/messages',async(req,res)=>{const id=Number(req.params.id);if(!validId(id))return res.sendStatus(400);const history=await repository.history(req.user.id,id,config.historyLimit);if(!history)return res.sendStatus(404);res.json(history);});
 app.use(express.static(fileURLToPath(new URL('../public/',import.meta.url))));
 app.use((err,req,res,next)=>{console.error('Error HTTP:',err.code||err.name);res.status([400,413,415].includes(err.status)?err.status:500).json({error:'No se pudo completar la operación.'});});
 return {server,wss};
}
