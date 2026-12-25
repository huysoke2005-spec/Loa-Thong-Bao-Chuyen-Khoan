'use strict';
const verified=require('./nhan');
const bundle=require('./ghep-trang').desktop;
const loa=require('./loa');
process.env.LOA_LUX_TOPIC=verified.topic;
const context={
 loa,recordLux:require("./session").light,docLux:verified.read,readBundle:()=>bundle,
 brokerStatus:flag=>console.log(flag===true?'LOA_MQTT_ON':'LOA_MQTT_OFF')
};
const host='127.0.0.1:1890',url='http://'+host;
function valid(h){
 return h.host===host&&(!h.origin||h.origin===url)&&!['cross-site','same-site'].includes(h['sec-fetch-site']);
}
function guard(req,res,next){
 const h=req.headers,route=req.originalUrl.split('?')[0];
 const local=['127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
 if(!local||!valid(h))return res.sendStatus(403);
 res.setHeader('X-Frame-Options','SAMEORIGIN');
 if(route==='/ui/loading.html')return res.type('html').send('<p>Đang kết nối…</p>');
 if(route.startsWith('/loa/')){
  if(h['x-loa']!=='14')return res.sendStatus(403);
  const allowed=req.method==='GET'?['/loa/history','/loa/state','/loa/summary']:
         req.method==='POST'?['/loa/action','/loa/close','/loa/phone']:[];
  if(!allowed.includes(route))return res.sendStatus(404);
  if(req.method==='POST'&&(h.origin!==url||h['content-type']!=='application/json'||h['transfer-encoding']||
     Number(h['content-length']||0)>1024))return res.sendStatus(403);
 }
 next();
}
module.exports={
 disableEditor:true,httpAdminRoot:false,
 uiHost:'127.0.0.1',uiPort:1890,flowFile:'flows.json',functionGlobalContext:context,flowFilePretty:true,
 httpAdminMiddleware:guard,httpNodeMiddleware:guard,
 ui:{path:'ui',middleware:guard,ioMiddleware(socket,next){
   return valid(socket.handshake.headers)?next():next(new Error('Chỉ mở trên laptop'));
 }},
 functionExternalModules:false,editorTheme:{tours:false,projects:{enabled:false},page:{title:'Loa MB V14 Live · Node-RED'}},
 telemetry:{enabled:false},diagnostics:{enabled:false,ui:false},externalModules:{autoInstall:false},
 logging:{console:{level:'info',metrics:false,audit:false}}
};
if(process.env.LOA_PHONE==='1')require('./dien-thoai').start();
