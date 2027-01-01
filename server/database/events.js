// A dedicated session connection is required (not transaction pooling).
import pg from 'pg';
export function createEvents(url) {
 let client, starting, handler, lost;
 return {
  async start(onMessage,onLost) {
   handler=onMessage;lost=onLost;
   if(starting)return starting;
   const c=new pg.Client({connectionString:url,connectionTimeoutMillis:5000,keepAlive:true});client=c;
   const fail=()=>{if(client!==c)return;client=null;starting=null;void c.end().catch(()=>{});lost();};
   c.on('error',fail);c.on('end',fail);
   c.on('notification',n=>{if(n.channel==='sonivay_messages'&&/^\d+$/.test(n.payload))handler(n.payload);});
   starting=(async()=>{try{await c.connect();await c.query('LISTEN sonivay_messages');if(client!==c)throw Error('Listener disconnected');}catch(e){fail();throw e;}})();
   return starting;
  },
  async stop(){const c=client;client=null;starting=null;if(c)await c.end();}
 };
}
