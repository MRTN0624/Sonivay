import { WebSocketServer, WebSocket } from 'ws';
import {token} from './auth.js';
import { decode, TYPES } from '../public/js/protocol.js';
export function attachWebSocket(server, chat, config, auth, secure, events) {
    const wss = new WebSocketServer({noServer:true, maxPayload:config.maxPayload});
    server.on('upgrade',async(req,socket,head)=>{
        socket.on('error',()=>socket.destroy());
        try {if(!['/','/api/ws'].includes(req.url) || req.headers.origin!==(config.publicOrigin||`http://${req.headers.host}`)) throw Error('origin');
        if(wss.clients.size>=200)throw Error('capacity');
        const t=token(req),user=await auth.current(t);if(!user)throw Error('session');
        if(events)await events.start(deliverEvent,()=>{for(const ws of wss.clients)ws.close(1012);});
        if(socket.destroyed)return;
        wss.handleUpgrade(req,socket,head,ws=>{ws.sessionToken=t;ws.user=user;wss.emit('connection',ws);});
        }catch{socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');}
    });
    const timer=setInterval(()=>{for(const ws of wss.clients)auth.current(ws.sessionToken).then(u=>{if(!u)ws.close(1008);}).catch(()=>ws.close(1011));},30000);timer.unref();wss.on('close',()=>clearInterval(timer));
    const ready = new Set();
    let queue = Promise.resolve();
    let pending=0;
    function enqueue(task) { pending++; queue = queue.then(task).catch(error => console.error('Error de operación:',error.name)).finally(()=>pending--); }
    function send(ws,data) { if(ws.bufferedAmount>262144){ws.terminate();return;} if(ws.readyState===WebSocket.OPEN) ws.send(JSON.stringify(data),error=>{if(error) console.error(error.message);}); }
    async function broadcast(message){const recipients=await chat.recipients(message.conversationId);for(const client of ready)if(recipients.includes(client.user.id)){const user=await auth.current(client.sessionToken);if(user)send(client,message);else client.close(1008);}}
    function deliverEvent(mid){if(pending>=200){for(const ws of wss.clients)ws.close(1013);return;}enqueue(async()=>{try{const m=await chat.message(mid);if(m)await broadcast(m);}catch{for(const ws of wss.clients)ws.close(1012);}});}
    function failure(ws) { send(ws,{type:TYPES.ERROR,code:'STORAGE_ERROR',message:'No se pudo completar la operación de almacenamiento.'}); }
    wss.on('connection',ws=>{
        const id=ws.user.id;
        let count=0, windowStart=Date.now();
        if(pending>=200){ws.close(1013);return;}
        ws.on('error',error=>console.error(error.message));
        ws.on('close',()=>{ready.delete(ws);if(events&&wss.clients.size===0)void events.stop().catch(()=>{});});
        enqueue(async()=>{
            try {
                if(ws.readyState!==WebSocket.OPEN) return;
                
                
                if(ws.readyState!==WebSocket.OPEN) {return;}
                send(ws,{type:TYPES.IDENTITY,id});

                ready.add(ws);
            } catch(error) {console.error(error.message);failure(ws);ws.close(1011);}
        });
        ws.on('message',(raw,isBinary)=>{
            if(Date.now()-windowStart>=10000){count=0;windowStart=Date.now();}
            if(++count>30||pending>=200){ready.delete(ws);ws.close(1008);return;}
            enqueue(async()=>{
            if(!ready.has(ws)||ws.readyState!==WebSocket.OPEN) return;
            try {
                const user=await auth.current(ws.sessionToken);if(!user){ws.close(1008);return;}
                const message=isBinary?null:await chat.receive(user,decode(raw.toString()));
                if(!message) {send(ws,{type:TYPES.ERROR,code:'INVALID_MESSAGE',message:'Mensaje no válido.'});return;}
                if(!events)await broadcast(message);
            } catch(error) {console.error(error.message);failure(ws);}
        });});
    });
    return wss;
}
