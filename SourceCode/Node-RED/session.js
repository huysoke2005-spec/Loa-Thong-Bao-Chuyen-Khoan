'use strict';
// Chỉ giữ trong phiên Node-RED. Số đo đến từ nút xử lý BH1750 trên MQTT.
const readings=[],events=[];
const modes=['Tự động','Thấp','Vừa','Cao'];
const cash=n=>n.toLocaleString('vi-VN')+' đ';
let lastStamp=0;
function light(at,lx){
 const now=Date.now();
 if(!Number.isSafeInteger(at)||!Number.isSafeInteger(lx)||lx<0||lx>=1000000||at<=lastStamp||Math.abs(now-at)>10000)return;
 lastStamp=at;
 readings.push({at,lx,received:now});
 trim(now);
}
function trim(now){
 while(readings.length&&(readings[0].at<now-3600000||readings.length>3601))readings.shift();
}
function since(after){
 trim(Date.now());
 let i=readings.length;
 while(i>0&&readings[i-1].at>after)i--;
 return readings.slice(i);
}
function add(kind,text){
 events.unshift({kind,text,at:Date.now()});
 events.length=Math.min(7,events.length);
}
function update(old,next){
 if(!old)add('speaker','Loa đã kết nối');
 else{
  if(old.mqtt!==next.mqtt)add('mqtt',next.mqtt?'Loa đã kết nối lại MQTT':'Loa mất kết nối MQTT');
  if(old.volume!==next.volume)add('sound',next.volume?'Âm lượng · '+next.volume+'%':'Tắt tiếng');
  if(old.mode!==next.mode)add('sun','Độ sáng màn hình · '+modes[next.mode]);
 }
}
function command(pending){
 if(pending.op===3)add('replay','Nghe lại · '+cash(pending.amount));
 if(pending.op===5)add('sound','Đọc tổng hôm nay');
}
module.exports={light,since,events,update,command,add,cash};
