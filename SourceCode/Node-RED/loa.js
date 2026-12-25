'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),c=require('node:crypto');
const {dashboard:key}=require('../Rieng/Du-lieu/ghep.json');
if(!/^[a-f0-9]{64}$/.test(key))throw Error('Cấu hình ghép loa chưa đúng.');
const folder=path.join(__dirname,'../Rieng/Du-lieu');
if(!path.isAbsolute(folder)||!fs.existsSync(path.join(folder,'live.sqlite')))throw Error('Thiếu tệp lịch sử V14. Xem BAT-DAU.txt.');
const activity=require('./session');
const store=require('./history.js').open(folder,x=>activity.add('incoming','Tiền vào · '+activity.cash(x.amount)));
const instance=c.randomBytes(8).toString('hex');
const page=require('./ghep-trang').mobile;
const mac=p=>c.createHmac('sha256',key).update(p).digest();
const sign=p=>Buffer.concat([p,mac(p)]);
const isLocal=ip=>ip==='127.0.0.1';
const privateIP=ip=>/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
const networks=()=>{try{return Object.values(os.networkInterfaces()).flat().filter(x=>x.family==='IPv4' && !x.internal && privateIP(x.address))}catch{return []}};
const num=ip=>ip.split('.').reduce((a,b)=>(a<<8)+Number(b),0);
function urls(){
 return networks().sort((a,b)=>Number(b.address===device?.lan)-Number(a.address===device?.lan))
 .map(n=>'http://'+n.address+':1882/loa');
}
const cleanIP=ip=>String(ip||'').replace(/^::ffff:/,'');
const requests=new Map(), peers=new Map(), sessions=new Map(), results=[];
let device=null, pending=null, pin=null, lastSeen=0;
// File 2 đặt LOA_PHONE=0. Chỉ yêu cầu ghép từ laptop mới mở cổng di động.
// File 4 giữ cách mở riêng đã có trong settings.js.
const phoneOnDemand=process.env.LOA_PHONE==='0';
const allowPhone=phoneOnDemand || process.env.LOA_PHONE==='1';
let mobile=null, mobileError=false, idleTimer=null, openingUntil=0;
function stopIfUnused(){
 if(!mobile || sessions.size || pin || Date.now()<openingUntil)return;
 const current=mobile;
 mobile=null;
 clearInterval(idleTimer);idleTimer=null;
 current.close();
}
function failedToOpen(server){
 if(server!==mobile)return;
 mobileError=true;pin=null;sessions.clear();openingUntil=0;
 stopIfUnused();
}
function phoneReady(){
 if(mobile)return mobile.listening;
 mobileError=false;
 openingUntil=Date.now()+5000;
 mobile=require('./dien-thoai').start(failedToOpen);
 idleTimer=setInterval(()=>{expire();stopIfUnused()},1000);
 idleTimer.unref();
 return mobile.listening;
}
function services(){
  try{
    const x=JSON.parse(fs.readFileSync(path.join(folder,'trang-thai.json'),'utf8'));
    if(Number.isSafeInteger(x.at)&&Math.abs(Date.now()-x.at)<6500)
      return {mqtt:typeof x.mqtt==='boolean'?x.mqtt:null,bank:x.bank===true,voice:x.voice===true,account:require("../Rieng/Du-lieu/ghep.json").tail};
  }catch{}
  return null;
}
function online(){return !!device && Date.now()-lastSeen<4200}
function finish(status){
 if(status===1)activity.command(pending);
 results.unshift({id:pending.id,status});if(results.length>12)results.pop();
 pending=null;
}
function expire(){
 const t=Date.now();
 if(pending&&pending.until<=t)finish(7);
 for(const map of [requests,sessions])for(const [k,v] of map)if(v.until<t)map.delete(k);
 if(pin&&pin.until<t)pin=null;
}
function udp(b,ip,port){
 if (!Buffer.isBuffer(b) || !Number.isInteger(port) || (!privateIP(ip)&&!isLocal(ip))) return;
 if ((b.length!==52 && b.length!==265) || !c.timingSafeEqual(mac(b.subarray(0,-32)),b.subarray(-32)))return;
 const type=b.toString('latin1',0,4),nonce=b.subarray(4,20),from=ip+':'+port;
 expire();
 if (type==='D14Q'&&b.length===52){
   if(requests.size>=16)return;
   const challenge=c.randomBytes(16);
   requests.set(challenge.toString('hex'),{from,until:Date.now()+4000,seq:0});
   return sign(Buffer.concat([Buffer.from('D14A'),nonce,challenge]));
 }
 if(type!=='S14Q'||b.length!==265)return;
 const id=b.toString('hex',20,36),seq=b.readUInt32BE(36);
 const peer=peers.get(id)||requests.get(id);
 if(!peer||peer.from!==from||seq<=peer.seq||b[45]>100||b[46]>3||b[44]>6)return;
 if(peers.has(id)&&Date.now()-lastSeen>8500){peers.clear();return}
 const items=[],slots=[null,null,null];
 for(let i=0;i<3;i++){
   const pos=53+i*54, t=b.readUInt32BE(pos), amount=b.readUInt32BE(pos+4);
   if(!amount)continue;
   const tag=b.toString('latin1',pos+8,pos+54).split('\0')[0];
   if(!/^LIVE-[a-f0-9]{24}$/.test(tag) || amount>999999999 || t<1735689600)return;
   slots[i]={id:tag,amount};
   items.push({id:tag,amount,at:t*1000});
 }
 if(!peers.has(id)){requests.clear();peers.clear();peers.set(id,peer)}
 peer.seq=seq;
 const lan=networks().find(n=>((num(n.address)^num(ip))&num(n.netmask))===0)?.address;
 const old=online()?device:null;
 lastSeen=Date.now();
 const f=b[47], light=b.readUInt32BE(49);
 device={volume:b[45],mode:b[46],clock:!!(f&64),mqtt:!!(f&1),busy:!!(f&2),audio:!!(f&8),
   queued:b[215],sync:b[216],lostVoice:b.readUInt32BE(217),failedVoice:b.readUInt32BE(221),
   lostSync:b.readUInt32BE(225),lostInput:b.readUInt32BE(229),voice:!!(f&16),storageIssue:!!(f&32),slots,rssi:b.readInt8(48),lux:light===0xffffffff?null:light,latest:items[0]?.id||'',lan};
 activity.update(old,device);
 let saved=false;
 try{saved=store.confirm(items)}catch{return}
 const bank=services()?.bank===true;

 if(saved)device.sync=Math.max(0,device.sync-items.length);
 const ack=b.readUInt32BE(40);
 if(pending && pending.id===ack && b[44])finish(b[44]);
 const answer=Buffer.alloc(72);
 answer.write('S14A');nonce.copy(answer,4);
 answer[30]=saved?1:0;
 if(saved && bank && !device.sync){
   try{
     const d=store.daily();
     answer.writeBigUInt64BE(BigInt(d.total),31);
     answer.writeUInt32BE(Date.parse(d.day+'T00:00:00Z')/86400000,39);
     answer[43]=1;
   }catch{}
 }
 if(pending){
   answer.writeUInt32BE(pending.id,20);answer[24]=pending.op;answer[25]=pending.value;
   if(pending.op===3)answer.writeUInt32BE(pending.amount,26);
 }
 answer[65]=bank && saved && !device.storageIssue ?1:0;
 if(bank && device.clock && saved && !pending && !device.sync && !device.storageIssue && device.queued<24){
   const x=store.next();
   if(x && /^LIVE-[0-9a-f]{24}$/.test(x.id) && x.amount>0 && x.amount<=999999999){
     answer[44]=1;answer.writeUInt32BE(x.amount,45);answer.writeUInt32BE(x.at/1000,49);
     Buffer.from(x.id.slice(5),'hex').copy(answer,53);
   }
 }
 return sign(answer);
}
// Giới hạn các tuyến HTTP vào địa chỉ IPv4 nội bộ và cùng nguồn.
function guard(req,res,next){
 const ip=cleanIP(req.socket.remoteAddress),host=req.headers.host;
 const loop=isLocal(ip),local=cleanIP(req.socket.localAddress);
 const ok=loop ? ['127.0.0.1:1882','localhost:1882'].includes(host) :
   privateIP(ip) && privateIP(local) && host===local+':1882' &&
   networks().some(n=>n.address===local && !((num(n.address)^num(ip))&num(n.netmask)));
 if(!ok || (req.headers.origin && req.headers.origin!=='http://'+host) ||
    (req.method==='POST' && (req.headers.origin!=='http://'+host || req.headers['x-loa']!=='14'
      || req.headers['content-type']!=='application/json' || Number(req.headers['content-length']||0)>1024 || req.headers['transfer-encoding'])))
    return res.status(403).json({error:'Truy cập bị từ chối.'});
 next();
}
// Mã lệnh trùng với Dashboard::apply trên ESP32. Mã 4 để trống.
const commands=new Map([
 ['volume',{id:1,max:100}], ['mode',{id:2,max:3}],
 ['replay',{id:3,max:0}], ['today',{id:5,max:0}]
]);
function http(msg){
 const req=msg.req, route=req.url.split('?')[0].replace(/\/$/,''), ip=cleanIP(req.socket.remoteAddress), loop=isLocal(ip);
 const body=msg.payload||{};
 function reply(code,data,html=false) {
   msg.statusCode=code;
   msg.headers={'content-type':(html?'text/html':'application/json')+'; charset=utf-8','cache-control':'no-store',
     'content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
     'referrer-policy':'no-referrer','x-content-type-options':'nosniff','x-frame-options':'DENY'};
   msg.payload=html?data:JSON.stringify(data);
   return msg;
 }
 expire();
 const routes=req.method==='GET'?['/loa','/loa/state','/loa/history','/loa/summary']:
   req.method==='POST'?['/loa/phone','/loa/pair','/loa/action','/loa/close']:[];
 if(!routes.includes(route))return reply(404,{error:'Sai yêu cầu.'});
 if(route==='/loa')return reply(200,page,true);
 if(route==='/loa/pair'){
   if(!pin)return reply(403,{error:'Mở mục Điện thoại trên laptop để lấy mã mới.'});
   if(typeof body.pin!=='string'||body.pin!==pin.value){
     if(--pin.tries<=0)pin=null;
     return reply(403,{error:pin?'Sai mã. Còn '+pin.tries+' lần thử.':'Hết lượt thử. Lấy mã mới trên laptop.'});
   }
   pin=null;
   const token=c.randomBytes(24).toString('hex');
   if(sessions.size>=8)sessions.delete(sessions.keys().next().value);
   sessions.set(token,{ip,until:Date.now()+8*3600000});
   return reply(200,{token});
 }
 if(!loop&&sessions.get(req.headers['x-loa-token'])?.ip!==ip)return reply(401,{error:'Cần ghép điện thoại.'});
 if(route==='/loa/phone'&&!loop&&body.logout){
   sessions.delete(req.headers['x-loa-token']);stopIfUnused();return reply(200,{ok:true});
 }
 if(route==='/loa/phone'&&loop){
   if(!allowPhone)return reply(403,{error:'Mở Dashboard bằng 2-Khoi-dong.cmd.'});
   if(body.revoke||body.cancel){
     if(body.revoke)sessions.clear();
     pin=null;openingUntil=0;stopIfUnused();return reply(200,{ok:true});
   }
   const links=urls();
   if(!links.length)return reply(409,{error:'Chưa có địa chỉ mạng riêng. Kiểm tra Wi-Fi trên laptop.'});
   if(phoneOnDemand){
     const issue='Chưa mở được cổng 1882. Kiểm tra xem chương trình khác có đang dùng cổng này không.';
     if(body.wait && mobileError)return reply(503,{error:issue});
     if(body.wait && !mobile)return reply(409,{error:'Đã hủy ghép. Mở lại Kết nối điện thoại.'});
     try{
       if(!phoneReady())return reply(202,{starting:true});
     }catch{return reply(503,{error:issue})}
     openingUntil=0;
   }
   pin={value:String(c.randomInt(100000,1000000)),tries:5,until:Date.now()+120000};
   return reply(200,{pin:pin.value,urls:links,count:sessions.size});
 }
 if(route==='/loa/history'){
   const val=new URL(req.url,'http://localhost').searchParams.get('after')||'0';
   if(!/^\d{1,15}$/.test(val))return reply(400,{error:'Chỉ mục lịch sử không hợp lệ.'});
   try{return reply(200,{instance,...store.read(+val)})}
   catch{return reply(500,{error:'Không đọc được dữ liệu SQLite.'})}
 }
 if(route==='/loa/close'&&!services()?.bank)return reply(409,{error:'Chờ SePay kết nối lại trước khi chốt.'});
 if(route==='/loa/summary'||route==='/loa/close'){
   try{
     if(route==='/loa/summary')return reply(200,store.daily(new URL(req.url,'http://localhost').searchParams.get('day')??undefined,true));
     if(online()&&device.sync)return reply(409,{error:'Chờ loa gửi xong dữ liệu rồi chốt lại.'});
     const prev=store.daily(body.day);
     const closed=store.closeDay(body);
     if(!prev.saved||prev.changed)activity.add('calendar','Chốt ngày '+closed.day.split('-').reverse().join('/')+' · '+activity.cash(closed.total));
     return reply(200,closed);
   }catch(e){return reply(409,{error:e.code?'Lỗi chốt SQLite. Kiểm tra tệp dữ liệu.':e.message})}
 }
 if(route==='/loa/state'){
   const q=new URL(req.url,'http://localhost').searchParams;
   const since=q.get('lux');
   const payload=state(loop);
   if(since!==null&&/^\d{1,15}$/.test(since))payload.light=activity.since(q.get('run')===instance?Number(since):0);
   return reply(200,payload);
 }
 if(route!=='/loa/action')return reply(404,{error:'Không có đường dẫn này.'});
 if(!online())return reply(409,{error:'Loa đang ngoại tuyến.'});
 if(pending)return reply(409,{error:'Loa đang nhận lệnh khác. Thử lại sau một giây.'});
 const spec=commands.get(body.op),value=body.value;
 if(!spec || !Number.isInteger(value) || value<0 || value>spec.max)return reply(400,{error:'Lệnh không hợp lệ.'});
 const op=spec.id;
 if(op===3&&body.amount>999999999)return reply(409,{error:'Vượt giới hạn đọc của loa.'});
 if(op===3&&!store.match(body.tx,body.amount))return reply(409,{error:'Giao dịch đã thay đổi. Vui lòng kiểm tra lại.'});
 let id;
 do{id=c.randomInt(1,4294967296)}while(results.some(x=>x.id===id));
 pending={id,op,value,amount:op===3?body.amount:null,until:Date.now()+4800};
 return reply(202,{id});
}
function state(loop=true){
 expire();
 return {version:14,allowPhone:loop&&allowPhone,activity:activity.events,daily:store.daily(),services:services(),instance,...store.info(),online:online(),local:loop,device,results,lastSeen,pending:!!pending,
   paired:loop?sessions.size:undefined,open:loop?!!pin:undefined};
}
module.exports=Object.freeze({guard,http,udp,state,known:store.exists});
