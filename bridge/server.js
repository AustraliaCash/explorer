"use strict";
// Minimal WebSocket-to-Electrum TCP transport adapter. It does not implement RPC,
// cache chain data, or hold wallet credentials. ElectrumX remains the data source.
const net=require("node:net");
const {WebSocketServer,WebSocket}=require("ws");
const HOST=process.env.ELECTRUM_HOST||"127.0.0.1";
const PORT=Number(process.env.ELECTRUM_PORT||50001);
const LISTEN=process.env.WS_HOST||"127.0.0.1";
const WS_PORT=Number(process.env.WS_PORT||8765);
const PATH=process.env.WS_PATH||"/electrum";
const ORIGINS=(process.env.ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);
const MAX_CONNECTIONS=Number(process.env.MAX_CONNECTIONS||100);
const MAX_MESSAGE=64*1024;
const ALLOWED=new Set([
 "server.version","server.features","server.ping",
 "blockchain.headers.subscribe","blockchain.block.header","blockchain.block.headers",
 "blockchain.scripthash.subscribe","blockchain.scripthash.get_balance",
 "blockchain.scripthash.get_history","blockchain.scripthash.get_mempool",
 "blockchain.scripthash.listunspent",
 "blockchain.transaction.get","blockchain.transaction.get_height",
 "blockchain.transaction.get_merkle"
]);
let clients=0;
const wss=new WebSocketServer({host:LISTEN,port:WS_PORT,path:PATH,maxPayload:MAX_MESSAGE,perMessageDeflate:false,
 verifyClient:(info,done)=>{
   const origin=info.origin||"";
   if(ORIGINS.length && !ORIGINS.includes(origin)) return done(false,403,"Origin not allowed");
   if(clients>=MAX_CONNECTIONS) return done(false,503,"Connection limit reached");
   done(true);
 }});
wss.on("connection",ws=>{
 clients++;
 let tcp,buffer="",closed=false;
 const close=()=>{if(closed)return;closed=true;clients=Math.max(0,clients-1);if(tcp&&!tcp.destroyed)tcp.destroy();if(ws.readyState===WebSocket.OPEN)ws.close()};
 tcp=net.createConnection({host:HOST,port:PORT});
 tcp.setNoDelay(true);
 tcp.on("connect",()=>{});
 tcp.on("data",chunk=>{
   buffer+=chunk.toString("utf8");
   if(buffer.length>2*1024*1024){close();return}
   let p;
   while((p=buffer.indexOf("\n"))!==-1){
     const line=buffer.slice(0,p).trim();buffer=buffer.slice(p+1);
     if(!line)continue;
     if(ws.readyState===WebSocket.OPEN)ws.send(line);
   }
 });
 tcp.on("error",()=>close());tcp.on("close",()=>close());
 ws.on("message",data=>{
   if(data.length>MAX_MESSAGE){close();return}
   let msg;
   try{msg=JSON.parse(data.toString())}catch{ws.close(1007,"Invalid JSON");return}
   if(!msg||Array.isArray(msg)||typeof msg!=="object"||typeof msg.method!=="string"||!ALLOWED.has(msg.method)){
     ws.send(JSON.stringify({jsonrpc:"2.0",id:msg&&msg.id!==undefined?msg.id:null,error:{code:-32601,message:"Method not permitted by public explorer bridge"}}));return;
   }
   if(tcp.destroyed||!tcp.writable){close();return}
   tcp.write(JSON.stringify(msg)+"\n");
 });
 ws.on("close",close);ws.on("error",close);
});
wss.on("listening",()=>process.stdout.write("Electrum WSS bridge listening on "+LISTEN+":"+WS_PORT+PATH+" -> "+HOST+":"+PORT+"\n"));
process.on("SIGTERM",()=>{wss.close(()=>process.exit(0));for(const c of wss.clients)c.close()});
