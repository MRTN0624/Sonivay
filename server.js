import { readConfig } from './server/config.js';
import { createApp } from './server/app.js';
import { createPool } from './server/database/pool.js';
import { createRepository } from './server/database/repository.js';
import { createAuth } from './server/auth.js';
const config=readConfig();
const pool=createPool();
try {
    await pool.query("SELECT conversation_id FROM direct_conversations LIMIT 1");
    const {server,wss}=createApp(config,createRepository(pool),createAuth(pool));
    server.on('error',async error=>{console.error(error.message);await pool.end();process.exitCode=1;});
    server.listen(config.port,config.host,()=>console.log(`Sonivay: http://localhost:${config.port}`));
    let closing=false;
    function stop(){if(closing)return;closing=true;for(const ws of wss.clients)ws.terminate();wss.close();server.close(async()=>{await pool.end();});}
    process.on('SIGINT',stop);process.on('SIGTERM',stop);
} catch(error){console.error('No se pudo iniciar:',error.message);await pool.end();process.exitCode=1;}
