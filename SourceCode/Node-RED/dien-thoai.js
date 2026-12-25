'use strict';
// Cổng LAN chỉ phục vụ trang di động và API sau khi ghép. Không đưa editor ra LAN.
const http=require('node:http');
const loa=require('./loa');
const routes={
 GET:new Set(['/loa','/loa/','/loa/history','/loa/summary','/loa/state']),
 POST:new Set(['/loa/pair','/loa/phone','/loa/action','/loa/close'])
};
function start(onFailure){
 const server=http.createServer({maxHeaderSize:8192,requestTimeout:10000,headersTimeout:7000},(req,res)=>{
  function deny(code,reason='Yêu cầu không hợp lệ.'){
   res.writeHead(code,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
   res.end(JSON.stringify({error:reason}));
  }
  // Chỉ nhận từ máy khác trong cùng mạng riêng. Laptop dùng cổng 1890.
  const uri=req.url.split('?')[0];
  if(!routes[req.method]?.has(uri)||req.socket.remoteAddress.startsWith('127.')||
     req.socket.remoteAddress===req.socket.localAddress)return deny(403);
  loa.guard(req,{status:code=>({json:obj=>deny(code,obj.error)})},()=>{
   let chunks=[],size=0;
   if(req.method==='POST' && !/^[1-9]\d{0,3}$/.test(req.headers['content-length']||''))return deny(400);
   req.on('error',()=>res.destroy());
   req.on('data',chunk=>{
    size+=chunk.length;
    if(size<=1024)chunks.push(chunk);
   });
   req.on('end',()=>{
    if(size>1024)return deny(413);
    let payload;
    if(req.method==='POST'){
     try{payload=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return deny(400)}
     if(!payload || typeof payload!=='object' || Array.isArray(payload))return deny(400);
    }
    try{
     const result=loa.http({req,payload});
     res.writeHead(result.statusCode,result.headers);
     res.end(result.payload);
    }catch{if(!res.headersSent)deny(500);else res.destroy()}
   });
  });
 });
 server.on('error',error=>{
   if(onFailure)return onFailure(server,error);
   console.error('LOA_PHONE_ERROR');process.exitCode=1;
 });
 server.listen(1882,'0.0.0.0',()=>{if(!onFailure)console.log('LOA_PHONE_OK')});
 server.unref();
 return server;
}
module.exports={start};
